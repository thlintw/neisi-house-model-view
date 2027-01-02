import type { Model } from './refine.ts';
import { SHAFT } from './rooftop.ts';
import { blockedByShutter } from './shutter.ts';

/** Rectangle on the ground as [x, X, y, Y]. */
export type Area = readonly [number, number, number, number];
export interface Feet {
  x: number;
  y: number;
  /** Height of the floor stood on. */
  z: number;
}

// Space covered by the map: the building with its front yard, up to head height on the roof.
const ORIGIN = [-5.5, -4.8, -0.1];
const CELL = 0.05;
const COLUMNS = 220;
const ROWS = 450;
/** Heights are kept as bits, one for every 2 cm. */
const BIN = 0.02;
const WORDS = 14;
const BINS = WORDS * 32;

/** Map of how high things stand, up to `reach` above the floor of each storey. */
export const HEIGHTS = { columns: COLUMNS, rows: ROWS, origin: ORIGIN, size: [COLUMNS * CELL, ROWS * CELL], floors: [0.15, 3.36], reach: 2 };

const RADIUS = 0.2;
const HEAD = 1.65;
/** Highest step up and down, and the clearance below which things next to the feet are not in the way. */
const STEP = 0.3;
const DROP = 0.5;
const CLEARANCE = 0.4;
/** The same for the tatami platforms, which people do climb onto. */
const CLIMB = 0.5;
const CLIMB_CLEARANCE = 0.6;

/** Parts people can bump into or stand on. Glass counts, the surroundings do not. */
const PARTS = ['main', 'upper', 'roof', 'plants', 'fence', 'cars', 'front', 'oak', 'panes', 'panesRoof', 'patterned', 'living', 'livingUpper', 'kitchen', 'kitchenSteel', 'kitchenHung'];

