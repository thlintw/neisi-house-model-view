import { add, cross, len, mul, sub, type Vec3 } from './math.ts';
import type { Patch } from './planting.ts';

export type Span = readonly [number, number];
/** Local axes of an object: along its length, across it, and out of its top. */
export interface Frame {
  origin: Vec3;
  along: Vec3;
  across: Vec3;
  out: Vec3;
}

/** Point of a frame. */
export const at = ({ origin, along, across, out }: Frame, u: number, v: number, d: number) => add(origin, add(mul(along, u), add(mul(across, v), mul(out, d))));

/** Drawing helpers for shapes that are not boxes along the axes. */
export function shapes(patch: Patch) {
  /** Flat face with four corners. */
  function face(corners: Vec3[], colour: number, shade = 1) {
    const base = patch.vertices.length;
    patch.vertices.push(...corners.flat());
    const [red, green, blue] = [16, 8, 0].map((bits) => Math.round(((colour >> bits) & 255) * shade));
    const tint = (0xff000000 | (blue << 16) | (green << 8) | red) >>> 0;
    patch.faces.push(base, base + 3, base + 6, tint, base, base + 6, base + 9, tint);
  }

  /** Two directions at right angles to a line, and to each other. */
  function sides(from: Vec3, to: Vec3): [Vec3, Vec3] {
    const way = mul(sub(to, from), 1 / len(sub(to, from)));
    const side = cross(way, Math.abs(way[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]);
    const a = mul(side, 1 / len(side));
    return [a, cross(way, a)];
  }

  /** Square bar between two points. */
  function bar(from: Vec3, to: Vec3, size: number, colour: number) {
    const [a, b] = sides(from, to).map((v) => mul(v, size / 2));
    const ring = (p: Vec3) => [add(add(p, a), b), add(sub(p, a), b), sub(sub(p, a), b), sub(add(p, a), b)];
    const [low, high] = [ring(from), ring(to)];
    for (let i = 0; i < 4; i++) face([low[i], low[(i + 1) % 4], high[(i + 1) % 4], high[i]], colour, 0.88 + 0.04 * i);
    face(low, colour);
    face(high, colour);
  }

  /** Round bar or disc between two points. */
  function rod(from: Vec3, to: Vec3, radius: number, colour: number, count = 20) {
    const [a, b] = sides(from, to);
    const point = (p: Vec3, i: number) => {
      const angle = (i / count) * 2 * Math.PI;
      return add(p, add(mul(a, radius * Math.cos(angle)), mul(b, radius * Math.sin(angle))));
    };
    for (let i = 0; i < count; i++) {
      face([point(from, i), point(from, i + 1), point(to, i + 1), point(to, i)], colour, 0.9);
      if (i % 2 === 0) for (const p of [from, to]) face([p, point(p, i), point(p, i + 1), point(p, i + 2)], colour);
    }
  }

  /** Board whose edges `low` and `high` change along its length. */
  function board(frame: Frame, [from, to]: Span, low: (u: number) => number, high: (u: number) => number, [d, D]: Span, colour: number, steps = 40, rimOnly = false) {
    for (let i = 0; i < steps; i++) {
      const [u, w] = [from + ((to - from) * i) / steps, from + ((to - from) * (i + 1)) / steps];
      for (const edge of [low, high]) face([at(frame, u, edge(u), d), at(frame, w, edge(w), d), at(frame, w, edge(w), D), at(frame, u, edge(u), D)], colour, 0.88);
      if (rimOnly) continue;
      for (const [level, shade] of [[d, 0.8], [D, 1]]) face([at(frame, u, low(u), level), at(frame, w, low(w), level), at(frame, w, high(w), level), at(frame, u, high(u), level)], colour, shade);
    }
    if (rimOnly) return;
    for (const u of [from, to]) face([at(frame, u, low(u), d), at(frame, u, high(u), d), at(frame, u, high(u), D), at(frame, u, low(u), D)], colour, 0.92);
  }

  return { face, bar, rod, board };
}
