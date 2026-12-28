import { box } from './interior.ts';
import type { Patch } from './planting.ts';

type Span = readonly [number, number];

const FLOOR = 0.15;
const SEAT = 0xc9a577;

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
