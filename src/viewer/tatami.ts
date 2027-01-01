import { furnished } from './survey.ts';
import { kitAt } from './furnish.ts';
import { box, PARTY_WALL, READING_WINDOW, SUITE_WALL } from './interior.ts';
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
const PAPER = 0xfbf1d8;
const CLAY = 0xa9826a;
const LEAF = 0x6f8a62;
const CUSHIONS = [0x5f7a80, 0xd9cdb8, 0xb5735a, 0x7d8b69];
const BOOKS = [0x8c4a3f, 0x3f5a6b, 0xd8cdb6, 0x5d6f55, 0xc49a4f, 0x2f3a42, 0xa7b0ad, 0x74505f, 0xe6e0d2];

/** Mats as [column, row, columns, rows] in half-mat cells, without any point where four corners meet. */
const FOUR_MATS = [[0, 0, 1, 2], [1, 0, 2, 1], [1, 1, 2, 1], [3, 0, 1, 2]];
const THREE_MATS = [[0, 0, 2, 1], [0, 1, 2, 1], [0, 2, 2, 1]];
const TEN_MATS = [[0, 2, 2, 1], [2, 2, 2, 1]].concat([0, 3].flatMap((row) => FOUR_MATS.map(([c, r, w, h]) => [c, r + row, w, h])));

/** Platform of the reading room. The wooden floor in front of it, from `FRONT_WALL`, is for music, see music.ts. */
const ROOM = { x: [-5.28, -1.28] as Span, y: [7.93, 12.63] as Span };
const FRONT_WALL = 6.08;
/** Day bed: its foot, 2 m of mats from the outer wall, then inner edge and outer wall in x; front wall, inner edge and rear wall in y. */
export const BED = { x: [5.28 - 2 - TRIM, 3.95, 5.28], y: [1.16, 1.16 + 0.675, SUITE_WALL - 0.12] };
/** The platforms as [x, X, y, Y], for walking onto them. */
export const PLATFORMS = ([
  [...ROOM.x, ...ROOM.y],
  [BED.x[0], BED.x[2], BED.y[1], BED.y[2]],
  [BED.x[1], BED.x[2], BED.y[0], BED.y[1]],
] as [number, number, number, number][]).map(([x, X, y, Y]): [number, number, number, number] => {
  const [from, to] = [furnished([x, y, FLOOR]), furnished([X, Y, FLOOR])];
  return [from[0], to[0], from[1], to[1]];
});

