import { kitAt, leaning, mover } from './furnish.ts';
import type { Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import { at, type Frame, type Span } from './shapes.ts';

const FLOOR = 3.36;
const OAK = 0xcfab7c;
const OAK_DARK = 0x9c754b;
const WHITE = 0xf1efea;
const LINEN = 0xd9d2c4;
const SEAM = 0xb4ab9a;
const CREAM = 0xf0e9dc;
const SAGE = 0x8a9d84;
const CLAY = 0xb97a5e;
const TEAL = 0x5f7f86;
const CHARCOAL = 0x2f3133;
const STEEL = 0xa9adae;
const GLOW = 0xfff1d2;
const p = (x: number, y: number, z: number): Vec3 => [x, y, FLOOR + z];

/**
 * Multi-purpose room at the top of the stairs on the second floor right (x 0.415 to 5.28, y 8.62 to 12.69): a
 * television on the wall to the stairs, a sofa facing it on the back wall, and a desk for two on the outer wall. The
 * way from the stairs to the rear bedroom, along the arch, stays free.
 */
export function lounge(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval, bar, rod, board, cushion, pillow, turned, leaf, books, stand } = kitAt(patch, FLOOR);
  const [stairs, outer, rear] = [8.62, 5.28, 12.69];
  const settle = mover(patch);
  /** Middle of the television and the sofa. */
  const axis = 2.87;

  // ---- Drawn against the outer wall, then turned to the back wall: sofa for three, 230 x 92 cm. Its axes: width towards the back wall, depth towards the outer wall. ----
  const sofa: Frame = { origin: p(4.34, 8.78, 0), along: [0, 1, 0], across: [1, 0, 0], out: [0, 0, 1] };
  const LONG = 2.3;
  cushion(sofa, [0.02, LONG - 0.02], [0.05, 0.9], [0.13, 0.31], 0.03, LINEN);
  cushion(sofa, [0.04, LONG - 0.04], [0.72, 0.91], [0.2, 0.76], 0.045, LINEN);
  for (const u of [0, LONG - 0.17]) cushion(sofa, [u, u + 0.17], [0.02, 0.91], [0.12, 0.58], 0.05, LINEN);
  const seat = (LONG - 0.34) / 3;
  for (let i = 0; i < 3; i++) {
    const u = 0.17 + i * seat;
    cushion(sofa, [u + 0.004, u + seat - 0.004], [0, 0.74], [0.3, 0.47], 0.055, LINEN);
    bar(at(sofa, u + 0.05, 0.001, 0.385), at(sofa, u + seat - 0.05, 0.001, 0.385), 0.005, SEAM);
    cushion(leaning(sofa, u, 0.56, 0.46, 0.2), [0.006, seat - 0.006], [-0.02, 0.17], [0, 0.45], 0.07, LINEN);
  }
  for (const u of [0.1, LONG - 0.1]) for (const v of [0.12, 0.82]) rod(at(sofa, u, v, 0), at(sofa, u, v, 0.14), 0.022, OAK_DARK, 12);
  for (const [u, half, turn, colour, stripe] of [[0.4, 0.22, 0.22, TEAL, undefined], [0.68, 0.18, -0.1, CREAM, CLAY], [1.9, 0.22, -0.25, SAGE, undefined]] as const) {
    const upright: Frame = { origin: at(sofa, u, 0.44, 0.45 + half), along: [Math.sin(turn), Math.cos(turn), 0], across: [Math.cos(turn), -Math.sin(turn), 0], out: [0, 0, 1] };
    pillow(leaning(upright, 0, 0, 0, 0.3), half, 0.075, colour, stripe);
  }

  // Three prints above it.
  for (const [i, [y, w, h]] of ([[9.2, 0.42, 0.58], [9.93, 0.62, 0.58], [10.66, 0.42, 0.58]] as const).entries()) {
    const [v, V, z] = [y - w / 2, y + w / 2, 1.3];
    place([outer - 0.025, outer], [v, V], [z, z + h], OAK);
    place([outer - 0.027, outer - 0.025], [v + 0.02, V - 0.02], [z + 0.02, z + h - 0.02], CREAM);
    const sheet = outer - 0.027;
    if (i === 1) {
      rod(p(sheet - 0.001, y + 0.1, z + 0.38), p(sheet, y + 0.1, z + 0.38), 0.075, CLAY, 28);
      for (const [d, top, colour] of [[0.002, 0.25, SAGE], [0.003, 0.17, TEAL]] as const) board({ origin: p(sheet, y, z), along: [0, 1, 0], across: [0, 0, 1], out: [-1, 0, 0] }, [-0.24, 0.24], () => 0.07, (u) => top + 0.045 * Math.sin(u * 9 + top * 20), [d - 0.001, d], colour, 20);
    } else for (const [k, colour] of (i ? [TEAL, CREAM, SAGE] : [CLAY, 0xd9b779, TEAL]).entries()) rod(p(sheet - 0.001 - k * 0.001, y, z + 0.2 + k * 0.08), p(sheet, y, z + 0.2 + k * 0.08), 0.1 - k * 0.025, colour, 28);
  }

  // Rug, round table and two poufs, which also serve as extra seats.
  place([2.3, 4.72], [8.98, 10.98], [0, 0.01], 0xe3dccd);
  place([2.4, 4.62], [9.08, 10.88], [0.01, 0.013], 0xc7cdc2);
  const [tx, ty] = [3.5, 9.93];
  turned(tx, ty, [[0, 0.36], [0.41, 0.36], [0.42, 0.375], [0.41, 0.39], [0, 0.39]], OAK, 40);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.5;
    bar(p(tx + 0.33 * Math.cos(a), ty + 0.33 * Math.sin(a), 0.013), p(tx + 0.24 * Math.cos(a), ty + 0.24 * Math.sin(a), 0.36), 0.035, OAK_DARK);
  }
  // A board game under way, and two cups.
  place([tx - 0.19, tx + 0.13], [ty - 0.16, ty + 0.16], [0.39, 0.4], CREAM);
  for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) if ((i + k) % 2) place([tx - 0.18 + i * 0.05, tx - 0.13 + i * 0.05], [ty - 0.15 + k * 0.05, ty - 0.1 + k * 0.05], [0.4, 0.401], SAGE);
  for (const [i, [u, v]] of [[0, 1], [1, 3], [2, 0], [3, 2], [4, 5], [5, 3], [1, 5], [4, 1]].entries()) oval([tx - 0.155 + u * 0.05, ty - 0.125 + v * 0.05], [0.017, 0.017], [0.401, 0.411], i % 2 ? CLAY : CHARCOAL);
  for (const [x, y, colour] of [[tx + 0.24, ty + 0.17, WHITE], [tx + 0.05, ty - 0.29, TEAL]] as const) turned(x, y, [[0.03, 0.39], [0.038, 0.47], [0.033, 0.47], [0.028, 0.4], [0, 0.4]], colour, 18);
  for (const [x, y, colour] of [[2.72, 9.45, CLAY], [2.72, 10.42, SAGE]] as const) turned(x, y, [[0.2, 0.013], [0.245, 0.09], [0.255, 0.21], [0.235, 0.33], [0.17, 0.375], [0, 0.38]], colour, 30);

  settle((x, y) => [axis + 9.93 - y, rear + x - outer]);

  // ---- 65 inch television on the wall to the stairs, with a sound bar on a low cabinet of 200 x 40 cm. ----
  const near = (from: number, to: number): Span => [stairs + from, stairs + to];
  place([axis - 0.3, axis + 0.3], near(0, 0.05), [0.95, 1.3], CHARCOAL);
  place([axis - 0.725, axis + 0.725], near(0.04, 0.08), [0.71, 1.54], 0x1a1b1d);
  place([axis - 0.718, axis + 0.718], near(0.08, 0.082), [0.722, 1.533], 0x25303a);
  for (const [a, b] of [[0.5, 0.36], [0.28, 0.16]]) {
    const y = stairs + 0.0825;
    board({ origin: p(axis, y, 0), along: [0, 0, 1], across: [1, 0, 0], out: [0, 1, 0] }, [0.74, 1.52], (z) => b - 0.05 + (z - 0.74) * 0.2, (z) => a - 0.05 + (z - 0.74) * 0.2, [0, 0.0005], 0x2d3a45, 1);
  }
  place([axis - 0.5, axis + 0.5], near(0.13, 0.23), [0.475, 0.54], CHARCOAL);
  for (let i = 0; i < 48; i++) place([axis - 0.488 + i * 0.0205, axis - 0.476 + i * 0.0205], near(0.23, 0.233), [0.48, 0.535], 0x474a4d);
  const [c, C] = [axis - 1, axis + 1];
  for (const z of [0.12, 0.455]) place([c, C], near(0.002, 0.4), [z, z + 0.02], OAK);
  for (const x of [c, axis - 0.36, axis + 0.34, C - 0.02]) place([x, x + 0.02], near(0.002, 0.4), [0.14, 0.455], OAK);
  place([c, C], near(0.002, 0.014), [0.14, 0.455], OAK_DARK);
  for (const [from, to] of [[c, axis - 0.34], [axis + 0.34, C]]) {
    const middle = (from + to) / 2;
    for (const [a, b, grip] of [[from, middle, middle - 0.045], [middle, to, middle + 0.033]]) {
      place([a + 0.003, b - 0.003], near(0.4, 0.416), [0.125, 0.47], WHITE);
      place([grip, grip + 0.012], near(0.416, 0.43), [0.25, 0.37], OAK_DARK);
    }
  }
  for (const x of [c + 0.12, C - 0.16]) for (const v of [0.05, 0.31]) place([x, x + 0.035], near(v, v + 0.035), [0, 0.12], CHARCOAL);
  // Game console with two controllers, and a box in the open bay.
  place([axis - 0.28, axis + 0.02], near(0.08, 0.34), [0.14, 0.2], WHITE);
  place([axis - 0.28, axis + 0.02], near(0.34, 0.342), [0.165, 0.172], CHARCOAL);
  for (const [i, x] of [axis - 0.24, axis - 0.09].entries()) place([x, x + 0.12], near(0.2, 0.28), [0.2, 0.235], i ? CLAY : CHARCOAL);
  place([axis + 0.08, axis + 0.31], near(0.06, 0.36), [0.14, 0.33], SAGE);
  // A small plant and a stack of books at the ends.
  turned(C - 0.16, stairs + 0.2, [[0.05, 0.475], [0.07, 0.5], [0.075, 0.57], [0.065, 0.57], [0.06, 0.55], [0, 0.55]], WHITE);
  for (let i = 0; i < 14; i++) leaf(p(C - 0.16, stairs + 0.2, 0.55), p(C - 0.16 + 0.12 * Math.cos(i * 2.4), stairs + 0.2 + 0.11 * Math.sin(i * 2.4), 0.6 + 0.011 * i), 0.024, i % 2 ? 0x6f8f60 : 0x537049);
  for (const [i, colour] of [TEAL, CREAM, CLAY].entries()) place([c + 0.06 + 0.01 * i, c + 0.3 - 0.01 * i], near(0.1, 0.28), [0.475 + i * 0.024, 0.498 + i * 0.024], colour);

  // Floor lamp between the desk and the cabinet.
  const [lx, ly] = [5.05, 11.3];
  oval([lx, ly], [0.14, 0.14], [0, 0.02], CHARCOAL);
  rod(p(lx, ly, 0.02), p(lx, ly, 1.5), 0.011, CHARCOAL, 12);
  turned(lx, ly, [[0.19, 1.36], [0.14, 1.64]], GLOW, 30);

  settle();

  // ---- Drawn against the back wall, then turned to the outer wall: desk for two, 200 x 65 cm. ----
  const desk: Span = [1.75, 3.75];
  const front = rear - 0.65;
  place(desk, [front, rear], [0.71, 0.74], OAK);
  for (const x of [desk[0] + 0.03, desk[1] - 0.07]) {
    for (const y of [front + 0.03, rear - 0.07]) place([x, x + 0.04], [y, y + 0.04], [0, 0.71], CHARCOAL);
    place([x, x + 0.04], [front + 0.07, rear - 0.07], [0.67, 0.71], CHARCOAL);
  }
  place([desk[0] + 0.07, desk[1] - 0.07], [rear - 0.07, rear - 0.03], [0.67, 0.71], CHARCOAL);
  // Drawers in the middle, shared by both seats.
  place([2.57, 2.93], [front + 0.06, rear - 0.08], [0.06, 0.71], WHITE);
  for (const [z, Z] of [[0.07, 0.36], [0.365, 0.53], [0.535, 0.7]]) {
    place([2.575, 2.925], [front + 0.045, front + 0.06], [z, Z], WHITE);
    place([2.69, 2.81], [front + 0.035, front + 0.045], [Z - 0.04, Z - 0.028], OAK_DARK);
  }
  // Left seat: laptop, notebook and pens. Right seat: screen, keyboard and mouse.
  const [one, two] = [2.16, 3.34];
  place([one - 0.16, one + 0.16], [front + 0.13, front + 0.35], [0.74, 0.753], STEEL);
  place([one - 0.14, one + 0.14], [front + 0.21, front + 0.32], [0.753, 0.755], CHARCOAL);
  const lid: Frame = { origin: p(one, front + 0.35, 0.753), along: [0, 0.26, 0.966], across: [1, 0, 0], out: [0, -0.966, 0.26] };
  board(lid, [0, 0.21], () => -0.16, () => 0.16, [-0.006, 0], STEEL, 1);
  board(lid, [0.012, 0.2], () => -0.15, () => 0.15, [0, 0.001], 0x9cc0c4, 1);
  place([one + 0.21, one + 0.37], [front + 0.1, front + 0.32], [0.74, 0.755], CLAY);
  turned(one - 0.28, rear - 0.16, [[0.035, 0.74], [0.038, 0.84], [0.032, 0.84], [0.03, 0.75]], TEAL, 18);
  for (const [i, colour] of [CLAY, OAK, CHARCOAL].entries()) bar(p(one - 0.28 + 0.01 * (i - 1), rear - 0.16, 0.76), p(one - 0.28 + 0.025 * (i - 1), rear - 0.15, 0.9), 0.008, colour);
  oval([two, rear - 0.2], [0.11, 0.08], [0.74, 0.75], CHARCOAL);
  place([two - 0.02, two + 0.02], [rear - 0.19, rear - 0.17], [0.75, 0.95], CHARCOAL);
  place([two - 0.3, two + 0.3], [rear - 0.225, rear - 0.19], [0.86, 1.21], CHARCOAL);
  place([two - 0.288, two + 0.288], [rear - 0.227, rear - 0.225], [0.872, 1.198], 0x86adb5);
  place([two - 0.2, two + 0.2], [front + 0.12, front + 0.25], [0.74, 0.758], WHITE);
  for (let i = 0; i < 4; i++) place([two - 0.19, two + 0.19], [front + 0.128 + i * 0.03, front + 0.15 + i * 0.03], [0.758, 0.761], 0xd3d3ce);
  oval([two + 0.29, front + 0.18], [0.03, 0.05], [0.74, 0.765], WHITE);
  // Lamp between the seats.
  oval([2.75, rear - 0.17], [0.07, 0.07], [0.74, 0.755], SAGE);
  bar(p(2.75, rear - 0.17, 0.75), p(2.75, rear - 0.15, 1.12), 0.013, SAGE);
  bar(p(2.75, rear - 0.15, 1.12), p(2.75, rear - 0.33, 1.19), 0.013, SAGE);
  turned(2.75, rear - 0.35, [[0.08, 1.1], [0.035, 1.19], [0, 1.2]], SAGE);
  oval([2.75, rear - 0.35], [0.05, 0.05], [1.102, 1.11], GLOW);

  // Two boards above it, with books, a box and plants.
  for (const z of [1.42, 1.8]) {
    place(desk, [rear - 0.22, rear], [z, z + 0.025], OAK);
    for (const x of [1.95, 2.74, 3.53]) place([x, x + 0.02], [rear - 0.19, rear], [z - 0.03, z], CHARCOAL);
  }
  books(place, true, [1.8, 2.35], [rear - 0.02, rear - 0.18], 1.445, 0.25, 71);
  books(place, true, [2.95, 3.4], [rear - 0.02, rear - 0.18], 1.445, 0.25, 83);
  books(place, true, [2.5, 3.05], [rear - 0.02, rear - 0.18], 1.825, 0.24, 97);
  place([1.82, 2.12], [rear - 0.2, rear - 0.02], [1.825, 1.98], LINEN);
  place([3.35, 3.65], [rear - 0.2, rear - 0.02], [1.825, 1.99], SAGE);
  for (const [x, z] of [[2.62, 1.445], [2.3, 1.825], [3.56, 1.445]]) {
    turned(x, rear - 0.11, [[0.045, z], [0.058, z + 0.09], [0.05, z + 0.09], [0.045, z + 0.075], [0, z + 0.075]], WHITE, 20);
    for (let i = 0; i < 9; i++) leaf(p(x, rear - 0.11, z + 0.075), p(x + 0.11 * Math.cos(i * 0.7), rear - 0.11 + 0.08 * Math.sin(i * 0.7), z + 0.13 + 0.03 * (i % 3)), 0.02, i % 2 ? 0x6f8f60 : 0x537049);
  }

  // Two chairs with a curved back, pushed half under the desk.
  for (const [x, colour] of [[one, TEAL], [two, CLAY]] as const) {
    const chair = stand(x, front - 0.12);
    for (const u of [-0.17, 0.17]) for (const v of [-0.17, 0.17]) rod(at(chair, u, v, 0.42), at(chair, u * 1.2, v * 1.2, 0), 0.015, OAK_DARK, 12);
    cushion(chair, [-0.225, 0.225], [-0.22, 0.22], [0.41, 0.47], 0.028, colour);
    for (const u of [-0.17, 0.17]) rod(at(chair, u, -0.19, 0.43), at(chair, u, -0.25, 0.74), 0.012, OAK_DARK, 12);
    board({ origin: at(chair, 0, -0.25, 0), along: [1, 0, 0], across: [0, 1, 0], out: [0, 0, 1] }, [-0.23, 0.23], (u) => 1.6 * u * u - 0.012, (u) => 1.6 * u * u + 0.012, [0.64, 0.82], OAK, 16);
  }

  settle((x, y) => [outer + y - rear, 9.95 + 2.75 - x]);

  // ---- Cabinet beside the sofa: doors below, and open boards with games and craft things above. ----
  const [w, W, face] = [4.1, 5.26, rear - 0.4];
  place([w, W], [rear - 0.012, rear], [0, 2.1], WHITE);
  for (const x of [w, (w + W) / 2 - 0.01, W - 0.02]) place([x, x + 0.02], [face, rear - 0.012], [0, 2.1], OAK);
  for (const z of [0.06, 0.86, 1.28, 1.7, 2.08]) place([w, W], [face, rear - 0.012], [z, z + 0.02], OAK);
  const half = (W - w) / 2;
  for (const i of [0, 1]) {
    place([w + i * half + 0.003, w + (i + 1) * half - 0.003], [face - 0.018, face], [0.065, 0.875], WHITE);
    const grip = w + half + (i ? 0.035 : -0.047);
    place([grip, grip + 0.012], [face - 0.032, face - 0.018], [0.62, 0.78], OAK_DARK);
  }
  const [left, right] = [w + 0.05, w + half + 0.04];
  // Board games lying in stacks.
  for (const [k, colour] of [TEAL, CLAY, 0xd9b779, SAGE, 0x59636b].entries()) {
    place([left + 0.01 * (k % 2), left + 0.4 - 0.012 * (k % 3)], [face + 0.03, rear - 0.05], [0.88 + k * 0.058, 0.935 + k * 0.058], colour);
    place([left + 0.12, left + 0.3], [face + 0.028, face + 0.03], [0.895 + k * 0.058, 0.92 + k * 0.058], CREAM);
  }
  for (const k of [0, 1]) place([right + k * 0.25, right + 0.23 + k * 0.25], [face + 0.04, rear - 0.05], [0.88, 1.09], [LINEN, SAGE][k]);
  books(place, true, [left, left + 0.46], [rear - 0.05, face + 0.05], 1.3, 0.27, 109);
  for (const [k, colour] of [CLAY, CREAM, TEAL].entries()) turned(right + 0.07 + k * 0.16, face + 0.18, [[0.06, 1.3], [0.062, 1.44 + 0.03 * (k % 2)], [0.055, 1.44 + 0.03 * (k % 2)], [0, 1.43]], colour, 22);
  for (const k of [0, 1]) place([left + k * 0.24, left + 0.22 + k * 0.24], [face + 0.04, rear - 0.05], [1.72, 1.92], [0xcdb58f, LINEN][k]);
  books(place, true, [right, right + 0.42], [rear - 0.05, face + 0.05], 1.72, 0.27, 127);

  // Plant between the television and the desk.
  turned(4.22, 8.84, [[0.11, 0], [0.15, 0.3], [0.135, 0.3], [0.13, 0.27], [0, 0.27]], WHITE);
  for (let i = 0; i < 15; i++) {
    const [a, tall] = [i * 2.4, 0.6 + 0.05 * i];
    const root = p(4.22 + 0.03 * Math.cos(a), 8.84 + 0.03 * Math.sin(a), tall - 0.12);
    bar(p(4.22, 8.84, 0.27), root, 0.007, 0x6f7f5a);
    leaf(root, p(4.22 + 0.2 * Math.cos(a), 8.84 + 0.19 * Math.sin(a), tall), 0.05, i % 3 ? 0x5f7d55 : 0x7b9668);
  }
  return patch;
}
