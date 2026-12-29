import { add, mul, type Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import { at, shapes, type Frame, type Span } from './shapes.ts';
import { tools } from './suite.ts';

/** Finished floor of the first storey, from which these helpers measure heights. */
export const FLOOR = 0.15;
const PAPER = [0xd9cdb8, 0x7b8f8a, 0xb9674a, 0x34424c, 0xe8e0d0, 0x9a8a6c, 0x5d7281];

export const random = (seed: number) => {
  const value = Math.sin(seed * 91.345) * 43758.5453;
  return value - Math.floor(value);
};

/** Axes of an object standing at (x, y), turned by `angle`: along its width, its depth, and up. */
export const standing = (x: number, y: number, angle = 0, z = 0): Frame => ({
  origin: [x, y, FLOOR + z],
  along: [Math.cos(angle), Math.sin(angle), 0],
  across: [-Math.sin(angle), Math.cos(angle), 0],
  out: [0, 0, 1],
});

/** Same axes with the top leaning back by `lean`, around the point (u, v, d). */
export function leaning(frame: Frame, u: number, v: number, d: number, lean: number): Frame {
  const { along, across, out } = frame;
  const [c, s] = [Math.cos(lean), Math.sin(lean)];
  return { origin: at(frame, u, v, d), along, across: add(mul(across, c), mul(out, -s)), out: add(mul(out, c), mul(across, s)) };
}

/** Returns a function that moves all points on plan drawn since its last call, to place furniture against another wall. */
export function mover({ vertices }: Patch) {
  let settled = vertices.length;
  return (move?: (x: number, y: number) => [number, number]) => {
    if (move) for (let i = settled; i < vertices.length; i += 3) [vertices[i], vertices[i + 1]] = move(vertices[i], vertices[i + 1]);
    settled = vertices.length;
  };
}

/** Drawing helpers for soft and round things in the rooms of the first floor. */
export function kit(patch: Patch) {
  const draw = shapes(patch);
  const { face, bar } = draw;

  /** Upholstered block with round edges. */
  function cushion(frame: Frame, u: Span, v: Span, d: Span, radius: number, colour: number) {
    const middle = [u, v, d].map(([a, b]) => (a + b) / 2);
    const inner = [u, v, d].map(([a, b]) => (b - a) / 2 - radius);
    const rings = [-90, -55, -25, 0, 0, 25, 55, 90].map((angle, i) => [(angle * Math.PI) / 180, i < 4 ? -1 : 1]);
    const turns = Array.from({ length: 16 }, (_, i) => {
      const quarter = Math.floor(i / 4);
      return [((quarter * 90 + (i % 4) * 30) * Math.PI) / 180, quarter === 0 || quarter === 3 ? 1 : -1, quarter < 2 ? 1 : -1];
    });
    const point = (ring: number, turn: number) => {
      const [[phi, up], [theta, side, front]] = [rings[ring], turns[turn % 16]];
      const flat = Math.cos(phi) * radius;
      return at(frame, middle[0] + side * inner[0] + flat * Math.cos(theta), middle[1] + front * inner[1] + flat * Math.sin(theta), middle[2] + up * inner[2] + radius * Math.sin(phi));
    };
    for (let ring = 0; ring < 7; ring++) for (let turn = 0; turn < 16; turn++) face([point(ring, turn), point(ring, turn + 1), point(ring + 1, turn + 1), point(ring + 1, turn)], colour);
    for (const ring of [0, 7]) face([0, 4, 8, 12].map((turn) => point(ring, turn)), colour);
  }

  /** Scatter cushion, thick in the middle and pinched at its corners, lying in the plane of `along` and `out`. */
  function pillow(frame: Frame, half: number, thick: number, colour: number, stripe?: number) {
    const n = 10;
    const bend = (s: number) => Math.sqrt(Math.max(0, 1 - s ** 4));
    const point = (i: number, k: number, side: number) => {
      const [a, b] = [(2 * i) / n - 1, (2 * k) / n - 1];
      return at(frame, half * a * (1 - 0.07 * (1 - b * b)), side * thick * bend(a) * bend(b), half * b * (1 - 0.07 * (1 - a * a)));
    };
    for (const side of [-1, 1])
      for (let i = 0; i < n; i++)
        for (let k = 0; k < n; k++) face([point(i, k, side), point(i + 1, k, side), point(i + 1, k + 1, side), point(i, k + 1, side)], stripe !== undefined && (k === 2 || k === 7) ? stripe : colour);
  }

  /** Round shape around an upright axis, from pairs of radius and height. */
  function turned(x: number, y: number, profile: [number, number][], colour: number, count = 20) {
    const point = (i: number, [r, z]: [number, number]): Vec3 => [x + r * Math.cos((i / count) * 2 * Math.PI), y + r * Math.sin((i / count) * 2 * Math.PI), FLOOR + z];
    for (let k = 1; k < profile.length; k++)
      for (let i = 0; i < count; i++) face([point(i, profile[k - 1]), point(i + 1, profile[k - 1]), point(i + 1, profile[k]), point(i, profile[k])], colour);
  }

  /** Leaf between a stalk and its tip, folded along the middle. */
  function leaf(root: Vec3, tip: Vec3, width: number, colour: number) {
    const [dx, dy] = [tip[0] - root[0], tip[1] - root[1]];
    const long = Math.hypot(dx, dy) || 1;
    const side: Vec3 = [(-dy / long) * width, (dx / long) * width, 0.012];
    const middle = add(mul(root, 0.45), mul(tip, 0.55));
    face([root, add(middle, side), tip, middle], colour);
    face([root, add(middle, [-side[0], -side[1], 0.012]), tip, middle], colour, 0.9);
  }

  /** Books standing in a row along y, spines towards +x or -y. */
  function books(place: ReturnType<typeof tools>['place'], alongX: boolean, [from, to]: Span, [back, front]: Span, z: number, height: number, seed: number) {
    for (let u = from, i = 0; u < to - 0.035; i++) {
      const thick = 0.016 + 0.02 * random(seed + i);
      const tall = height * (0.76 + 0.24 * random(seed + i * 3.3));
      const across: Span = back < front ? [back, front - 0.03 * random(seed + i * 5)] : [front + 0.03 * random(seed + i * 5), back];
      const along: Span = [u, u + thick - 0.0015];
      place(alongX ? along : across, alongX ? across : along, [z, z + tall], PAPER[Math.floor(random(seed + i * 2.1) * PAPER.length)]);
      u += thick;
    }
  }
  return { ...draw, bar, cushion, pillow, turned, leaf, books };
}

/** The same helpers together with those of `tools`, with heights measured from another floor. */
export function kitAt(patch: Patch, floor: number) {
  const draw = kit(patch);
  const up = floor - FLOOR;
  return {
    ...tools(patch, floor),
    ...draw,
    turned: (x: number, y: number, profile: [number, number][], colour: number, count = 28) => draw.turned(x, y, profile.map(([r, z]) => [r, z + up]), colour, count),
    stand: (x: number, y: number, angle = 0) => standing(x, y, angle, up),
  };
}
