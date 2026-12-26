import { box } from './interior.ts';
import type { Patch } from './planting.ts';

type Span = readonly [number, number];

const FLOOR = 0.15;
const TOP = 0xb98f63;
const SEAT = 0xc9a577;
const LEG = 0x4b4a47;
/** Long table for six in the middle of the dining room, parallel to the island: 220 x 90 cm, 75 cm high. */
const TABLE = { x: [1.75, 3.95] as Span, y: [10.05, 10.95] as Span, height: 0.75 };

export function dining(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const place = (x: Span, y: Span, [low, high]: Span, colour: number) => box(patch, x, y, [FLOOR + low, FLOOR + high], colour);
  const { x, y, height } = TABLE;

  place(x, y, [height - 0.04, height], TOP);
  place([x[0] + 0.15, x[1] - 0.15], [10.47, 10.53], [height - 0.1, height - 0.04], LEG);
  for (const u of [x[0] + 0.15, x[1] - 0.21])
    for (const v of [y[0] + 0.08, y[1] - 0.14]) place([u, u + 0.06], [v, v + 0.06], [0, height - 0.04], LEG);

  /** Chair of 45 x 48 cm around (u, v), its back on the side that `away` points to. */
  function chair(u: number, v: number, away: 1 | -1) {
    const across: Span = [u - 0.225, u + 0.225];
    const side = (from: number, to: number): Span => (away > 0 ? [v + from, v + to] : [v - to, v - from]);
    place(across, side(-0.24, 0.24), [0.42, 0.455], SEAT);
    for (const w of [across[0] + 0.01, across[1] - 0.04]) {
      place([w, w + 0.03], side(-0.22, -0.19), [0, 0.42], LEG);
      place([w, w + 0.03], side(0.21, 0.24), [0, 0.42], LEG);
      place([w, w + 0.03], side(0.21, 0.24), [0.455, 0.82], LEG);
    }
    place(across, side(0.19, 0.21), [0.62, 0.82], SEAT);
  }
  for (const u of [2.17, 2.85, 3.53]) {
    chair(u, y[0] - 0.12, -1);
    chair(u, y[1] + 0.12, 1);
  }
  return patch;
}

/** 65 inch television and a 180 x 38 cm cabinet on the wall between the houses, facing the sofa. */
export function television(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const place = (x: Span, y: Span, [low, high]: Span, colour: number) => box(patch, x, y, [FLOOR + low, FLOOR + high], colour);
  place([0.415, 0.795], [2.85, 4.65], [0.12, 0.47], SEAT);
  for (const y of [3.45, 4.05]) place([0.795, 0.797], [y - 0.002, y + 0.002], [0.13, 0.46], LEG);
  for (const x of [0.45, 0.72]) for (const y of [2.93, 4.53]) place([x, x + 0.04], [y, y + 0.04], [0, 0.12], LEG);
  place([0.415, 0.445], [3.45, 4.05], [0.9, 1.2], LEG);
  place([0.445, 0.48], [3.025, 4.475], [0.65, 1.48], 0x1d1f21);
  place([0.48, 0.482], [3.035, 4.465], [0.66, 1.47], 0x2d3338);
  return patch;
}

/** Shelves and boxes in the storage room under the lower flight of the stairs. */
export function storage(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const place = (x: Span, y: Span, [low, high]: Span, colour: number) => box(patch, x, y, [FLOOR + low, FLOOR + high], colour);
  const depth: Span = [6.84, 7.15];
  for (const x of [4.22, 4.74, 5.25]) place([x, x + 0.02], depth, [0, 1.78], SEAT);
  for (const z of [0.08, 0.5, 0.92, 1.34, 1.76]) place([4.22, 5.27], depth, [z, z + 0.02], SEAT);
  const boxes = [0xb99a72, 0xd9d4c8, 0x8a969b];
  for (const [i, z] of [0.1, 0.52, 0.94, 1.36].entries())
    for (const j of [0, 1]) place([4.28 + j * 0.52, 4.68 + j * 0.52], [6.86, 7.12], [z, z + 0.2 + 0.04 * ((i + j) % 3)], boxes[(i + j) % 3]);
  place([3.62, 4.12], [6.7, 7.1], [0, 0.4], boxes[0]);
  place([3.66, 4.06], [6.72, 7.08], [0.4, 0.75], boxes[1]);
  place([3.08, 3.56], [6.7, 7.1], [0, 0.42], boxes[2]);
  return patch;
}
