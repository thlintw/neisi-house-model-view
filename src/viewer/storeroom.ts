import { FLOOR, kit, random, standing } from './furnish.ts';
import type { Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import { at, type Span } from './shapes.ts';
import { tools } from './suite.ts';

const OAK = 0xcfab7c;
const OAK_DARK = 0x9c754b;
const WHITE = 0xf1efea;
const FRAME = 0x45494b;
const CHARCOAL = 0x2f3133;
const STEEL = 0xa9adae;
const WICKER = 0xc49e6c;
const CARD = 0xb98f61;
const TEAL = 0x5f7f86;
const CLAY = 0xb97a5e;
const CREAM = 0xf0e9dc;
const CLOTH = [0xb7c4c2, 0xd9cbb4, 0x8a9d84, 0xe9e3d8, 0x9db0b8];
const p = (x: number, y: number, z: number): Vec3 => [x, y, FLOOR + z];

/** Heights of the boards of the open shelves. */
const LEVELS = [0.1, 0.62, 1.08, 1.52, 1.96];

/**
 * Open storage at the back of the first floor left (x -3.23 to 0.265, y 12.75 to 17.9), without doors on the
 * shelves or to the kitchen. The parents reach their bedroom through it, so the front part stays free.
 */
export function storeroom(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, FLOOR);
  const { bar, rod, cushion, turned } = kit(patch);
  const [west, east, north] = [-3.23, 0.265, 17.9];

  /**
   * Shelves along one wall. Returns a way to place things in them: u runs along the wall from the start of the
   * shelves, v from the wall into the room.
   */
  function shelves(alongX: boolean, [from, to]: Span, wall: number, out: 1 | -1, depth: number, bays: number) {
    const put = (u: Span, v: Span, z: Span, colour: number) => {
      const across: Span = out > 0 ? [wall + v[0], wall + v[1]] : [wall - v[1], wall - v[0]];
      const along: Span = [from + u[0], from + u[1]];
      place(alongX ? along : across, alongX ? across : along, z, colour);
    };
    const spot = (u: number, v: number): [number, number] => (alongX ? [from + u, wall + out * v] : [wall + out * v, from + u]);
    const long = to - from;
    const bay = long / bays;
    for (let i = 0; i <= bays; i++) {
      const u = Math.min(long - 0.03, i * bay);
      for (const v of [0.01, depth - 0.03]) put([u, u + 0.03], [v, v + 0.03], [0, 2.2], FRAME);
      for (const z of [0.3, 1.3, 2.17]) put([u + 0.005, u + 0.025], [0.04, depth - 0.03], [z, z + 0.02], FRAME);
    }
    for (const z of LEVELS) {
      put([0, long], [0.005, depth], [z - 0.025, z], OAK);
      put([0, long], [depth, depth + 0.004], [z - 0.028, z + 0.002], OAK_DARK);
    }
    return { put, spot, bay };
  }
  type Shelves = ReturnType<typeof shelves>;

  /** Lidded plastic box with a label. */
  function bin({ put }: Shelves, u: number, z: number, [w, d, h]: [number, number, number], colour: number) {
    put([u, u + w], [0.04, 0.04 + d], [z, z + h - 0.03], colour);
    put([u - 0.008, u + w + 0.008], [0.032, 0.048 + d], [z + h - 0.03, z + h], WHITE);
    put([u + w / 2 - 0.05, u + w / 2 + 0.05], [0.04 + d, 0.042 + d], [z + h * 0.35, z + h * 0.35 + 0.05], CREAM);
    put([u + w / 2 - 0.035, u + w / 2 + 0.035], [0.042 + d, 0.043 + d], [z + h * 0.35 + 0.02, z + h * 0.35 + 0.028], CHARCOAL);
  }
  /** Woven basket with a handle hole and folded cloth on top. */
  function basket({ put }: Shelves, u: number, z: number, [w, d, h]: [number, number, number], cloth: number) {
    const rows = Math.round(h / 0.022);
    for (let k = 0; k < rows; k++) put([u - 0.003 * (k % 2), u + w + 0.003 * (k % 2)], [0.04, 0.04 + d + 0.003 * (k % 2)], [z + (k * h) / rows, z + ((k + 1) * h) / rows - 0.002], k % 2 ? WICKER : 0xb38d5c);
    put([u + w / 2 - 0.045, u + w / 2 + 0.045], [0.043 + d, 0.045 + d], [z + h * 0.68, z + h * 0.82], 0x6b5136);
    put([u + 0.015, u + w - 0.015], [0.055, 0.025 + d], [z + h, z + h + 0.035], cloth);
  }
  /** Cardboard box closed with tape. */
  function carton({ put }: Shelves, u: number, z: number, [w, d, h]: [number, number, number], tone = CARD) {
    put([u, u + w], [0.03, 0.03 + d], [z, z + h], tone);
    put([u + w / 2 - 0.025, u + w / 2 + 0.025], [0.029, 0.032 + d], [z + h * 0.7, z + h + 0.002], 0xd9c39c);
    put([u + 0.03, u + 0.12], [0.03 + d, 0.032 + d], [z + 0.03, z + 0.09], WHITE);
  }
  function folded({ put }: Shelves, u: number, z: number, w: number, d: number, count: number, seed: number) {
    for (let k = 0; k < count; k++) put([u + 0.006 * random(seed + k), u + w - 0.006 * random(seed + k * 3)], [0.04, 0.04 + d - 0.012 * random(seed + k * 7)], [z + k * 0.045, z + k * 0.045 + 0.042], CLOTH[(k + seed) % CLOTH.length]);
  }

  // ---- West wall, 4.1 m: bedding, season boxes and suitcases. ----
  const linen = shelves(false, [13.7, 17.8], west, 1, 0.45, 4);
  const L = linen.bay;
  for (let i = 0; i < 4; i++) for (const k of [0, 1]) {
    const u = i * L + 0.06 + k * 0.48;
    if (i < 2) bin(linen, u, LEVELS[0], [0.42, 0.36, 0.34], [0xc3d0d2, 0xd8d3c7][(i + k) % 2]);
    else carton(linen, u, LEVELS[0], [0.42, 0.37, 0.3 + 0.05 * k], k ? CARD : 0xc49b6b);
    if (i % 2 === 0) basket(linen, u, LEVELS[1], [0.41, 0.35, 0.24], CLOTH[(i + k) % 5]);
    else folded(linen, u, LEVELS[1], 0.4, 0.35, 6 + k, i * 5 + k);
    if (i % 2) basket(linen, u, LEVELS[2], [0.41, 0.35, 0.22], CLOTH[(i + k + 2) % 5]);
    else bin(linen, u, LEVELS[2], [0.42, 0.35, 0.28], [0xd8d3c7, 0xb9c8bb][k]);
    if (i !== 3) folded(linen, u, LEVELS[3], 0.4, 0.35, 5 + ((i + k) % 3), i * 9 + k * 4 + 1);
  }
  // Two rolled mats, an electric fan in the last bay and suitcases on top.
  for (const [i, colour] of [TEAL, CLAY].entries()) {
    const [x, y] = linen.spot(3 * L + 0.14 + i * 0.17, 0.05);
    rod(p(x, y, LEVELS[3] + 0.075), p(x + 0.37, y, LEVELS[3] + 0.075), 0.072, colour, 18);
    rod(p(x + 0.37, y, LEVELS[3] + 0.075), p(x + 0.372, y, LEVELS[3] + 0.075), 0.03, CREAM, 14);
  }
  bin(linen, 3 * L + 0.52, LEVELS[3], [0.42, 0.35, 0.3], 0xc3d0d2);
  for (const [u, w, h, colour] of [[0.08, 0.7, 0.27, TEAL], [0.98, 0.78, 0.3, 0x59605f], [2.1, 0.62, 0.24, CLAY]] as const) {
    const [z, Z] = [LEVELS[4], LEVELS[4] + h];
    linen.put([u, u + w], [0.03, 0.42], [z, Z], colour);
    for (let k = 1; k < 6; k++) linen.put([u + (k * w) / 6 - 0.004, u + (k * w) / 6 + 0.004], [0.42, 0.424], [z + 0.015, Z - 0.015], CHARCOAL);
    linen.put([u + w / 2 - 0.07, u + w / 2 + 0.07], [0.424, 0.445], [z + h / 2 - 0.012, z + h / 2 + 0.012], CHARCOAL);
  }
  for (const u of [3.12, 3.56]) carton(linen, u, LEVELS[4], [0.4, 0.38, 0.28]);

  // ---- Back wall, 2.9 m: a pantry next to the kitchen, with heavy things at the bottom. ----
  const pantry = shelves(true, [-2.74, 0.22], north, -1, 0.42, 3);
  const P = pantry.bay;
  // Cartons of water, rice in bags, and an earthenware jar.
  for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) {
    const u = 0.07 + k * 0.43;
    pantry.put([u, u + 0.4], [0.04, 0.32], [LEVELS[0] + j * 0.235, LEVELS[0] + 0.225 + j * 0.235], 0xbfd8de);
    pantry.put([u, u + 0.4], [0.32, 0.322], [LEVELS[0] + 0.07 + j * 0.235, LEVELS[0] + 0.16 + j * 0.235], 0x4f8fb0);
  }
  for (let k = 0; k < 2; k++) {
    const [x, y] = pantry.spot(P + 0.28 + k * 0.43, 0.2);
    cushion(standing(x, y), [-0.18, 0.18], [-0.13, 0.13], [LEVELS[0], LEVELS[0] + 0.4], 0.07, k ? 0xe9dfc6 : 0xf3efe4);
    place([x - 0.1, x + 0.1], [y - 0.134, y - 0.13], [LEVELS[0] + 0.13, LEVELS[0] + 0.27], k ? 0xb54a36 : 0x6f9a5c);
  }
  for (const [k, u] of [2 * P + 0.26, 2 * P + 0.68].entries()) {
    const [x, y] = pantry.spot(u, 0.2);
    turned(x, y, [[0.1, LEVELS[0]], [0.16, LEVELS[0] + 0.12], [0.155, LEVELS[0] + 0.25], [0.1, LEVELS[0] + 0.33], [0.11, LEVELS[0] + 0.35]], k ? 0x6d4a33 : 0x7d5a3c, 24);
    oval([x, y], [0.115, 0.115], [LEVELS[0] + 0.35, LEVELS[0] + 0.38], CLAY);
  }
  // Jars and tins in rows, and baskets of onions and potatoes.
  const food = [0xd9a441, 0x8a4b32, 0xe6d9b4, 0x7a8b4d, 0xc96f3b, 0xefe6d2, 0x5d4636];
  for (const bay of [0, 2])
    for (let k = 0; k < 6; k++) {
      const [x, y] = pantry.spot(bay * P + 0.13 + k * 0.148, 0.17);
      const h = 0.17 + 0.09 * random(bay * 7 + k);
      turned(x, y, [[0.055, LEVELS[1]], [0.058, LEVELS[1] + h], [0.05, LEVELS[1] + h + 0.015]], food[(k + bay) % 7], 18);
      oval([x, y], [0.054, 0.054], [LEVELS[1] + h + 0.015, LEVELS[1] + h + 0.04], OAK_DARK);
    }
  for (const [k, u] of [P + 0.06, P + 0.52].entries()) {
    basket(pantry, u, LEVELS[1], [0.4, 0.3, 0.16], k ? 0xb98a58 : 0xc98f4a);
    for (let i = 0; i < 12; i++) {
      const [x, y] = pantry.spot(u + 0.06 + (i % 5) * 0.07, 0.1 + 0.09 * Math.floor(i / 5));
      const z = LEVELS[1] + 0.18;
      turned(x, y, [[0, z], [0.03, z + 0.014], [0.036, z + 0.034], [0.022, z + 0.056], [0, z + 0.064]], k ? 0xc9a26d : 0xb9662f, 10);
    }
  }
  for (let k = 0; k < 9; k++) {
    const [x, y] = pantry.spot(0.1 + (k % 8) * 0.11, 0.12 + 0.12 * (k % 2));
    oval([x, y], [0.042, 0.042], [LEVELS[2], LEVELS[2] + 0.11], [0xb54a36, 0xe0b45c, 0x6f9a5c][k % 3]);
    oval([x, y], [0.043, 0.043], [LEVELS[2] + 0.11, LEVELS[2] + 0.115], STEEL);
  }
  // Kitchen paper and toilet paper, big pots, and boxes on the upper boards.
  for (let k = 0; k < 5; k++) for (let j = 0; j < 2; j++) {
    const [x, y] = pantry.spot(P + 0.13 + k * 0.17, 0.2);
    turned(x, y, [[0.018, LEVELS[2] + j * 0.135], [0.07, LEVELS[2] + j * 0.135], [0.07, LEVELS[2] + 0.13 + j * 0.135], [0.018, LEVELS[2] + 0.13 + j * 0.135]], WHITE, 20);
  }
  for (const [k, u] of [2 * P + 0.24, 2 * P + 0.7].entries()) {
    const [x, y] = pantry.spot(u, 0.2);
    turned(x, y, [[0.14, LEVELS[2]], [0.15, LEVELS[2] + 0.02], [0.15, LEVELS[2] + 0.2]], k ? CLAY : STEEL, 26);
    turned(x, y, [[0.155, LEVELS[2] + 0.2], [0.1, LEVELS[2] + 0.23], [0.015, LEVELS[2] + 0.24], [0.02, LEVELS[2] + 0.265], [0, LEVELS[2] + 0.27]], k ? 0xa5684e : 0xbcc0c1, 26);
    for (const side of [-1, 1]) place(side > 0 ? [x + 0.148, x + 0.19] : [x - 0.19, x - 0.148], [y - 0.03, y + 0.03], [LEVELS[2] + 0.13, LEVELS[2] + 0.15], CHARCOAL);
  }
  for (let i = 0; i < 3; i++) for (const k of [0, 1]) {
    const u = i * P + 0.06 + k * 0.45;
    if (i === 1) basket(pantry, u, LEVELS[3], [0.4, 0.32, 0.24], CLOTH[k + 2]);
    else bin(pantry, u, LEVELS[3], [0.4, 0.32, 0.27], [0xb9c8bb, 0xd8d3c7][k]);
    carton(pantry, u, LEVELS[4], [0.4, 0.34, 0.2 + 0.06 * ((i + k) % 2)], k ? CARD : 0xc49b6b);
  }

  // ---- East wall: a rail with hooks for cleaning things, and the ladder. ----
  place([east - 0.02, east], [15.15, 17.2], [1.62, 1.72], OAK);
  for (let i = 0; i < 12; i++) rod(p(east - 0.02, 15.26 + i * 0.165, 1.66), p(east - 0.07, 15.26 + i * 0.165, 1.675), 0.009, CHARCOAL, 10);
  const x = east - 0.06;
  // Broom, mop and dustpan.
  bar(p(x, 15.26, 0.24), p(x, 15.26, 1.62), 0.022, OAK_DARK);
  place([x - 0.03, x + 0.03], [15.13, 15.39], [0.19, 0.25], TEAL);
  for (let i = 0; i < 12; i++) bar(p(x, 15.145 + i * 0.021, 0.19), p(x, 15.135 + i * 0.023, 0.06), 0.012, 0xd9c39c);
  bar(p(x, 15.59, 0.2), p(x, 15.59, 1.62), 0.02, STEEL);
  for (let i = 0; i < 9; i++) bar(p(x, 15.555 + i * 0.009, 0.24), p(x, 15.49 + i * 0.025, 0.05), 0.018, i % 2 ? 0xe9e6de : 0xd4dcdc);
  place([x - 0.04, x + 0.03], [15.79, 16.05], [1.18, 1.42], CLAY);
  bar(p(x, 15.92, 1.42), p(x, 15.92, 1.62), 0.02, CLAY);
  // Cordless vacuum cleaner on its charger.
  place([east - 0.03, east], [16.16, 16.3], [0.9, 1.25], WHITE);
  bar(p(x - 0.03, 16.23, 0.1), p(x - 0.03, 16.23, 0.98), 0.032, 0x9a5fa8);
  rod(p(x - 0.03, 16.23, 0.98), p(x - 0.03, 16.23, 1.22), 0.055, STEEL, 18);
  bar(p(x - 0.05, 16.23, 1.24), p(x - 0.15, 16.23, 1.16), 0.035, CHARCOAL);
  place([x - 0.13, x + 0.02], [16.11, 16.35], [0, 0.06], CHARCOAL);
  // Aprons and a shopping bag.
  place([x - 0.012, x + 0.012], [15.86 + 0.55, 15.86 + 0.8], [0.95, 1.5], 0x8a9d84);
  bar(p(x, 16.45, 1.5), p(x, 16.535, 1.64), 0.012, CREAM);
  bar(p(x, 16.62, 1.5), p(x, 16.535, 1.64), 0.012, CREAM);
  // Folding ladder leaning on the wall.
  for (const y of [16.76, 17.08]) bar(p(east - 0.2, y, 0), p(east - 0.05, y, 1.5), 0.035, STEEL);
  for (let i = 1; i < 6; i++) place([east - 0.235 + i * 0.025, east - 0.145 + i * 0.025], [16.76, 17.08], [i * 0.25, i * 0.25 + 0.025], CHARCOAL);

  // ---- Table on wheels for sorting and folding. ----
  const [tx, ty] = [-1.45, 16.15];
  place([tx - 0.3, tx + 0.3], [ty - 0.6, ty + 0.6], [0.83, 0.86], OAK);
  for (const u of [-0.27, 0.235]) for (const v of [-0.56, 0.525]) {
    place([tx + u, tx + u + 0.035], [ty + v, ty + v + 0.035], [0.07, 0.83], FRAME);
    rod(p(tx + u + 0.0, ty + v + 0.018, 0.035), p(tx + u + 0.035, ty + v + 0.018, 0.035), 0.035, CHARCOAL, 14);
  }
  place([tx - 0.27, tx + 0.27], [ty - 0.56, ty + 0.56], [0.3, 0.32], OAK);
  for (const v of [-0.5, 0.06]) {
    place([tx - 0.2, tx + 0.2], [ty + v, ty + v + 0.42], [0.32, 0.54], WICKER);
    place([tx - 0.185, tx + 0.185], [ty + v + 0.015, ty + v + 0.405], [0.54, 0.575], CLOTH[v < 0 ? 0 : 3]);
  }
  for (let k = 0; k < 5; k++) place([tx - 0.16, tx + 0.15 - 0.01 * (k % 2)], [ty + 0.12, ty + 0.44], [0.86 + k * 0.034, 0.891 + k * 0.034], CLOTH[(k + 1) % 5]);
  place([tx - 0.12, tx + 0.12], [ty - 0.42, ty - 0.1], [0.86, 0.875], 0x8a7350);
  place([tx - 0.1, tx + 0.1], [ty - 0.4, ty - 0.13], [0.875, 0.878], WHITE);

  // ---- Way to the bedroom: walking frame by the wall. ----
  const frame = standing(-0.2, 13.1, Math.PI / 2);
  for (const u of [-0.24, 0.24]) {
    for (const v of [-0.2, 0.2]) {
      rod(at(frame, u, v, 0.03), at(frame, u * 0.96, v * 0.7, 0.82), 0.013, STEEL, 12);
      rod(at(frame, u, v, 0), at(frame, u, v, 0.04), 0.019, CHARCOAL, 12);
    }
    rod(at(frame, u * 0.96, -0.15, 0.82), at(frame, u * 0.96, 0.15, 0.82), 0.018, CHARCOAL, 12);
    rod(at(frame, u, -0.18, 0.3), at(frame, u, 0.18, 0.3), 0.01, STEEL, 10);
  }
  for (const d of [0.45, 0.7]) rod(at(frame, -0.235, 0.16, d), at(frame, 0.235, 0.16, d), 0.012, STEEL, 12);
  return patch;
}
