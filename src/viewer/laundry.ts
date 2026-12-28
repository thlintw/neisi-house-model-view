import { FLOOR, kit, random, standing } from './furnish.ts';
import type { Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import type { Frame, Span } from './shapes.ts';
import { tools } from './suite.ts';

const OAK = 0xcfab7c;
const OAK_DARK = 0x9c754b;
const WHITE = 0xf1efea;
const SHELL = 0xe9eaea;
const STONE = 0xdedbd3;
const GLAZE = 0xdfe5e2;
const JOINT = 0xc3cbc8;
const CHARCOAL = 0x2f3133;
const DRUM = 0x596064;
const STEEL = 0xa9adae;
const WICKER = 0xc49e6c;
const TEAL = 0x5f7f86;
const CLAY = 0xb97a5e;
const CREAM = 0xf0e9dc;
const GLOW = 0xfff1d2;
const CLOTH = [0xb7c4c2, 0xd9cbb4, 0x8a9d84, 0xe9e3d8, 0x9db0b8];
const p = (x: number, y: number, z: number): Vec3 => [x, y, FLOOR + z];

const [WEST, EAST, NORTH] = [-3.23, 0.265, 17.9];
const CEILING = 3.01;
/** Clothes airer that is lowered from the ceiling: two rods that run front to back along the left wall. */
const AIRER = { rods: [-2.72, -2.16], y: [14.95, 16.65] as Span, z: 1.98 };

/**
 * Laundry and drying room at the back of the first floor left. The dryer stands on the washing machine at the back
 * wall, next to a small sink; the rest of that wall is left free for the door to the yard. Clothes are folded at a
 * table along the wall to the kitchen. The way from the kitchen to the parents' bedroom stays free in front of the airer.
 */
export function laundry(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, FLOOR);
  const { bar, rod, board, cushion, turned } = kit(patch);

  // ---- Back wall, from the left: tall cabinet, dryer on washing machine, and sink. Then the door to the yard. ----
  const face = NORTH - 0.6;
  const cabinet = ([x, X]: Span, [z, Z]: Span, doors: number, handle: number) => {
    place([x, X], [face + 0.02, NORTH], [z, Z], WHITE);
    place([x, X], [face + 0.06, NORTH], [0, z], CHARCOAL);
    const w = (X - x) / doors;
    for (let i = 0; i < doors; i++) {
      place([x + i * w + 0.002, x + (i + 1) * w - 0.002], [face, face + 0.02], [z, Z - 0.003], OAK);
      const u = doors > 1 && i === 0 ? x + w - 0.045 : x + i * w + 0.033;
      place([u, u + 0.012], [face - 0.025, face], [handle, handle + 0.2], STEEL);
    }
  };
  cabinet([WEST, -2.64], [0.08, 2.25], 2, 1);

  /** Front-loading machine, 60 x 60 x 85 cm. The dryer has a white door and a flap for its lint filter or water tank. */
  function machine(x: number, ground: number, dryer: boolean) {
    const { place, oval } = tools(patch, FLOOR + ground);
    const X = x + 0.6;
    const middle = x + 0.3;
    const front = face + 0.02;
    place([x, X], [front, NORTH - 0.02], [0.02, 0.85], SHELL);
    for (const u of [x + 0.05, X - 0.05]) oval([u, front + 0.06], [0.02, 0.02], [0, 0.02], CHARCOAL);
    const disc = (from: number, to: number, r: number, z: number, colour: number, u = middle) => rod(p(u, front - to, ground + z), p(u, front - from, ground + z), r, colour, 40);
    // Panel with the dial, the display and a drawer or flap at the left.
    place([x + 0.004, X - 0.004], [front - 0.006, front], [0.72, 0.846], dryer ? 0xdcdedf : WHITE);
    place([x + 0.02, x + 0.17], [front - 0.01, front - 0.006], [0.735, 0.83], SHELL);
    place([x + 0.06, x + 0.13], [front - 0.012, front - 0.01], [0.745, 0.755], STEEL);
    disc(0.006, 0.03, 0.034, 0.783, STEEL);
    disc(0.03, 0.033, 0.026, 0.783, WHITE);
    place([x + 0.38, x + 0.56], [front - 0.009, front - 0.006], [0.755, 0.812], CHARCOAL);
    place([x + 0.4, x + 0.47], [front - 0.0105, front - 0.009], [0.775, 0.792], dryer ? 0xe0b45c : 0x9fd4dc);
    // Round door.
    const z = 0.42;
    disc(0, 0.02, 0.235, z, dryer ? WHITE : STEEL);
    disc(0.02, 0.034, 0.215, z, dryer ? SHELL : CHARCOAL);
    disc(0.034, 0.037, 0.165, z, DRUM);
    disc(0.037, 0.039, 0.145, z, dryer ? 0x767d80 : 0x46525a);
    // Clothes that show behind the glass.
    for (const [i, colour] of [CLOTH[0], CLOTH[3], CLAY].entries()) disc(0.039 + i * 0.0005, 0.0395 + i * 0.0005, 0.05, z - 0.075 + (i % 2) * 0.025, colour, middle - 0.06 + i * 0.06);
    place([middle + 0.19, middle + 0.215], [front - 0.045, front - 0.02], [z - 0.06, z + 0.06], dryer ? STEEL : WHITE);
    if (dryer) for (let i = 0; i < 6; i++) place([X - 0.2 + i * 0.024, X - 0.188 + i * 0.024], [front - 0.003, front], [0.06, 0.13], CHARCOAL);
    else place([X - 0.15, X - 0.05], [front - 0.004, front], [0.06, 0.14], 0xd5d7d7);
  }
  machine(-2.62, 0, false);
  // Frame between the two machines with a board that pulls out.
  place([-2.62, -2.02], [face + 0.02, NORTH - 0.02], [0.85, 0.9], STEEL);
  place([-2.6, -2.04], [face + 0.01, face + 0.02], [0.862, 0.888], CHARCOAL);
  machine(-2.62, 0.88, true);
  // Side of the tower.
  place([-2.0, -1.98], [face, NORTH], [0, 1.78], OAK);

  /** Woven basket on the floor or on a board. */
  const basket = ([x, X]: Span, [y, Y]: Span, z: number, h: number) => {
    const rows = Math.round(h / 0.022);
    for (let k = 0; k < rows; k++) {
      const out = 0.003 * (k % 2);
      place([x - out, X + out], [y - out, Y + out], [z + (k * h) / rows, z + ((k + 1) * h) / rows - 0.002], k % 2 ? WICKER : 0xb38d5c);
    }
  };

  // Cabinet of 70 cm with a deep sink that fills nearly all of its top.
  const [SINK, END] = [-1.98, -1.28];
  cabinet([SINK, END], [0.08, 0.64], 2, 0.4);
  place([SINK, END], [face, face + 0.02], [0.643, 0.88], OAK);
  const sink = { x: [SINK + 0.07, END - 0.07] as Span, y: [face + 0.08, NORTH - 0.13] as Span };
  const top: Span = [0.88, 0.92];
  place([SINK, sink.x[0]], [face - 0.02, NORTH], top, STONE);
  place([sink.x[1], END], [face - 0.02, NORTH], top, STONE);
  for (const x of [SINK, END - 0.018]) place([x, x + 0.018], [face + 0.02, NORTH], [0.64, 0.88], WHITE);
  place(sink.x, [face - 0.02, sink.y[0]], top, STONE);
  place(sink.x, [sink.y[1], NORTH], top, STONE);
  const [u, U, v, V] = [...sink.x, ...sink.y];
  place([u, U], [v, V], [0.64, 0.66], WHITE);
  for (const x of [[u, u + 0.018], [U - 0.018, U]] as Span[]) place(x, [v, V], [0.66, 0.93], WHITE);
  for (const y of [[v, v + 0.018], [V - 0.018, V]] as Span[]) place([u, U], y, [0.66, 0.93], WHITE);
  oval([(u + U) / 2, (v + V) / 2], [0.035, 0.035], [0.66, 0.664], STEEL);
  const tap = (u + U) / 2;
  rod(p(tap, NORTH - 0.07, 0.92), p(tap, NORTH - 0.07, 1.24), 0.014, STEEL, 14);
  rod(p(tap, NORTH - 0.07, 1.23), p(tap, NORTH - 0.29, 1.23), 0.012, STEEL, 14);
  rod(p(tap, NORTH - 0.28, 1.23), p(tap, NORTH - 0.28, 1.17), 0.013, STEEL, 14);
  bar(p(tap + 0.01, NORTH - 0.07, 1.0), p(tap + 0.09, NORTH - 0.07, 1.03), 0.012, STEEL);

  // Tiles above the sink, and two boards for detergent.
  place([SINK, END], [NORTH - 0.008, NORTH], [0.92, 1.52], GLAZE);
  for (let z = 1.02; z < 1.5; z += 0.1) place([SINK, END], [NORTH - 0.0095, NORTH - 0.008], [z, z + 0.003], JOINT);
  for (let x = SINK + 0.2; x < END; x += 0.2) place([x, x + 0.003], [NORTH - 0.0095, NORTH - 0.008], [0.92, 1.52], JOINT);
  for (const z of [1.52, 1.94]) {
    place([SINK, END], [NORTH - 0.28, NORTH], [z, z + 0.028], OAK);
    for (const x of [SINK + 0.08, END - 0.1]) place([x, x + 0.02], [NORTH - 0.25, NORTH], [z - 0.05, z], CHARCOAL);
  }
  const bottle = (x: number, y: number, z: number, r: number, h: number, colour: number, cap: number) => {
    turned(x, y, [[0, z], [r, z], [r, z + h * 0.7], [r * 0.45, z + h * 0.84]], colour, 18);
    turned(x, y, [[r * 0.5, z + h * 0.83], [r * 0.5, z + h], [0, z + h]], cap, 14);
  };
  for (const [i, colour] of [0x7fa9b8, 0xe6e2d6, 0x9db98f].entries()) bottle(-1.9 + i * 0.12, NORTH - 0.14, 1.548, 0.048, 0.2 + 0.06 * random(i + 2), colour, i % 2 ? CHARCOAL : WHITE);
  for (const [i, colour] of [CREAM, 0xd8d3c7].entries()) {
    const x = -1.54 + i * 0.17;
    turned(x, NORTH - 0.14, [[0.075, 1.548], [0.078, 1.72], [0.07, 1.73]], colour, 24);
    oval([x, NORTH - 0.14], [0.08, 0.08], [1.73, 1.752], OAK_DARK);
  }
  const pile = (x: number, y: number, z: number, w: number, d: number, count: number, seed: number) => {
    for (let k = 0; k < count; k++) place([x + 0.008 * random(seed + k), x + w - 0.008 * random(seed + k * 3)], [y, y + d - 0.01 * random(seed + k * 7)], [z + k * 0.04, z + k * 0.04 + 0.037], CLOTH[(k + seed) % CLOTH.length]);
  };
  basket([-1.92, -1.34], [NORTH - 0.26, NORTH - 0.03], 1.968, 0.2);

  // ---- Folding table along the wall to the kitchen, 150 x 60 cm and 75 cm high, for folding while seated. ----
  const table = { x: [EAST - 0.6, EAST] as Span, y: [14.95, 16.45] as Span, z: 0.75 };
  place(table.x, table.y, [table.z - 0.035, table.z], OAK);
  for (const x of [table.x[0] + 0.03, EAST - 0.07]) for (const y of [table.y[0] + 0.03, table.y[1] - 0.07]) place([x, x + 0.04], [y, y + 0.04], [0, table.z - 0.035], OAK_DARK);
  for (const x of [table.x[0] + 0.035, EAST - 0.05]) place([x, x + 0.02], [table.y[0] + 0.07, table.y[1] - 0.07], [table.z - 0.095, table.z - 0.035], OAK_DARK);
  // Dark and light laundry below its far end; the near end stays free for the knees.
  place([table.x[0] + 0.05, EAST - 0.02], [15.9, 15.92], [0, 0.65], OAK);
  place([table.x[0] + 0.05, EAST - 0.02], [15.92, table.y[1] - 0.07], [0.34, 0.358], OAK);
  for (const [i, z] of [0.01, 0.358].entries()) {
    basket([table.x[0] + 0.07, EAST - 0.05], [15.94, 16.36], z, 0.2);
    for (let k = 0; k < 3; k++) cushion(standing(table.x[0] + 0.17 + k * 0.145, 16.15), [-0.075, 0.075], [-0.16, 0.16], [z + 0.13, z + 0.25 + 0.015 * (k % 2)], 0.045, i ? [WHITE, CREAM, CLOTH[0]][k] : [TEAL, 0x59605f, CLAY][k]);
  }
  // Folded piles at the wall, a folding board, and a shirt half folded on it.
  pile(EAST - 0.31, 15.0, table.z, 0.28, 0.32, 5, 2);
  pile(EAST - 0.31, 15.4, table.z, 0.28, 0.32, 3, 4);
  pile(EAST - 0.31, 16.05, table.z, 0.28, 0.32, 6, 1);
  place([table.x[0] + 0.04, table.x[0] + 0.28], [15.38, 15.88], [table.z, table.z + 0.008], 0x9db0b8);
  place([table.x[0] + 0.06, table.x[0] + 0.26], [15.46, 15.78], [table.z + 0.008, table.z + 0.024], WHITE);
  place([table.x[0] + 0.06, table.x[0] + 0.26], [15.46, 15.57], [table.z + 0.024, table.z + 0.036], CREAM);
  // Board above it with towels.
  place([EAST - 0.26, EAST], table.y, [1.42, 1.448], OAK);
  for (const y of [15.05, 15.7, 16.33]) place([EAST - 0.23, EAST], [y, y + 0.02], [1.37, 1.42], CHARCOAL);
  for (const [i, y] of [15.0, 15.36, 15.72].entries()) pile(EAST - 0.25, y, 1.448, 0.23, 0.3, 5 + (i % 2), i + 1);
  basket([EAST - 0.25, EAST - 0.02], [16.08, 16.42], 1.448, 0.2);

  // Low stools with round seats, 42 cm high: two at the table and one at the airer.
  for (const [x, y, seat] of [[-0.56, 15.2, TEAL], [-0.56, 15.68, CREAM], [-1.5, 16.15, CLAY]] as const) {
    for (let i = 0; i < 4; i++) {
      const [c, d] = [Math.cos(i * 1.571 + 0.785), Math.sin(i * 1.571 + 0.785)];
      bar(p(x + 0.16 * c, y + 0.16 * d, 0), p(x + 0.11 * c, y + 0.11 * d, 0.37), 0.028, OAK_DARK);
    }
    oval([x, y], [0.17, 0.17], [0.365, 0.39], OAK);
    turned(x, y, [[0.165, 0.39], [0.168, 0.41], [0.15, 0.425], [0, 0.43]], seat, 28);
  }

  // ---- Airer with clothes. Its cords belong to the ceiling. ----
  for (const x of AIRER.rods) rod(p(x, AIRER.y[0], AIRER.z), p(x, AIRER.y[1], AIRER.z), 0.014, STEEL, 14);
  for (const y of [AIRER.y[0] + 0.06, AIRER.y[1] - 0.06]) bar(p(AIRER.rods[0] - 0.05, y, AIRER.z + 0.02), p(AIRER.rods[1] + 0.05, y, AIRER.z + 0.02), 0.022, WHITE);
  type Garment = 'shirt' | 'tee' | 'trousers' | 'towel';
  function hang(x: number, y: number, kind: Garment, colour: number) {
    const frame: Frame = { origin: p(x, y, AIRER.z), along: [1, 0, 0], across: [0, 0, 1], out: [0, 1, 0] };
    if (kind === 'towel') {
      board(frame, [-0.2, 0.2], () => -0.62, () => -0.03, [-0.008, 0.008], colour, 1);
      board(frame, [-0.2, 0.2], () => -0.55, () => -0.51, [-0.0085, 0.0085], WHITE, 1);
      for (const u of [-0.16, 0.16]) bar(p(x + u, y, AIRER.z - 0.06), p(x + u, y, AIRER.z + 0.01), 0.014, TEAL);
      return;
    }
    // Hanger.
    bar(p(x, y, AIRER.z + 0.015), p(x, y, AIRER.z - 0.09), 0.006, STEEL);
    for (const side of [-1, 1]) bar(p(x, y, AIRER.z - 0.09), p(x + side * 0.2, y, AIRER.z - 0.155), 0.012, OAK_DARK);
    if (kind === 'trousers') {
      bar(p(x - 0.2, y, AIRER.z - 0.155), p(x + 0.2, y, AIRER.z - 0.155), 0.01, OAK_DARK);
      board(frame, [-0.15, 0.15], () => -0.74, () => -0.15, [-0.018, 0.018], colour, 1);
      return;
    }
    const sleeve = kind === 'shirt' ? 0.5 : 0.24;
    const shoulder = (n: number) => (Math.abs(n) < 0.06 ? -0.115 : -0.1 - 0.27 * Math.abs(n));
    board(frame, [-0.175, 0.175], () => -0.78, shoulder, [-0.014, 0.014], colour, 20);
    for (const side of [-1, 1]) board(frame, side < 0 ? [-0.255, -0.18] : [0.18, 0.255], (n) => shoulder(n) - sleeve, shoulder, [-0.011, 0.011], colour, 6);
    if (kind === 'shirt') for (let i = 0; i < 5; i++) for (const d of [-0.0155, 0.0145]) place([x - 0.005, x + 0.005], [y + d, y + d + 0.001], [AIRER.z - 0.68 + i * 0.12, AIRER.z - 0.67 + i * 0.12], CHARCOAL);
  }
  const wash: [Garment, number][][] = [
    [['towel', 0xd9cbb4], ['towel', 0xb7c4c2], ['shirt', 0xe9ebea], ['trousers', 0x59636b], ['tee', 0x8a9d84], ['shirt', 0xb9cbd6], ['trousers', 0xa98f7a], ['tee', 0xe4e1d9]],
    [['tee', 0xd3a77e], ['shirt', 0xf1efe9], ['tee', 0x5f7f86], ['trousers', 0x6f7577], ['shirt', 0xd8c9c0], ['towel', 0xe9e3d8], ['towel', 0x9db0b8]],
  ];
  for (const [i, line] of wash.entries())
    for (const [k, [kind, colour]] of line.entries()) hang(AIRER.rods[i], AIRER.y[0] + 0.17 + (k * (AIRER.y[1] - AIRER.y[0] - 0.34)) / (line.length - 1), kind, colour);

  // ---- Left wall: dehumidifier below the airer, and an ironing board on a hook. ----
  const dry = standing(WEST + 0.17, 15.8);
  cushion(dry, [-0.13, 0.13], [-0.19, 0.19], [0.03, 0.58], 0.03, WHITE);
  for (let i = 0; i < 9; i++) place([WEST + 0.299, WEST + 0.303], [15.67, 15.93], [0.3 + i * 0.024, 0.312 + i * 0.024], 0x8f9496);
  place([WEST + 0.299, WEST + 0.303], [15.67, 15.93], [0.09, 0.22], 0xb9cdd2);
  for (const y of [15.66, 15.94]) for (const x of [0.08, 0.26]) oval([WEST + x, y], [0.018, 0.018], [0, 0.035], CHARCOAL);
  place([WEST + 0.02, WEST + 0.05], [14.2, 14.55], [0.25, 1.4], CLOTH[0]);
  place([WEST + 0.02, WEST + 0.05], [14.27, 14.48], [1.4, 1.56], CLOTH[0]);
  for (const y of [14.26, 14.47]) bar(p(WEST + 0.065, y, 0.12), p(WEST + 0.065, 14.735 - (y - 14), 1.2), 0.018, STEEL);
  rod(p(WEST, 14.375, 1.6), p(WEST + 0.06, 14.375, 1.6), 0.01, CHARCOAL, 12);

  // Folding ladder between the airer and the tall cabinet.
  for (const y of [16.82, 17.14]) bar(p(WEST + 0.2, y, 0), p(WEST + 0.05, y, 1.5), 0.035, STEEL);
  for (let i = 1; i < 6; i++) place([WEST + 0.145 - i * 0.025, WEST + 0.235 - i * 0.025], [16.82, 17.14], [i * 0.25, i * 0.25 + 0.025], CHARCOAL);

  // ---- Between the table and the door to the yard: a rail with hooks for cleaning things. ----
  place([EAST - 0.02, EAST], [16.55, 17.6], [1.62, 1.72], OAK);
  const x = EAST - 0.06;
  const [broom, mop, pan, vacuum] = [16.7, 16.96, 17.2, 17.46];
  for (const y of [broom, mop, pan]) rod(p(EAST - 0.02, y, 1.66), p(EAST - 0.07, y, 1.675), 0.009, CHARCOAL, 10);
  bar(p(x, broom, 0.24), p(x, broom, 1.62), 0.022, OAK_DARK);
  place([x - 0.03, x + 0.03], [broom - 0.13, broom + 0.13], [0.19, 0.25], TEAL);
  for (let i = 0; i < 12; i++) bar(p(x, broom - 0.115 + i * 0.021, 0.19), p(x, broom - 0.125 + i * 0.023, 0.06), 0.012, 0xd9c39c);
  bar(p(x, mop, 0.2), p(x, mop, 1.62), 0.02, STEEL);
  for (let i = 0; i < 9; i++) bar(p(x, mop - 0.035 + i * 0.009, 0.24), p(x, mop - 0.09 + i * 0.0225, 0.05), 0.018, i % 2 ? 0xe9e6de : 0xd4dcdc);
  place([x - 0.04, x + 0.03], [pan - 0.12, pan + 0.12], [1.18, 1.42], CLAY);
  bar(p(x, pan, 1.42), p(x, pan, 1.62), 0.02, CLAY);
  // Cordless vacuum cleaner on its charger.
  place([EAST - 0.03, EAST], [vacuum - 0.07, vacuum + 0.07], [0.9, 1.25], WHITE);
  bar(p(x - 0.03, vacuum, 0.1), p(x - 0.03, vacuum, 0.98), 0.032, 0x9a5fa8);
  rod(p(x - 0.03, vacuum, 0.98), p(x - 0.03, vacuum, 1.22), 0.055, STEEL, 18);
  bar(p(x - 0.05, vacuum, 1.24), p(x - 0.15, vacuum, 1.16), 0.035, CHARCOAL);
  place([x - 0.13, x + 0.02], [vacuum - 0.12, vacuum + 0.12], [0, 0.06], CHARCOAL);

  // Basket on the floor, next to the airer.
  basket([-1.72, -1.26], [15.5, 15.82], 0, 0.26);
  for (const [k, colour] of [CLOTH[3], CLOTH[4], CLOTH[1]].entries()) cushion(standing(-1.62 + k * 0.13, 15.66), [-0.08, 0.08], [-0.13, 0.13], [0.2, 0.31 + 0.02 * (k % 2)], 0.045, colour);
  return patch;
}

/** Ceiling lights of the laundry room and the box and cords of the airer, which plan views leave out. */
export function laundryCeiling(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, FLOOR);
  const { turned, bar } = kit(patch);
  for (const [x, y, r] of [[-1.0, 15.6, 0.3], [-1.3, 13.75, 0.15]]) {
    turned(x, y, [[r, CEILING - 0.001], [r, CEILING - 0.05], [r - 0.02, CEILING - 0.055]], OAK, 36);
    oval([x, y], [r - 0.02, r - 0.02], [CEILING - 0.07, CEILING - 0.03], GLOW);
  }
  const [a, b] = AIRER.rods;
  const middle = (a + b) / 2;
  place([middle - 0.11, middle + 0.11], [AIRER.y[0], AIRER.y[1]], [CEILING - 0.09, CEILING], WHITE);
  for (const y of [AIRER.y[0] + 0.06, AIRER.y[1] - 0.06]) for (const x of [a, b]) bar(p(x, y, AIRER.z + 0.02), p(middle + (x < middle ? -0.09 : 0.09), y, CEILING - 0.08), 0.006, STEEL);
  return patch;
}