/** Finds where a person can walk, from the triangles of the model itself. `platforms` may be climbed onto. */
export function createWalkMap({ points, faces, parts }: Model, platforms: readonly Area[]) {
  const solid = new Uint32Array(COLUMNS * ROWS * WORDS);
  const floor = new Uint32Array(COLUMNS * ROWS * WORDS);
  const bin = (z: number) => Math.floor((z - ORIGIN[2]) / BIN);

  function mark(column: number, row: number, low: number, high: number, level: boolean) {
    const base = (row * COLUMNS + column) * WORDS;
    const [from, to] = [Math.max(0, bin(low)), Math.min(BINS - 1, bin(high))];
    for (let b = from; b <= to; b++) {
      solid[base + (b >> 5)] |= 1 << (b & 31);
      if (level) floor[base + (b >> 5)] |= 1 << (b & 31);
    }
  }

  /** Part of a polygon on one side of a line across `axis`. */
  function clip(polygon: number[][], axis: 0 | 1, limit: number, sign: 1 | -1) {
    const result: number[][] = [];
    for (let i = 0; i < polygon.length; i++) {
      const [a, b] = [polygon[i], polygon[(i + 1) % polygon.length]];
      const [d, e] = [sign * (a[axis] - limit), sign * (b[axis] - limit)];
      if (d >= 0) result.push(a);
      if (d * e < 0) result.push(a.map((v, k) => v + ((b[k] - v) * d) / (d - e)));
    }
    return result;
  }

  /** Cells touched by a range. Shrunk a little, so that a face on a cell border does not fill the cell next to it as well. */
  const first = (low: number, axis: 0 | 1) => Math.floor((low - ORIGIN[axis]) / CELL + 1e-3);
  const last = (low: number, high: number, axis: 0 | 1) => Math.max(first(low, axis), Math.floor((high - ORIGIN[axis]) / CELL - 1e-3));

  /** Marks the cells that a horizontal triangle touches, given its corners and the range of cells around it. */
  function flat(x: number, y: number, X: number, Y: number, u: number, v: number, z: number, c: number, C: number, r: number, R: number) {
    const turn = Math.sign((X - x) * (v - y) - (Y - y) * (u - x));
    // A cell is outside when its corner furthest along the inward normal of an edge is still behind that edge.
    const behind = (ax: number, ay: number, bx: number, by: number, west: number, south: number) => {
      const [nx, ny] = [-(by - ay) * turn, (bx - ax) * turn];
      return nx * (west + (nx > 0 ? CELL : 0) - ax) + ny * (south + (ny > 0 ? CELL : 0) - ay) < 0;
    };
    for (let row = r; row <= R; row++)
      for (let column = c; column <= C; column++) {
        const [west, south] = [ORIGIN[0] + column * CELL, ORIGIN[1] + row * CELL];
        if (!behind(x, y, X, Y, west, south) && !behind(X, Y, u, v, west, south) && !behind(u, v, x, y, west, south)) mark(column, row, z, z, true);
      }
  }

  /** Adds the triangle with its corners at three offsets into `points`. */
  function add(i: number, j: number, k: number) {
    const [x, y, z] = [points[i], points[i + 1], points[i + 2]];
    const [X, Y, Z] = [points[j], points[j + 1], points[j + 2]];
    const [u, v, w] = [points[k], points[k + 1], points[k + 2]];
    const [low, high] = [Math.min(z, Z, w), Math.max(z, Z, w)];
    if (high < ORIGIN[2] || low > ORIGIN[2] + BINS * BIN) return;
    const [west, south] = [Math.min(x, X, u), Math.min(y, Y, v)];
    const [c, r] = [Math.max(0, first(west, 0)), Math.max(0, first(south, 1))];
    const [C, R] = [Math.min(COLUMNS - 1, last(west, Math.max(x, X, u), 0)), Math.min(ROWS - 1, last(south, Math.max(y, Y, v), 1))];
    if (c > C || r > R) return;
    const normal = [(Y - y) * (w - z) - (Z - z) * (v - y), (Z - z) * (u - x) - (X - x) * (w - z), (X - x) * (v - y) - (Y - y) * (u - x)];
    const level = normal[2] * normal[2] > 0.49 * (normal[0] * normal[0] + normal[1] * normal[1] + normal[2] * normal[2]);
    // Most triangles belong to cars and leaves, and are smaller than a cell.
    if (c === C && r === R) return mark(c, r, low, high, level);
    // Upright faces along the grid: the two halves of a rectangle both count as the whole of it.
    if (Math.abs(normal[2]) < 1e-9 && (c === C || r === R)) {
      for (let row = r; row <= R; row++) for (let column = c; column <= C; column++) mark(column, row, low, high, false);
      return;
    }
    if (high - low < 1e-4) return flat(x, y, X, Y, u, v, low, c, C, r, R);
    const corners = [[x, y, z], [X, Y, Z], [u, v, w]];
    for (let row = r; row <= R; row++) {
      const south = ORIGIN[1] + row * CELL;
      const strip = clip(clip(corners, 1, south, 1), 1, south + CELL, -1);
      if (!strip.length) continue;
      for (let column = c; column <= C; column++) {
        const west = ORIGIN[0] + column * CELL;
        const piece = clip(clip(strip, 0, west, 1), 0, west + CELL, -1);
        if (!piece.length) continue;
        const heights = piece.map((corner) => corner[2]);
        mark(column, row, Math.min(...heights), Math.max(...heights), level);
      }
    }
  }

  for (const name of PARTS) {
    const [start, end] = parts[name];
    for (let i = start; i < end; i += 4) add(faces[i], faces[i + 1], faces[i + 2]);
  }

  const climbable = (x: number, y: number) => platforms.some(([left, right, front, back]) => x > left - 0.06 && x < right + 0.06 && y > front - 0.06 && y < back + 0.06);
  const inside = (column: number, row: number) => column >= 0 && row >= 0 && column < COLUMNS && row < ROWS;

  /** Highest set height between two levels, or undefined. */
  function highest(bits: Uint32Array, column: number, row: number, low: number, high: number) {
    const base = (row * COLUMNS + column) * WORDS;
    for (let b = Math.min(BINS - 1, bin(high)); b >= Math.max(0, bin(low)); b--) if (bits[base + (b >> 5)] & (1 << (b & 31))) return ORIGIN[2] + (b + 0.5) * BIN;
    return undefined;
  }

  /** Position after a step to (x, y) from height z, or undefined when something is in the way. */
  function stand(x: number, y: number, z: number): Feet | undefined {
    const [column, row] = [Math.floor((x - ORIGIN[0]) / CELL), Math.floor((y - ORIGIN[1]) / CELL)];
    if (!inside(column, row)) return undefined;
    const ground = highest(floor, column, row, z - DROP, z + (climbable(x, y) ? CLIMB : STEP));
    if (ground === undefined || highest(solid, column, row, ground + STEP, ground + HEAD) !== undefined) return undefined;
    const reach = Math.ceil(RADIUS / CELL);
    for (let r = row - reach; r <= row + reach; r++)
      for (let c = column - reach; c <= column + reach; c++) {
        const [west, south] = [ORIGIN[0] + c * CELL, ORIGIN[1] + r * CELL];
        const gap = Math.hypot(Math.max(west - x, 0, x - west - CELL), Math.max(south - y, 0, y - south - CELL));
        if (gap > RADIUS) continue;
        if (!inside(c, r)) return undefined;
        const clearance = climbable(west + CELL / 2, south + CELL / 2) ? CLIMB_CLEARANCE : CLEARANCE;
        if (highest(solid, c, r, ground + clearance, ground + HEAD) !== undefined) return undefined;
      }
    return { x, y, z: ground };
  }

  let shutterClosed = false;

  /** Walks a distance, sliding along walls and furniture. */
  function move(from: Feet, dx: number, dy: number): Feet {
    let feet = from;
    const steps = Math.ceil(Math.hypot(dx, dy) / 0.03);
    const [u, v] = [dx / steps, dy / steps];
    for (let i = 0; i < steps; i++) {
      const { x, y, z } = feet;
      const step = (du: number, dv: number) => (shutterClosed && blockedByShutter(x + du, y, y + dv, z) ? undefined : stand(x + du, y + dv, z));
      const next = step(u, v) ?? (u ? step(u, 0) : undefined) ?? (v ? step(0, v) : undefined);
      if (!next) break;
      feet = next;
    }
    return feet;
  }

  /** Two bytes per cell, for the first and second floor: height of the highest thing, 255 being `reach`. */
  function heights() {
    const result = new Uint8Array(COLUMNS * ROWS * 2);
    for (let row = 0; row < ROWS; row++)
      for (let column = 0; column < COLUMNS; column++)
        for (const [k, level] of HEIGHTS.floors.entries()) {
          // The stairs to the roof do not close off the light of the stairwell.
          const [x, y] = [ORIGIN[0] + (column + 0.5) * CELL, ORIGIN[1] + (row + 0.5) * CELL];
          if (k === 1 && x > 1.4 && x < SHAFT.x[1] && y > SHAFT.y[0] && y < SHAFT.y[1]) continue;
          const top = highest(solid, column, row, level + 0.03, level + HEIGHTS.reach);
          if (top !== undefined) result[(row * COLUMNS + column) * 2 + k] = Math.min(255, Math.round(((top + BIN - level) / HEIGHTS.reach) * 255));
        }
    return result;
  }

  return {
    stand,
    move,
    heights,
    /** Puts the closed shutter in the way, or takes it out again. */
    setShutter(closed: boolean) {
      shutterClosed = closed;
    },
  };
}

export type WalkMap = ReturnType<typeof createWalkMap>;
