import { box } from './interior.ts';
import type { Patch } from './planting.ts';
import type { Span } from './shapes.ts';

/**
 * Right edge of the front yard after a photo of it: a low concrete wall towards the neighbour, which turns into a thick
 * pier at the lane, and a raised bed along it with potted agaves. In measured coordinates.
 */
const CONCRETE = 0xc4c1b8;
const CAP = 0xcfccc4;
const TILES = [0xd6d0c4, 0xddd6cb];
const JOINT = 0xa29a8d;
const GROUND = 0.13;

/** Front edge of the plot, the line of the porch, and the bed along the wall. */
const [LANE, PORCH] = [-4.5, -0.24];
const BED = { x: [4.93, 5.46] as Span, top: 0.31 };
const PIER = { y: -3.98, top: 1.15 };

export function frontGarden(): { paving: Patch; wall: Patch } {
  const paving: Patch = { vertices: [], faces: [] };
  const wall: Patch = { vertices: [], faces: [] };

  // The paving of the drive goes on to the bed.
  box(paving, [1.775, BED.x[0]], [LANE, PORCH], [0.02, GROUND - 0.015], JOINT);
  const columns: Span[] = [[1.785, 2.675], [2.685, 3.575], [3.585, 4.475], [4.485, BED.x[0]]];
  for (const [i, x] of columns.entries())
    for (let row = 0; row < 6; row++) box(paving, x, [LANE + 0.01 + row * 0.71, LANE + 0.71 + row * 0.71], [0.05, GROUND], TILES[(i + row * 2 + (row >> 1)) % 2]);

  // Wall, pier, and the piece along the lane up to the neighbour. Each has a slightly lighter top.
  const solid = (x: Span, y: Span, top: number) => {
    box(wall, x, y, [0, top - 0.012], CONCRETE);
    box(wall, x, y, [top - 0.012, top], CAP);
  };
  solid([BED.x[1], BED.x[1] + 0.15], [PIER.y, 0.95], 1.02);
  solid([BED.x[0] - 0.05, BED.x[1] + 0.15], [LANE, PIER.y], PIER.top);
  solid([BED.x[1] + 0.15, 6.31], [LANE, LANE + 0.25], PIER.top);
  solid(BED.x, [PIER.y, PORCH], BED.top);
  return { paving, wall };
}

/**
 * Agaves in round white pots from V16: their triangles there, the middle of the pot, the place in the bed and the scale
 * that makes them fit on it.
 */
const AGAVES: { range: [number, number]; from: [number, number]; to: [number, number]; scale: number; turn: number }[] = [
  { range: [111404, 114614], from: [5.11, -1.86], to: [5.2, -3.6], scale: 0.95, turn: 0.6 },
  { range: [108192, 111404], from: [4.77, -1.42], to: [5.19, -2.86], scale: 1, turn: 2.4 },
  { range: [114614, 117826], from: [5.02, -2.95], to: [5.2, -2.11], scale: 0.84, turn: 4 },
  { range: [111404, 114614], from: [5.11, -1.86], to: [5.18, -1.37], scale: 1.05, turn: 3.2 },
  { range: [104968, 108192], from: [5.02, -0.82], to: [5.19, -0.62], scale: 0.68, turn: 1.1 },
];

/** Those pots, standing in the bed. */
export function agaves(points: Float32Array, faces: Uint32Array): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  for (const { range, from, to, scale, turn } of AGAVES) {
    const [c, s] = [Math.cos(turn) * scale, Math.sin(turn) * scale];
    for (let i = range[0] * 4; i < range[1] * 4; i += 4) {
      for (let j = 0; j < 3; j++) {
        const v = faces[i + j];
        const [x, y, z] = [points[v] - from[0], points[v + 1] - from[1], points[v + 2] - 0.15];
        patch.faces.push(patch.vertices.length);
        patch.vertices.push(to[0] + x * c - y * s, to[1] + x * s + y * c, BED.top + z * scale);
      }
      patch.faces.push(faces[i + 3]);
    }
  }
  return patch;
}
