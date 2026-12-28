import type { Patch } from './planting.ts';
import { tools } from './suite.ts';

type Span = readonly [number, number];

const FLOOR = 3.36;
const WHITE = 0xf3f0ea;
const OAK = 0xcfae82;
const WALNUT = 0x8a6142;
const DARK = 0x3f4244;
const METAL = 0x9a9d9e;
const MIRROR = 0xb7c8cc;
const LINEN = 0xf4efe6;
const PAPER = [0x8c4a3f, 0x3f5a6b, 0xd8cdb6, 0x5d6f55, 0xc49a4f, 0x2f3a42, 0xa7b0ad, 0x74505f, 0xe6e0d2];

const random = (seed: number) => {
  const value = Math.sin(seed * 78.233) * 43758.5453;
  return value - Math.floor(value);
};
const order = (a: number, b: number): Span => [Math.min(a, b), Math.max(a, b)];

/** Ceiling lights of the same rooms, apart because plan views leave out the ceiling. */
export function ceilingLights(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { oval } = tools(patch, FLOOR);
  for (const [u, v] of [[-1.5, 15.2], [2.9, 14.5], [3, 2.5], [3.2, 10.6]]) oval([u, v], [0.24, 0.24], [3.19, 3.27], 0xfffaf0);
  return patch;
}

