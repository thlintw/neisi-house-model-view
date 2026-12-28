import { box, SUITE_WALL } from './interior.ts';
import type { Patch } from './planting.ts';

type Span = readonly [number, number];

const FLOOR = 3.36;
/** Knee height, which is also a comfortable height to sit on the edge. */
const HEIGHT = 0.45;
const TRIM = 0.06;
const RUSH = [0xc9c795, 0xc2c18c, 0xcfcc9d];
const BORDER = 0x56674f;
const WOOD = 0xc39c70;
const SHELF = 0xb98f63;
const SEAM = 0x6b5036;
const LINEN = 0xf0ece2;
const CUSHIONS = [0x5f7a80, 0xd9cdb8, 0xb5735a, 0x7d8b69];
const BOOKS = [0x8c4a3f, 0x3f5a6b, 0xd8cdb6, 0x5d6f55, 0xc49a4f, 0x2f3a42, 0xa7b0ad, 0x74505f, 0xe6e0d2];

/** Mats as [column, row, columns, rows] in half-mat cells, without any point where four corners meet. */
const FOUR_MATS = [[0, 0, 1, 2], [1, 0, 2, 1], [1, 1, 2, 1], [3, 0, 1, 2]];
const FOURTEEN_MATS = [0, 3, 6].flatMap((row) => [[0, row, 2, 1], [2, row, 2, 1]]).concat([1, 4].flatMap((row) => FOUR_MATS.map(([c, r, w, h]) => [c, r + row, w, h])));

const FIVE_MATS = [[0, 0, 2, 1], [0, 1, 2, 1], [2, 0, 1, 2], [3, 0, 2, 1], [3, 1, 2, 1]];

const ROOM = { x: [-5.28, -1.28] as Span, y: [6.08, 12.63] as Span };
/** Day bed: left end, inner edge and right end in x; front wall, inner edge and rear wall in y. */
const BED = { x: [-5.28, -3.95, -0.95], y: [1.16, SUITE_WALL - 0.12 - 1.82 - TRIM, SUITE_WALL - 0.12] };
/** The platforms as [x, X, y, Y], for walking onto them. */
export const PLATFORMS = [
  [...ROOM.x, ...ROOM.y],
  [BED.x[0], BED.x[2], BED.y[1], BED.y[2]],
  [BED.x[0], BED.x[1], BED.y[0], BED.y[1]],
] as [number, number, number, number][];