/** Raised tatami floors on the second floor: the reading room on the left, and an L-shaped day bed in the front right bedroom. */
export function tatami(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { turned } = kitAt(patch, FLOOR);
  const place = (x: Span, y: Span, [low, high]: Span, colour: number) => box(patch, x, y, [FLOOR + low, FLOOR + high], colour);
  const random = (seed: number) => {
    const value = Math.sin(seed * 78.233) * 43758.5453;
    return value - Math.floor(value);
  };

  /** A mat with cloth borders along its two long sides, or a plain one without. */
  function mat([x, X]: Span, [y, Y]: Span, i: number, plain: boolean) {
    const [u, v]: Span[] = [[x + 0.002, X - 0.002], [y + 0.002, Y - 0.002]];
    const cloth = 0.028;
    const bed = (a: Span, b: Span, colour: number) => place(a, b, [HEIGHT - 0.03, HEIGHT], colour);
    if (plain) bed(u, v, RUSH[i % 3]);
    else if (X - x > Y - y) {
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
  function lay(x: Span, y: Span, columns: number, rows: number, mats: number[][], plain = false) {
    const [w, h] = [(x[1] - x[0]) / columns, (y[1] - y[0]) / rows];
    for (const [i, [c, r, across, along]] of mats.entries()) mat([x[0] + c * w, x[0] + (c + across) * w], [y[0] + r * h, y[0] + (r + along) * h], i, plain);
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

  // Reading room: 10 mats (3.64 x 4.55 m) and a wall of books, with a 1.5 m passage left along the other wall.
  const room = ROOM;
  const mats = { x: [-4.98, -1.34] as Span, y: [7.99, 12.54] as Span };
  base(room.x, room.y);
  rim(room.x, [room.y[0], mats.y[0]]);
  rim(room.x, [mats.y[1], room.y[1]]);
  rim([room.x[0], mats.x[0]], mats.y);
  rim([mats.x[1], room.x[1]], mats.y);
  lay(mats.x, mats.y, 4, 5, TEN_MATS);
  drawers(false, [room.y[0], 9.7], -1.28, 1, 2);
  drawers(false, [10.9, room.y[1]], -1.28, 1, 2);
  drawers(true, [-4.98, -1.28], room.y[0], -1, 4);
  place([-1.28, -0.98], [9.7, 10.9], [0, 0.225], WOOD);

  // Bookcase on the outer wall: above the platform, and with cupboards at its foot beside the piano.
  const [low, high] = [HEIGHT, 2.65];
  const levels = 6;
  const step = (high - low - 0.02) / levels;
  const music = 2;
  const edges = [FRONT_WALL, (FRONT_WALL + room.y[0]) / 2, ...Array.from({ length: 7 }, (_, i) => room.y[0] + ((room.y[1] - room.y[0]) * i) / 6)];
  const bays = edges.length - 1;
  // The two highest boards stop at the window, which takes the width of two bays.
  const [gap, shut] = [4, 6];
  const sill = 4;
  const beside: Span[] = [[FRONT_WALL, edges[gap]], [edges[shut], room.y[1]]];
  place([-5.28, -5.265], [FRONT_WALL, room.y[1]], [low, low + sill * step], SHELF);
  for (const y of beside) place([-5.28, -5.265], y, [low + sill * step, high], SHELF);
  for (const [i, edge] of edges.entries()) {
    const v = Math.min(room.y[1] - 0.02, Math.max(FRONT_WALL, edge - 0.01));
    place([-5.265, -4.98], [v, v + 0.02], [low, i > gap && i < shut ? low + sill * step : high], SHELF);
    if (i >= music) continue;
    place([-5.28, -5], [edge, edges[i + 1]], [0, low], SHELF);
    const middle = (edge + edges[i + 1]) / 2;
    for (const [from, to, grip] of [[edge, middle, middle - 0.05], [middle, edges[i + 1], middle + 0.035]]) {
      place([-5, -4.982], [from + 0.003, to - 0.003], [0.05, low - 0.004], WOOD);
      place([-4.982, -4.97], [grip, grip + 0.015], [0.24, 0.36], SEAM);
    }
  }
  for (let k = 0; k <= levels; k++)
    for (const y of k === levels - 1 ? beside : [[FRONT_WALL, room.y[1]] as Span]) place([-5.265, -4.98], y, [low + k * step, low + k * step + 0.02], SHELF);
  /** Bays that keep room for a small lamp, as [bay, board]. */
  const lamps = [[0, 4], [1, 2], [2, 4], [3, 1], [5, 3], [6, 1], [7, 4]];
  for (let i = 0; i < bays; i++)
    for (let k = 0; k < levels; k++) {
      if (i >= gap && i < shut && k >= sill) continue;
      const seed = i * 17 + k * 5 + 1;
      const shelf = low + k * step + 0.02;
      const from = edges[i] + 0.03;
      const width = edges[i + 1] - edges[i] - 0.06;
      const lamp = lamps.findIndex(([bay, board]) => bay === i && board === k);
      const end = from + width * (lamp < 0 ? 0.45 + 0.55 * random(seed) : 0.55);
      if (lamp >= 0) {
        const v = from + width * 0.84;
        if (lamp % 2) {
          // Paper lantern between two wooden rings.
          for (const z of [shelf, shelf + 0.2]) turned(-5.11, v, [[0, z], [0.062, z], [0.062, z + 0.015], [0, z + 0.015]], SEAM, 20);
          turned(-5.11, v, [[0.055, shelf + 0.015], [0.055, shelf + 0.2]], PAPER, 20);
        } else {
          // Glass globe on a clay foot.
          turned(-5.11, v, [[0, shelf], [0.045, shelf], [0.03, shelf + 0.05], [0, shelf + 0.05]], CLAY, 20);
          turned(-5.11, v, Array.from({ length: 9 }, (_, n): [number, number] => [0.07 * Math.sin((n / 8) * Math.PI), shelf + 0.115 - 0.07 * Math.cos((n / 8) * Math.PI)]), PAPER, 20);
        }
      }
      // Now and then a basket instead of books.
      if (lamp < 0 && random(seed + 0.5) > 0.86) {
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
  place([-3.75, -2.55], [9.45, 10.25], [HEIGHT + 0.3, HEIGHT + 0.335], 0x8f6440);
  for (const u of [-3.67, -2.69]) for (const v of [9.53, 10.11]) place([u, u + 0.06], [v, v + 0.06], [HEIGHT, HEIGHT + 0.3], 0x8f6440);
  place([-3.35, -3.13], [9.7, 10], [HEIGHT + 0.335, HEIGHT + 0.36], BOOKS[1]);
  place([-3.34, -3.14], [9.72, 9.99], [HEIGHT + 0.36, HEIGHT + 0.38], BOOKS[4]);
  for (const [i, u] of [-3.5, -2.8].entries()) {
    cushion(u, 9.1, CUSHIONS[i]);
    cushion(u, 10.6, CUSHIONS[i + 2]);
  }
  // Lounging corner at the back: a thick mat with back cushions against the wall. The front edge is a bench for listeners.
  const wall = room.y[1];
  const span = (a: number, b: number): Span => [wall - b, wall - a];
  place([-4.6, -1.75], span(0.02, 0.95), [HEIGHT, HEIGHT + 0.08], 0xc7cfc8);
  for (let i = 0; i < 4; i++) {
    const u = -4.5 + i * 0.68;
    place([u, u + 0.6], span(0.03, 0.2), [HEIGHT + 0.08, HEIGHT + 0.55], CUSHIONS[(i + 2) % 4]);
    if (i % 2) place([u + 0.08, u + 0.48], span(0.2, 0.33), [HEIGHT + 0.08, HEIGHT + 0.42], CUSHIONS[(i + 1) % 4]);
  }
  // A pot plant and two lying books on the board below the window.
  const board = low + sill * step + 0.02;
  turned(-5.12, READING_WINDOW.at[0] + 0.1, [[0.045, board], [0.06, board + 0.1], [0.05, board + 0.1], [0, board + 0.09]], CLAY, 20);
  for (const [du, dv, r] of [[0, 0, 0.075], [0.02, 0.05, 0.055], [0.01, -0.05, 0.06]]) turned(-5.12 + du, READING_WINDOW.at[0] + 0.1 + dv, [[0, board + 0.09], [r, board + 0.14], [r * 0.8, board + 0.2], [0, board + 0.23]], LEAF, 10);
  for (const i of [0, 1]) place([-5.22, -5.04], [10.6 + 0.02 * i, 10.88 - 0.03 * i], [board + 0.03 * i, board + 0.03 * i + 0.028], BOOKS[4 - i]);

  // Paper wall lamps: two to read by over the lounging corner, and one at each end of the arch.
  const paper = (x: Span, y: Span, mount: [Span, Span], z: number) => {
    place(...mount, [z - 0.21, z + 0.21], SEAM);
    place(x, y, [z - 0.17, z + 0.17], PAPER);
  };
  for (const u of [-4.05, -2.25]) paper([u - 0.09, u + 0.09], span(0.02, 0.12), [[u - 0.06, u + 0.06], span(0, 0.02)], 1.7);
  const side = PARTY_WALL[0];
  for (const v of [6.75, 12.15]) paper([side - 0.12, side - 0.02], [v - 0.09, v + 0.09], [[side - 0.02, side], [v - 0.06, v + 0.06]], 1.95);

  // Main bedroom, furnished in master.ts: an L with the head of the bed on the washroom wall and a seat by the window, up to the front wall below the old air
  // conditioner opening. The floor stays free one drawer deep in front of the balcony door and on the way to it from the washroom, and the wardrobe stands beside the bed.
  const [end, edge, outer] = BED.x;
  const [front, open, rear] = BED.y;
  base([end, outer], [open, rear]);
  base([edge, outer], [front, open]);
  rim([end, edge + TRIM], [open, open + TRIM]);
  rim([end, end + TRIM], [open + TRIM, rear]);
  rim([edge, edge + TRIM], [front, open]);
  lay([end + TRIM, outer], [open + TRIM, rear], 2, 3, THREE_MATS, true);
  lay([edge + TRIM, outer], [front, open + TRIM], 2, 1, [[0, 0, 2, 1]], true);
  drawers(true, [end, edge], open, -1, 1);
  // The wardrobe stands before the last part.
  drawers(false, [open, rear - 0.62], end, -1, 3);
  drawers(false, [front, open], edge, -1, 1);
  return patch;
}
