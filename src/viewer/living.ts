import { FLOOR, kit, leaning, random, standing } from './furnish.ts';
import { PARTY_WALL } from './interior.ts';
import { add, mul, type Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import { at, type Frame, type Span } from './shapes.ts';
import { tools } from './suite.ts';

const OAK = 0xc79f70;
const OAK_DARK = 0xa67c50;
const LINEN = 0xddd4c4;
const SEAM = 0xbdb2a0;
const SAGE = 0x8a9d84;
const CLAY = 0xbf7d5e;
const CREAM = 0xf0e9dc;
const WHITE = 0xf1efea;
const CHARCOAL = 0x2a2c2e;
const BRASS = 0xb8935a;
const PAPER = [0xd9cdb8, 0x7b8f8a, 0xb9674a, 0x34424c, 0xe8e0d0, 0x9a8a6c, 0x5d7281];

/** Living room at the front right (x 0.415 to 5.28, y 1.01 to 5.96): sofa on the outer wall, television opposite. */
export function living(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, FLOOR);
  const { face, bar, rod, board, cushion, pillow, turned, leaf, books } = kit(patch);
  const p = (x: number, y: number, z: number): Vec3 => [x, y, FLOOR + z];

  // Skirting boards.
  const skirt = 0.012;
  for (const y of [[1.02, 1.36], [2.26, 8.49]] as Span[]) place([PARTY_WALL[1], PARTY_WALL[1] + skirt], y, [0, 0.1], WHITE);
  place([1.4, 5.28], [5.96 - skirt, 5.96], [0, 0.1], WHITE);
  place([5.28 - skirt, 5.28], [1.02, 5.96], [0, 0.1], WHITE);
  // Switches by the doors.
  for (const y of [2.36, 2.45]) {
    place([PARTY_WALL[1], PARTY_WALL[1] + 0.008], [y, y + 0.075], [1.15, 1.27], WHITE);
    place([PARTY_WALL[1] + 0.008, PARTY_WALL[1] + 0.012], [y + 0.022, y + 0.053], [1.18, 1.24], 0xdcd9d2);
  }

  // Rug with a border, a pattern of small lozenges and fringes at both ends.
  const [rugX, rugY]: [Span, Span] = [[2.35, 4.62], [2.35, 5.15]];
  place(rugX, rugY, [0, 0.01], 0xe3d9c7);
  place([rugX[0] + 0.1, rugX[1] - 0.1], [rugY[0] + 0.1, rugY[1] - 0.1], [0.01, 0.0115], 0x9aa79a);
  place([rugX[0] + 0.125, rugX[1] - 0.125], [rugY[0] + 0.125, rugY[1] - 0.125], [0.0115, 0.013], 0xe9e1d2);
  for (let i = 0; i < 9; i++)
    for (let k = 0; k < 12; k++) {
      const [x, y, r] = [rugX[0] + 0.27 + i * 0.216, rugY[0] + 0.24 + k * 0.211, (i + k) % 2 ? 0.055 : 0.035];
      face([p(x - r, y, 0.014), p(x, y - r * 1.4, 0.014), p(x + r, y, 0.014), p(x, y + r * 1.4, 0.014)], (i + k) % 2 ? 0xb9ab93 : 0xb98a70);
    }
  for (let i = 0; i < 76; i++) for (const [edge, way] of [[rugY[0], -1], [rugY[1], 1]]) {
    const x = rugX[0] + 0.01 + i * 0.03;
    place([x, x + 0.012], way > 0 ? [edge, edge + 0.05] : [edge - 0.05, edge], [0, 0.005], CREAM);
  }

  // ---- Sofa for three, 240 x 92 cm. Its axes: width towards the back wall, depth towards the outer wall. ----
  const sofa: Frame = { origin: p(4.34, 2.5, 0), along: [0, 1, 0], across: [1, 0, 0], out: [0, 0, 1] };
  const LONG = 2.4;
  cushion(sofa, [0.02, LONG - 0.02], [0.05, 0.9], [0.13, 0.31], 0.03, LINEN);
  cushion(sofa, [0.04, LONG - 0.04], [0.72, 0.91], [0.2, 0.76], 0.045, LINEN);
  for (const u of [0, LONG - 0.19]) {
    cushion(sofa, [u, u + 0.19], [0.02, 0.91], [0.12, 0.6], 0.06, LINEN);
    // Seams on the front of the arms.
    for (const w of [0.035, 0.155]) bar(at(sofa, u + w, 0.021, 0.18), at(sofa, u + w, 0.021, 0.54), 0.005, SEAM);
  }
  const seat = (LONG - 0.38) / 3;
  for (let i = 0; i < 3; i++) {
    const u = 0.19 + i * seat;
    cushion(sofa, [u + 0.004, u + seat - 0.004], [0, 0.74], [0.3, 0.47], 0.055, LINEN);
    for (const d of [0.345, 0.425]) bar(at(sofa, u + 0.05, 0.001, d), at(sofa, u + seat - 0.05, 0.001, d), 0.006, SEAM);
    const back = leaning(sofa, u, 0.56, 0.46, 0.2);
    cushion(back, [0.006, seat - 0.006], [-0.02, 0.17], [0, 0.45], 0.07, LINEN);
    bar(at(back, 0.07, -0.021, 0.225), at(back, seat - 0.07, -0.021, 0.225), 0.004, SEAM);
    turnedButton(at(back, seat / 2, -0.021, 0.225), back);
  }
  function turnedButton(point: Vec3, frame: Frame) {
    rod(point, add(point, mul(frame.across, -0.006)), 0.013, SEAM, 10);
  }
  for (const u of [0.1, LONG - 0.1]) for (const v of [0.12, 0.82]) rod(at(sofa, u, v, 0), at(sofa, u, v, 0.14), 0.022, OAK_DARK, 12);
  // Scatter cushions.
  for (const [u, v, half, turn, colour, stripe] of [[0.38, 0.48, 0.22, 0.25, SAGE, undefined], [0.64, 0.4, 0.18, -0.12, CREAM, CLAY], [2.02, 0.47, 0.22, -0.28, CLAY, undefined], [1.76, 0.4, 0.17, 0.1, SAGE, CREAM]] as const) {
    const upright: Frame = { origin: at(sofa, u, v, 0.45 + half), along: [Math.sin(turn), Math.cos(turn), 0], across: [Math.cos(turn), -Math.sin(turn), 0], out: [0, 0, 1] };
    const tilted = leaning(upright, 0, 0, 0, 0.3);
    pillow(tilted, half, 0.075, colour, stripe);
  }
  // Knitted blanket over the arm at the window side, with fringes.
  const drape: [number, number][] = [[-0.012, 0.2], [-0.012, 0.56], [0.02, 0.608], [0.095, 0.614], [0.17, 0.608], [0.2, 0.56], [0.202, 0.482]];
  for (let k = 1; k < drape.length; k++)
    for (let i = 0; i < 16; i++) {
      const [v, w] = [0.16 + i * 0.03, 0.19 + i * 0.03];
      const lift = (i % 2) * 0.003;
      const [[a, b], [c, d]] = [drape[k - 1], drape[k]];
      face([at(sofa, a - lift, v, b + lift), at(sofa, a - lift, w, b + lift), at(sofa, c - lift, w, d + lift), at(sofa, c - lift, v, d + lift)], [0x9fb0ae, 0x9fb0ae, 0xe6ddcc, 0x9fb0ae][Math.floor(i / 4)], i % 2 ? 1 : 0.93);
    }
  for (let i = 0; i < 24; i++) bar(at(sofa, -0.013, 0.17 + i * 0.02, 0.2), at(sofa, -0.013, 0.17 + i * 0.02, 0.145), 0.006, 0xe6ddcc);

  // ---- Coffee table with a rounded top and a slatted shelf. ----
  const [tx, ty] = [3.5, 3.7];
  const table = standing(tx, ty, Math.PI / 2);
  const rounded = (u: number) => 0.31 - 0.14 * (1 - Math.sqrt(Math.max(0, 1 - Math.max(0, (Math.abs(u) - 0.52) / 0.14) ** 2)));
  board(table, [-0.66, 0.66], (u) => -rounded(u), rounded, [0.385, 0.42], OAK, 48);
  board(table, [-0.645, 0.645], (u) => -rounded(u) + 0.012, (u) => rounded(u) - 0.012, [0.375, 0.385], OAK_DARK, 48);
  for (const v of [-0.22, -0.13, -0.02, 0.09, 0.2]) board(table, [-0.62, 0.6], (u) => v + 0.012 * Math.sin(u * 5 + v * 30), (u) => v + 0.0025 + 0.012 * Math.sin(u * 5 + v * 30), [0.42, 0.4204], OAK_DARK, 14);
  for (const u of [-0.53, 0.53]) for (const v of [-0.22, 0.22]) rod(at(table, u * 1.04, v * 1.06, 0.012), at(table, u, v, 0.38), 0.021, OAK_DARK, 12);
  for (const u of [-0.53, 0.53]) bar(at(table, u, -0.22, 0.17), at(table, u, 0.22, 0.17), 0.024, OAK_DARK);
  for (let i = 0; i < 8; i++) bar(at(table, -0.55, -0.196 + i * 0.056, 0.188), at(table, 0.55, -0.196 + i * 0.056, 0.188), 0.016, OAK);
  // On the shelf: magazines and a basket.
  for (let i = 0; i < 5; i++) place([tx - 0.12, tx + 0.11], [ty - 0.45 + 0.01 * (i % 3), ty - 0.16 + 0.01 * (i % 3)], [0.197 + i * 0.009, 0.205 + i * 0.009], PAPER[(i * 2) % 7]);
  for (let k = 0; k < 7; k++) place([tx - 0.15 - 0.002 * (k % 2), tx + 0.15 + 0.002 * (k % 2)], [ty + 0.12, ty + 0.44], [0.197 + k * 0.018, 0.213 + k * 0.018], k % 2 ? 0xb48d5c : 0xc9a472);
  // On top: tray with a teapot and two cups, books with a pair of glasses, a bowl, a vase with twigs, remote controls.
  oval([tx - 0.02, ty + 0.3], [0.17, 0.17], [0.421, 0.432], OAK_DARK);
  turned(tx - 0.02, ty + 0.3, [[0.17, 0.432], [0.175, 0.452], [0.165, 0.452], [0.16, 0.433]], OAK_DARK, 28);
  turned(tx + 0.03, ty + 0.35, [[0.035, 0.433], [0.062, 0.455], [0.066, 0.485], [0.045, 0.52], [0.03, 0.526], [0.012, 0.53], [0.012, 0.545], [0, 0.548]], 0x55686a);
  bar(p(tx - 0.03, ty + 0.35, 0.475), p(tx - 0.075, ty + 0.35, 0.51), 0.014, 0x55686a);
  for (let i = 0; i < 8; i++) {
    const arc = (n: number) => p(tx + 0.03, ty + 0.35 - 0.055 * Math.cos((n / 8) * Math.PI), 0.51 + 0.07 * Math.sin((n / 8) * Math.PI));
    bar(arc(i), arc(i + 1), 0.007, OAK_DARK);
  }
  for (const [x, y] of [[tx - 0.1, ty + 0.25], [tx + 0.03, ty + 0.2]]) {
    turned(x, y, [[0.022, 0.433], [0.034, 0.452], [0.036, 0.478], [0.032, 0.478], [0.03, 0.466], [0, 0.466]], 0xdfe3dd, 16);
    oval([x, y], [0.031, 0.031], [0.465, 0.467], 0x9a6a34);
  }
  for (const [i, [w, l, colour]] of ([[0.2, 0.27, 0x4f6a72], [0.18, 0.25, CREAM], [0.15, 0.21, CLAY]] as const).entries()) {
    const book = standing(tx + 0.05, ty - 0.32, 1.5 + i * 0.12, 0.421 + i * 0.026);
    board(book, [-l / 2, l / 2], () => -w / 2, () => w / 2, [0, 0.025], colour, 1);
    board(book, [-l / 2 - 0.001, l / 2 + 0.001], () => -w / 2 - 0.001, () => w / 2 - 0.012, [0.004, 0.021], 0xf4efe4, 1);
  }
  turned(tx - 0.16, ty - 0.2, [[0.03, 0.421], [0.06, 0.44], [0.075, 0.475], [0.07, 0.475], [0.055, 0.445], [0, 0.44]], 0xe9e4da);
  for (const [i, colour] of [0xc9572f, 0xd98a34, 0x8ea04c].entries()) for (const r of [0.026]) turned(tx - 0.16 + 0.03 * Math.cos(i * 2.1), ty - 0.2 + 0.03 * Math.sin(i * 2.1), [[0, 0.45], [r * 0.8, 0.458], [r, 0.474], [r * 0.75, 0.492], [0, 0.498]], colour, 12);
  turned(tx + 0.13, ty - 0.02, [[0.03, 0.421], [0.05, 0.46], [0.045, 0.51], [0.02, 0.555], [0.017, 0.59], [0.022, 0.6]], 0xd8cfc0);
  for (let i = 0; i < 6; i++) {
    const [a, reach] = [i * 1.05 + 0.4, 0.09 + 0.05 * random(i)];
    const tip = p(tx + 0.13 + reach * Math.cos(a), ty - 0.02 + reach * Math.sin(a), 0.86 + 0.16 * random(i + 9));
    bar(p(tx + 0.13, ty - 0.02, 0.57), tip, 0.0045, 0x7a5f42);
    for (let k = 2; k < 7; k++) {
      const stalk = add(mul(p(tx + 0.13, ty - 0.02, 0.57), 1 - k / 6.5), mul(tip, k / 6.5));
      leaf(stalk, add(stalk, [0.055 * Math.cos(a + k * 2), 0.055 * Math.sin(a + k * 2), 0.025]), 0.013, k % 2 ? 0x8fa283 : 0xa5b497);
    }
  }
  for (const [i, y] of [ty - 0.06, ty + 0.0].entries()) {
    place([tx - 0.24, tx - 0.09], [y, y + 0.038], [0.4205, 0.436], CHARCOAL);
    for (let k = 0; k < 6; k++) place([tx - 0.23 + k * 0.021, tx - 0.218 + k * 0.021], [y + 0.012, y + 0.026], [0.436, 0.438], k ? 0x8c8f91 : i ? CLAY : 0xc23a2e);
  }

  // ---- Armchair with an oak frame at the window, turned to the table. ----
  const chair = standing(4.42, 1.82, 0.5);
  for (const u of [-0.35, 0.35]) {
    rod(at(chair, u, 0.32, 0), at(chair, u, 0.29, 0.56), 0.019, OAK, 12);
    rod(at(chair, u, -0.4, 0), at(chair, u, -0.3, 0.56), 0.019, OAK, 12);
    rod(at(chair, u, -0.3, 0.5), at(chair, u, -0.44, 0.86), 0.017, OAK, 12);
    board(chair, [u - 0.035, u + 0.035], () => -0.36, () => 0.36, [0.555, 0.58], OAK, 1);
    bar(at(chair, u, -0.34, 0.24), at(chair, u, 0.31, 0.27), 0.03, OAK);
  }
  for (const [v, d] of [[-0.33, 0.25], [0.29, 0.28]]) bar(at(chair, -0.35, v, d), at(chair, 0.35, v, d), 0.03, OAK);
  for (const d of [0.6, 0.72, 0.84]) bar(at(chair, -0.35, -0.3 - (d - 0.5) * 0.39, d), at(chair, 0.35, -0.3 - (d - 0.5) * 0.39, d), 0.022, OAK);
  cushion(leaning(chair, 0, 0, 0.29, -0.05), [-0.315, 0.315], [-0.3, 0.33], [0, 0.14], 0.05, SAGE);
  cushion(leaning(chair, 0, -0.3, 0.41, -0.36), [-0.305, 0.305], [0, 0.13], [0, 0.48], 0.055, SAGE);
  const loose = leaning(chair, 0.05, -0.12, 0.58, -0.4);
  pillow(loose, 0.16, 0.055, CREAM, CLAY);

  // ---- Television wall: oak slats, floating shelf and a low cabinet. ----
  const wall = PARTY_WALL[1];
  const [from, to] = [2.7, 4.8];
  place([wall, wall + 0.012], [from, to], [0.1, 2.42], 0x6d5238);
  const slats = 58;
  for (let i = 0; i < slats; i++) {
    const y = from + (i * (to - from - 0.022)) / (slats - 1);
    place([wall + 0.012, wall + 0.034], [y, y + 0.022], [0.1, 2.42], i % 3 ? OAK : 0xbd9464);
  }
  const face0 = wall + 0.034;
  // 65 inch television on its bracket, and a sound bar.
  place([face0, 0.495], [3.45, 4.05], [0.95, 1.3], CHARCOAL);
  place([0.485, 0.525], [3.025, 4.475], [0.71, 1.54], 0x1a1b1d);
  place([0.525, 0.527], [3.032, 4.468], [0.722, 1.533], 0x25303a);
  // A dim reflection of the window on the glass.
  face([p(0.5275, 3.05, 1.52), p(0.5275, 3.42, 1.52), p(0.5275, 3.2, 0.74), p(0.5275, 3.05, 0.74)], 0x2d3a45);
  face([p(0.5275, 3.5, 1.52), p(0.5275, 3.62, 1.52), p(0.5275, 3.4, 0.74), p(0.5275, 3.28, 0.74)], 0x2d3a45);
  place([0.525, 0.529], [3.735, 3.765], [0.713, 0.718], 0xb23a30);
  place([0.55, 0.65], [3.25, 4.25], [0.475, 0.54], CHARCOAL);
  for (let i = 0; i < 48; i++) place([0.65, 0.653], [3.262 + i * 0.0205, 3.274 + i * 0.0205], [0.48, 0.535], 0x474a4d);
  // Cabinet of 200 x 40 cm: reeded doors at the sides, an open bay with the equipment in the middle.
  const [near, deep] = [face0 + 0.002, 0.85];
  const [c, C] = [2.75, 4.75];
  place([near, deep], [c, C], [0.45, 0.475], OAK);
  place([near, deep], [c, C], [0.12, 0.14], OAK);
  for (const y of [c, 3.38, 4.1, C - 0.02]) place([near, deep], [y, y + 0.02], [0.14, 0.45], OAK);
  place([near, near + 0.012], [c, C], [0.14, 0.45], OAK_DARK);
  for (const [a, b] of [[c + 0.02, 3.38], [4.12, C - 0.02]]) {
    const half = (a + b) / 2;
    for (const [s, e] of [[a, half], [half, b]]) {
      place([deep - 0.02, deep - 0.004], [s + 0.002, e - 0.002], [0.142, 0.448], OAK);
      for (let u = s + 0.008; u < e - 0.016; u += 0.0185) place([deep - 0.004, deep + 0.004], [u, u + 0.011], [0.146, 0.444], OAK);
    }
    for (const u of [half - 0.03, half + 0.03]) rod(p(deep + 0.004, u, 0.3), p(deep + 0.022, u, 0.3), 0.009, BRASS, 12);
  }
  place([near + 0.012, deep - 0.02], [3.4, 4.1], [0.285, 0.3], OAK);
  place([0.51, 0.79], [3.46, 3.86], [0.3, 0.355], CHARCOAL);
  place([0.79, 0.792], [3.48, 3.53], [0.32, 0.335], 0x7fb7d8);
  place([0.55, 0.78], [3.92, 4.06], [0.3, 0.33], WHITE);
  books(place, false, [3.42, 3.74], [0.55, 0.77], 0.14, 0.135, 11);
  place([0.55, 0.79], [3.78, 4.07], [0.14, 0.24], 0xc9a472);
  for (const y of [c + 0.12, C - 0.16]) for (const x of [near + 0.05, deep - 0.09]) rod(p(x + 0.02, y + 0.02, 0), p(x + 0.02, y + 0.02, 0.12), 0.016, CHARCOAL, 12);
  // On the cabinet: a ceramic lamp, a trailing plant, and a stack of books with a stone.
  turned(0.65, 2.92, [[0.05, 0.475], [0.075, 0.52], [0.07, 0.57], [0.03, 0.62], [0.012, 0.64], [0.012, 0.68]], 0xcfc4b0);
  turned(0.65, 2.92, [[0.115, 0.66], [0.085, 0.83], [0.08, 0.83], [0.11, 0.66]], 0xfbf1da, 24);
  turned(0.65, 4.62, [[0.045, 0.475], [0.07, 0.5], [0.075, 0.57], [0.068, 0.57], [0.065, 0.555], [0, 0.555]], WHITE);
  for (let i = 0; i < 30; i++) {
    const [a, r] = [i * 2.4, 0.05 + 0.1 * random(i + 3)];
    const root = p(0.65 + 0.02 * Math.cos(a), 4.62 + 0.02 * Math.sin(a), 0.56);
    const tip = p(0.65 + r * Math.cos(a), 4.62 + r * Math.sin(a), 0.6 + 0.14 * random(i + 31) - r * 0.4);
    leaf(root, tip, 0.026, [0x5f8058, 0x739466, 0x4f7050][i % 3]);
  }
  for (const [i, colour] of [0x34424c, 0xd9cdb8, 0xb9674a].entries()) place([0.57 + 0.01 * i, 0.77 - 0.01 * i], [4.33, 4.5 - 0.012 * i], [0.475 + i * 0.024, 0.498 + i * 0.024], colour);
  // Air conditioner above the slats.
  cushion(standing(wall + 0.125, 3.75, Math.PI / 2), [-0.44, 0.44], [-0.115, 0.115], [2.5, 2.79], 0.03, WHITE);
  place([wall + 0.15, wall + 0.243], [3.35, 4.15], [2.502, 2.506], 0x8f9496);
  for (let i = 0; i < 3; i++) place([wall + 0.239, wall + 0.2415], [3.34, 4.16], [2.53 + i * 0.012, 2.534 + i * 0.012], 0xc9c8c3);

  // ---- Sideboard on the wall to the stairs, with three pictures. ----
  const back = 5.96;
  const [s, e] = [1.95, 3.85];
  const top = 0.78;
  place([s, e], [back - 0.4, back - 0.014], [0.2, top - 0.025], OAK);
  place([s - 0.01, e + 0.01], [back - 0.41, back - 0.014], [top - 0.025, top], OAK_DARK);
  for (let i = 0; i < 4; i++) {
    const x = s + 0.01 + i * ((e - s - 0.02) / 4);
    const X = x + (e - s - 0.02) / 4;
    if (i === 1 || i === 2) {
      // Doors with cane panels.
      place([x + 0.003, X - 0.003], [back - 0.416, back - 0.4], [0.21, top - 0.035], OAK);
      place([x + 0.05, X - 0.05], [back - 0.418, back - 0.416], [0.26, top - 0.085], 0xe2cfa6);
      for (let u = x + 0.06; u < X - 0.055; u += 0.02) place([u, u + 0.004], [back - 0.42, back - 0.418], [0.26, top - 0.085], 0xb99a69);
      for (let z = 0.27; z < top - 0.09; z += 0.02) place([x + 0.05, X - 0.05], [back - 0.42, back - 0.418], [z, z + 0.004], 0xc4a674);
      place(i === 1 ? [X - 0.032, X - 0.02] : [x + 0.02, x + 0.032], [back - 0.432, back - 0.416], [0.42, 0.56], BRASS);
    } else
      for (let k = 0; k < 3; k++) {
        const z = 0.21 + k * 0.1785;
        place([x + 0.003, X - 0.003], [back - 0.416, back - 0.4], [z, z + 0.1745], OAK);
        place([(x + X) / 2 - 0.06, (x + X) / 2 + 0.06], [back - 0.43, back - 0.416], [z + 0.11, z + 0.12], BRASS);
      }
  }
  for (const x of [s + 0.1, e - 0.1]) for (const y of [back - 0.35, back - 0.07]) rod(p(x, y, 0), p(x, y, 0.2), 0.018, OAK_DARK, 12);
  // Record player with a record, records next to it, a lamp, a vase and a bowl.
  place([2.02, 2.46], [back - 0.37, back - 0.03], [top + 0.012, top + 0.1], OAK_DARK);
  for (const x of [2.05, 2.4]) for (const y of [back - 0.34, back - 0.09]) place([x, x + 0.03], [y, y + 0.03], [top, top + 0.012], CHARCOAL);
  oval([2.2, back - 0.2], [0.15, 0.15], [top + 0.1, top + 0.112], 0x8d9294);
  oval([2.2, back - 0.2], [0.147, 0.147], [top + 0.112, top + 0.115], 0x18191a);
  oval([2.2, back - 0.2], [0.05, 0.05], [top + 0.115, top + 0.116], CLAY);
  oval([2.2, back - 0.2], [0.004, 0.004], [top + 0.116, top + 0.125], 0xc9cbcc);
  oval([2.4, back - 0.08], [0.025, 0.025], [top + 0.1, top + 0.13], 0x8d9294);
  bar(p(2.4, back - 0.08, top + 0.135), p(2.39, back - 0.27, top + 0.13), 0.008, 0xc9cbcc);
  bar(p(2.39, back - 0.27, top + 0.13), p(2.33, back - 0.3, top + 0.122), 0.012, 0xc9cbcc);
  books(place, true, [2.52, 2.72], [back - 0.04, back - 0.35], top, 0.315, 47);
  turned(2.98, back - 0.2, [[0.075, top], [0.075, top + 0.015], [0.014, top + 0.03], [0.014, top + 0.3]], BRASS);
  turned(2.98, back - 0.2, [[0.15, top + 0.26], [0.1, top + 0.46], [0.095, top + 0.46], [0.145, top + 0.26]], 0xfbf1da, 28);
  turned(3.68, back - 0.2, [[0.05, top], [0.085, top + 0.07], [0.08, top + 0.15], [0.035, top + 0.22], [0.04, top + 0.25]], 0x6f8284, 24);
  for (let i = 0; i < 9; i++) {
    const [a, r] = [i * 0.7, 0.07 + 0.11 * random(i + 71)];
    const tip = p(3.68 + r * Math.cos(a), back - 0.2 + r * 0.7 * Math.sin(a), top + 0.5 + 0.16 * random(i + 81));
    bar(p(3.68, back - 0.2, top + 0.2), tip, 0.004, 0x9a835c);
    // Seed heads of pampas grass.
    for (let k = 0; k < 5; k++) leaf(add(tip, [0, 0, -0.03 * k]), add(tip, [0.028 * Math.cos(k * 2.4 + a), 0.028 * Math.sin(k * 2.4 + a), 0.05 - 0.03 * k]), 0.013, k % 2 ? 0xe5d4b4 : 0xd6c19b);
  }
  turned(3.35, back - 0.2, [[0.04, top], [0.1, top + 0.03], [0.125, top + 0.065], [0.118, top + 0.065], [0.09, top + 0.035], [0, top + 0.02]], CREAM, 24);

  /** Framed picture on the back wall, painted by `paint` in a frame of 0 to 1. */
  function picture([x, X]: Span, [z, Z]: Span, paint: (spot: (a: number, b: number, layer: number) => Vec3) => void) {
    const edge = 0.022;
    place([x, X], [back - 0.012, back - 0.002], [z, Z], 0xf6f2ea);
    for (const [u, w] of [[[x, x + edge], [z, Z]], [[X - edge, X], [z, Z]], [[x, X], [z, z + edge]], [[x, X], [Z - edge, Z]]] as [Span, Span][]) place(u, [back - 0.03, back - 0.002], w, OAK_DARK);
    const mat = 0.085;
    paint((a, b, layer) => p(x + mat + (X - x - 2 * mat) * a, back - 0.0135 - 0.0012 * layer, z + mat + (Z - z - 2 * mat) * b));
  }
  /** Hills: strips below a wavy line. */
  const hill = (spot: (a: number, b: number, layer: number) => Vec3, line: (a: number) => number, layer: number, colour: number) => {
    for (let i = 0; i < 20; i++) face([spot(i / 20, 0, layer), spot((i + 1) / 20, 0, layer), spot((i + 1) / 20, line((i + 1) / 20), layer), spot(i / 20, line(i / 20), layer)], colour);
  };
  const disc = (spot: (a: number, b: number, layer: number) => Vec3, a: number, b: number, r: number, stretch: number, layer: number, colour: number) => {
    const rim = (i: number) => spot(a + r * Math.cos((i / 24) * 2 * Math.PI), b + r * stretch * Math.sin((i / 24) * 2 * Math.PI), layer);
    for (let i = 0; i < 24; i += 2) face([spot(a, b, layer), rim(i), rim(i + 1), rim(i + 2)], colour);
  };
  const heights: Span = [1.42, 2.12];
  picture([2.02, 2.54], heights, (spot) => {
    hill(spot, () => 1, 0, 0xefe3cf);
    disc(spot, 0.62, 0.74, 0.16, 0.66, 1, CLAY);
    hill(spot, (a) => 0.5 + 0.09 * Math.sin(a * 5 + 1), 2, 0xb8c2b4);
    hill(spot, (a) => 0.36 + 0.08 * Math.sin(a * 6 + 3), 3, SAGE);
    hill(spot, (a) => 0.18 + 0.06 * Math.sin(a * 4 + 5), 4, 0x55685a);
  });
  picture([2.64, 3.16], heights, (spot) => {
    hill(spot, () => 1, 0, 0xf1eadd);
    disc(spot, 0.45, 0.62, 0.3, 0.66, 1, 0x7b8f8a);
    disc(spot, 0.62, 0.42, 0.26, 0.66, 2, 0xd8a77c);
    disc(spot, 0.36, 0.3, 0.16, 0.66, 3, 0x34424c);
  });
  picture([3.26, 3.78], heights, (spot) => {
    hill(spot, () => 1, 0, 0xe7ebe8);
    hill(spot, (a) => 0.56 + 0.02 * Math.sin(a * 9), 1, 0x8fa9b1);
    hill(spot, (a) => 0.44 + 0.025 * Math.sin(a * 7 + 2), 2, 0x5d7f8b);
    hill(spot, (a) => 0.24 + 0.06 * Math.sin(a * 3 + 0.6), 3, 0xe0cfab);
    disc(spot, 0.3, 0.8, 0.09, 0.66, 1, 0xf6d9a4);
  });

  // ---- Side table with a lamp at the end of the sofa, and a fiddle-leaf fig in the corner. ----
  const [ax, ay] = [4.98, 5.16];
  oval([ax, ay], [0.21, 0.21], [0.5, 0.52], OAK);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.4;
    rod(p(ax + 0.17 * Math.cos(a), ay + 0.17 * Math.sin(a), 0), p(ax + 0.09 * Math.cos(a), ay + 0.09 * Math.sin(a), 0.5), 0.013, OAK_DARK, 10);
  }
  turned(ax + 0.03, ay + 0.02, [[0.07, 0.52], [0.09, 0.56], [0.085, 0.64], [0.03, 0.72], [0.012, 0.74], [0.012, 0.84]], CLAY);
  turned(ax + 0.03, ay + 0.02, [[0.17, 0.8], [0.115, 1.04], [0.11, 1.04], [0.165, 0.8]], 0xfbf1da, 28);
  place([ax - 0.17, ax - 0.06], [ay - 0.12, ay + 0.04], [0.52, 0.54], 0x5d7281);
  const [fx, fy] = [4.86, 5.68];
  turned(fx, fy, [[0.12, 0], [0.165, 0.34], [0.15, 0.34], [0.14, 0.3], [0, 0.3]], 0xd8d2c6, 28);
  for (let k = 0; k < 6; k++) turned(fx, fy, [[0.128 + k * 0.0065, 0.05 + k * 0.045], [0.131 + k * 0.0065, 0.056 + k * 0.045]], 0xb9b1a2, 28);
  oval([fx, fy], [0.135, 0.135], [0.29, 0.302], 0x4f3f30);
  const trunk: Vec3[] = [p(fx, fy, 0.3), p(fx + 0.03, fy - 0.02, 0.75), p(fx - 0.01, fy - 0.03, 1.2), p(fx + 0.02, fy - 0.02, 1.68)];
  for (let i = 1; i < 4; i++) rod(trunk[i - 1], trunk[i], 0.014 - 0.002 * i, 0x7a634a, 8);
  for (let i = 0; i < 46; i++) {
    const level = 0.72 + (i / 46) * 1.0;
    const [a, reach] = [i * 2.4, 0.17 + 0.13 * Math.sin((0.15 + 0.75 * (i / 46)) * Math.PI)];
    const root = p(fx + 0.01, fy - 0.02, level);
    // The leaves stay clear of both walls.
    const tip = p(Math.min(5.26, fx + reach * Math.cos(a)), Math.min(5.93, fy + reach * Math.sin(a)), level + 0.09 + 0.05 * random(i));
    leaf(root, tip, 0.088, [0x4f7348, 0x5e8453, 0x446640, 0x6b9160][i % 4]);
  }

  // Curtain rod with rings over the two curtains at the window.
  rod(p(1.8, 1.165, 2.6), p(4.9, 1.165, 2.6), 0.013, BRASS, 12);
  for (const x of [1.8, 4.9]) rod(p(x - 0.02, 1.165, 2.6), p(x + 0.02, 1.165, 2.6), 0.024, BRASS, 12);
  // Doormat inside the front door.
  place([0.72, 1.58], [1.45, 1.95], [0, 0.012], 0x7d6f5c);
  place([0.76, 1.54], [1.49, 1.91], [0.012, 0.013], 0x9a8b74);
  return patch;
}

