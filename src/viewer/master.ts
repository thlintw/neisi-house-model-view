import { kitAt } from './furnish.ts';
import { PARTY_WALL, SUITE_WALL } from './interior.ts';
import type { Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import { at } from './shapes.ts';
import { BED } from './tatami.ts';

const FLOOR = 3.36;
/** Top of the tatami platform, see tatami.ts. */
const MAT = 0.45;
const ROOM = { left: PARTY_WALL[1], right: 5.28, front: 1.16, rear: SUITE_WALL - 0.12, ceiling: 3.27 };

const OAK = 0xcdab7e;
const OAK_DARK = 0xb08a5e;
const GLOW = 0xfff4dc;
const WHITE = 0xf6f3ec;
const LINEN = 0xefe9dc;
const SAND = 0xd9cdb8;
const STONE = 0xb9b3a6;
const GREY = 0x8d9292;
const CHARCOAL = 0x3b3c3c;
const p = (x: number, y: number, z: number): Vec3 => [x, y, FLOOR + z];

/** Plain furniture of the main bedroom on the second floor front right in oak, linen and paper, on and around the L-shaped tatami platform. */
export function master(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, face, rod, cushion, turned, stand } = kitAt(patch, FLOOR);
  const { left, right, front, rear } = ROOM;

  // Headboard of upright slats, with a ledge that hides a strip of light.
  const head = BED.x[0] + 0.03;
  place([head, right], [rear - 0.02, rear], [MAT, 1.15], OAK_DARK);
  for (let x = head + 0.012; x < right - 0.03; x += 0.052) place([x, x + 0.032], [rear - 0.042, rear - 0.02], [MAT, 1.15], OAK);
  place([head, right], [rear - 0.09, rear], [1.15, 1.175], OAK);
  place([head + 0.04, right - 0.04], [rear - 0.02, rear - 0.004], [1.175, 1.182], GLOW);

  // Bed: futon on two layers, plain linen, with the head on the washroom wall.
  const width = 1.8;
  const bed = stand(3.43, rear - 0.045, -Math.PI / 2);
  cushion(bed, [0, 1.94], [0, width], [MAT, MAT + 0.1], 0.035, WHITE);
  cushion(bed, [0.62, 1.96], [-0.03, width + 0.03], [MAT + 0.08, MAT + 0.195], 0.05, LINEN);
  cushion(bed, [0.52, 0.86], [-0.032, width + 0.032], [MAT + 0.1, MAT + 0.21], 0.045, WHITE);
  cushion(bed, [1.46, 1.88], [-0.036, width + 0.036], [MAT + 0.1, MAT + 0.215], 0.045, STONE);
  for (const v of [0.13, 0.97]) cushion(bed, [0.06, 0.45], [v, v + 0.7], [MAT + 0.09, MAT + 0.21], 0.055, v < 0.5 ? WHITE : SAND);

  /** Small lamp: a paper cylinder on an oak foot. */
  function lamp(x: number, v: number, z: number) {
    turned(x, v, [[0, z], [0.06, z], [0.06, z + 0.025], [0, z + 0.025]], OAK);
    turned(x, v, [[0.055, z + 0.025], [0.085, z + 0.04], [0.085, z + 0.24], [0.055, z + 0.255], [0, z + 0.255]], GLOW);
  }

  // Wardrobe on the washroom wall, 160 x 60 cm, between the door and the bed: two linen coloured sliding doors in an oak frame.
  const robe = { x: [BED.x[0] - 1.64, BED.x[0] - 0.04], y: [rear - 0.6, rear], top: 2.4 } as const;
  const board = 0.025;
  place([robe.x[0] + board, robe.x[1] - board], [robe.y[0] + 0.07, rear], [0.06, robe.top - board], SAND);
  for (const x of [robe.x[0], robe.x[1] - board]) place([x, x + board], robe.y, [0, robe.top], OAK);
  place(robe.x, robe.y, [robe.top - board, robe.top], OAK);
  place([robe.x[0] + board, robe.x[1] - board], [robe.y[0] + 0.03, rear], [0, 0.06], OAK_DARK);
  const halfway = (robe.x[0] + robe.x[1]) / 2;
  for (const [i, x] of ([[robe.x[0] + board, halfway + 0.02], [halfway - 0.02, robe.x[1] - board]] as const).entries()) {
    // The right door runs behind the left one.
    const face = robe.y[0] + 0.008 + 0.03 * i;
    place(x, [face, face + 0.024], [0.065, robe.top - board - 0.004], LINEN);
    for (const u of [x[0], x[1] - 0.022]) place([u, u + 0.022], [face - 0.004, face], [0.065, robe.top - board - 0.004], OAK);
    const grip = i ? x[1] - 0.075 : x[0] + 0.045;
    place([grip, grip + 0.03], [face - 0.002, face], [0.95, 1.2], OAK_DARK);
  }

  // Low round table with a pot and two cups in front of the seat by the window.
  const [tx, ty] = [4.32, 1.72];
  const top = MAT + 0.26;
  turned(tx, ty, [[0, top - 0.028], [0.24, top - 0.028], [0.25, top - 0.014], [0.245, top], [0, top]], OAK, 48);
  for (let i = 0; i < 3; i++) {
    const a = 0.5 + i * 2.094;
    rod(p(tx + 0.19 * Math.cos(a), ty + 0.19 * Math.sin(a), MAT), p(tx + 0.15 * Math.cos(a), ty + 0.15 * Math.sin(a), top - 0.02), 0.018, OAK_DARK, 14);
  }
  turned(tx - 0.08, ty + 0.03, [[0, top], [0.05, top], [0.066, top + 0.04], [0.05, top + 0.08], [0.012, top + 0.088], [0.012, top + 0.102], [0, top + 0.104]], CHARCOAL);
  rod(p(tx - 0.02, ty + 0.03, top + 0.045), p(tx + 0.03, ty + 0.03, top + 0.075), 0.008, CHARCOAL, 10);
  for (const [dx, dy] of [[0.11, -0.07], [0.13, 0.08]]) turned(tx + dx, ty + dy, [[0.022, top], [0.032, top + 0.03], [0.033, top + 0.055], [0.029, top + 0.055], [0, top + 0.035]], WHITE, 20);

  // Seat by the window: a legless chair with a throw of light.
  const seat = stand(4.9, 1.74, Math.PI / 2);
  cushion(seat, [-0.25, 0.25], [-0.1, 0.42], [MAT, MAT + 0.08], 0.035, SAND);
  cushion({ ...seat, across: [-0.98, 0, 0.2], out: [0.2, 0, 0.98] }, [-0.24, 0.24], [-0.15, -0.08], [MAT + 0.02, MAT + 0.52], 0.032, SAND);

  // Low chest without handles on the wall between the houses: two rows of drawers, shadow gaps between them.
  const [c, C, edge] = [1.95, 3.15, left + 0.34];
  place([left, edge - 0.01], [c + 0.01, C - 0.01], [0.08, 0.6], OAK_DARK);
  place([left, edge - 0.04], [c + 0.04, C - 0.04], [0, 0.08], CHARCOAL);
  place([left, edge], [c, C], [0.6, 0.625], OAK);
  for (const z of [0.08, 0.34]) for (let i = 0; i < 2; i++) place([edge - 0.012, edge], [c + 0.6 * i + (i ? 0.004 : 0), c + 0.6 * (i + 1) - (i ? 0 : 0.004)], [z, z + 0.245], OAK);
  lamp(left + 0.17, 2.2, 0.625);
  place([left + 0.06, left + 0.26], [2.72, 2.98], [0.625, 0.645], GREY);
  place([left + 0.07, left + 0.25], [2.74, 2.96], [0.645, 0.662], WHITE);
  turned(left + 0.16, 2.52, [[0.03, 0.625], [0.07, 0.66], [0.072, 0.675], [0.03, 0.64], [0, 0.64]], CHARCOAL);
  // A plain print above it: one ink circle on paper.
  place([left, left + 0.025], [2.45, 2.99], [1.05, 1.79], OAK);
  place([left + 0.025, left + 0.027], [2.47, 2.97], [1.07, 1.77], 0xf8f5ee);
  for (let i = 0; i < 40; i++) {
    // Left open where the brush was lifted.
    const [a, b] = [i, i + 1].map((n) => 0.9 + (n / 40) * 5.75);
    const thick = 0.018 + 0.016 * Math.sin((i / 40) * Math.PI);
    const spot = (angle: number, r: number) => p(left + 0.029, 2.72 + r * Math.cos(angle), 1.43 + r * Math.sin(angle));
    face([spot(a, 0.14 - thick), spot(a, 0.14 + thick), spot(b, 0.14 + thick), spot(b, 0.14 - thick)], CHARCOAL);
  }

  // Linen curtains, drawn to both sides of the window.
  rod(p(0.86, front + 0.09, 2.68), p(3.82, front + 0.09, 2.68), 0.011, OAK_DARK, 12);
  for (const [from, to] of [[0.9, 1.3], [3.38, 3.78]]) {
    const folds = 48;
    const spot = (i: number, z: number) => p(from + ((to - from) * i) / folds, front + 0.09 + 0.028 * Math.sin((i / folds) * 7 * 2 * Math.PI), z);
    for (let i = 0; i < folds; i++) face([spot(i, 0.02), spot(i + 1, 0.02), spot(i + 1, 2.67), spot(i, 2.67)], 0xf3eee2, 0.95 + 0.05 * Math.cos((i / folds) * 7 * 2 * Math.PI));
  }
  return patch;
}

/** Paper lamp of the main bedroom, which the plan view leaves out. */
export function masterCeiling(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { rod, turned } = kitAt(patch, FLOOR);
  const [x, y, z, r] = [2.4, 2.35, 2.62, 0.27];
  const top = ROOM.ceiling;
  rod(p(x, y, z + 0.2), p(x, y, top - 0.01), 0.004, CHARCOAL, 8);
  const rings = 22;
  const paper = Array.from({ length: rings + 1 }, (_, i): [number, number] => {
    const angle = -Math.PI / 2 + (Math.PI * i) / rings;
    return [Math.max(0.03, r * Math.cos(angle)) + (i % 2 ? 0.004 : 0), z + 0.85 * r * Math.sin(angle)];
  });
  turned(x, y, paper, GLOW, 36);
  turned(x, y, [[0, top - 0.025], [0.05, top - 0.025], [0.05, top - 0.001]], WHITE);
  return patch;
}
