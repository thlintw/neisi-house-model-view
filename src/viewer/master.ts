import { FLOOR as GROUND, kit, random, standing } from './furnish.ts';
import { PARTY_WALL, SUITE_WALL } from './interior.ts';
import type { Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import { at } from './shapes.ts';
import { tools } from './suite.ts';

const FLOOR = 3.36;
/** Top of the tatami platform, see tatami.ts. */
const MAT = 0.45;
const ROOM = { left: -5.28, right: PARTY_WALL[0], front: 1.16, rear: SUITE_WALL - 0.12, ceiling: 3.27 };

const OAK = 0xcdab7e;
const OAK_DARK = 0xb08a5e;
const GLOW = 0xfff4dc;
const WHITE = 0xf6f3ec;
const LINEN = 0xefe9dc;
const SAND = 0xd9cdb8;
const STONE = 0xb9b3a6;
const GREY = 0x8d9292;
const CHARCOAL = 0x3b3c3c;
const BRANCH = 0x6b5a48;
const LEAVES = [0x7d8b69, 0x8c9a77, 0x6f7f5e];
const p = (x: number, y: number, z: number): Vec3 => [x, y, FLOOR + z];

function drawing(patch: Patch) {
  const draw = kit(patch);
  const up = FLOOR - GROUND;
  return {
    ...tools(patch, FLOOR),
    ...draw,
    turned: (x: number, y: number, profile: [number, number][], colour: number, count = 28) => draw.turned(x, y, profile.map(([r, z]) => [r, z + up]), colour, count),
    stand: (x: number, y: number, angle = 0) => standing(x, y, angle, up),
  };
}

/** Plain furniture of the main bedroom in oak, linen and paper, on and around the L-shaped tatami platform. */
export function master(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, face, rod, cushion, turned, leaf, stand } = drawing(patch);
  const { left, right, front, rear } = ROOM;

  // Headboard of upright slats, with a ledge that hides a strip of light.
  place([left, left + 0.02], [2.52, rear], [MAT, 1.15], OAK_DARK);
  for (let y = 2.535; y < rear - 0.03; y += 0.052) place([left + 0.02, left + 0.042], [y, y + 0.032], [MAT, 1.15], OAK);
  place([left, left + 0.09], [2.52, rear], [1.15, 1.175], OAK);
  place([left + 0.004, left + 0.02], [2.56, rear - 0.04], [1.175, 1.182], GLOW);

  // Bed: futon on two layers, plain linen.
  const [y, Y] = [2.72, 4.24];
  const width = Y - y;
  const bed = stand(-5.18, y);
  cushion(bed, [0, 1.98], [0, width], [MAT, MAT + 0.1], 0.035, WHITE);
  cushion(bed, [0.62, 2.0], [-0.03, width + 0.03], [MAT + 0.08, MAT + 0.195], 0.05, LINEN);
  cushion(bed, [0.52, 0.86], [-0.032, width + 0.032], [MAT + 0.1, MAT + 0.21], 0.045, WHITE);
  cushion(bed, [1.5, 1.92], [-0.036, width + 0.036], [MAT + 0.1, MAT + 0.215], 0.045, STONE);
  for (const v of [0.08, 0.8]) cushion(bed, [0.06, 0.45], [v, v + 0.64], [MAT + 0.09, MAT + 0.21], 0.055, v < 0.5 ? WHITE : SAND);

  /** Small lamp: a paper cylinder on an oak foot. */
  function lamp(x: number, v: number, z: number) {
    turned(x, v, [[0, z], [0.06, z], [0.06, z + 0.025], [0, z + 0.025]], OAK);
    turned(x, v, [[0.055, z + 0.025], [0.085, z + 0.04], [0.085, z + 0.24], [0.055, z + 0.255], [0, z + 0.255]], GLOW);
  }
  // Bedside: an oak block with the lamp.
  place([-5.24, -4.92], [2.3, 2.56], [MAT, MAT + 0.16], OAK);
  lamp(-5.12, 2.43, MAT + 0.16);

  // Rear wall: one long shelf with a few things, the rest stays empty.
  place([-2.75, -1.15], [rear - 0.2, rear], [1.2, 1.235], OAK);
  turned(-1.48, rear - 0.1, [[0, 1.235], [0.05, 1.235], [0.075, 1.29], [0.07, 1.36], [0.026, 1.42], [0.03, 1.45]], STONE);
  for (let i = 0; i < 3; i++) {
    let from = p(-1.48, rear - 0.1, 1.42);
    for (let k = 1; k < 6; k++) {
      const to = p(-1.48 + (i - 1.2) * 0.045 * k, rear - 0.1 - 0.008 * k, 1.42 + (0.1 - 0.012 * i) * k);
      rod(from, to, 0.004 - 0.0005 * k, BRANCH, 6);
      for (const side of [-1, 1]) if (k > 1) leaf(to, [to[0] + side * 0.055, to[1] - 0.02 * random(i + k), to[2] + 0.035], 0.014, LEAVES[(i + k) % 3]);
      from = to;
    }
  }
  turned(-2.45, rear - 0.1, [[0.03, 1.235], [0.07, 1.27], [0.072, 1.285], [0.03, 1.25], [0, 1.25]], CHARCOAL);
  place([-2.22, -1.98], [rear - 0.17, rear - 0.03], [1.235, 1.255], GREY);
  place([-2.2, -2.0], [rear - 0.165, rear - 0.04], [1.255, 1.272], WHITE);

  // Low round table with a pot and two cups, and two flat cushions.
  const [tx, ty] = [-2.05, 3.3];
  const top = MAT + 0.3;
  turned(tx, ty, [[0, top - 0.028], [0.35, top - 0.028], [0.36, top - 0.014], [0.355, top], [0, top]], OAK, 48);
  for (let i = 0; i < 3; i++) {
    const a = 0.5 + i * 2.094;
    rod(p(tx + 0.27 * Math.cos(a), ty + 0.27 * Math.sin(a), MAT), p(tx + 0.22 * Math.cos(a), ty + 0.22 * Math.sin(a), top - 0.02), 0.018, OAK_DARK, 14);
  }
  turned(tx - 0.08, ty + 0.03, [[0, top], [0.05, top], [0.066, top + 0.04], [0.05, top + 0.08], [0.012, top + 0.088], [0.012, top + 0.102], [0, top + 0.104]], CHARCOAL);
  rod(p(tx - 0.02, ty + 0.03, top + 0.045), p(tx + 0.03, ty + 0.03, top + 0.075), 0.008, CHARCOAL, 10);
  for (const [dx, dy] of [[0.11, -0.07], [0.13, 0.08]]) turned(tx + dx, ty + dy, [[0.022, top], [0.032, top + 0.03], [0.033, top + 0.055], [0.029, top + 0.055], [0, top + 0.035]], WHITE, 20);
  for (const [dx, colour] of [[-0.62, SAND], [0.62, GREY]]) cushion(stand(tx + dx, ty), [-0.25, 0.25], [-0.25, 0.25], [MAT, MAT + 0.055], 0.026, colour);

  // Seat by the window: a legless chair with a throw of light.
  const seat = stand(-4.9, 1.74, -Math.PI / 2);
  cushion(seat, [-0.25, 0.25], [-0.1, 0.42], [MAT, MAT + 0.08], 0.035, SAND);
  cushion({ ...seat, across: [0.98, 0, 0.2], out: [-0.2, 0, 0.98] }, [-0.24, 0.24], [-0.15, -0.08], [MAT + 0.02, MAT + 0.52], 0.032, SAND);

  // Step up to the platform.
  place([-2.7, -1.9], [2.18, 2.48], [0, 0.225], OAK);

  // Low chest without handles on the wall between the houses: two rows of drawers, shadow gaps between them.
  const [c, C, edge] = [1.95, 3.15, right - 0.34];
  place([edge + 0.01, right], [c + 0.01, C - 0.01], [0.08, 0.6], OAK_DARK);
  place([edge + 0.04, right], [c + 0.04, C - 0.04], [0, 0.08], CHARCOAL);
  place([edge, right], [c, C], [0.6, 0.625], OAK);
  for (const z of [0.08, 0.34]) for (let i = 0; i < 2; i++) place([edge, edge + 0.012], [c + 0.6 * i + (i ? 0.004 : 0), c + 0.6 * (i + 1) - (i ? 0 : 0.004)], [z, z + 0.245], OAK);
  lamp(right - 0.17, 2.2, 0.625);
  // A plain print above it: one ink circle on paper.
  place([right - 0.025, right], [2.45, 2.99], [1.05, 1.79], OAK);
  place([right - 0.027, right - 0.025], [2.47, 2.97], [1.07, 1.77], 0xf8f5ee);
  for (let i = 0; i < 40; i++) {
    // Left open where the brush was lifted.
    const [a, b] = [i, i + 1].map((n) => 0.9 + (n / 40) * 5.75);
    const thick = 0.018 + 0.016 * Math.sin((i / 40) * Math.PI);
    const spot = (angle: number, r: number) => p(right - 0.029, 2.72 + r * Math.cos(angle), 1.43 + r * Math.sin(angle));
    face([spot(a, 0.14 - thick), spot(a, 0.14 + thick), spot(b, 0.14 + thick), spot(b, 0.14 - thick)], CHARCOAL);
  }

  // Linen curtains, drawn to both sides of the window.
  rod(p(-3.93, front + 0.09, 2.68), p(-0.75, front + 0.09, 2.68), 0.011, OAK_DARK, 12);
  for (const [from, to] of [[-3.9, -3.5], [-1.24, -0.8]]) {
    const folds = 48;
    const spot = (i: number, z: number) => p(from + ((to - from) * i) / folds, front + 0.09 + 0.028 * Math.sin((i / folds) * 7 * 2 * Math.PI), z);
    for (let i = 0; i < folds; i++) face([spot(i, 0.02), spot(i + 1, 0.02), spot(i + 1, 2.67), spot(i, 2.67)], 0xf3eee2, 0.95 + 0.05 * Math.cos((i / folds) * 7 * 2 * Math.PI));
  }
  return patch;
}

/** Paper lamp of the main bedroom, which the plan view leaves out. */
export function masterCeiling(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { rod, turned } = drawing(patch);
  const [x, y, z, r] = [-2.35, 2.35, 2.62, 0.27];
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
