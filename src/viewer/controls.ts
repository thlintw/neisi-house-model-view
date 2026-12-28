import type { Camera } from './camera';
import { clamp, len } from './math';

interface Options {
  camera: Camera;
  onChange: () => void;
  onPointerDown: () => void;
  /** Walks by a distance in metres, in the views of a person. */
  onWalk: (forward: number, side: number) => void;
}

/** Mouse and touch navigation on the canvas. */
export function attachControls(canvas: HTMLCanvasElement, { camera, onChange, onPointerDown, onWalk }: Options) {
  const pointers = new Map<number, [number, number]>();
  let panMode = false;

  function zoom(ratio: number) {
    camera.zoom(ratio);
    onChange();
  }
  function pan(dx: number, dy: number) {
    if (camera.walking) return onWalk(dy * 0.008, -dx * 0.008);
    camera.pan(dx, dy, canvas.clientWidth, canvas.clientHeight);
    onChange();
  }

  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    onPointerDown();
  };
  canvas.onpointermove = (e) => {
    const previous = pointers.get(e.pointerId);
    if (!previous) return;
    const current: [number, number] = [e.clientX, e.clientY];
    const dx = current[0] - previous[0];
    const dy = current[1] - previous[1];
    pointers.set(e.pointerId, current);
    if (pointers.size === 2) {
      const other = [...pointers.values()].find((p) => p !== current)!;
      zoom(len([previous[0] - other[0], previous[1] - other[1]]) / Math.max(1, len([current[0] - other[0], current[1] - other[1]])));
      pan(dx / 2, dy / 2);
    } else if (panMode || e.shiftKey || e.buttons & 6) {
      pan(dx, dy);
    } else {
      camera.orbit(dx, dy);
      onChange();
    }
  };
  canvas.onpointerup = canvas.onpointercancel = (e) => void pointers.delete(e.pointerId);
  canvas.onwheel = (e) => {
    e.preventDefault();
    if (camera.walking) return onWalk(-e.deltaY * 0.002, 0);
    zoom(Math.exp(clamp(e.deltaY * 0.0015, -0.45, 0.45)));
  };
  canvas.ondblclick = (e) => {
    if (camera.walking) return;
    pan(canvas.clientWidth / 2 - e.clientX, canvas.clientHeight / 2 - e.clientY);
    zoom(0.65);
  };

  return {
    zoom,
    setPanMode(on: boolean) {
      panMode = on;
    },
  };
}
