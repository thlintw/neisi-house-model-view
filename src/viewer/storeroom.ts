import { FLOOR, kit, random, standing } from './furnish.ts';
import type { Patch } from './planting.ts';
import type { Span } from './shapes.ts';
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

/** Heights of the boards of the open shelves. */
const LEVELS = [0.1, 0.62, 1.08, 1.52, 1.96];

/**
 * Open shelves in the front corner of the laundry room, along the whole wall to the bathroom and round the corner
 * along the wall to the kitchen.
 */
export function storeroom(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, FLOOR);
  const { cushion, turned } = kit(patch);
  const [end, west, east, front, back] = [-3.23, -2, 0.265, 12.75, 13.88];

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

  // ---- Along the bathroom wall, 2.3 m: a pantry with heavy things at the bottom, bins and suitcases above. ----
  const pantry = shelves(true, [west, east], front, 1, 0.4, 3);
  const P = pantry.bay;
  // Cartons of water, rice in bags, and earthenware jars.
  for (const u of [0.05, 0.38]) for (let j = 0; j < 2; j++) {
    const z = LEVELS[0] + j * 0.235;
    pantry.put([u, u + 0.31], [0.04, 0.32], [z, z + 0.225], 0xbfd8de);
    pantry.put([u, u + 0.31], [0.32, 0.322], [z + 0.07, z + 0.16], 0x4f8fb0);
  }
  for (const k of [0, 1]) {
    const [x, y] = pantry.spot(P + 0.2 + k * 0.34, 0.2);
    cushion(standing(x, y), [-0.15, 0.15], [-0.13, 0.13], [LEVELS[0], LEVELS[0] + 0.4], 0.07, k ? 0xe9dfc6 : 0xf3efe4);
    place([x - 0.09, x + 0.09], [y + 0.13, y + 0.134], [LEVELS[0] + 0.13, LEVELS[0] + 0.27], k ? 0xb54a36 : 0x6f9a5c);
    const [u, v] = pantry.spot(2 * P + 0.2 + k * 0.34, 0.2);
    turned(u, v, [[0.1, LEVELS[0]], [0.15, LEVELS[0] + 0.12], [0.145, LEVELS[0] + 0.25], [0.1, LEVELS[0] + 0.33], [0.11, LEVELS[0] + 0.35]], k ? 0x6d4a33 : 0x7d5a3c, 24);
    oval([u, v], [0.115, 0.115], [LEVELS[0] + 0.35, LEVELS[0] + 0.38], CLAY);
  }
  // Jars in rows, with baskets of onions and potatoes between them.
  const food = [0xd9a441, 0x8a4b32, 0xe6d9b4, 0x7a8b4d, 0xc96f3b, 0xefe6d2, 0x5d4636];
  for (const bay of [0, 2])
    for (let k = 0; k < 4; k++) {
      const [x, y] = pantry.spot(bay * P + 0.13 + k * 0.158, 0.2);
      const h = 0.17 + 0.09 * random(bay * 7 + k);
      turned(x, y, [[0.055, LEVELS[1]], [0.058, LEVELS[1] + h], [0.05, LEVELS[1] + h + 0.015]], food[(k + bay) % 7], 18);
      oval([x, y], [0.054, 0.054], [LEVELS[1] + h + 0.015, LEVELS[1] + h + 0.04], OAK_DARK);
    }
  for (const k of [0, 1]) {
    const from = P + 0.05 + k * 0.34;
    basket(pantry, from, LEVELS[1], [0.3, 0.3, 0.16], k ? 0xb98a58 : 0xc98f4a);
    for (let i = 0; i < 8; i++) {
      const [x, y] = pantry.spot(from + 0.05 + (i % 4) * 0.066, 0.12 + 0.1 * Math.floor(i / 4));
      const z = LEVELS[1] + 0.18;
      turned(x, y, [[0, z], [0.03, z + 0.014], [0.036, z + 0.034], [0.022, z + 0.056], [0, z + 0.064]], k ? 0xc9a26d : 0xb9662f, 10);
    }
  }
  // Tins, kitchen paper and big pots.
  for (let k = 0; k < 6; k++) {
    const [x, y] = pantry.spot(0.1 + k * 0.105, 0.14 + 0.12 * (k % 2));
    oval([x, y], [0.042, 0.042], [LEVELS[2], LEVELS[2] + 0.11], [0xb54a36, 0xe0b45c, 0x6f9a5c][k % 3]);
    oval([x, y], [0.043, 0.043], [LEVELS[2] + 0.11, LEVELS[2] + 0.115], STEEL);
  }
  for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) {
    const [x, y] = pantry.spot(P + 0.13 + k * 0.16, 0.2);
    const z = LEVELS[2] + j * 0.135;
    turned(x, y, [[0.018, z], [0.07, z], [0.07, z + 0.13], [0.018, z + 0.13]], WHITE, 20);
  }
  for (const k of [0, 1]) {
    const [x, y] = pantry.spot(2 * P + 0.2 + k * 0.34, 0.2);
    const z = LEVELS[2];
    turned(x, y, [[0.12, z], [0.13, z + 0.02], [0.13, z + 0.2]], k ? CLAY : STEEL, 26);
    turned(x, y, [[0.135, z + 0.2], [0.09, z + 0.23], [0.015, z + 0.24], [0.02, z + 0.265], [0, z + 0.27]], k ? 0xa5684e : 0xbcc0c1, 26);
  }
  for (let i = 0; i < 3; i++) for (const k of [0, 1]) {
    const u = i * P + 0.05 + k * 0.34;
    if (i === 1) basket(pantry, u, LEVELS[3], [0.3, 0.32, 0.24], CLOTH[k + 2]);
    else bin(pantry, u, LEVELS[3], [0.3, 0.32, 0.27], [0xb9c8bb, 0xd8d3c7][k]);
  }
  // Suitcases on top.
  for (const [u, w, h, colour] of [[0.06, 0.66, 0.27, TEAL], [0.8, 0.62, 0.24, CLAY], [1.48, 0.66, 0.28, 0x59605f]] as const) {
    const [z, Z] = [LEVELS[4], LEVELS[4] + h];
    pantry.put([u, u + w], [0.03, 0.38], [z, Z], colour);
    for (let k = 1; k < 6; k++) pantry.put([u + (k * w) / 6 - 0.004, u + (k * w) / 6 + 0.004], [0.38, 0.384], [z + 0.015, Z - 0.015], CHARCOAL);
    pantry.put([u + w / 2 - 0.07, u + w / 2 + 0.07], [0.384, 0.4], [z + h / 2 - 0.012, z + h / 2 + 0.012], CHARCOAL);
  }

  // ---- The same wall on to the outer wall, 1.2 m: things for the house and the yard. ----
  const spare = shelves(true, [end, west], front, 1, 0.4, 2);
  const S = spare.bay;
  carton(spare, 0.07, LEVELS[0], [0.48, 0.34, 0.38], 0xc49b6b);
  bin(spare, S + 0.06, LEVELS[0], [0.5, 0.33, 0.36], TEAL);
  for (const k of [0, 1]) basket(spare, 0.05 + k * 0.28, LEVELS[1], [0.26, 0.32, 0.22], CLOTH[k * 2]);
  bin(spare, S + 0.06, LEVELS[1], [0.5, 0.33, 0.28], 0xd8d3c7);
  folded(spare, 0.07, LEVELS[2], 0.48, 0.33, 6, 1);
  // Bottles for cleaning.
  for (let k = 0; k < 5; k++) {
    const [x, y] = spare.spot(S + 0.1 + k * 0.105, 0.16 + 0.08 * (k % 2));
    const z = LEVELS[2];
    const h = 0.2 + 0.06 * random(k + 5);
    turned(x, y, [[0, z], [0.042, z], [0.042, z + h * 0.7], [0.018, z + h * 0.85]], [0x7fa9b8, 0xe6e2d6, 0x9db98f, 0xd9b25a, 0xb9c8bb][k], 18);
    turned(x, y, [[0.02, z + h * 0.84], [0.02, z + h], [0, z + h]], k % 2 ? CHARCOAL : WHITE, 14);
  }
  for (const k of [0, 1]) bin(spare, 0.05 + k * 0.28, LEVELS[3], [0.26, 0.32, 0.27], [0xc3d0d2, 0xd8d3c7][k]);
  basket(spare, S + 0.06, LEVELS[3], [0.5, 0.32, 0.24], CLOTH[1]);
  carton(spare, 0.07, LEVELS[4], [0.48, 0.34, 0.24]);
  bin(spare, S + 0.06, LEVELS[4], [0.5, 0.33, 0.24], 0xb9c8bb);

  // ---- Along the kitchen wall up to the doorway, 70 cm: bedding and season boxes. ----
  const linen = shelves(false, [front + 0.42, back], east, -1, 0.4, 1);
  carton(linen, 0.08, LEVELS[0], [0.48, 0.34, 0.4]);
  bin(linen, 0.08, LEVELS[1], [0.48, 0.33, 0.3], 0xc3d0d2);
  folded(linen, 0.08, LEVELS[2], 0.48, 0.33, 7, 3);
  basket(linen, 0.08, LEVELS[3], [0.48, 0.32, 0.24], CLOTH[1]);
  carton(linen, 0.08, LEVELS[4], [0.48, 0.34, 0.28], 0xc49b6b);
  return patch;
}
