import { For } from 'solid-js';
import type { Step } from '../viewer/walker';

const ARROWS: { step: Step; label: string; angle: number; place: string }[] = [
  { step: 'forward', label: '往前走', angle: 0, place: 'col-start-2' },
  { step: 'turnLeft', label: '向左轉', angle: -90, place: 'col-start-1 row-start-2' },
  { step: 'back', label: '往後退', angle: 180, place: 'col-start-2 row-start-2' },
  { step: 'turnRight', label: '向右轉', angle: 90, place: 'col-start-3 row-start-2' },
];

/** Arrows to walk with, for as long as they are pressed. */
export function WalkPad(props: { onHold: (step: Step, on: boolean) => void }) {
  return (
    <div role="group" aria-label="走動" class="panel pointer-events-auto grid grid-cols-3 gap-[3px] self-end p-1.5 mr-[2vw] min-[1240px]:absolute min-[1240px]:right-[18px] min-[1240px]:bottom-0 min-[1240px]:mr-0">
      <For each={ARROWS}>
        {({ step, label, angle, place }) => (
          <button
            type="button"
            title={label}
            aria-label={label}
            class={['flex size-11 touch-none items-center justify-center rounded-[10px] bg-hover transition-colors select-none hover:bg-accent/20 active:bg-accent active:text-white', place]}
            onPointerDown={(e) => {
              if (e.button) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              props.onHold(step, true);
            }}
            onPointerUp={() => props.onHold(step, false)}
            onPointerCancel={() => props.onHold(step, false)}
            onLostPointerCapture={() => props.onHold(step, false)}
            onContextMenu={(e) => e.preventDefault()}
            onClick={(e) => {
              // Enter, space and screen readers click without a pointer: take one short step.
              if (e.detail) return;
              props.onHold(step, true);
              setTimeout(() => props.onHold(step, false), 300);
            }}
          >
            <svg viewBox="0 0 24 24" class="size-5" style={{ transform: `rotate(${angle}deg)` }} fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 19V5M6 11l6-6 6 6" />
            </svg>
          </button>
        )}
      </For>
    </div>
  );
}
