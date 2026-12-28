import type { Camera } from './camera';
import { clamp } from './math';
import type { WalkMap } from './walkMap';

export type Step = 'forward' | 'back' | 'left' | 'right' | 'turnLeft' | 'turnRight';

const KEYS: Record<string, Step> = {
  ArrowUp: 'forward',
  ArrowDown: 'back',
  ArrowLeft: 'turnLeft',
  ArrowRight: 'turnRight',
  KeyW: 'forward',
  KeyS: 'back',
  KeyA: 'left',
  KeyD: 'right',
};
/** Metres and radians per second. */
const PACE = 1.5;
const TURN = 1.4;

/** Walks the person of the room views while arrow keys or on-screen arrows are held. */
export function createWalker(camera: Camera, map: () => WalkMap | undefined, onChange: () => void) {
  const held = new Set<Step>();
  let frame = 0;
  let before = 0;
  let hurry = false;

  function walk(forward: number, side: number) {
    const ground = map();
    if (ground && camera.walking) camera.walk(ground, forward, side);
    onChange();
  }

  function tick(now: number) {
    frame = 0;
    const seconds = Math.min(0.25, (now - before) / 1000);
    before = now;
    const amount = (plus: Step, minus: Step) => Number(held.has(plus)) - Number(held.has(minus));
    const [forward, side, turn] = [amount('forward', 'back'), amount('right', 'left'), amount('turnRight', 'turnLeft')];
    if (turn) camera.turn(turn * TURN * seconds);
    const length = Math.hypot(forward, side) || 1;
    const pace = (PACE * (hurry ? 1.8 : 1) * seconds) / length;
    if (forward || side) walk(forward * pace, side * pace);
    // Eyes follow steps and platforms smoothly.
    const rising = camera.settle(seconds);
    onChange();
    if (held.size || rising) run();
    else before = 0;
  }
  function run() {
    if (frame) return;
    // The first frame of a movement has no earlier one to measure from.
    if (!before) before = performance.now() - 16;
    frame = requestAnimationFrame(tick);
  }

  function hold(step: Step, on: boolean) {
    if (on && camera.walking) {
      held.add(step);
      run();
    } else held.delete(step);
  }
  function stop() {
    held.clear();
    hurry = false;
  }

  const onKey = (e: KeyboardEvent) => {
    hurry = e.shiftKey;
    const step = KEYS[e.code];
    if (!step) return;
    if (e.type === 'keyup') return hold(step, false);
    if (!camera.walking || e.metaKey || e.ctrlKey || e.altKey) return;
    // Otherwise the arrows would scroll the row of buttons that was clicked last.
    e.preventDefault();
    hold(step, true);
  };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onKey);
  window.addEventListener('blur', stop);

  return {
    hold,
    stop,
    /** Moves at once by a distance in metres, for the wheel and dragging. */
    nudge(forward: number, side: number) {
      walk(clamp(forward, -0.4, 0.4), clamp(side, -0.4, 0.4));
      run();
    },
    dispose() {
      stop();
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('blur', stop);
    },
  };
}