/** Furniture of the second floor study (front right) and the two teenagers' rooms at the back. */
export function rooms(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, FLOOR);

  /**
   * Open bookcase against a wall. `alongX` is its direction, `wall` the coordinate of the wall and `depth`
   * its depth, negative towards lower coordinates.
   */
  function bookcase(alongX: boolean, [from, to]: Span, wall: number, depth: number, [low, high]: Span, bays: number, levels: number, wood: number, fill = 0.95) {
    const put = (u: Span, v: Span, z: Span, colour: number) => {
      const across = order(wall + depth * v[0], wall + depth * v[1]);
      place(alongX ? u : across, alongX ? across : u, z, colour);
    };
    const width = (to - from) / bays;
    const step = (high - low - 0.02) / levels;
    put([from, to], [0, 0.04], [low, high], wood);
    for (let i = 0; i <= bays; i++) {
      const u = Math.min(to - 0.02, from + i * width);
      put([u, u + 0.02], [0.04, 1], [low, high], wood);
    }
    for (let k = 0; k <= levels; k++) put([from, to], [0.04, 1], [low + k * step, low + k * step + 0.02], wood);
    for (let i = 0; i < bays; i++)
      for (let k = 0; k < levels; k++) {
        const seed = i * 13 + k * 7 + from * 3 + wall;
        const shelf = low + k * step + 0.02;
        const start = from + i * width + 0.03;
        const end = start + (width - 0.05) * Math.min(1, fill * (0.4 + 0.7 * random(seed)));
        // Now and then a box instead of books.
        if (random(seed + 0.5) > 0.8) {
          put([start + 0.04, start + width - 0.12], [0.15, 0.85], [shelf, shelf + Math.min(0.22, step - 0.08)], 0xd9c7a8);
          continue;
        }
        for (let u = start, n = 0; u < end; n++) {
          const thick = 0.02 + 0.03 * random(seed + n * 3.1);
          put([u, u + thick - 0.002], [0.12, 0.72 + 0.1 * random(seed + n)], [shelf, shelf + Math.min(step - 0.05, 0.19 + 0.1 * random(seed + n * 1.7))], PAPER[Math.floor(random(seed + n * 2.3) * PAPER.length)]);
          u += thick;
        }
      }
  }

  /** Office chair on a five-star base around (u, v), with its back on the side `away` in y. */
  function deskChair(u: number, v: number, away: 1 | -1, colour: number) {
    place([u - 0.28, u + 0.28], [v - 0.025, v + 0.025], [0.05, 0.08], METAL);
    place([u - 0.025, u + 0.025], [v - 0.28, v + 0.28], [0.05, 0.08], METAL);
    for (const [a, b] of [[-0.26, 0], [0.26, 0], [0, -0.26], [0, 0.26]]) oval([u + a, v + b], [0.03, 0.03], [0, 0.05], DARK);
    oval([u, v], [0.03, 0.03], [0.08, 0.42], METAL);
    place([u - 0.24, u + 0.24], [v - 0.23, v + 0.23], [0.42, 0.49], colour);
    place([u - 0.02, u + 0.02], order(v + away * 0.2, v + away * 0.24), [0.4, 0.62], METAL);
    place([u - 0.22, u + 0.22], order(v + away * 0.21, v + away * 0.26), [0.58, 1], colour);
  }

  /** Curtains at both sides of a window in the back wall, on a rod. */
  function curtains([from, to]: Span, wall: number, colour: number) {
    place([from - 0.45, to + 0.45], [wall - 0.1, wall - 0.08], [2.66, 2.68], METAL);
    for (const start of [from - 0.42, to + 0.02])
      for (let i = 0; i < 8; i++) place([start + i * 0.05, start + i * 0.05 + 0.05], [wall - (i % 2 ? 0.13 : 0.11), wall - 0.06], [0.03, 2.66], colour);
  }

  /** Dressing table against a side wall, `out` pointing into the room, with a mirror and a round stool. */
  function vanity(wall: number, out: 1 | -1, [y, Y]: Span, wood: number, seat: number) {
    const x = (from: number, to: number) => order(wall + out * from, wall + out * to);
    const middle = (y + Y) / 2;
    place(x(0, 0.42), [y, Y], [0.6, 0.75], wood);
    for (const v of [y, Y - 0.04]) for (const u of [0.01, 0.37]) place(x(u, u + 0.04), [v, v + 0.04], [0, 0.6], wood);
    place(x(0.42, 0.422), [middle - 0.002, middle + 0.002], [0.61, 0.74], DARK);
    for (const v of [middle - 0.25, middle + 0.25]) place(x(0.42, 0.435), [v - 0.04, v + 0.04], [0.67, 0.685], METAL);
    place(x(0, 0.02), [middle - 0.32, middle + 0.32], [0.88, 1.62], wood);
    place(x(0.02, 0.025), [middle - 0.29, middle + 0.29], [0.91, 1.59], MIRROR);
    for (const [i, v] of [y + 0.1, y + 0.18, Y - 0.14].entries()) oval([wall + out * 0.14, v], [0.028, 0.028], [0.75, 0.84 + 0.04 * i], [seat, WHITE, METAL][i]);
    oval([wall + out * 0.66, middle], [0.18, 0.18], [0.36, 0.45], seat);
    oval([wall + out * 0.66, middle], [0.1, 0.1], [0, 0.36], wood);
  }

  /** Desk below a window in the back wall, with drawers, a laptop, a lamp and a chair. */
  function homework([x, X]: Span, wall: number, wood: number, seat: number) {
    const y: Span = [wall - 0.62, wall - 0.02];
    place([x, X], y, [0.72, 0.75], wood);
    place([x, x + 0.03], y, [0, 0.72], wood);
    place([X - 0.42, X], y, [0.06, 0.72], WHITE);
    for (const z of [0.28, 0.5]) place([X - 0.42, X], [y[0] - 0.002, y[0]], [z, z + 0.004], DARK);
    for (const z of [0.2, 0.42, 0.64]) place([X - 0.26, X - 0.16], [y[0] - 0.015, y[0]], [z, z + 0.012], METAL);
    const u = (x + X - 0.4) / 2;
    place([u - 0.16, u + 0.16], [wall - 0.44, wall - 0.22], [0.75, 0.765], 0xc7cacb);
    place([u - 0.16, u + 0.16], [wall - 0.22, wall - 0.21], [0.765, 0.97], 0xc7cacb);
    place([u - 0.15, u + 0.15], [wall - 0.223, wall - 0.22], [0.78, 0.96], 0x2d3338);
    oval([X - 0.18, wall - 0.2], [0.08, 0.08], [0.75, 0.77], WHITE);
    place([X - 0.19, X - 0.17], [wall - 0.21, wall - 0.19], [0.77, 1.12], WHITE);
    place([X - 0.34, X - 0.16], [wall - 0.26, wall - 0.14], [1.1, 1.16], WHITE);
    place([x + 0.1, x + 0.31], [wall - 0.34, wall - 0.06], [0.75, 0.775], PAPER[7]);
    place([x + 0.12, x + 0.3], [wall - 0.32, wall - 0.08], [0.775, 0.8], PAPER[2]);
    oval([x + 0.46, wall - 0.12], [0.04, 0.04], [0.75, 0.85], seat);
    deskChair(u, wall - 0.78, -1, seat);
  }

  /** Wardrobe with sliding doors, its front on the side `out` of the wall. */
  function wardrobe(alongX: boolean, [from, to]: Span, wall: number, out: 1 | -1, colour: number) {
    const put = (u: Span, v: Span, z: Span, tint: number) => {
      const across = order(wall + out * v[0], wall + out * v[1]);
      place(alongX ? u : across, alongX ? across : u, z, tint);
    };
    put([from, to], [0, 0.57], [0, 2.3], colour);
    const width = (to - from) / 3;
    for (let i = 0; i < 3; i++) {
      put([from + i * width + 0.002, from + (i + 1) * width - 0.002], [0.57, 0.59], [0.06, 2.29], colour);
      put([from + (i + 1) * width - 0.07, from + (i + 1) * width - 0.055], [0.59, 0.61], [0.9, 1.25], METAL);
    }
  }

  /** Framed pictures on a wall across the x axis. */
  const picture = (wall: number, out: 1 | -1, v: number, z: number, [w, h]: Span, colour: number) => {
    place(order(wall, wall + out * 0.02), [v - w / 2, v + w / 2], [z, z + h], WHITE);
    place(order(wall + out * 0.02, wall + out * 0.023), [v - w / 2 + 0.03, v + w / 2 - 0.03], [z + 0.03, z + h - 0.03], colour);
  };
  const beanBag = (u: number, v: number, colour: number) => {
    for (const [r, low, high] of [[0.36, 0, 0.1], [0.41, 0.1, 0.24], [0.37, 0.24, 0.36], [0.28, 0.36, 0.46]]) oval([u, v], [r, r], [low, high], colour);
  };

  // Teenager's room at the back left (3.5 x 5.15 m), in dusty pink and white: the bed in the corner by the window.
  {
    const [left, right, front, back] = [-3.23, 0.265, 12.75, 17.9];
    const PINK = 0xd9a5a0;
    place([left, left + 0.006], [front + 0.62, back], [0.02, 1.25], 0xe7c9c3);
    curtains([-2.35, -0.55], back, 0xf1dfd9);
    // Single bed, 120 x 200 cm, with drawers below.
    place([left + 0.02, left + 1.27], [15.78, 17.72], [0, 0.32], WHITE);
    place([left + 0.02, left + 1.27], [17.72, 17.77], [0, 0.95], PINK);
    place([left + 0.04, left + 1.25], [15.8, 17.72], [0.32, 0.5], LINEN);
    place([left + 0.03, left + 1.27], [15.79, 17.1], [0.5, 0.57], 0xe3b9b3);
    place([left + 0.03, left + 1.27], [16.92, 17.12], [0.57, 0.595], LINEN);
    place([left + 0.03, left + 1.27], [15.9, 16.35], [0.57, 0.59], 0x9fae9f);
    place([left + 0.3, left + 1], [17.25, 17.66], [0.5, 0.63], LINEN);
    place([left + 0.45, left + 0.8], [17.12, 17.24], [0.56, 0.86], PINK);
    for (const v of [15.79, 16.76]) {
      place([left + 1.27, left + 1.272], [v + 0.02, v + 0.94], [0.04, 0.044], DARK);
      place([left + 1.27, left + 1.285], [v + 0.4, v + 0.56], [0.2, 0.215], METAL);
    }
    // Bedside table with a lamp.
    place([-1.93, -1.55], [17.36, 17.76], [0.12, 0.5], OAK);
    oval([-1.74, 17.56], [0.06, 0.06], [0.5, 0.66], WHITE);
    oval([-1.74, 17.56], [0.12, 0.12], [0.66, 0.86], 0xfbf1d8);
    homework([-1.45, 0.15], back, OAK, PINK);
    wardrobe(true, [left + 0.01, left + 1.81], front, 1, WHITE);
    vanity(right, -1, [14.05, 15.05], WHITE, PINK);
    bookcase(false, [15.35, 16.75], right, -0.3, [0, 1.15], 2, 3, WHITE, 0.8);
    oval([right - 0.15, 15.6], [0.07, 0.07], [1.15, 1.27], 0xc98d6b);
    for (const [a, b, r] of [[0, 0, 0.13], [0.03, 0.05, 0.1]]) oval([right - 0.15 - a, 15.6 + b], [r, r], [1.27 + b * 2, 1.45 + b * 2], 0x6f8a62);
    oval([-1.55, 15.1], [0.85, 0.85], [0, 0.012], 0xf0e4dc);
    oval([-1.55, 15.1], [0.72, 0.72], [0.012, 0.016], 0xe6cfc7);
    beanBag(-2.7, 14.6, 0xb9c4b4);
    for (const [v, z, w, h, colour] of [[16.2, 1.45, 0.4, 0.55, 0xc4b7d0], [16.7, 1.5, 0.32, 0.42, 0xe2c08f], [17.12, 1.42, 0.36, 0.5, 0x9db4b8]]) picture(left, 1, v, z, [w, h], colour);
  }

  // Teenager's room at the back right (4.87 x 3.3 m), in lavender and oak: the bed lengthwise along the front wall.
  {
    const [left, right, front, back] = [0.415, 5.28, 12.81, 16.1];
    const LAVENDER = 0xa99bc4;
    place([right - 0.006, right], [front, back], [0.02, 1.25], 0xd3cbe0);
    curtains([1.95, 3.95], back, 0xe6e0ee);
    place([3.24, 5.2], [front + 0.03, front + 1.28], [0, 0.32], OAK);
    place([5.2, 5.25], [front + 0.03, front + 1.28], [0, 0.95], OAK);
    place([3.26, 5.2], [front + 0.05, front + 1.26], [0.32, 0.5], LINEN);
    place([3.25, 4.6], [front + 0.04, front + 1.28], [0.5, 0.57], 0xc3b9d6);
    place([4.4, 4.62], [front + 0.04, front + 1.28], [0.57, 0.595], LINEN);
    place([3.35, 3.8], [front + 0.04, front + 1.28], [0.57, 0.59], 0xd8c79a);
    place([4.73, 5.14], [front + 0.3, front + 1], [0.5, 0.63], LINEN);
    for (const [i, u] of [3.45, 3.95].entries()) place([u, u + 0.42], [front + 0.04, front + 0.18], [0.57, 0.95], [LAVENDER, 0xe8dcc0][i]);
    place([4.86, 5.26], [14.14, 14.52], [0.12, 0.5], OAK);
    oval([5.06, 14.33], [0.06, 0.06], [0.5, 0.66], WHITE);
    oval([5.06, 14.33], [0.12, 0.12], [0.66, 0.86], 0xfbf1d8);
    homework([2.15, 3.75], back, OAK, LAVENDER);
    wardrobe(false, [14.18, 15.98], left, 1, WHITE);
    vanity(right, -1, [14.95, 15.85], OAK, LAVENDER);
    bookcase(true, [1.72, 3.02], front, 0.3, [0, 1.5], 2, 4, OAK, 0.8);
    place([2.05, 4.05], [14.3, 15.05], [0, 0.012], 0xe4deea);
    place([2.12, 3.98], [14.37, 14.98], [0.012, 0.015], 0xcfc6dd);
    for (const [u, z, w, h, colour] of [[3.55, 1.5, 0.36, 0.5, 0xd9a5a0], [4.05, 1.45, 0.45, 0.6, 0x9db4b8], [4.55, 1.52, 0.32, 0.42, 0xe2c08f]] as const) {
      place([u - w / 2, u + w / 2], [front, front + 0.02], [z, z + h], WHITE);
      place([u - w / 2 + 0.03, u + w / 2 - 0.03], [front + 0.02, front + 0.023], [z + 0.03, z + h - 0.03], colour);
    }
  }

  // Sheet music in the music corner, on the wall to the stairs.
  bookcase(true, [2.1, 4.1], 8.62, 0.32, [0, 0.95], 3, 2, WALNUT);

  // Study at the front right (4.87 x 3.23 m): a wall of books, the desk in front of it facing the balcony.
  {
    const [left, right, back] = [0.415, 5.28, 4.39];
    bookcase(true, [1.72, right], back, -0.34, [0, 2.6], 5, 7, WALNUT);
    // Rug, and a desk of 180 x 80 cm.
    place([2.1, 4.75], [1.95, 3.75], [0, 0.01], 0xcfc9bb);
    place([2.17, 4.68], [2.02, 3.68], [0.01, 0.013], 0x8d9a98);
    const desk = { x: [2.55, 4.35] as Span, y: [2.15, 2.95] as Span };
    place(desk.x, desk.y, [0.71, 0.75], WALNUT);
    for (const x of [desk.x[0] + 0.05, desk.x[1] - 0.09]) {
      for (const y of [desk.y[0] + 0.06, desk.y[1] - 0.1]) place([x, x + 0.04], [y, y + 0.04], [0.013, 0.71], DARK);
      place([x, x + 0.04], [desk.y[0] + 0.06, desk.y[1] - 0.06], [0.67, 0.71], DARK);
    }
    place([desk.x[0] + 0.14, desk.x[1] - 0.14], [desk.y[0] + 0.07, desk.y[0] + 0.09], [0.35, 0.7], WALNUT);
    // Wide monitor, keyboard, mouse, lamp and papers. The chair stands on the side of the books.
    place([3.33, 3.57], [2.24, 2.42], [0.75, 0.76], DARK);
    place([3.43, 3.47], [2.3, 2.33], [0.76, 0.95], DARK);
    place([3.05, 3.85], [2.32, 2.35], [0.86, 1.24], 0x24282b);
    place([3.06, 3.84], [2.35, 2.352], [0.87, 1.23], 0x39464e);
    place([3.24, 3.66], [2.6, 2.73], [0.75, 0.765], 0xd9dbdb);
    place([3.74, 3.8], [2.62, 2.72], [0.75, 0.775], 0xd9dbdb);
    oval([2.75, 2.35], [0.08, 0.08], [0.75, 0.77], DARK);
    place([2.74, 2.76], [2.34, 2.36], [0.77, 1.18], DARK);
    place([2.7, 2.98], [2.31, 2.39], [1.16, 1.2], DARK);
    place([3.98, 4.2], [2.45, 2.76], [0.75, 0.78], PAPER[4]);
    place([3.99, 4.2], [2.46, 2.75], [0.78, 0.8], LINEN);
    deskChair(3.45, 3.3, 1, 0x4a4f50);
    // Low cabinet with a printer on the wall between the houses.
    place([left, left + 0.4], [1.55, 3.35], [0.08, 0.72], WALNUT);
    for (const y of [2.15, 2.75]) place([left + 0.4, left + 0.402], [y - 0.002, y + 0.002], [0.09, 0.71], DARK);
    for (const y of [2.05, 2.25, 2.85]) place([left + 0.4, left + 0.415], [y - 0.006, y + 0.006], [0.45, 0.6], METAL);
    place([left + 0.03, left + 0.38], [1.7, 2.12], [0.72, 0.9], 0xe4e5e4);
    place([left + 0.38, left + 0.46], [1.76, 2.06], [0.77, 0.78], WHITE);
    oval([left + 0.2, 3.1], [0.09, 0.09], [0.72, 0.88], 0xc98d6b);
    for (const [a, b, r, z] of [[0, 0, 0.15, 0.88], [0.04, 0.05, 0.13, 1.02], [-0.03, -0.03, 0.1, 1.15]]) oval([left + 0.2 + a, 3.1 + b], [r, r], [z, z + 0.16], 0x64805a);
    picture(left, 1, 2.45, 1.25, [0.9, 0.6], 0x7f9aa0);
    // Reading corner beside the balcony door: armchair, footstool and lamp.
    const TEAL = 0x5f7a80;
    place([4.42, 5.22], [1.3, 2.02], [0.1, 0.42], TEAL);
    place([5.02, 5.22], [1.3, 2.02], [0.42, 0.92], TEAL);
    for (const y of [1.3, 1.9]) place([4.42, 5.02], [y, y + 0.12], [0.42, 0.6], TEAL);
    place([4.45, 5.02], [1.43, 1.89], [0.42, 0.5], 0x708b90);
    place([4.88, 5.01], [1.48, 1.84], [0.5, 0.82], 0xd8b574);
    for (const x of [4.45, 5.15]) for (const y of [1.33, 1.95]) place([x, x + 0.04], [y, y + 0.04], [0, 0.1], WALNUT);
    oval([5.08, 2.24], [0.13, 0.13], [0, 0.02], DARK);
    place([5.07, 5.09], [2.23, 2.25], [0.02, 1.45], DARK);
    oval([5.08, 2.24], [0.17, 0.17], [1.42, 1.68], 0xfbf1d8);
  }
  return patch;
}
