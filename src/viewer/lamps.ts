import type { Model } from './refine.ts';
import { HEIGHTS } from './walkMap.ts';

/** Colours used for bulbs, light strips and lamp shades alone, which shine at night. */
const COLOURS = [0xfff3d2, 0xfffaf0, 0xfff4dc, 0xfff1d2, 0xfbf1da, 0xfbf1d8, 0xfff6e2, 0xfff6df];
/** The sides of boxes and cylinders are drawn in slightly darker shades of their colour. */
const SHADES = [1, 0.94, 0.92, 0.9, 0.88, 0.8];
const GLOWING = new Set(
  COLOURS.flatMap((colour) => SHADES.map((shade) => [16, 8, 0].reduce((sum, bits) => sum | (Math.round(((colour >> bits) & 255) * shade) << bits), 0))),
);

/** Whether a face with this ABGR colour is part of a lamp. */
export const isGlowing = (abgr: number) => GLOWING.has(((abgr & 255) << 16) | (abgr & 0xff00) | ((abgr >> 16) & 255));

interface Lamp {
  x: number;
  y: number;
  /** Height above the floor of its storey. */
  height: number;
  storey: number;
}

/** Lamps of the model, one for all glowing faces within 60 cm. */
function findLamps({ points, faces, parts }: Model) {
  const lamps: Lamp[] = [];
  for (const [start, end] of Object.values(parts))
    for (let i = start; i < end; i += 4) {
      if (!isGlowing(faces[i + 3])) continue;
      const middle = (axis: number) => (points[faces[i] + axis] + points[faces[i + 1] + axis] + points[faces[i + 2] + axis]) / 3;
      const [x, y, z] = [middle(0), middle(1), middle(2)];
      // The lamps in the yard and on the balcony shine on their own, see `outdoor`.
      const storey = z > 3.25 ? 1 : 0;
      if (y < (storey === 0 && x < 0.33 ? 2.5 : 1.05)) continue;
      const height = z - HEIGHTS.floors[storey];
      if (!lamps.some((lamp) => lamp.storey === storey && Math.hypot(lamp.x - x, lamp.y - y, lamp.height - height) < 0.6)) lamps.push({ x, y, height, storey });
    }
  return lamps;
}

const REACH = 4;
/** Values of the height map from which things hold light back, about 1.9 m. */
const TALL = 240;

/** Light that the lamps give around them, for both storeys in the cells of the height map. Walls hold it back. */
export function lampLight(model: Model, heights: Uint8Array) {
  const { columns, rows, origin, size } = HEIGHTS;
  const cell = size[0] / columns;
  const sum = new Float32Array(columns * rows * 2);
  /** The nearest free cell to a lamp inside a bookcase or below a cupboard, from where its light enters the room. */
  function clear(u: number, v: number, storey: number) {
    let [best, nearest] = [[u, v], Infinity];
    if (heights[(Math.round(v) * columns + Math.round(u)) * 2 + storey] < TALL) return best;
    for (let dy = -9; dy <= 9; dy++)
      for (let dx = -9; dx <= 9; dx++) {
        const distance = Math.hypot(dx, dy);
        if (distance >= nearest || heights[((Math.round(v) + dy) * columns + Math.round(u) + dx) * 2 + storey] >= TALL) continue;
        [best, nearest] = [[Math.round(u) + dx, Math.round(v) + dy], distance];
      }
    return best;
  }

  for (const { x, y, height, storey } of findLamps(model)) {
    const [u, v] = clear((x - origin[0]) / cell - 0.5, (y - origin[1]) / cell - 0.5, storey);
    // Light from the ceiling spreads further than that of a wall lamp, or one on a table.
    const [strength, spread] = height > 1.9 ? [0.8, 1.7] : height > 1.4 ? [0.8, 1.35] : [0.7, 0.9];
    const reach = REACH / cell;
    for (let row = Math.max(0, Math.ceil(v - reach)); row <= Math.min(rows - 1, v + reach); row++)
      for (let column = Math.max(0, Math.ceil(u - reach)); column <= Math.min(columns - 1, u + reach); column++) {
        const steps = Math.hypot(column - u, row - v);
        if (steps > reach) continue;
        let free = true;
        // Not right at the lamp, nor at the cell itself.
        for (let s = 1; s < steps - 2 && free; s++) {
          const at = Math.round(v + ((row - v) * s) / steps) * columns + Math.round(u + ((column - u) * s) / steps);
          free = heights[at * 2 + storey] < TALL;
        }
        const distance = steps * cell;
        if (free) sum[(row * columns + column) * 2 + storey] += strength * (1 + (distance / spread) ** 2) ** -1.5 * (1 - distance / REACH);
      }
  }
  // Bookcases and cupboards as high as the map take the light that arrives in front of them.
  const NEAR = 7;
  const lit = sum.slice();
  for (let row = NEAR; row < rows - NEAR; row++)
    for (let column = NEAR; column < columns - NEAR; column++)
      for (const storey of [0, 1]) {
        const at = (row * columns + column) * 2 + storey;
        if (heights[at] < TALL) continue;
        let [light, count] = [0, 0];
        for (let dy = -NEAR; dy <= NEAR; dy++)
          for (let dx = -NEAR; dx <= NEAR; dx++) {
            const near = at + (dy * columns + dx) * 2;
            if (heights[near] >= TALL) continue;
            light += sum[near];
            count++;
          }
        if (count) lit[at] = Math.max(sum[at], light / count);
      }
  return Uint8Array.from(lit, (value) => Math.round(255 * (1 - Math.exp(-value))));
}
