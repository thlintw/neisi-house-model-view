import { add, clamp, cross, len, mul, sub, type Vec3 } from './math';
import { VIEWS } from './views';

export function createCamera() {
  let view = VIEWS[0];
  let target: Vec3 = [...view.target];
  let distance = 1;
  let yaw = 0;
  let pitch = 0;
  let span = view.span;

  function setView(index: number) {
    view = VIEWS[index];
    target = [...view.target];
    const offset = sub(view.eye, target);
    distance = len(offset);
    yaw = Math.atan2(offset[0], -offset[1]);
    pitch = Math.asin(offset[2] / distance);
    span = view.span;
  }

  function basis() {
    // Keep the eye above grade even after panning, dollying and refocusing.
    if (!view.walk && !view.ortho) pitch = Math.max(pitch, Math.asin(clamp((0.22 - Math.max(0.22, target[2])) / distance, -1, 0)));
    if (view.ortho) pitch = Math.max(0.02, pitch);
    const R: Vec3 = [Math.cos(yaw), Math.sin(yaw), 0];
    const F: Vec3 = [-Math.sin(yaw) * Math.cos(pitch), Math.cos(yaw) * Math.cos(pitch), -Math.sin(pitch)];
    const U = cross(R, F);
    const eye = sub(target, mul(F, distance));
    if (eye[2] < 0.22) {
      target = add(target, [0, 0, 0.22 - eye[2]]);
      eye[2] = 0.22;
    }
    return { R, F, U, eye };
  }

  /** Visible height in world units at the target, for a viewport of the given aspect. */
  function size(aspect: number) {
    return view.ortho ? Math.max(span / aspect, span) : Math.max(distance * 0.92, (distance * view.span) / len(sub(view.eye, view.target)) / aspect);
  }

  function zoom(ratio: number) {
    if (view.ortho) span = clamp(span * ratio, 1, 70);
    else distance = clamp(distance * ratio, 0.25, 85);
  }

  /** Screen-space drag in CSS pixels. */
  function pan(dx: number, dy: number, width: number, height: number) {
    const { R, U } = basis();
    target = add(target, mul(add(mul(R, -dx), mul(U, dy)), size(width / height) / height));
  }

  function orbit(dx: number, dy: number) {
    const { eye } = basis();
    yaw -= dx * 0.006;
    pitch = clamp(pitch + dy * 0.006, -1.52, 1.5707);
    if (view.walk) target = add(eye, mul(basis().F, distance));
  }

  return {
    setView,
    basis,
    size,
    zoom,
    pan,
    orbit,
    get ortho() {
      return !!view.ortho;
    },
    get distance() {
      return distance;
    },
    get target() {
      return target;
    },
  };
}

export type Camera = ReturnType<typeof createCamera>;
