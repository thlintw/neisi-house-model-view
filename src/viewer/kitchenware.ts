import { FLOOR, kit, random, standing } from './furnish.ts';
import { BACK, PARTY_WALL } from './interior.ts';
import type { Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import { at, type Frame, type Span } from './shapes.ts';
import { tools } from './suite.ts';

/** Inner faces of the kitchen, and the top of its worktops above the floor. */
const REAR = BACK.right - 0.15;
const RIGHT = 5.28;
const PARTY = PARTY_WALL[1];
const TOP = 0.9;
const CEILING = 3.01;

const OAK = 0xc79f70;
const OAK_DARK = 0xa67c50;
const WHITE = 0xf1efea;
const CREAM = 0xf0e9dc;
const CHARCOAL = 0x2a2c2e;
const STEEL = 0xb5b8b9;
const BRASS = 0xb8935a;
const SAGE = 0x8a9d84;
const CLAY = 0xbf7d5e;
const NAVY = 0x3f5a6b;
const GLOW = 0xfff4dc;
const GROUT = 0xd9d6cd;
const TILES = [0xf3f1ea, 0xeceae1, 0xf7f5ef, 0xe6e6dd];
const GREENS = [0x5f8a4c, 0x76a05c, 0x8bb06e];
const p = (x: number, y: number, z: number): Vec3 => [x, y, FLOOR + z];

/** What makes the kitchen on the right (y 12.4 to 16.1) look lived in: tiles, cookware, an open rack and a mat. */
export function kitchenware(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, FLOOR);
  const { bar, rod, board, cushion, turned, leaf, face, books } = kit(patch);

  // ---- Handmade tiles behind the worktops. ----
  /** Staggered tiles on the back wall (from, to along x) or the right wall (along y). */
  function tiles(back: boolean, [from, to]: Span, [low, high]: Span) {
    const [w, h, joint] = [0.15, 0.05, 0.003];
    const put = (u: Span, z: Span, depth: Span, colour: number) =>
      back ? place(u, [REAR - depth[1], REAR - depth[0]], z, colour) : place([RIGHT - depth[1], RIGHT - depth[0]], u, z, colour);
    put([from, to], [low, high], [0, 0.005], GROUT);
    for (let z = low, k = 0; z < high - 0.01; z += h, k++)
      for (let u = from - (k % 2 ? w / 2 : 0), i = 0; u < to; u += w, i++) {
        const span: Span = [Math.max(from, u), Math.min(to, u + w - joint)];
        if (span[1] - span[0] > 0.01) put(span, [z, Math.min(high, z + h - joint)], [0.005, 0.01], TILES[Math.floor(random(k * 31 + i + (back ? 0 : 500)) * 4)]);
      }
  }
  tiles(true, [1.51, 4.17], [TOP, 1.05]);
  tiles(true, [4.17, RIGHT], [TOP, 1.5]);
  tiles(false, [14.77, REAR - 0.011], [TOP, 1.6]);
  tiles(false, [13.43, 14.77], [TOP, 1.05]);

  /** Bottle with a cap. */
  function bottle(x: number, y: number, z: number, radius: number, height: number, colour: number, cap = CHARCOAL) {
    turned(x, y, [[0, z], [radius, z], [radius, z + height * 0.6], [radius * 0.4, z + height * 0.76], [radius * 0.36, z + height * 0.92]], colour, 16);
    turned(x, y, [[radius * 0.45, z + height * 0.9], [radius * 0.45, z + height], [0, z + height]], cap, 12);
  }
  /** Storage jar with a wooden lid. */
  function jar(x: number, y: number, z: number, radius: number, height: number, colour: number, lid = OAK_DARK) {
    turned(x, y, [[0, z], [radius, z], [radius * 1.02, z + height * 0.92], [radius * 0.92, z + height]], colour, 18);
    oval([x, y], [radius * 0.96, radius * 0.96], [z + height, z + height + 0.014], lid);
  }
  function mug(x: number, y: number, z: number, colour: number, angle = 0) {
    turned(x, y, [[0, z], [0.034, z], [0.038, z + 0.085], [0.034, z + 0.085], [0.03, z + 0.02], [0, z + 0.02]], colour, 18);
    const spot = (r: number, h: number) => p(x + r * Math.cos(angle), y + r * Math.sin(angle), z + h);
    for (const [a, b] of [[spot(0.035, 0.07), spot(0.062, 0.062)], [spot(0.062, 0.062), spot(0.06, 0.03)], [spot(0.06, 0.03), spot(0.034, 0.02)]]) bar(a, b, 0.007, colour);
  }
  /** Bushy herb in a pot. */
  function herb(x: number, y: number, z: number, pot: number, seed: number, spread = 0.09, height = 0.16) {
    turned(x, y, [[0, z], [0.042, z], [0.056, z + 0.085], [0.06, z + 0.085], [0.06, z + 0.1], [0.05, z + 0.1], [0, z + 0.088]], pot, 20);
    for (let i = 0; i < 60; i++) {
      const [a, r] = [i * 2.4, spread * Math.sqrt(random(seed + i))];
      const high = z + 0.1 + height * (0.35 + 0.65 * random(seed + i * 1.7)) * (1 - 0.4 * (r / spread));
      const root = p(x + r * Math.cos(a), y + 0.7 * r * Math.sin(a), high);
      if (i % 4 === 0) rod(p(x, y, z + 0.09), root, 0.0018, GREENS[0], 5);
      leaf(root, [root[0] + 0.032 * Math.cos(a), root[1] + 0.026 * Math.sin(a), root[2] + 0.014], 0.013, GREENS[(i + seed) % 3]);
    }
  }

  // ---- Back run, from the yard door to the corner. ----
  // Preparation: boards against the wall, a knife block, a scale with a bowl of tomatoes.
  const lean = (x: number, out: number): Frame => ({ origin: p(x, REAR - out, TOP), along: [1, 0, 0], across: [0, 0.97, -0.24], out: [0, 0.24, 0.97] });
  const rounded = (half: number, high: number, r: number) => (u: number) => high - r * (1 - Math.sqrt(Math.max(0, 1 - Math.max(0, (Math.abs(u) - half + r) / r) ** 2)));
  for (const [x, out, half, high, colour] of [[1.72, 0.09, 0.15, 0.4, OAK_DARK], [1.86, 0.125, 0.12, 0.3, OAK]] as const) {
    const top = rounded(half, high, 0.05);
    const frame = lean(x, out);
    // Upright board: its thickness runs along `across`.
    board({ origin: frame.origin, along: frame.along, across: frame.out, out: frame.across }, [-half, half], () => 0, top, [0, 0.02], colour, 24);
  }
  const block = standing(2.12, REAR - 0.17, 0.15);
  cushion(block, [-0.05, 0.05], [-0.08, 0.08], [TOP, TOP + 0.2], 0.01, OAK_DARK);
  for (let i = 0; i < 5; i++) bar(at(block, -0.03 + 0.03 * (i % 3), -0.045 + 0.06 * Math.floor(i / 3), TOP + 0.2), at(block, -0.03 + 0.03 * (i % 3), -0.055 + 0.06 * Math.floor(i / 3), TOP + 0.3), 0.016, CHARCOAL);
  turned(1.78, REAR - 0.4, [[0.05, TOP], [0.06, TOP + 0.01], [0.12, TOP + 0.075], [0.115, TOP + 0.075], [0.05, TOP + 0.02], [0, TOP + 0.02]], NAVY, 28);
  for (const [i, colour] of [0xc8402f, 0xd2512f, 0xc8402f, 0xdb7a2e, 0xb93a2c].entries()) {
    const [a, r] = [i * 1.5, i ? 0.05 : 0];
    const z = TOP + (i ? 0.075 : 0.1);
    turned(1.78 + r * Math.cos(a), REAR - 0.4 + r * Math.sin(a), [[0, z - 0.03], [0.026, z - 0.02], [0.034, z], [0.025, z + 0.022], [0, z + 0.026]], colour, 14);
  }
  herb(2.42, REAR - 0.1, TOP, CLAY, 3);
  herb(2.62, REAR - 0.1, TOP, WHITE, 14, 0.075, 0.2);
  // By the sink (x 2.81 to 3.51): soap, a brush, and a rack with drying plates.
  bottle(2.74, REAR - 0.32, TOP, 0.032, 0.16, SAGE, WHITE);
  turned(2.74, REAR - 0.22, [[0, TOP], [0.032, TOP], [0.036, TOP + 0.09], [0.031, TOP + 0.09], [0, TOP + 0.01]], WHITE, 16);
  rod(p(2.74, REAR - 0.22, TOP + 0.02), p(2.755, REAR - 0.215, TOP + 0.24), 0.006, OAK, 8);
  cushion(standing(2.765, REAR - 0.215), [-0.02, 0.02], [-0.016, 0.016], [TOP + 0.23, TOP + 0.27], 0.012, CREAM);
  const rack = { x: [3.6, 4.02] as Span, y: [REAR - 0.44, REAR - 0.14] as Span };
  place([rack.x[0] - 0.01, rack.x[1] + 0.01], [rack.y[0] - 0.01, rack.y[1] + 0.01], [TOP, TOP + 0.012], 0xd8d9d6);
  for (const z of [0.05, 0.12]) {
    for (const y of rack.y) rod(p(rack.x[0], y, TOP + z), p(rack.x[1], y, TOP + z), 0.004, CHARCOAL, 8);
    for (const x of rack.x) rod(p(x, rack.y[0], TOP + z), p(x, rack.y[1], TOP + z), 0.004, CHARCOAL, 8);
  }
  for (const x of rack.x) for (const y of rack.y) rod(p(x, y, TOP + 0.01), p(x, y, TOP + 0.13), 0.005, CHARCOAL, 8);
  for (let i = 0; i < 9; i++) rod(p(rack.x[0] + 0.03 + i * 0.03, rack.y[0], TOP + 0.05), p(rack.x[0] + 0.03 + i * 0.03, rack.y[1], TOP + 0.05), 0.0025, CHARCOAL, 6);
  for (let i = 0; i < 5; i++) {
    const x = rack.x[0] + 0.045 + i * 0.045;
    const r = i < 3 ? 0.115 : 0.09;
    rod(p(x, REAR - 0.29, TOP + 0.05 + r), p(x + 0.007, REAR - 0.29, TOP + 0.052 + r), r, [WHITE, WHITE, CREAM, SAGE, SAGE][i], 28);
  }
  for (const y of [REAR - 0.36, REAR - 0.23]) turned(rack.x[1] - 0.07, y, [[0.03, TOP + 0.13], [0.036, TOP + 0.05], [0.032, TOP + 0.05], [0, TOP + 0.125]], 0xc9d8d8, 16);
  // Corner under the wall cupboard: jars, a mill and utensils in a crock.
  for (const [i, [r, h, colour]] of ([[0.055, 0.2, 0xe9dfc9], [0.055, 0.16, 0x8b5a3a], [0.055, 0.12, 0xd8a760]] as const).entries()) jar(4.3 + i * 0.13, REAR - 0.1, TOP, r, h, colour);
  turned(4.98, REAR - 0.14, [[0, TOP], [0.058, TOP], [0.062, TOP + 0.16], [0.055, TOP + 0.16], [0, TOP + 0.03]], SAGE, 24);
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    const tip = p(4.98 + 0.075 * Math.cos(a), REAR - 0.14 + 0.06 * Math.sin(a), TOP + 0.3 + 0.03 * (i % 3));
    rod(p(4.98 - 0.02 * Math.cos(a), REAR - 0.14, TOP + 0.05), tip, 0.0055, i % 3 === 2 ? STEEL : OAK, 8);
    cushion({ ...standing(tip[0], tip[1], a), origin: tip }, [-0.024, 0.024], [-0.007, 0.007], [-0.01, 0.06], 0.006, [OAK, OAK_DARK, STEEL][i % 3]);
  }
  turned(4.78, REAR - 0.12, [[0.027, TOP], [0.03, TOP + 0.02], [0.018, TOP + 0.08], [0.027, TOP + 0.15], [0.012, TOP + 0.17], [0.018, TOP + 0.19], [0, TOP + 0.205]], OAK_DARK, 18);

  // ---- Right run: the cooktop (y 14.66 to 15.39), oils beside it, a mixer towards the oven. ----
  const hob = TOP + 0.066;
  // Enamel casserole with a lid.
  turned(4.98, 15.2, [[0, hob], [0.105, hob], [0.118, hob + 0.02], [0.118, hob + 0.11], [0.124, hob + 0.115]], CLAY, 32);
  turned(4.98, 15.2, [[0.124, hob + 0.115], [0.12, hob + 0.13], [0.06, hob + 0.15], [0, hob + 0.155]], 0xc98768, 32);
  turned(4.98, 15.2, [[0.01, hob + 0.15], [0.012, hob + 0.165], [0.022, hob + 0.175], [0.018, hob + 0.188], [0, hob + 0.19]], BRASS, 14);
  for (const side of [-1, 1]) cushion(standing(4.98 + side * 0.135, 15.2), [-0.02, 0.02], [-0.04, 0.04], [hob + 0.085, hob + 0.103], 0.008, CLAY);
  // Pan with eggs, its handle to the front.
  turned(4.98, 14.84, [[0, hob], [0.1, hob], [0.125, hob + 0.045], [0.119, hob + 0.045], [0.095, hob + 0.008], [0, hob + 0.008]], CHARCOAL, 32);
  bar(p(4.86, 14.84, hob + 0.04), p(4.68, 14.84, hob + 0.075), 0.02, OAK_DARK);
  for (const [x, y] of [[4.95, 14.81], [5.02, 14.87]]) {
    oval([x, y], [0.045, 0.04], [hob + 0.009, hob + 0.013], 0xfbfaf4);
    turned(x, y, [[0.019, hob + 0.013], [0.014, hob + 0.022], [0, hob + 0.025]], 0xf0b030, 14);
  }
  place([5.06, 5.24], [15.46, 15.74], [TOP, TOP + 0.015], OAK_DARK);
  for (const [i, [r, h, colour, cap]] of ([[0.03, 0.27, 0x8a8f3a, BRASS], [0.028, 0.23, 0x3a221c, 0xb9372c], [0.028, 0.21, 0xd9b56a, WHITE]] as const).entries()) bottle(5.17, 15.52 + i * 0.075, TOP + 0.015, r, h, colour, cap);
  for (const [i, colour] of [0xf3f1ea, 0x4a4038].entries()) turned(5.09, 15.55 + i * 0.07, [[0, TOP + 0.015], [0.02, TOP + 0.015], [0.022, TOP + 0.065], [0.014, TOP + 0.08], [0, TOP + 0.082]], colour, 14);
  // Stand mixer.
  const mixer = standing(5.0, 14.02, Math.PI / 2);
  cushion(mixer, [-0.09, 0.09], [-0.17, 0.17], [TOP, TOP + 0.04], 0.018, SAGE);
  cushion(mixer, [-0.05, 0.05], [-0.16, -0.06], [TOP + 0.03, TOP + 0.27], 0.03, SAGE);
  cushion(mixer, [-0.06, 0.06], [-0.18, 0.17], [TOP + 0.24, TOP + 0.36], 0.045, SAGE);
  const [mx, my] = at(mixer, 0, 0.08, 0);
  turned(mx, my, [[0.05, TOP + 0.04], [0.055, TOP + 0.05], [0.095, TOP + 0.11], [0.105, TOP + 0.19], [0.1, TOP + 0.19], [0.05, TOP + 0.06], [0, TOP + 0.06]], 0xcfd2d2, 28);
  rod(p(mx, my, TOP + 0.14), p(mx, my, TOP + 0.25), 0.014, STEEL, 12);
  jar(5.14, 13.62, TOP, 0.06, 0.2, 0xefe6d0);
  jar(5.14, 13.76, TOP, 0.05, 0.14, 0xb98a5c);
  // Tea towel over the oven handle.
  for (const [y, colour, low] of [[12.98, CREAM, 0.36], [13.17, SAGE, 0.42]] as const) {
    place([4.612, 4.622], [y, y + 0.15], [low, 0.735], colour);
    for (const z of [0.05, 0.08]) place([4.611, 4.612], [y, y + 0.15], [low + z, low + z + 0.012], colour === CREAM ? CLAY : CREAM);
  }

  // ---- On the island: a tray with a carafe, lemons, and an open cookbook. ----
  place([3.32, 3.62], [13.015, 13.275], [TOP, TOP + 0.015], OAK_DARK);
  turned(3.4, 13.155, [[0, TOP + 0.015], [0.05, TOP + 0.015], [0.055, TOP + 0.1], [0.028, TOP + 0.19], [0.036, TOP + 0.24], [0.03, TOP + 0.24]], 0xb9d0d2, 22);
  for (const [x, y] of [[3.52, 13.085], [3.55, 13.195]]) turned(x, y, [[0, TOP + 0.015], [0.028, TOP + 0.015], [0.034, TOP + 0.11], [0.03, TOP + 0.11], [0, TOP + 0.03]], 0xcfdedd, 16);
  const recipe = standing(2.75, 13.215, 0.12);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const lift = (n: number) => TOP + 0.006 + 0.016 * Math.sin((n / 4) * Math.PI) ** 0.8 + 0.004;
      const [u, w] = [i, i + 1].map((n) => side * 0.042 * n);
      face([at(recipe, u, -0.11, lift(i)), at(recipe, w, -0.11, lift(i + 1)), at(recipe, w, 0.11, lift(i + 1)), at(recipe, u, 0.11, lift(i))], 0xfaf7ee);
    }
    for (let k = 0; k < 6; k++) if (side < 0 || k < 2) place([2.75 + side * 0.085 - 0.05, 2.75 + side * 0.085 + 0.05], [13.145 + k * 0.022, 13.148 + k * 0.022], [TOP + 0.026, TOP + 0.0275], 0x8d8a82);
  }
  place([2.8, 2.89], [13.215, 13.295], [TOP + 0.026, TOP + 0.0275], 0xd98a4a);
  turned(1.88, 13.105, [[0.05, TOP], [0.055, TOP + 0.03], [0.13, TOP + 0.07], [0.125, TOP + 0.072], [0.05, TOP + 0.036], [0, TOP + 0.034]], CREAM, 28);
  for (let i = 0; i < 6; i++) {
    const [a, r, z] = [i * 1.26, i < 5 ? 0.062 : 0, TOP + (i < 5 ? 0.085 : 0.12)];
    cushion(standing(1.88 + r * Math.cos(a), 13.105 + r * Math.sin(a), a), [-0.038, 0.038], [-0.028, 0.028], [z - 0.028, z + 0.028], 0.026, i % 3 === 2 ? 0x9dba4c : 0xeccb45);
  }

  // ---- Open oak rack on the wall between the houses, with baskets, crockery and a microgreen tray. ----
  const [r0, r1]: Span = [12.62, 13.82];
  const deep = 0.27;
  for (const y of [r0, r1 - 0.03]) for (const x of [PARTY + 0.005, PARTY + deep - 0.03]) place([x, x + 0.03], [y, y + 0.03], [0, 1.95], OAK_DARK);
  const levels = [0.12, 0.55, 0.95, 1.32, 1.68];
  for (const z of levels) place([PARTY + 0.005, PARTY + deep], [r0, r1], [z - 0.025, z], OAK);
  for (const y of [r0, r1 - 0.03]) bar(p(PARTY + 0.02, y + 0.015, 0.14), p(PARTY + 0.02, y + 0.015, 1.9), 0.012, OAK_DARK);
  const xm = PARTY + 0.14;
  /** Woven basket. */
  function basket(y: number, z: number, long: number, high: number, colour: number) {
    const frame = standing(xm, y, Math.PI / 2);
    for (let k = 0; k < 6; k++) cushion(frame, [-long / 2 + (k % 2) * 0.004, long / 2 - (k % 2) * 0.004], [-0.11, 0.11], [z + (high * k) / 6, z + (high * (k + 1)) / 6], (high / 6) * 0.45, colour);
  }
  basket(12.92, levels[0], 0.46, 0.24, 0xc4a06a);
  basket(13.5, levels[0], 0.46, 0.24, 0xb58f5b);
  for (let i = 0; i < 9; i++) {
    const [y, x] = [12.76 + 0.04 * i, xm + 0.07 * (random(i) - 0.5)];
    turned(x, y, [[0, 0.35], [0.03, 0.36], [0.036, 0.385], [0.02, 0.41], [0, 0.412]], [0xc79a5b, 0xb98a4a, 0xd7b070][i % 3], 12);
  }
  for (let i = 0; i < 4; i++) cushion(standing(xm, 13.36 + i * 0.09), [-0.09, 0.09], [-0.012, 0.012], [0.34, 0.46], 0.01, [CREAM, SAGE, CREAM, CLAY][i]);
  // Pots with their lids.
  for (const [y, r, h, colour] of [[12.82, 0.12, 0.16, 0xc3c6c6], [13.12, 0.1, 0.13, NAVY]] as const) {
    const z = levels[1];
    turned(xm, y, [[0, z], [r, z], [r, z + h], [r + 0.006, z + h + 0.004], [r * 0.5, z + h + 0.022], [0, z + h + 0.026]], colour, 28);
    turned(xm, y, [[0.008, z + h + 0.024], [0.018, z + h + 0.045], [0, z + h + 0.05]], CHARCOAL, 12);
  }
  for (let i = 0; i < 4; i++) turned(xm, 13.5, [[0.07 + 0.012 * i, levels[1] + 0.035 * i], [0.115 + 0.006 * i, levels[1] + 0.035 * i + 0.055], [0.108 + 0.006 * i, levels[1] + 0.035 * i + 0.055]], [WHITE, CREAM, SAGE, CLAY][i], 26);
  // Plates and bowls.
  for (let i = 0; i < 8; i++) turned(xm, 12.8, [[0.06, levels[2] + i * 0.013], [0.115, levels[2] + i * 0.013 + 0.011], [0, levels[2] + i * 0.013 + 0.012]], i % 3 ? WHITE : 0xb9c8c6, 26);
  for (let i = 0; i < 5; i++) turned(xm, 13.08, [[0.035, levels[2] + i * 0.027], [0.072, levels[2] + i * 0.027 + 0.05], [0.067, levels[2] + i * 0.027 + 0.05], [0, levels[2] + i * 0.027 + 0.015]], [SAGE, WHITE][i % 2], 22);
  for (let i = 0; i < 4; i++) mug(xm + (i % 2 ? 0.04 : -0.045), 13.3 + i * 0.125, levels[2], [CLAY, WHITE, NAVY, CREAM][i], 0.6);
  // Dry goods and spices.
  for (const [i, colour] of [0xe9dfc9, 0x9b5b3a, 0xd8a760, 0x6e4a35, 0xcfd2b6, 0xe2c79a, 0xb4482f].entries()) jar(xm, 12.75 + i * 0.155, levels[3], 0.052, 0.13 + 0.05 * random(i + 3), colour);
  books(place, false, [12.68, 13.12], [PARTY + 0.03, PARTY + 0.22], levels[4], 0.25, 44);
  herb(xm, 13.32, levels[4], WHITE, 25, 0.1, 0.1);
  for (let i = 0; i < 9; i++) {
    // Trailing over the edge of the shelf.
    const y = 13.26 + 0.016 * i;
    let from = p(xm + 0.06, y, levels[4] + 0.1);
    for (let k = 1; k < 7; k++) {
      const to = p(xm + 0.06 + Math.min(0.1, 0.05 * k), y + 0.02 * Math.sin(k + i), levels[4] + 0.12 - 0.045 * k * (0.5 + 0.6 * random(i)));
      rod(from, to, 0.002, GREENS[0], 5);
      leaf(to, [to[0] + 0.02, to[1] + 0.03 * Math.cos(k * 3 + i), to[2] - 0.012], 0.013, GREENS[(k + i) % 3]);
      from = to;
    }
  }
  turned(xm, 13.62, [[0.05, levels[4]], [0.085, levels[4] + 0.06], [0.075, levels[4] + 0.13], [0.035, levels[4] + 0.17], [0.042, levels[4] + 0.19]], CLAY, 24);

  // ---- Between the two doors: a peg rail with aprons. ----
  place([PARTY, PARTY + 0.02], [15.02, 15.86], [1.6, 1.68], OAK_DARK);
  for (let i = 0; i < 5; i++) rod(p(PARTY + 0.02, 15.1 + i * 0.17, 1.64), p(PARTY + 0.075, 15.1 + i * 0.17, 1.655), 0.009, OAK, 10);
  /** Something hanging from a peg, from pairs of half width and height. */
  const hang = (y: number, outline: [number, number][], colour: number, out: number) => {
    for (let i = 1; i < outline.length; i++) {
      const [[w, z], [W, Z]] = [outline[i - 1], outline[i]];
      for (const x of [out, out + 0.012]) face([p(PARTY + x, y - w, z), p(PARTY + x, y + w, z), p(PARTY + x, y + W, Z), p(PARTY + x, y - W, Z)], colour, x === out ? 0.85 : 1);
    }
  };
  hang(15.18, [[0.012, 1.65], [0.1, 1.46], [0.11, 1.3], [0.22, 1.18], [0.23, 0.72]], NAVY, 0.045);
  place([PARTY + 0.058, PARTY + 0.062], [15.08, 15.28], [0.92, 1.06], 0x4f6b7d);
  hang(15.61, [[0.012, 1.65], [0.09, 1.46], [0.1, 1.3], [0.2, 1.2], [0.21, 0.78]], CREAM, 0.045);
  for (const z of [0.84, 0.88]) place([PARTY + 0.057, PARTY + 0.06], [15.4, 15.82], [z, z + 0.012], CLAY);

  // ---- Mat in front of the sink. ----
  const [mat, stripes]: [Span, number] = [[2.1, 4.1], 10];
  place(mat, [14.82, 15.38], [0, 0.01], 0xcfc4ae);
  for (let i = 0; i < stripes; i++) {
    const x = mat[0] + 0.1 + i * 0.2;
    for (const [dx, w, colour] of [[0, 0.035, SAGE], [0.055, 0.012, CLAY]]) place([x + dx, x + dx + w], [14.82, 15.38], [0.01, 0.0115], colour);
  }
  for (const x of [mat[0], mat[1]]) for (let i = 0; i < 28; i++) place(x === mat[0] ? [x - 0.035, x] : [x, x + 0.035], [14.825 + i * 0.02, 14.83 + i * 0.02], [0, 0.004], CREAM);
  return patch;
}