/** Lights and trims below the ceiling of the living room, which plan views leave out. */
export function livingCeiling(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, FLOOR);
  const { rod, turned } = kit(patch);
  const p = (x: number, y: number, z: number): Vec3 => [x, y, FLOOR + z];
  const HIGH = 3.01;
  // Cornice.
  for (const [depth, low] of [[0.05, HIGH - 0.03], [0.025, HIGH - 0.07]]) {
    place([PARTY_WALL[1], PARTY_WALL[1] + depth], [1.03, 5.96], [low, HIGH - 0.001], WHITE);
    place([5.28 - depth, 5.28], [1.03, 5.96], [low, HIGH - 0.001], WHITE);
    place([1.4, 5.28], [5.96 - depth, 5.96], [low, HIGH - 0.001], WHITE);
    place([PARTY_WALL[1], 5.28], [1.03, 1.03 + depth], [low, HIGH - 0.001], WHITE);
  }
  // Pendant over the coffee table: a slatted oak shade around a paper cylinder.
  const [x, y] = [3.5, 3.7];
  oval([x, y], [0.06, 0.06], [HIGH - 0.03, HIGH], CHARCOAL);
  rod(p(x, y, 2.47), p(x, y, HIGH - 0.02), 0.005, CHARCOAL, 8);
  turned(x, y, [[0, 2.45], [0.17, 2.45], [0.19, 2.42], [0.19, 2.2], [0.17, 2.17], [0, 2.17]], 0xfff4dc, 28);
  for (const [z, r] of [[2.47, 0.24], [2.31, 0.29], [2.14, 0.24]]) turned(x, y, [[r, z], [r, z + 0.018], [r - 0.012, z + 0.018], [r - 0.012, z], [r, z]], OAK_DARK, 36);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * 2 * Math.PI;
    const spot = (r: number, z: number) => p(x + r * Math.cos(a), y + r * Math.sin(a), z);
    rod(spot(0.236, 2.48), spot(0.286, 2.32), 0.006, OAK, 6);
    rod(spot(0.286, 2.32), spot(0.236, 2.15), 0.006, OAK, 6);
  }
  for (const a of [0, 2.094, 4.189]) rod(p(x, y, 2.478), p(x + 0.236 * Math.cos(a), y + 0.236 * Math.sin(a), 2.478), 0.005, OAK_DARK, 6);
  // Downlights.
  for (const u of [1.1, 4.7]) for (const v of [1.9, 3.5, 5.1]) {
    oval([u, v], [0.055, 0.055], [HIGH - 0.008, HIGH - 0.001], WHITE);
    oval([u, v], [0.04, 0.04], [HIGH - 0.01, HIGH - 0.008], 0xfff6e2);
  }
  return patch;
}