/** Raised tatami floors on the second floor left: the reading room, and an L-shaped day bed in the front bedroom. */
export function tatami(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const place = (x: Span, y: Span, [low, high]: Span, colour: number) => box(patch, x, y, [FLOOR + low, FLOOR + high], colour);
  const random = (seed: number) => {
    const value = Math.sin(seed * 78.233) * 43758.5453;
    return value - Math.floor(value);
  };

  /** A mat with cloth borders along its two long sides. */
  function mat([x, X]: Span, [y, Y]: Span, i: number) {
    const [u, v]: Span[] = [[x + 0.002, X - 0.002], [y + 0.002, Y - 0.002]];
    const cloth = 0.028;
    const bed = (a: Span, b: Span, colour: number) => place(a, b, [HEIGHT - 0.03, HEIGHT], colour);
    if (X - x > Y - y) {
      bed(u, [v[0] + cloth, v[1] - cloth], RUSH[i % 3]);
      for (const from of [v[0], v[1] - cloth]) bed(u, [from, from + cloth], BORDER);
    } else {
      bed([u[0] + cloth, u[1] - cloth], v, RUSH[i % 3]);
      for (const from of [u[0], u[1] - cloth]) bed([from, from + cloth], v, BORDER);
    }
  }

  const base = (x: Span, y: Span) => place(x, y, [0, HEIGHT - 0.03], WOOD);
  const rim = (x: Span, y: Span) => place(x, y, [HEIGHT - 0.03, HEIGHT], WOOD);

  /** Lays mats given in half-mat cells over an area of `columns` by `rows` cells. */
  function lay(x: Span, y: Span, columns: number, rows: number, mats: number[][]) {
    const [w, h] = [(x[1] - x[0]) / columns, (y[1] - y[0]) / rows];
    for (const [i, [c, r, across, along]] of mats.entries()) mat([x[0] + c * w, x[0] + (c + across) * w], [y[0] + r * h, y[0] + (r + along) * h], i);
  }

  /** Drawer fronts in a side of a platform: outlines and a grip per drawer. */
  function drawers(alongX: boolean, [from, to]: Span, face: number, out: 1 | -1, count: number) {
    const mark = (u: Span, z: Span, depth: number, colour: number) => {
      const across: Span = out > 0 ? [face, face + depth] : [face - depth, face];
      place(alongX ? u : across, alongX ? across : u, z, colour);
    };
    const width = (to - from) / count;
    for (const z of [0.06, 0.38]) mark([from + 0.03, to - 0.03], [z, z + 0.004], 0.002, SEAM);
    for (let i = 0; i < count; i++) {
      const u = from + i * width;
      for (const v of [u + 0.03, u + width - 0.034]) mark([v, v + 0.004], [0.06, 0.384], 0.002, SEAM);
      mark([u + width / 2 - 0.08, u + width / 2 + 0.08], [0.32, 0.335], 0.012, SEAM);
    }
  }

  const cushion = (u: number, v: number, colour: number, size = 0.55) => {
    place([u - size / 2, u + size / 2], [v - size / 2, v + size / 2], [HEIGHT, HEIGHT + 0.05], colour);
    place([u - size / 2 + 0.05, u + size / 2 - 0.05], [v - size / 2 + 0.05, v + size / 2 - 0.05], [HEIGHT + 0.05, HEIGHT + 0.075], colour);
  };

  /** Futon with its head at the lower x, two pillows and a folded quilt. */
  function futon(x: number, [y, Y]: Span) {
    place([x, x + 1.98], [y, Y], [HEIGHT, HEIGHT + 0.12], LINEN);
    place([x + 0.62, x + 1.99], [y - 0.015, Y + 0.015], [HEIGHT + 0.12, HEIGHT + 0.18], 0x9fb0ad);
    place([x + 0.62, x + 0.86], [y - 0.02, Y + 0.02], [HEIGHT + 0.18, HEIGHT + 0.205], LINEN);
    const middle = (y + Y) / 2;
    for (const v of [middle - 0.68, middle + 0.08]) place([x + 0.08, x + 0.5], [v, v + 0.6], [HEIGHT + 0.12, HEIGHT + 0.22], 0xfaf8f2);
  }

  // Reading room: 14 mats (3.64 x 6.37 m) and a wall of books, with a 1.5 m passage left along the other wall.
  const room = ROOM;
  const mats = { x: [-4.98, -1.34] as Span, y: [6.17, 12.54] as Span };
  base(room.x, room.y);
  rim(room.x, [room.y[0], mats.y[0]]);
  rim(room.x, [mats.y[1], room.y[1]]);
  rim([room.x[0], mats.x[0]], mats.y);
  rim([mats.x[1], room.x[1]], mats.y);
  lay(mats.x, mats.y, 4, 7, FOURTEEN_MATS);
  drawers(false, [6.08, 9], -1.28, 1, 3);
  drawers(false, [10.2, 12.63], -1.28, 1, 3);
  place([-1.28, -0.98], [9, 10.2], [0, 0.225], WOOD);

  // Bookcase on the outer wall.
  const [low, high] = [HEIGHT, 2.65];
  const bays = 8;
  const width = (room.y[1] - room.y[0]) / bays;
  const levels = 6;
  const step = (high - low - 0.02) / levels;
  place([-5.28, -5.265], room.y, [low, high], SHELF);
  for (let i = 0; i <= bays; i++) {
    const v = Math.min(room.y[1] - 0.02, Math.max(room.y[0], room.y[0] + i * width - 0.01));
    place([-5.265, -4.98], [v, v + 0.02], [low, high], SHELF);
  }
  for (let k = 0; k <= levels; k++) place([-5.265, -4.98], room.y, [low + k * step, low + k * step + 0.02], SHELF);
  for (let i = 0; i < bays; i++)
    for (let k = 0; k < levels; k++) {
      const seed = i * 17 + k * 5 + 1;
      const shelf = low + k * step + 0.02;
      const from = room.y[0] + i * width + 0.03;
      const end = from + (width - 0.06) * (0.45 + 0.55 * random(seed));
      // Now and then a basket instead of books.
      if (random(seed + 0.5) > 0.86) {
        place([-5.24, -5], [from + 0.08, from + 0.62], [shelf, shelf + 0.22], 0xcdb58f);
        continue;
      }
      for (let v = from, n = 0; v < end; n++) {
        const thick = 0.025 + 0.03 * random(seed + n * 3.1);
        const tall = 0.2 + 0.1 * random(seed + n * 1.7);
        place([-5.25, -5.06 + 0.03 * random(seed + n)], [v, v + thick - 0.002], [shelf, shelf + tall], BOOKS[Math.floor(random(seed + n * 2.3) * BOOKS.length)]);
        v += thick;
      }
    }

  // Low table with floor cushions.
  place([-3.75, -2.55], [8.95, 9.75], [HEIGHT + 0.3, HEIGHT + 0.335], 0x8f6440);
  for (const u of [-3.67, -2.69]) for (const v of [9.03, 9.61]) place([u, u + 0.06], [v, v + 0.06], [HEIGHT, HEIGHT + 0.3], 0x8f6440);
  place([-3.35, -3.13], [9.2, 9.5], [HEIGHT + 0.335, HEIGHT + 0.36], BOOKS[1]);
  place([-3.34, -3.14], [9.22, 9.49], [HEIGHT + 0.36, HEIGHT + 0.38], BOOKS[4]);
  for (const [i, u] of [-3.5, -2.8].entries()) {
    cushion(u, 8.6, CUSHIONS[i]);
    cushion(u, 10.1, CUSHIONS[i + 2]);
  }
  // Lounging corners at both ends: thick mats with back cushions against the walls.
  for (const [wall, into] of [[6.08, 1], [12.63, -1]]) {
    const span = (a: number, b: number): Span => (into > 0 ? [wall + a, wall + b] : [wall - b, wall - a]);
    place([-4.6, -1.75], span(0.02, 0.95), [HEIGHT, HEIGHT + 0.08], into > 0 ? 0xd9d3c4 : 0xc7cfc8);
    for (let i = 0; i < 4; i++) {
      const u = -4.5 + i * 0.68;
      place([u, u + 0.6], span(0.03, 0.2), [HEIGHT + 0.08, HEIGHT + 0.55], CUSHIONS[(i + (into > 0 ? 0 : 2)) % 4]);
      if (i % 2) place([u + 0.08, u + 0.48], span(0.2, 0.33), [HEIGHT + 0.08, HEIGHT + 0.42], CUSHIONS[(i + 1) % 4]);
    }
  }
  // Floor lamps for reading.
  for (const v of [7.25, 11.45]) {
    place([-4.86, -4.62], [v - 0.12, v + 0.12], [HEIGHT, HEIGHT + 0.02], SEAM);
    place([-4.75, -4.73], [v - 0.01, v + 0.01], [HEIGHT, HEIGHT + 1.15], SEAM);
    place([-4.88, -4.6], [v - 0.14, v + 0.14], [HEIGHT + 1.12, HEIGHT + 1.42], 0xfbf1d8);
  }

  // Front bedroom: an L along the washroom wall and the whole outer wall, up to the front wall below the old air
  // conditioner opening. The floor stays free in front of the balcony door and on the way to it from the washroom.
  const [left, edge, end] = BED.x;
  const [front, open, rear] = BED.y;
  base([left, end], [open, rear]);
  base([left, edge], [front, open]);
  rim([edge - TRIM, end], [open, open + TRIM]);
  rim([end - TRIM, end], [open + TRIM, rear]);
  rim([edge - TRIM, edge], [front, open]);
  lay([left, end - TRIM], [open + TRIM, rear], 5, 2, FIVE_MATS);
  lay([left, edge - TRIM], [front, open + TRIM], 2, 2, [[0, 0, 2, 1], [0, 1, 2, 1]]);
  drawers(true, [edge, end], open, -1, 3);
  drawers(false, [front, open], edge, 1, 2);
  futon(-5.2, [open + 0.2, rear - 0.16]);
  for (const [i, u] of [-2.95, -2.35, -1.75].entries()) place([u, u + 0.55], [rear - 0.18, rear - 0.02], [HEIGHT, HEIGHT + 0.45], CUSHIONS[(i * 2) % 4 + (i > 1 ? 1 : 0)]);
  // Seat below the air conditioner opening, looking out through the balcony door.
  cushion(-4.7, 1.75, CUSHIONS[3], 0.6);
  place([left + 0.02, left + 0.18], [1.47, 2.03], [HEIGHT, HEIGHT + 0.45], CUSHIONS[1]);

  return patch;
}