/** What plan views of the kitchen leave out: lamps, blinds and the rail below the wall cupboard. */
export function kitchenwareHung(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, FLOOR);
  const { rod, cushion, turned } = kit(patch);
  // Two lamps over the island.
  for (const x of [2.2, 3.13]) {
    const [y, z] = [13.105, 1.95];
    oval([x, y], [0.045, 0.045], [CEILING - 0.025, CEILING - 0.001], CHARCOAL);
    rod(p(x, y, z + 0.2), p(x, y, CEILING - 0.02), 0.004, CHARCOAL, 8);
    turned(x, y, [[0, z + 0.24], [0.022, z + 0.235], [0.026, z + 0.17]], BRASS, 16);
    turned(x, y, [[0.026, z + 0.17], [0.12, z + 0.135], [0.17, z + 0.04], [0.172, z]], x < 2.5 ? CREAM : SAGE, 32);
    turned(x, y, [[0, z + 0.11], [0.035, z + 0.09], [0.05, z + 0.05], [0.035, z + 0.012], [0, z]], GLOW, 18);
  }
  // Linen blinds, drawn up.
  for (const [back, span] of [[true, [1.75, 2.965]], [true, [2.995, 4.18]], [false, [13.4, 14.62]]] as [boolean, Span][]) {
    const wall = back ? REAR : RIGHT;
    const put = (depth: Span, z: Span, colour: number) => (back ? place(span, [wall - depth[1], wall - depth[0]], z, colour) : place([wall - depth[1], wall - depth[0]], span, z, colour));
    put([0.02, 0.055], [2.47, 2.5], OAK);
    for (let i = 0; i < 4; i++) put([0.025, 0.05 + 0.008 * i], [2.18 + 0.055 * i, 2.47], i % 2 ? 0xe9e0cd : 0xf1ead9);
    put([0.024, 0.052], [2.18, 2.192], SAGE);
  }
  // Rail with utensils between the window and the hood, and a light under the cupboard.
  rod(p(4.24, REAR - 0.045, 1.42), p(5.2, REAR - 0.045, 1.42), 0.006, BRASS, 10);
  for (const x of [4.28, 5.16]) rod(p(x, REAR - 0.01, 1.42), p(x, REAR - 0.045, 1.42), 0.006, BRASS, 8);
  for (const [i, x] of [4.38, 4.48, 4.58, 4.68].entries()) {
    rod(p(x, REAR - 0.052, 1.425), p(x, REAR - 0.052, 1.24), 0.0045, i % 2 ? OAK_DARK : STEEL, 8);
    if (i === 0) turned(x, REAR - 0.06, [[0, 1.17], [0.03, 1.18], [0.036, 1.215], [0.032, 1.215], [0, 1.185]], STEEL, 16);
    else cushion(standing(x, REAR - 0.055), [-0.028, 0.028], [-0.006, 0.006], [1.15, 1.25], 0.005, i % 2 ? OAK_DARK : STEEL);
  }
  place([4.7, 5.24], [REAR - 0.3, REAR - 0.27], [1.488, 1.497], GLOW);
  // Downlights.
  for (const x of [1.3, 3.1, 4.4]) for (const y of [13.9, 15.3]) {
    if (x > 4 && y > 15) continue;
    oval([x, y], [0.055, 0.055], [CEILING - 0.008, CEILING - 0.001], WHITE);
    oval([x, y], [0.04, 0.04], [CEILING - 0.01, CEILING - 0.008], GLOW);
  }
  return patch;
}
