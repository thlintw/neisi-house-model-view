import { kitAt } from './furnish.ts';
import { PARTY_WALL } from './interior.ts';
import type { Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import { at, type Span } from './shapes.ts';

const FLOOR = 0.13;
/** Inner faces of the garage. The Tiguan ends at y = 6.62 and the Solterra at 7.68, so deep things stand behind the first only. */
const WALL = { left: -5.28, right: PARTY_WALL[0], back: 8.5 };
const CEILING = 3.03;

const STEEL = 0xa9adae;
const FRAME = 0x45494b;
const CHARCOAL = 0x2f3133;
const RUBBER = 0x26282a;
const PLY = 0xcfab7c;
const PLY_DARK = 0xa37c50;
const WHITE = 0xf1efea;
const TEAL = 0x4f757d;
const RED = 0xa8443a;
const MUSTARD = 0xd3a245;
const SAGE = 0x8a9d84;
const SAND = 0xd8d3c7;
const GLOW = 0xfffaf0;
const p = (x: number, y: number, z: number): Vec3 => [x, y, FLOOR + z];

/** Storage along the back of the garage: a steel rack, a tool bench, a charger and a bicycle over a slim cabinet. */
export function garage(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, bar, rod, cushion, turned, stand } = kitAt(patch, FLOOR);
  const { left, right, back } = WALL;

  /** Ring in an upright plane along x, from short rods. */
  function hoop(x: number, y: number, z: number, radius: number, thick: number, colour: number, count = 32) {
    const spot = (i: number) => p(x + radius * Math.cos((i / count) * 2 * Math.PI), y, z + radius * Math.sin((i / count) * 2 * Math.PI));
    for (let i = 0; i < count; i++) rod(spot(i), spot(i + 1), thick, colour, 8);
  }
  /** Bottle or can with a neck. */
  const bottle = (x: number, y: number, z: number, r: number, h: number, colour: number, cap: number) => {
    turned(x, y, [[0, z], [r, z], [r, z + h * 0.72], [r * 0.4, z + h * 0.86], [r * 0.4, z + h * 0.9]], colour, 16);
    turned(x, y, [[r * 0.45, z + h * 0.88], [r * 0.45, z + h], [0, z + h]], cap, 12);
  };

  // ---- Steel rack behind the Tiguan, 50 cm deep: tyres, boxes, paint and camping gear. ----
  const rack = { x: [left + 0.03, -3.52] as Span, y: [back - 0.51, back - 0.01] as Span };
  const levels = [0.1, 0.86, 1.36, 1.86];
  const bay = (rack.x[1] - rack.x[0] - 0.045) / 2;
  for (let i = 0; i < 3; i++) for (const y of [rack.y[0], rack.y[1] - 0.045]) place([rack.x[0] + i * bay, rack.x[0] + i * bay + 0.045], [y, y + 0.045], [0, 2.4], FRAME);
  for (const z of levels) {
    for (const y of [rack.y[0] + 0.005, rack.y[1] - 0.035]) place([rack.x[0] + 0.01, rack.x[1] - 0.01], [y, y + 0.03], [z - 0.06, z - 0.018], MUSTARD);
    place(rack.x, [rack.y[0] + 0.01, rack.y[1]], [z - 0.018, z], PLY);
  }
  // A set of tyres on their rims.
  const middle = (rack.y[0] + rack.y[1]) / 2;
  for (let i = 0; i < 4; i++) {
    const x = rack.x[0] + 0.19 + i * 0.235;
    const [from, to] = [x - 0.105, x + 0.105];
    const z = levels[0] + 0.33;
    const disc = (a: number, b: number, r: number, colour: number) => rod(p(a, middle, z), p(b, middle, z), r, colour, 32);
    disc(from + 0.012, to - 0.012, 0.33, RUBBER);
    disc(from, to, 0.3, RUBBER);
    for (const s of [-0.05, 0, 0.05]) disc(x + s - 0.004, x + s + 0.004, 0.331, 0x3a3d3f);
    disc(from - 0.002, to + 0.002, 0.225, STEEL);
    disc(from - 0.003, to + 0.003, 0.19, 0x6f7577);
    disc(from - 0.006, to + 0.006, 0.05, STEEL);
  }
  /** Lidded box with grips and a label towards the room. */
  function crate(x: number, z: number, w: number, h: number, colour: number, lid = CHARCOAL) {
    const front = rack.y[0] + 0.06;
    place([x + 0.012, x + w - 0.012], [front + 0.01, rack.y[1] - 0.06], [z, z + h - 0.035], colour);
    place([x, x + w], [front, rack.y[1] - 0.05], [z + h - 0.035, z + h], lid);
    for (const u of [x + 0.03, x + w - 0.07]) place([u, u + 0.04], [front - 0.008, front + 0.01], [z + h - 0.09, z + h - 0.01], STEEL);
    place([x + w / 2 - 0.055, x + w / 2 + 0.055], [front + 0.006, front + 0.01], [z + h * 0.3, z + h * 0.3 + 0.06], WHITE);
    place([x + w / 2 - 0.035, x + w / 2 + 0.035], [front + 0.004, front + 0.006], [z + h * 0.3 + 0.025, z + h * 0.3 + 0.034], CHARCOAL);
  }
  // Beside the tyres: a jerrycan and a jack.
  const jx = rack.x[0] + 1.12;
  cushion(stand(jx + 0.12, middle), [-0.09, 0.09], [-0.17, 0.17], [levels[0], levels[0] + 0.38], 0.025, RED);
  bar(p(jx + 0.12, middle - 0.1, levels[0] + 0.42), p(jx + 0.12, middle + 0.06, levels[0] + 0.42), 0.022, RED);
  for (const y of [-0.1, 0.06]) bar(p(jx + 0.12, middle + y, levels[0] + 0.37), p(jx + 0.12, middle + y, levels[0] + 0.42), 0.022, RED);
  turned(jx + 0.12, middle + 0.13, [[0.025, levels[0] + 0.37], [0.025, levels[0] + 0.42], [0, levels[0] + 0.42]], CHARCOAL, 14);
  place([jx + 0.27, jx + 0.49], [rack.y[0] + 0.05, rack.y[1] - 0.08], [levels[0] + 0.03, levels[0] + 0.13], TEAL);
  for (const y of [rack.y[0] + 0.09, rack.y[1] - 0.13]) rod(p(jx + 0.25, y, levels[0] + 0.035), p(jx + 0.51, y, levels[0] + 0.035), 0.035, RUBBER, 16);
  turned(jx + 0.38, middle + 0.08, [[0.035, levels[0] + 0.13], [0.035, levels[0] + 0.2], [0.055, levels[0] + 0.21], [0.055, levels[0] + 0.225], [0, levels[0] + 0.225]], STEEL, 18);
  // Boxes in the middle, car care and paint above, camping gear on top.
  for (const [i, colour] of [TEAL, SAND, SAND, SAGE].entries()) crate(rack.x[0] + 0.065 + i * 0.41 + (i > 1 ? 0.03 : 0), levels[1], 0.385, 0.38, colour);
  const [l2, l3] = [levels[2], levels[3]];
  const front = rack.y[0];
  for (const [i, [r, h, colour, cap]] of ([[0.045, 0.27, 0x3f6f9c, WHITE], [0.045, 0.27, MUSTARD, CHARCOAL], [0.038, 0.24, WHITE, RED], [0.038, 0.24, SAGE, WHITE], [0.03, 0.22, CHARCOAL, RED], [0.03, 0.22, CHARCOAL, MUSTARD]] as const).entries()) bottle(rack.x[0] + 0.11 + i * 0.105, front + 0.13 + 0.05 * (i % 2), l2, r, h, colour, cap);
  for (let i = 0; i < 3; i++) cushion(stand(rack.x[0] + 0.25 + i * 0.2, front + 0.36), [-0.085, 0.085], [-0.075, 0.075], [l2, l2 + 0.1 + 0.035 * i], 0.02, [0xb7c4c2, MUSTARD, 0x9db0b8][i]);
  for (const [x, y, z, colour] of [[0, 0.14, 0, WHITE], [0.21, 0.14, 0, TEAL], [0.42, 0.14, 0, SAND], [0.1, 0.35, 0, RED], [0.31, 0.35, 0, WHITE], [0.1, 0.35, 0.2, SAGE]] as const) {
    const [u, v, w] = [rack.x[0] + bay + 0.16 + x, front + y, l2 + z];
    turned(u, v, [[0, w], [0.088, w], [0.088, w + 0.17], [0.092, w + 0.175], [0.092, w + 0.188], [0, w + 0.184]], STEEL, 24);
    turned(u, v, [[0.0885, w + 0.04], [0.0885, w + 0.13]], colour, 24);
  }
  // Cool box, rolled tent and mats, a lantern.
  place([rack.x[0] + 0.08, rack.x[0] + 0.62], [front + 0.07, rack.y[1] - 0.07], [l3, l3 + 0.27], 0x5d8a94);
  place([rack.x[0] + 0.07, rack.x[0] + 0.63], [front + 0.06, rack.y[1] - 0.06], [l3 + 0.27, l3 + 0.33], WHITE);
  place([rack.x[0] + 0.3, rack.x[0] + 0.4], [front + 0.045, front + 0.06], [l3 + 0.25, l3 + 0.3], CHARCOAL);
  turned(rack.x[0] + 0.74, front + 0.16, [[0, l3], [0.055, l3], [0.055, l3 + 0.04], [0.045, l3 + 0.05]], CHARCOAL, 18);
  turned(rack.x[0] + 0.74, front + 0.16, [[0.045, l3 + 0.05], [0.05, l3 + 0.1], [0.045, l3 + 0.16]], GLOW, 18);
  turned(rack.x[0] + 0.74, front + 0.16, [[0.055, l3 + 0.16], [0.05, l3 + 0.19], [0, l3 + 0.21]], CHARCOAL, 18);
  for (const [y, z, r, colour] of [[0.14, 0, 0.1, SAGE], [0.35, 0, 0.1, RED], [0.245, 0.165, 0.09, TEAL]] as const) {
    const [a, b, h] = [rack.x[0] + bay + 0.1, rack.x[1] - 0.1, l3 + z + r];
    rod(p(a, front + y, h), p(b, front + y, h), r, colour, 24);
    for (const u of [a + 0.14, b - 0.16]) rod(p(u, front + y, h), p(u + 0.025, front + y, h), r + 0.004, CHARCOAL, 24);
  }

  // ---- Bench with a red tool chest and a board of tools. ----
  const bench: Span = [-3.42, -2.32];
  const face = back - 0.5;
  const TOP = 0.92;
  place([bench[0], bench[1]], [face - 0.02, back], [TOP - 0.04, TOP], PLY);
  for (const x of [bench[0] + 0.02, bench[1] - 0.07]) for (const y of [face + 0.01, back - 0.06]) place([x, x + 0.05], [y, y + 0.05], [0, TOP - 0.04], FRAME);
  place([bench[0] + 0.02, bench[1] - 0.02], [back - 0.05, back - 0.02], [0.3, 0.35], FRAME);
  const chest: Span = [bench[0] + 0.09, bench[0] + 0.72];
  place(chest, [face + 0.02, back - 0.07], [0.09, 0.84], 0x8f382f);
  for (const x of [chest[0] + 0.06, chest[1] - 0.06]) for (const y of [face + 0.08, back - 0.13]) rod(p(x - 0.018, y, 0.045), p(x + 0.018, y, 0.045), 0.045, RUBBER, 16);
  for (const [z, Z] of [[0.11, 0.34], [0.35, 0.5], [0.51, 0.62], [0.63, 0.72], [0.73, 0.82]]) {
    place([chest[0] + 0.012, chest[1] - 0.012], [face + 0.01, face + 0.02], [z, Z], RED);
    place([chest[0] + 0.05, chest[1] - 0.05], [face - 0.004, face + 0.01], [Z - 0.028, Z - 0.012], STEEL);
  }
  // Next to it a vacuum cleaner for the cars.
  const [vx, vy] = [-2.52, back - 0.27];
  turned(vx, vy, [[0, 0.05], [0.13, 0.05], [0.14, 0.09], [0.14, 0.3]], STEEL, 28);
  turned(vx, vy, [[0.145, 0.3], [0.145, 0.36], [0.12, 0.43], [0.04, 0.46], [0, 0.46]], CHARCOAL, 28);
  for (const a of [0.8, 2.36, 3.93, 5.5]) cushion(stand(vx + 0.125 * Math.cos(a), vy + 0.125 * Math.sin(a)), [-0.022, 0.022], [-0.022, 0.022], [0, 0.05], 0.018, RUBBER);
  // Vice, a tool case and a tray of screws on the bench.
  const vice = stand(-2.5, face + 0.13);
  cushion(vice, [-0.07, 0.07], [-0.07, 0.07], [TOP, TOP + 0.04], 0.015, TEAL);
  for (const [v, V] of [[-0.09, -0.035], [0.0, 0.075]]) cushion(vice, [-0.065, 0.065], [v, V], [TOP + 0.04, TOP + 0.15], 0.012, TEAL);
  rod(at(vice, 0, -0.17, TOP + 0.085), at(vice, 0, 0, TOP + 0.085), 0.012, STEEL, 12);
  rod(at(vice, -0.07, -0.16, TOP + 0.085), at(vice, 0.07, -0.16, TOP + 0.085), 0.006, STEEL, 8);
  place([-3.34, -2.94], [back - 0.33, back - 0.12], [TOP, TOP + 0.17], CHARCOAL);
  place([-3.35, -2.93], [back - 0.34, back - 0.11], [TOP + 0.17, TOP + 0.21], MUSTARD);
  bar(p(-3.22, back - 0.225, TOP + 0.245), p(-3.06, back - 0.225, TOP + 0.245), 0.022, CHARCOAL);
  for (const x of [-3.22, -3.06]) bar(p(x, back - 0.225, TOP + 0.21), p(x, back - 0.225, TOP + 0.25), 0.022, CHARCOAL);
  for (const [i, colour] of [WHITE, SAGE, MUSTARD].entries()) turned(-2.84 + i * 0.085, back - 0.13, [[0, TOP], [0.036, TOP], [0.036, TOP + 0.09], [0.03, TOP + 0.09], [0, TOP + 0.06]], colour, 18);
  // Tool board, 110 x 80 cm.
  const board = back - 0.02;
  place(bench, [board, back], [1.25, 2.05], 0x5b6467);
  for (let i = 0; i < 17; i++) for (let k = 0; k < 12; k++) place([bench[0] + 0.065 + i * 0.06, bench[0] + 0.071 + i * 0.06], [board - 0.001, board], [1.3 + k * 0.063, 1.306 + k * 0.063], CHARCOAL);
  const y = board - 0.02;
  // Spanners by size, screwdrivers, a hammer, pliers, a saw, a level and a roll of tape.
  for (let i = 0; i < 6; i++) {
    const [x, size] = [-3.35 + i * 0.062, 0.13 + 0.02 * i];
    bar(p(x, y, 1.96), p(x, y, 1.96 - size), 0.012, STEEL);
    hoop(x, y, 1.965, 0.013 + 0.001 * i, 0.005, STEEL, 12);
    for (const s of [-1, 1]) bar(p(x, y, 1.96 - size), p(x + s * 0.014, y, 1.935 - size), 0.009, STEEL);
  }
  for (let i = 0; i < 5; i++) {
    const x = -2.93 + i * 0.05;
    rod(p(x, y, 1.97), p(x, y, 1.89), 0.013, [RED, MUSTARD, TEAL, RED, MUSTARD][i], 12);
    rod(p(x, y, 1.89), p(x, y, 1.79 - 0.012 * i), 0.004, STEEL, 8);
  }
  rod(p(-2.55, y, 1.93), p(-2.55, y, 1.66), 0.013, PLY_DARK, 12);
  bar(p(-2.61, y, 1.945), p(-2.49, y, 1.945), 0.032, CHARCOAL);
  for (const [x, colour] of [[-2.42, RED], [-3.33, TEAL], [-3.21, MUSTARD]] as const) {
    const top = x > -3 ? 1.92 : 1.6;
    for (const s of [-1, 1]) {
      bar(p(x + s * 0.004, y, top), p(x + s * 0.01, y, top - 0.06), 0.014, STEEL);
      bar(p(x + s * 0.008, y, top - 0.06), p(x + s * 0.028, y, top - 0.18), 0.015, colour);
    }
  }
  const saw: Vec3[] = [p(-3.08, y, 1.61), p(-2.72, y, 1.61), p(-2.72, y, 1.53), p(-3.08, y, 1.57)];
  for (const d of [0, 0.003]) {
    const base = patch.vertices.length;
    patch.vertices.push(...saw.flatMap(([a, b, c]) => [a, b + d, c]));
    for (const t of [[0, 3, 6], [0, 6, 9]]) patch.faces.push(...t.map((n) => base + n), 0xffb6b3ae);
  }
  bar(p(-2.72, y, 1.605), p(-2.63, y, 1.605), 0.022, PLY_DARK);
  bar(p(-2.72, y, 1.525), p(-2.64, y, 1.525), 0.022, PLY_DARK);
  bar(p(-2.63, y, 1.615), p(-2.645, y, 1.515), 0.022, PLY_DARK);
  bar(p(-3.06, y, 1.4), p(-2.56, y, 1.4), 0.035, MUSTARD);
  place([-2.84, -2.78], [y - 0.019, y - 0.017], [1.39, 1.41], 0xbfd86a);
  hoop(-2.43, y, 1.5, 0.045, 0.016, WHITE, 20);
  // Light above the board.
  place([bench[0] + 0.1, bench[1] - 0.1], [back - 0.14, back - 0.09], [2.13, 2.16], FRAME);
  place([bench[0] + 0.12, bench[1] - 0.12], [back - 0.135, back - 0.095], [2.124, 2.13], GLOW);

  // ---- Wall charger for the electric Solterra, its cable hung in loops. ----
  const cx = -2.1;
  cushion(stand(cx, back - 0.055), [-0.095, 0.095], [-0.055, 0.055], [1.22, 1.55], 0.03, WHITE);
  place([cx - 0.05, cx + 0.05], [back - 0.112, back - 0.109], [1.42, 1.48], CHARCOAL);
  place([cx - 0.03, cx + 0.03], [back - 0.113, back - 0.111], [1.375, 1.381], 0x58b37a);
  for (const [r, d] of [[0.14, 0.05], [0.15, 0.075], [0.135, 0.1]]) hoop(cx, back - d, 0.98, r, 0.011, CHARCOAL, 28);
  rod(p(cx, back - 0.001, 1.115), p(cx, back - 0.13, 1.115), 0.014, STEEL, 12);
  rod(p(cx + 0.05, back - 0.07, 1.23), p(cx + 0.11, back - 0.07, 1.06), 0.011, CHARCOAL, 10);
  cushion(stand(cx + 0.02, back - 0.15), [-0.03, 0.03], [-0.03, 0.03], [0.8, 0.95], 0.02, CHARCOAL);

  // ---- In front of the Solterra only slim things: a cabinet 28 cm deep, and the bicycle on the wall above. ----
  const [c, C] = [-1.86, -0.12];
  const depth = back - 0.28;
  place([c + 0.02, C - 0.02], [depth + 0.03, back], [0, 0.07], CHARCOAL);
  place([c, C], [depth, back], [0.07, 0.88], 0xc9ccca);
  place([c - 0.008, C + 0.008], [depth - 0.015, back], [0.88, 0.905], PLY);
  for (let i = 0; i < 4; i++) {
    const w = (C - c) / 4;
    place([c + i * w + 0.003, c + (i + 1) * w - 0.003], [depth - 0.014, depth], [0.075, 0.875], [SAND, 0xdfdbd0][i % 2]);
    const grip = i % 2 ? c + i * w + 0.03 : c + (i + 1) * w - 0.045;
    place([grip, grip + 0.015], [depth - 0.03, depth - 0.014], [0.55, 0.75], CHARCOAL);
  }
  // Helmets, a pump and work gloves on top.
  for (const [x, colour] of [[-1.62, TEAL], [-1.3, WHITE]] as const) {
    turned(x, back - 0.14, [[0.115, 0.905], [0.12, 0.95], [0.1, 1.01], [0.055, 1.045], [0, 1.055]], colour, 26);
    for (const s of [-0.045, 0, 0.045]) bar(p(x + s, back - 0.2, 1.012 - Math.abs(s) * 0.25), p(x + s, back - 0.08, 1.012 - Math.abs(s) * 0.25), 0.02, CHARCOAL);
  }
  for (const [x, colour] of [[-0.42, MUSTARD], [-0.38, MUSTARD]] as const) cushion(stand(x, back - 0.13, 0.2), [-0.045, 0.045], [-0.1, 0.1], [x < -0.4 ? 0.905 : 0.93, x < -0.4 ? 0.93 : 0.955], 0.012, colour);
  rod(p(-0.95, back - 0.12, 0.93), p(-0.95, back - 0.12, 1.3), 0.018, CHARCOAL, 14);
  bar(p(-1.0, back - 0.12, 0.917), p(-0.9, back - 0.12, 0.917), 0.024, STEEL);
  rod(p(-1.03, back - 0.12, 1.31), p(-0.87, back - 0.12, 1.31), 0.014, RED, 12);

  const [bx, by, bz] = [-1.0, back - 0.19, 1.83];
  const q = (u: number, z: number, d = 0): Vec3 => p(bx + u, by + d, bz + z);
  const WHEEL = 0.33;
  const [rear, nose] = [-0.52, 0.52];
  for (const u of [rear, nose]) {
    hoop(bx + u, by, bz, WHEEL, 0.017, RUBBER, 40);
    hoop(bx + u, by, bz, WHEEL - 0.024, 0.009, STEEL, 40);
    for (let i = 0; i < 14; i++) rod(q(u, 0, i % 2 ? 0.02 : -0.02), q(u + 0.305 * Math.cos((i / 7) * Math.PI), 0.305 * Math.sin((i / 7) * Math.PI)), 0.0016, STEEL, 5);
    rod(q(u, 0, -0.045), q(u, 0, 0.045), 0.018, CHARCOAL, 12);
  }
  const [crank, saddle, head, neck] = [q(-0.1, -0.05), q(-0.23, 0.42), q(0.34, 0.45), q(0.37, 0.34)];
  for (const [a, b, r] of [[crank, saddle, 0.016], [crank, neck, 0.019], [q(-0.21, 0.36), head, 0.016], [head, neck, 0.02]] as [Vec3, Vec3, number][]) rod(a, b, r, TEAL, 14);
  for (const d of [-0.035, 0.035]) {
    rod(crank, q(rear, 0, d), 0.01, TEAL, 10);
    rod(q(-0.21, 0.36), q(rear, 0, d), 0.009, TEAL, 10);
    rod(neck, q(nose, 0, d), 0.012, TEAL, 10);
  }
  rod(saddle, q(-0.25, 0.5), 0.012, STEEL, 12);
  cushion({ origin: q(-0.25, 0.5), along: [1, 0, 0], across: [0, 1, 0], out: [0, 0, 1] }, [-0.14, 0.13], [-0.055, 0.055], [0, 0.05], 0.022, CHARCOAL);
  rod(head, q(0.31, 0.55), 0.013, STEEL, 12);
  rod(q(0.31, 0.55), q(0.38, 0.56), 0.013, STEEL, 12);
  // The handlebars are turned along the wall.
  rod(q(0.16, 0.57, -0.06), q(0.6, 0.57, 0.06), 0.012, CHARCOAL, 12);
  for (const [a, b] of [[0.13, 0.26], [0.5, 0.63]]) rod(q(a, 0.57, -0.06 + (a - 0.16) * 0.27), q(b, 0.57, -0.06 + (b - 0.16) * 0.27), 0.017, PLY_DARK, 12);
  rod(q(-0.1, -0.05, -0.045), q(-0.1, -0.05, -0.035), 0.085, CHARCOAL, 28);
  bar(q(-0.1, -0.05, -0.06), q(0.06, -0.09, -0.06), 0.016, STEEL);
  bar(q(-0.1, -0.05, 0.05), q(-0.26, -0.01, 0.05), 0.016, STEEL);
  for (const [u, z, d] of [[0.06, -0.09, -0.09], [-0.26, -0.01, 0.08]]) place([bx + u - 0.04, bx + u + 0.04], [by + d - 0.03, by + d + 0.03], [bz + z - 0.01, bz + z + 0.01], CHARCOAL);
  for (const z of [0.035, -0.135]) rod(q(-0.1, z * 1.0, -0.04), q(rear, z > 0 ? 0.04 : -0.04, -0.04), 0.004, CHARCOAL, 6);
  // Two padded hooks below the top tube.
  for (const u of [-0.1, 0.22]) {
    const z = 0.36 + ((u + 0.21) / 0.55) * 0.09 - 0.028;
    bar(q(u, z, 0.19), q(u, z, -0.05), 0.024, CHARCOAL);
    bar(q(u, z, -0.05), q(u, z + 0.05, -0.05), 0.024, CHARCOAL);
    place([bx + u - 0.03, bx + u + 0.03], [back - 0.012, back], [bz + z - 0.09, bz + z + 0.05], FRAME);
  }

  // ---- Left wall behind the Tiguan: long tools on a rail and a folding ladder. ----
  const hang = left + 0.07;
  place([left, left + 0.02], [6.78, 7.9], [1.72, 1.78], FRAME);
  const pole = (v: number, low: number, high: number, colour: number) => {
    rod(p(hang, v, low), p(hang, v, high), 0.013, colour, 12);
    bar(p(left + 0.02, v, 1.75), p(hang + 0.03, v, 1.75), 0.018, CHARCOAL);
  };
  pole(6.88, 0.45, 1.85, PLY);
  cushion(stand(hang, 6.88), [-0.03, 0.03], [-0.16, 0.16], [0.4, 0.47], 0.02, TEAL);
  cushion(stand(hang, 6.88), [-0.025, 0.025], [-0.17, 0.17], [0.24, 0.41], 0.02, 0xc9b48a);
  pole(7.18, 0.62, 1.8, PLY_DARK);
  cushion(stand(hang, 7.18), [-0.012, 0.012], [-0.11, 0.11], [0.32, 0.64], 0.011, STEEL);
  rod(p(hang, 7.12, 1.82), p(hang, 7.24, 1.82), 0.014, CHARCOAL, 12);
  // Ladder.
  for (const [v, x] of [[7.42, hang - 0.03], [7.8, hang - 0.03], [7.44, hang + 0.03], [7.78, hang + 0.03]]) bar(p(x, v, 0.16), p(x, v, 1.95), 0.028, STEEL);
  for (let i = 0; i < 6; i++) place([hang - 0.045, hang + 0.045], [7.43, 7.79], [0.36 + i * 0.27, 0.385 + i * 0.27], i === 5 ? RED : STEEL);

  // Fire extinguisher in the corner by the party wall.
  turned(right - 0.1, back - 0.12, [[0, 0.5], [0.06, 0.5], [0.065, 0.52], [0.065, 0.84], [0.04, 0.9], [0.02, 0.92]], 0xb3342b, 22);
  turned(right - 0.1, back - 0.12, [[0.022, 0.92], [0.022, 0.96], [0, 0.96]], CHARCOAL, 14);
  bar(p(right - 0.1, back - 0.14, 0.965), p(right - 0.1, back - 0.22, 0.98), 0.018, CHARCOAL);
  place([right - 0.17, right], [back - 0.05, back], [0.62, 0.66], FRAME);
  return patch;
}

/** Strip lights below the ceiling of the garage, which plan views leave out. */
export function garageCeiling(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place } = kitAt(patch, FLOOR);
  for (const y of [3.4, 7.35])
    for (const x of [-4.0, -1.1]) {
      place([x - 0.6, x + 0.6], [y - 0.04, y + 0.04], [CEILING - 0.045, CEILING - 0.001], WHITE);
      place([x - 0.58, x + 0.58], [y - 0.03, y + 0.03], [CEILING - 0.055, CEILING - 0.045], GLOW);
    }
  return patch;
}
