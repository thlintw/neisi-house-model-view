import { add, clamp, cross, len, mul, sub, type Vec3 } from './math';
import type { Parking } from './cars';
import { eyeOf, VIEWS, type Projection } from './views';
import type { Feet, WalkMap } from './walkMap';

/** Eyes of the walking person above the floor. */
const EYES = 1.6;

export function createCamera() {
  let view = VIEWS[0];
  let target: Vec3 = [...view.target];
  let distance = 1;
  let yaw = 0;
  let pitch = 0;
  let span = view.span;
  /** Where the person of a walking view stands. */
  let feet: Feet = { x: 0, y: 0, z: 0 };
  /** How wide that person looks, or how much an orthographic picture shows. */
  let lens = 1;
  let ortho = false;
  /** Used instead of the projection of the view. */
  let wanted: Projection | undefined;

  const applyProjection = () => void (ortho = wanted ? wanted === 'orthographic' : !!view.ortho);

  function setView(index: number, parking: Parking = 'garage') {
    const chosen = VIEWS[index];
    view = { ...chosen, eye: eyeOf(chosen, parking) };
    target = [...view.target];
    const offset = sub(view.eye, target);
    distance = len(offset);
    yaw = Math.atan2(offset[0], -offset[1]);
    pitch = Math.asin(offset[2] / distance);
    span = view.span;
    feet = { x: view.eye[0], y: view.eye[1], z: view.eye[2] - EYES };
    lens = 1;
    applyProjection();
  }

  /** Keeps what is at the target equally large. */
  function setProjection(projection?: Projection) {
    wanted = projection;
    const before = ortho;
    applyProjection();
    if (before === ortho || view.walk || view.ortho) return;
    if (!ortho) distance = clamp(distance * lens, 0.25, 85);
    lens = 1;
  }

  function basis() {
    // Keep the eye above grade even after panning, dollying and refocusing.
    if (!view.walk && !ortho) pitch = Math.max(pitch, Math.asin(clamp((0.22 - Math.max(0.22, target[2])) / distance, -1, 0)));
    if (ortho && !view.walk) pitch = Math.max(0.02, pitch);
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
    if (view.ortho && ortho) return Math.max(span / aspect, span);
    // In perspective, the tops of the walls come closer and need some more room.
    if (view.ortho) return (Math.max(span / aspect, span) * 1.12 * distance) / len(sub(view.eye, view.target));
    const height = Math.max(distance * 0.92, (distance * view.span) / len(sub(view.eye, view.target)) / aspect);
    return view.walk ? Math.min(height, distance * 2) * lens : ortho ? height * lens : height;
  }

  function zoom(ratio: number) {
    if (view.ortho && ortho) span = clamp(span * ratio, 1, 70);
    else if (view.walk) lens = clamp(lens * ratio, 0.35, 1.3);
    else if (ortho) lens = clamp(lens * ratio, 0.04, 5);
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
    if (view.walk) look(eye);
  }

  /** Puts the eyes of the person at a point, looking the same way. */
  function look(eye: Vec3) {
    target = add(eye, mul(basis().F, distance));
  }

  function walk(map: WalkMap, forward: number, side: number) {
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    feet = map.move(feet, side * c - forward * s, side * s + forward * c);
    look([feet.x, feet.y, basis().eye[2]]);
  }

  /** Brings the eyes to their height above the floor, and tells whether they are still on the way. */
  function settle(seconds: number) {
    if (!view.walk) return false;
    const { eye } = basis();
    const gap = feet.z + EYES - eye[2];
    const done = Math.abs(gap) < 0.003;
    look([eye[0], eye[1], eye[2] + (done ? gap : gap * (1 - Math.exp(-seconds * 9)))]);
    return !done;
  }

  function turn(angle: number) {
    const { eye } = basis();
    yaw -= angle;
    look(eye);
  }

  return {
    setView,
    walk,
    settle,
    turn,
    basis,
    size,
    zoom,
    pan,
    orbit,
    setProjection,
    get ortho() {
      return ortho;
    },
    /** Whether this is a plan, seen from above without the roof. */
    get plan() {
      return !!view.ortho;
    },
    get walking() {
      return !!view.walk;
    },
    get feet() {
      return feet;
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
