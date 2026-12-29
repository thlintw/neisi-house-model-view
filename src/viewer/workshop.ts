import { add, type Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import { at, shapes, type Frame, type Span } from './shapes.ts';
import { tools } from './suite.ts';

const FLOOR = 3.36;
const BLACK = 0x2a2b2d;
const COAL = 0x1c1d1f;
const GREY = 0x55585b;
const STEEL = 0xa3a6a8;
const WHITE = 0xf0eeea;
const PLY = 0xd2ae7c;
const BENCH = 0xb9803f;
const CARD = 0xb48a5c;
const NAVY = 0x25355c;
const ORANGE = 0xd9692c;
const GLOW = 0xfff3d2;
const PRUSA = 0xfa6831;

const random = (seed: number) => {
  const value = Math.sin(seed * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

/**
 * Left part of the study on the second floor front left (x -5.28 to 0.265, y 1.16 to 4.39), with furniture after two
 * photos. Along the outer wall stand the large shelves (120 x 90 cm), below the old air conditioner opening, and the
 * maker's bench with the flag above it. The computer desk of 160 x 80 cm is on the wall to the bathroom. Beside it, long
 * shelves of 150 x 30 cm stand out from that wall and divide the desk from the room door. A chest of drawers
 * stands on the same wall between them and the door. For the right part see
 * `rightStudy`.
 */
export function workshop(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, FLOOR);
  const { bar, rod, board, face } = shapes(patch);
  const p = (x: number, y: number, z: number): Vec3 => [x, y, FLOOR + z];

  /** Moves everything drawn since the last call to its place in the room. Each group is drawn as it stands in the photos. */
  let settled = 0;
  function settle(move: (x: number, y: number) => [number, number]) {
    for (; settled < patch.vertices.length; settled += 3) [patch.vertices[settled], patch.vertices[settled + 1]] = move(patch.vertices[settled], patch.vertices[settled + 1]);
  }

  /** Slotted-angle shelving: posts with keyholes, and boards in steel edges at the given heights. */
  function shelving([x, X]: Span, [y, Y]: Span, height: number, levels: number[]) {
    const post = 0.038;
    for (const u of [x, X - post])
      for (const v of [y, Y - post]) {
        place([u, u + post], [v, v + post], [0, height], BLACK);
        for (let z = 0.08; z < height - 0.05; z += 0.075) {
          place([u + 0.013, u + 0.025], [v - 0.001, v + post + 0.001], [z, z + 0.026], 0x77797b);
          place([u - 0.001, u + post + 0.001], [v + 0.013, v + 0.025], [z, z + 0.026], 0x77797b);
        }
      }
    for (const z of levels) {
      for (const v of [y, Y - 0.02]) place([x, X], [v, v + 0.02], [z - 0.055, z], BLACK);
      for (const u of [x, X - 0.02]) place([u, u + 0.02], [y, Y], [z - 0.055, z], BLACK);
      place([x + 0.02, X - 0.02], [y + 0.02, Y - 0.02], [z - 0.02, z - 0.002], PLY);
    }
  }

  /** Filament spool with its axis along `axis`. */
  function spool(centre: Vec3, axis: Vec3, radius: number, colour: number) {
    const shift = (d: number) => add(centre, axis.map((n) => n * d) as Vec3);
    rod(shift(-0.033), shift(-0.028), radius, COAL);
    rod(shift(0.028), shift(0.033), radius, COAL);
    rod(shift(-0.028), shift(0.028), radius * 0.82, colour);
    rod(shift(-0.036), shift(0.036), radius * 0.28, GREY);
  }

  /** Tilted colour screen with a knob, as on both printers: its lower left corner in front, its width, and its height. */
  function screenUnit(x: number, y: number, z: number) {
    const frame: Frame = { origin: p(x, y, z), along: [0, 0.6, 0.8], across: [1, 0, 0], out: [0, -0.8, 0.6] };
    board(frame, [0, 0.075], () => 0, () => 0.17, [-0.022, 0], COAL, 1);
    board(frame, [0.008, 0.067], () => 0.034, () => 0.122, [0, 0.0008], 0x0d0e10, 1);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) board(frame, [0.016 + k * 0.023, 0.032 + k * 0.023], () => 0.046 + i * 0.025, () => 0.062 + i * 0.025, [0.0008, 0.0014], (i + k) % 2 ? 0xd9dadb : PRUSA, 1);
    board(frame, [0.012, 0.063], () => 0.008, () => 0.022, [0, 0.0008], PRUSA, 1);
    const knob = (d: number) => at(frame, 0.042, 0.146, d);
    rod(knob(0), knob(0.016), 0.012, BLACK);
  }

  /**
   * Original Prusa MK4S after the maker's photos: 50 x 55 x 40 cm with the travel of its bed, and two spools on top.
   * `m` is its middle, `f` its front and `z` the board it stands on.
   */
  function mk4s(m: number, f: number, z: number) {
    const put = (x: Span, y: Span, [low, high]: Span, colour: number) => place([m + x[0], m + x[1]], [f + y[0], f + y[1]], [z + low, z + high], colour);
    const q = (x: number, y: number, h: number) => p(m + x, f + y, z + h);
    const both = [-1, 1];
    // Base of extrusions between a front and a rear plate, and the frame standing on it.
    for (const side of both) {
      put([side * 0.1 - 0.015, side * 0.1 + 0.015], [0.04, 0.5], [0.02, 0.05], COAL);
      bar(q(side * 0.07, 0.04, 0.07), q(side * 0.07, 0.5, 0.07), 0.01, STEEL);
      put([side * 0.185 - 0.03, side * 0.185 + 0.03], [0.29, 0.302], [0, 0.385], BLACK);
      put([side * 0.185 - 0.03, side * 0.185 + 0.03], [0.24, 0.29], [0, 0.045], COAL);
      put([side * 0.19 - 0.03, side * 0.19 + 0.03], [0.24, 0.31], [0.375, 0.39], COAL);
      bar(q(side * 0.2, 0.265, 0.04), q(side * 0.2, 0.265, 0.38), 0.009, STEEL);
      bar(q(side * 0.18, 0.26, 0.04), q(side * 0.18, 0.26, 0.38), 0.007, 0x8a8c8e);
      put([side * 0.195 - 0.032, side * 0.195 + 0.032], [0.235, 0.285], [0.205, 0.275], PRUSA);
      for (const y of [0.04, 0.5]) put([side * 0.11 - 0.02, side * 0.11 + 0.02], [y - 0.012, y + 0.012], [0, 0.075], COAL);
    }
    for (const y of [0.03, 0.5]) put([-0.13, 0.13], [y, y + 0.012], [0.015, 0.06], BLACK);
    put([-0.215, 0.215], [0.29, 0.302], [0.325, 0.385], BLACK);
    put([-0.215, 0.215], [0.29, 0.302], [0, 0.035], BLACK);
    // Heated bed with its steel sheet.
    put([-0.127, 0.127], [0.13, 0.35], [0.088, 0.092], 0x8f8a55);
    put([-0.125, 0.125], [0.115, 0.345], [0.092, 0.095], 0x4a4c4b);
    for (const h of [0.218, 0.262]) bar(q(-0.19, 0.255, h), q(0.19, 0.255, h), 0.009, STEEL);
    bar(q(-0.19, 0.262, 0.24), q(0.19, 0.262, 0.24), 0.006, COAL);
    // Print head with its label and fan.
    put([-0.06, 0.02], [0.19, 0.285], [0.215, 0.32], COAL);
    put([-0.052, 0.006], [0.187, 0.19], [0.258, 0.31], BLACK);
    put([-0.045, -0.002], [0.186, 0.187], [0.278, 0.288], WHITE);
    put([-0.045, -0.002], [0.186, 0.187], [0.264, 0.275], PRUSA);
    put([-0.068, 0.016], [0.17, 0.25], [0.14, 0.215], BLACK);
    rod(q(-0.026, 0.168, 0.178), q(-0.026, 0.17, 0.178), 0.026, 0x0f1011);
    rod(q(-0.02, 0.24, 0.105), q(-0.02, 0.24, 0.14), 0.006, 0xb99a5e);
    // Power supply and electronics behind the frame, and the cable between them.
    put([0.155, 0.215], [0.302, 0.41], [0.02, 0.235], COAL);
    put([-0.215, -0.13], [0.302, 0.35], [0.03, 0.18], COAL);
    for (let i = 0; i < 6; i++) {
      const arc = (n: number) => q(-0.13 + 0.1 * Math.sin((n / 6) * Math.PI), 0.33, 0.05 + 0.1 * (1 - Math.cos((n / 6) * Math.PI)));
      bar(arc(i), arc(i + 1), 0.011, BLACK);
    }
    // Holder on the top beam with an orange and a black spool, and the filament to the head.
    put([-0.012, 0.012], [0.283, 0.309], [0.385, 0.53], COAL);
    put([-0.09, 0.09], [0.287, 0.305], [0.495, 0.513], COAL);
    spool(q(-0.052, 0.296, 0.498), [1, 0, 0], 0.1, PRUSA);
    spool(q(0.052, 0.296, 0.498), [1, 0, 0], 0.1, 0x34373a);
    bar(q(-0.052, 0.2, 0.498), q(-0.024, 0.235, 0.32), 0.003, PRUSA);
    screenUnit(m - 0.15, f, z + 0.005);
  }

  /** Prusa CORE One after the maker's photos: 41.5 x 41.5 x 55.5 cm, with the screen standing out in front. `x` is its left side. */
  function coreOne(x: number, f: number, z: number) {
    const [w, d, h] = [0.415, 0.415, 0.555];
    const put = (a: Span, b: Span, [low, high]: Span, colour: number) => place([x + a[0], x + a[1]], [f + b[0], f + b[1]], [z + low, z + high], colour);
    const q = (a: number, b: number, c: number) => p(x + a, f + b, z + c);
    const SHELL = 0x232426;
    for (const a of [0.04, w - 0.04]) for (const b of [0.04, d - 0.04]) oval([x + a, f + b], [0.012, 0.012], [z, z + 0.012], COAL);
    put([0, w], [0, d], [0.012, 0.065], SHELL);
    put([0, w], [0, d], [h - 0.03, h], SHELL);
    put([0, w], [d - 0.02, d], [0.065, h - 0.03], SHELL);
    put([0, 0.02], [0, d], [0.065, h - 0.03], SHELL);
    // Right side: a tinted window above, and below it the recess with the spool.
    for (const b of [0, d - 0.03]) put([w - 0.025, w], [b, b + 0.03], [0.065, h - 0.03], SHELL);
    put([w - 0.025, w], [0.03, d - 0.03], [0.35, 0.385], SHELL);
    put([w - 0.012, w - 0.006], [0.03, d - 0.03], [0.385, h - 0.03], 0x3a3d40);
    put([w - 0.1, w - 0.09], [0.02, d - 0.02], [0.065, 0.36], 0x1a1b1c);
    put([w - 0.09, w - 0.025], [0.02, d - 0.02], [0.352, 0.36], 0x1a1b1c);
    put([w - 0.09, w - 0.02], [0.03, 0.1], [0.325, 0.352], PRUSA);
    spool(q(w - 0.047, 0.21, 0.18), [1, 0, 0], 0.1, PRUSA);
    rod(q(w - 0.014, 0.21, 0.18), q(w - 0.002, 0.21, 0.18), 0.022, BLACK);
    // Inside, seen through the door: gantry with the print head, bed on its screws, light, and a printed part.
    bar(q(0.02, 0.12, 0.415), q(w - 0.05, 0.12, 0.415), 0.016, 0x4a4d50);
    bar(q(0.02, 0.112, 0.415), q(w - 0.05, 0.112, 0.415), 0.006, STEEL);
    put([0.13, 0.195], [0.05, 0.12], [0.42, 0.49], BLACK);
    put([0.138, 0.187], [0.048, 0.05], [0.458, 0.468], WHITE);
    put([0.138, 0.187], [0.048, 0.05], [0.443, 0.454], PRUSA);
    put([0.14, 0.185], [0.05, 0.12], [0.37, 0.42], COAL);
    rod(q(0.162, 0.048, 0.395), q(0.162, 0.05, 0.395), 0.017, GREY);
    for (const a of [0.045, 0.29]) bar(q(a, 0.2, 0.07), q(a, 0.2, 0.39), 0.008, STEEL);
    put([0.035, 0.3], [0.06, 0.29], [0.1, 0.106], 0x55575a);
    put([0.09, 0.25], [0.056, 0.06], [0.088, 0.098], 0x9fdcff);
    put([0.145, 0.185], [0.12, 0.17], [0.106, 0.226], PRUSA);
    put([0.105, 0.225], [0.12, 0.17], [0.146, 0.186], PRUSA);
    // Door frame: hinges and lettering on the left, the orange strip on the right.
    for (const c of [0.12, 0.43]) put([0.004, 0.026], [-0.007, 0], [c, c + 0.045], GREY);
    put([0.02, 0.026], [0, 0.006], [0.065, h - 0.03], BLACK);
    put([0.03, 0.04], [0.002, 0.005], [0.1, 0.16], WHITE);
    put([0.03, 0.04], [0.002, 0.005], [0.4, 0.445], PRUSA);
    put([0.03, 0.04], [0.002, 0.005], [0.45, 0.485], WHITE);
    put([w - 0.055, w - 0.025], [-0.008, 0.004], [0.06, h - 0.035], PRUSA);
    screenUnit(x + 0.09, f - 0.029, z + 0.004);
  }

  /** Office chair with its back towards `away`. */
  function chair(u: number, v: number, away: 1 | -1) {
    for (let i = 0; i < 5; i++) {
      const angle = i * 1.2566 + 0.3;
      const [a, b] = [0.29 * Math.cos(angle), 0.29 * Math.sin(angle)];
      bar(p(u, v, 0.1), p(u + a, v + b, 0.075), 0.035, BLACK);
      oval([u + a, v + b], [0.03, 0.03], [0, 0.06], COAL);
    }
    oval([u, v], [0.03, 0.03], [0.09, 0.43], STEEL);
    place([u - 0.24, u + 0.24], [v - 0.25, v + 0.25], [0.43, 0.51], COAL);
    const back = (z: number, lean: number) => p(u + away * (0.24 + lean), v, z);
    bar(back(0.46, 0), back(0.7, 0.03), 0.04, BLACK);
    const rest: Frame = { origin: p(u + away * 0.25, v, 0.6), along: [away * 0.12, 0, 0.993], across: [0, 1, 0], out: [0.993, 0, -away * 0.12] };
    board(rest, [0, 0.58], (n) => -0.22 + 0.05 * n, (n) => 0.22 - 0.05 * n, [-0.02, 0.03], COAL, 1);
    for (const w of [-0.29, 0.29]) {
      bar(p(u, v + w * 0.8, 0.45), p(u, v + w, 0.66), 0.03, BLACK);
      place([u - 0.13, u + 0.13], [v + w - 0.035, v + w + 0.035], [0.66, 0.69], COAL);
    }
  }

  const back = 4.39;
  // Flag on the wall, 180 x 120 cm, above the workbench and its light bar. Points in pixels of the original, 800 x 531, from its top left.
  const flag = (points: [number, number][], colour: number, depth: number) => face(points.map(([x, z]) => p(x, back - depth, z)), colour);
  const NAVY_FLAG = 0x003865;
  const unit = 1.8 / 800;
  const [flagLeft, flagTop] = [2.71, 2.79];
  place([flagLeft, flagLeft + 1.8], [back - 0.006, back], [flagTop - 531 * unit, flagTop], NAVY_FLAG);
  /** Triangle on the middle line of the flag: half its width, and the heights of its base and its tip. */
  const triangle = (half: number, base: number, tip: number, colour: number, depth: number) =>
    flag(([[400 - half, base], [400, base], [400 + half, base], [400, tip]] as const).map(([x, y]) => [flagLeft + x * unit, flagTop - y * unit]), colour, depth);
  triangle(400, 531, 132, WHITE, 0.008);
  triangle(100, 258, 158, NAVY_FLAG, 0.01);
  triangle(36, 232, 196, WHITE, 0.012);
  triangle(100, 273, 373, NAVY_FLAG, 0.01);
  triangle(36, 299, 336, WHITE, 0.012);
  triangle(138, 531, 393, 0x24d3c7, 0.01);
  settle((x, y) => [-5.28 + back - y, x - 0.22]);

  // ---- The workbench on the outer wall, from the large shelves to the corner. Drawn against the back wall. ----
  const TOP = 0.75;
  // Top with a cut corner at its free end, on a black frame.
  const top: Frame = { origin: p(2.72, back, 0), along: [1, 0, 0], across: [0, -1, 0], out: [0, 0, 1] };
  board(top, [0, 0.22], () => 0, (u) => 0.4 + (u / 0.22) * 0.25, [TOP - 0.03, TOP], BENCH, 1);
  board(top, [0.22, 1.98], () => 0, () => 0.65, [TOP - 0.03, TOP], BENCH, 1);
  for (const x of [2.95, 4.66]) for (const y of [3.8, 4.33]) place([x, x + 0.04], [y, y + 0.04], [0, TOP - 0.03], BLACK);
  place([2.95, 4.7], [3.8, 3.84], [TOP - 0.07, TOP - 0.03], BLACK);
  // Upright monitor on an arm.
  bar(p(2.98, 4.36, 0.75), p(2.98, 4.36, 1.12), 0.035, STEEL);
  bar(p(2.98, 4.36, 1.1), p(3.12, 4.24, 1.1), 0.035, STEEL);
  place([2.98, 3.32], [4.19, 4.23], [0.86, 1.46], COAL);
  const screen: [number, number, number][] = [[0.875, 1.02, 0x2c5f94], [1.02, 1.11, 0x3b78b5], [1.11, 1.2, 0x6ba6d6], [1.2, 1.445, 0x3f86d0]];
  for (const [z, Z, colour] of screen) place([2.995, 3.305], [4.188, 4.19], [z, Z], colour);
  flag([[3.04, 1.11], [3.26, 1.11], [3.16, 1.2], [3.13, 1.2]], 0x274a78, 0.204);
  // Light bar over the bench.
  bar(p(3.385, 4.36, 0.75), p(3.385, 4.36, 1.5), 0.02, BLACK);
  bar(p(3.385, 4.36, 1.5), p(3.385, 4.1, 1.55), 0.02, BLACK);
  bar(p(3.1, 4.1, 1.555), p(3.95, 4.1, 1.555), 0.035, STEEL);
  place([3.12, 3.93], [4.085, 4.115], [1.53, 1.538], GLOW);
  // Pegboard with tools.
  place([3.42, 3.98], [4.35, 4.365], [0.8, 1.38], 0xc48a4c);
  for (let i = 0; i < 9; i++) for (let k = 0; k < 9; k++) place([3.45 + i * 0.06, 3.458 + i * 0.06], [4.349, 4.35], [0.84 + k * 0.06, 0.848 + k * 0.06], 0x6b4a28);
  const grips = [0x2f8f8a, 0x2a62b8, 0xe0a020, 0xd97a1e, 0xe5c22e, 0xc23a2e];
  for (let i = 0; i < 7; i++) {
    const [x, z] = [3.47 + i * 0.075, 1.3 - 0.02 * (i % 3)];
    bar(p(x, 4.335, z), p(x, 4.335, z - 0.07), 0.022, STEEL);
    for (const side of [-1, 1]) bar(p(x, 4.335, z - 0.06), p(x + side * 0.024, 4.335, z - 0.18), 0.016, grips[i % 6]);
  }
  for (let i = 0; i < 9; i++) {
    const x = 3.46 + i * 0.058;
    bar(p(x, 4.335, 1.05), p(x, 4.335, 0.99), 0.018, grips[(i * 5) % 6]);
    bar(p(x, 4.335, 0.99), p(x, 4.335, 0.9), 0.006, STEEL);
  }
  place([3.44, 3.96], [4.29, 4.35], [0.78, 0.84], BLACK);
  // Cabinets of small drawers, with clear boxes on top.
  for (const z of [TOP, TOP + 0.2]) {
    place([4.18, 4.6], [4.16, 4.38], [z, z + 0.195], COAL);
    for (let i = 0; i < 6; i++)
      for (let k = 0; k < 4; k++) {
        const [x, y] = [4.193 + i * 0.066, z + 0.012 + k * 0.045];
        place([x, x + 0.06], [4.154, 4.16], [y, y + 0.038], 0x6d7375);
        place([x + 0.008, x + 0.052], [4.152, 4.154], [y + 0.004, y + 0.02], [0xb9b09a, 0x8a5a3a, 0x9aa7ad, 0xc9b25a][(i * 3 + k * 5) % 4]);
      }
  }
  place([4.2, 4.42], [4.18, 4.36], [TOP + 0.395, TOP + 0.52], 0xdfe6e6);
  for (let i = 0; i < 5; i++) place([4.215 + i * 0.04, 4.24 + i * 0.04], [4.2, 4.34], [TOP + 0.52, TOP + 0.57], [0xf2f4f2, 0xcfe0dd][i % 2]);
  for (const [x, colour] of [[4.47, 0xf4f4f2], [4.54, 0xd8dcdc]] as const) oval([x, 4.27], [0.03, 0.03], [TOP + 0.395, TOP + 0.55], colour);
  // Mats, keyboard, bottle, soldering station and cable box.
  place([3.2, 4.12], [3.8, 4.13], [TOP, TOP + 0.004], 0x5d6164);
  place([3.72, 4.14], [3.86, 4.14], [TOP + 0.004, TOP + 0.007], 0x1f8f6b);
  for (let i = 0; i <= 5; i++) place([3.74 + i * 0.076, 3.742 + i * 0.076], [3.88, 4.12], [TOP + 0.007, TOP + 0.0075], 0x8fd0b8);
  for (let i = 0; i <= 3; i++) place([3.74, 4.12], [3.88 + i * 0.079, 3.882 + i * 0.079], [TOP + 0.007, TOP + 0.0075], 0x8fd0b8);
  place([3.24, 3.68], [3.79, 3.93], [TOP + 0.004, TOP + 0.02], COAL);
  for (let i = 0; i < 14; i++) for (let k = 0; k < 4; k++) place([3.25 + i * 0.03, 3.275 + i * 0.03], [3.8 + k * 0.031, 3.826 + k * 0.031], [TOP + 0.02, TOP + 0.026], 0x46494c);
  oval([3.62, 4.06], [0.042, 0.042], [TOP, TOP + 0.025], WHITE);
  oval([3.62, 4.06], [0.042, 0.042], [TOP + 0.025, TOP + 0.24], 0x26364a);
  oval([3.62, 4.06], [0.036, 0.036], [TOP + 0.24, TOP + 0.27], COAL);
  place([3.04, 3.17], [3.92, 4.02], [TOP, TOP + 0.03], 0x2a4aa8);
  bar(p(3.07, 3.97, TOP + 0.03), p(3.16, 3.93, TOP + 0.15), 0.03, 0x2a4aa8);
  bar(p(3.16, 3.93, TOP + 0.15), p(3.22, 3.9, TOP + 0.21), 0.02, 0xe5c22e);
  oval([3.0, 3.86], [0.03, 0.03], [TOP, TOP + 0.05], 0xd99a2e);
  oval([3.12, 4.12], [0.04, 0.04], [TOP, TOP + 0.09], 0x2a4aa8);
  for (const [a, colour] of [[-0.02, BLACK], [0.01, 0x2a4aa8], [0.025, STEEL]] as const) bar(p(3.12 + a, 4.12, TOP + 0.08), p(3.12 + a * 1.8, 4.13, TOP + 0.18), 0.009, colour);
  place([2.76, 2.92], [4.0, 4.34], [TOP, TOP + 0.15], WHITE);
  for (let i = 0; i < 16; i++) place([2.92, 2.922], [4.01 + i * 0.02, 4.018 + i * 0.02], [TOP + 0.01, TOP + 0.14], 0xd6d3cc);
  // Below: computer, dry cabinet with spools behind glass, a box, and a drawer unit.
  place([2.7, 2.92], [3.78, 4.26], [0.01, 0.46], COAL);
  place([2.85, 2.87], [3.777, 3.78], [0.1, 0.14], 0x4d7bd0);
  place([3.02, 3.46], [3.86, 4.32], [0.02, 0.68], BLACK);
  place([3.05, 3.43], [3.854, 3.86], [0.05, 0.65], 0x6b6a66);
  for (const [x, z, r, colour] of [[3.17, 0.17, 0.1, 0xd8b98a], [3.33, 0.32, 0.085, ORANGE], [3.16, 0.42, 0.07, WHITE]] as const) {
    rod(p(x, 3.848, z), p(x, 3.854, z), r, colour);
    rod(p(x, 3.845, z), p(x, 3.848, z), r * 0.3, GREY);
  }
  for (const x of [3.02, 3.44]) place([x, x + 0.02], [3.84, 3.86], [0.02, 0.68], STEEL);
  for (const z of [0.02, 0.66]) place([3.02, 3.46], [3.84, 3.86], [z, z + 0.02], STEEL);
  place([3.52, 3.86], [3.9, 4.32], [0, 0.36], GREY);
  place([3.52, 3.86], [3.92, 4.32], [0.38, 0.68], BLACK);
  place([3.54, 3.84], [3.915, 3.92], [0.4, 0.66], 0x5c5a55);
  rod(p(3.76, 3.905, 0.57), p(3.76, 3.914, 0.57), 0.04, WHITE);
  place([4.28, 4.64], [3.8, 4.34], [0, 0.68], COAL);
  for (const z of [0.14, 0.28, 0.42, 0.55]) place([4.28, 4.64], [3.797, 3.8], [z, z + 0.004], GREY);

  // Round wooden stool.
  const [sx, sy] = [3.5, 3.3];
  oval([sx, sy], [0.17, 0.17], [0.43, 0.465], PLY);
  for (let i = 0; i < 4; i++) {
    const angle = i * 1.5708 + 0.5;
    const [a, b] = [Math.cos(angle), Math.sin(angle)];
    bar(p(sx + a * 0.1, sy + b * 0.1, 0.43), p(sx + a * 0.18, sy + b * 0.18, 0), 0.04, PLY);
  }
  for (const [a, b] of [[Math.cos(0.5), Math.sin(0.5)], [-Math.sin(0.5), Math.cos(0.5)]]) bar(p(sx - a * 0.15, sy - b * 0.15, 0.15), p(sx + a * 0.15, sy + b * 0.15, 0.15), 0.035, PLY);
  settle((x, y) => [-5.28 + back - y, x - 0.31]);

  // ---- The large shelves, drawn from their front left corner: x along the outer wall, y towards it. The small window is between the two upper boards. ----
  const upper = 2.08;
  shelving([0, 1.2], [0, 0.9], 2.1, [0.12, 0.74, 1.52, upper]);
  mk4s(0.36, 0.16, 0.74);
  coreOne(0.73, 0.16, 0.74);
  // Boxes, folders, a white bin and a black case above the printers, low ones next to the window; larger boxes on top.
  for (const [x, k] of [[0.05, 0], [0.33, 0], [0.33, 1]]) {
    place([x, x + 0.265], [0.1, 0.46], [1.52 + k * 0.105, 1.62 + k * 0.105], CARD);
    place([x + 0.03, x + 0.1], [0.098, 0.1], [1.545 + k * 0.105, 1.59 + k * 0.105], WHITE);
  }
  for (const [i, x] of [0.63, 0.67, 0.71].entries()) place([x, x + 0.035], [0.12, 0.42], [1.52, 1.86 - 0.03 * i], [0x2f78b8, 0x3a8cc8, 0x1f3f78][i]);
  place([0.78, 1.14], [0.1, 0.4], [1.52, 1.72], WHITE);
  place([0.9, 1.02], [0.098, 0.1], [1.64, 1.67], 0x9a9a96);
  place([0.79, 1.13], [0.12, 0.42], [1.725, 1.86], CARD);
  place([0.8, 1.04], [0.5, 0.86], [1.52, 1.61], BLACK);
  place([0.05, 0.57], [0.14, 0.56], [upper, upper + 0.27], WHITE);
  place([0.07, 0.53], [0.16, 0.54], [upper + 0.27, upper + 0.37], 0xe4e2dd);
  place([0.13, 0.47], [0.18, 0.52], [upper + 0.37, upper + 0.45], WHITE);
  place([0.61, 0.69], [0.14, 0.5], [upper, upper + 0.29], NAVY);
  place([0.73, 1.13], [0.14, 0.52], [upper, upper + 0.07], CARD);
  place([0.72, 1.16], [0.16, 0.52], [upper + 0.07, upper + 0.15], WHITE);
  place([0.75, 1.11], [0.14, 0.54], [upper + 0.15, upper + 0.27], 0x3d4247);
  place([0.72, 1.16], [0.16, 0.52], [upper + 0.27, upper + 0.33], 0x8b9196);
  // A crate with spools, tool cases with a spool on them, and a canvas bag on the lowest board.
  place([0.05, 0.47], [0.1, 0.5], [0.12, 0.4], COAL);
  place([0.09, 0.43], [0.098, 0.1], [0.15, 0.37], CARD);
  for (let k = 0; k < 4; k++) {
    const [x, z] = [k < 2 ? 0.15 : 0.37, 0.405 + (k % 2) * 0.075];
    rod(p(x, 0.28, z), p(x, 0.28, z + 0.065), 0.1 - 0.004 * k, [0x33363a, 0x6b3a2e, 0x46494c, 0x2a2b2d][k]);
  }
  for (const [x, colour] of [[0.5, COAL], [0.72, 0x24505c]] as const) {
    place([x, x + 0.2], [0.1, 0.44], [0.12, 0.44], colour);
    place([x + 0.05, x + 0.15], [0.09, 0.1], [0.36, 0.39], 0xc23a2e);
  }
  spool(p(0.7, 0.27, 0.542), [0, 1, 0], 0.1, WHITE);
  oval([1.05, 0.3], [0.11, 0.17], [0.12, 0.42], 0xddd3bd);
  oval([1.05, 0.3], [0.113, 0.173], [0.34, 0.42], 0xe9e1cf);
  // Hanging from the front post on the side of the workbench: a spool and a blue cup.
  bar(p(1.2, 0.02, 1.2), p(1.32, 0.02, 1.2), 0.016, STEEL);
  spool(p(1.25, 0.02, 1.2), [1, 0, 0], 0.09, 0x24262a);
  oval([1.28, 0.02], [0.07, 0.07], [0.86, 1.02], 0x2a4fd0);
  settle((x, y) => [-4.37 - y, 1.17 + x]);

  // ---- Rack with dumbbells in front of the large windows. ----
  for (const z of [0.12, 0.42]) {
    place([4.92, 5.26], [1.72, 2.46], [z, z + 0.03], BLACK);
    for (let i = 0; i < 4; i++) {
      const y = 1.83 + i * 0.17;
      const r = z < 0.2 ? 0.07 : 0.055;
      bar(p(4.98, y, z + 0.03 + r), p(5.2, y, z + 0.03 + r), 0.025, STEEL);
      for (const x of [4.93, 5.17]) rod(p(x, y, z + 0.03 + r), p(x + 0.075, y, z + 0.03 + r), r, COAL, 12);
    }
  }
  for (const y of [1.72, 2.43]) place([4.92, 5.26], [y, y + 0.03], [0, 0.45], BLACK);
  settle((x, y) => [-2.83 - (y - 1.72), 1.2 + 5.26 - x]);

  // ---- The computer desk on the bathroom wall. Drawn against the outer wall. ----
  const wall = 0.415;
  const DESK = 0.75;
  // Butcher block top in strips.
  for (let i = 0; i < 25; i++) place([wall + i * 0.032, wall + (i + 1) * 0.032], [1.22, 2.82], [DESK - 0.04, DESK], [0xc08a50, 0xd6a468, 0xa9713c, 0xcb9659, 0xb67f47][Math.floor(random(i + 3) * 5)]);
  for (const x of [wall + 0.04, wall + 0.71]) place([x, x + 0.04], [2.74, 2.78], [0, DESK - 0.04], BLACK);
  // Black drawer unit at the end away from the long shelves.
  place([wall + 0.08, wall + 0.7], [1.24, 1.6], [0, DESK - 0.04], COAL);
  for (let k = 0; k < 5; k++) {
    place([wall + 0.7, wall + 0.708], [1.245, 1.595], [0.03 + k * 0.136, 0.158 + k * 0.136], BLACK);
    place([wall + 0.708, wall + 0.71], [1.35, 1.49], [0.128 + k * 0.136, 0.142 + k * 0.136], COAL);
  }
  // Large screen with a painting in blue and violet, and a light bar on top.
  const [near, far] = [1.53, 2.49];
  place([wall + 0.08, wall + 0.3], [1.86, 2.16], [DESK, DESK + 0.012], COAL);
  place([wall + 0.12, wall + 0.17], [1.96, 2.06], [DESK, DESK + 0.2], COAL);
  place([wall + 0.17, wall + 0.21], [near, far], [DESK + 0.06, DESK + 0.62], COAL);
  const front = wall + 0.211;
  place([wall + 0.21, front], [near + 0.01, far - 0.01], [DESK + 0.07, DESK + 0.61], 0x5a6cc0);
  const paint = [0x3f55b0, 0x7d8fdc, 0xa9b6ee, 0x8a6ab8, 0x2f4290, 0xc7a9d6, 0x6f9be0, 0xd9dcf4];
  for (let i = 0; i < 34; i++) {
    const [y, z, l, bend] = [near + 0.05 + 0.6 * random(i), DESK + 0.1 + 0.42 * random(i + 40), 0.14 + 0.18 * random(i + 80), 0.12 * (random(i + 120) - 0.5)];
    const wave = (t: number, w: number): Vec3 => [front + 0.0004 + i * 0.00005, Math.min(far - 0.015, y + l * t), FLOOR + Math.min(DESK + 0.605, Math.max(DESK + 0.075, z + bend * Math.sin(t * 4) + w))];
    for (let k = 0; k < 6; k++) {
      const [t, s] = [k / 6, (k + 1) / 6];
      const width = (n: number) => 0.016 * Math.sin(Math.PI * n) + 0.001;
      face([wave(t, -width(t)), wave(s, -width(s)), wave(s, width(s)), wave(t, width(t))], paint[i % 8]);
    }
  }
  bar(p(wall + 0.23, 1.78, DESK + 0.645), p(wall + 0.23, 2.24, DESK + 0.645), 0.022, COAL);
  place([wall + 0.225, wall + 0.24], [1.8, 2.22], [DESK + 0.63, DESK + 0.633], GLOW);
  // Speakers on stands at both sides.
  for (const y of [1.37, 2.66]) {
    bar(p(wall + 0.12, y, DESK), p(wall + 0.12, y, DESK + 0.22), 0.04, BLACK);
    place([wall + 0.03, wall + 0.27], [y - 0.1, y + 0.1], [DESK + 0.22, DESK + 0.54], COAL);
    rod(p(wall + 0.27, y, DESK + 0.38), p(wall + 0.274, y, DESK + 0.38), 0.068, GREY);
    rod(p(wall + 0.274, y, DESK + 0.38), p(wall + 0.277, y, DESK + 0.38), 0.055, 0x2f3133);
    rod(p(wall + 0.277, y, DESK + 0.38), p(wall + 0.283, y, DESK + 0.38), 0.018, STEEL);
  }
  // Small keyboard, the two halves of a split keyboard on stands, a mouse on its mat, tissues.
  place([wall + 0.46, wall + 0.57], [1.62, 1.92], [DESK, DESK + 0.022], COAL);
  for (let i = 0; i < 11; i++) for (let k = 0; k < 4; k++) place([wall + 0.465 + k * 0.026, wall + 0.487 + k * 0.026], [1.628 + i * 0.026, 1.65 + i * 0.026], [DESK + 0.022, DESK + 0.03], 0x4b4e51);
  for (const [y, side] of [[2.03, 1], [2.38, -1]] as const) {
    const half: Frame = { origin: p(wall + 0.36, y, DESK), along: [0, side * 0.42, 0.908], across: [1, 0, 0], out: [0, -side * 0.908, 0.42] };
    board(half, [0, 0.17], () => 0, () => 0.14, [-0.03, 0], 0xb9bcbe, 1);
    board(half, [0.01, 0.16], () => 0.01, () => 0.13, [0, 0.018], COAL, 1);
    for (let i = 0; i < 5; i++) for (let k = 0; k < 4; k++) board(half, [0.018 + i * 0.028, 0.04 + i * 0.028], () => 0.016 + k * 0.029, () => 0.039 + k * 0.029, [0.018, 0.026], 0x3d5d66, 1);
  }
  place([wall + 0.42, wall + 0.66], [2.12, 2.34], [DESK, DESK + 0.004], 0x8f959c);
  oval([wall + 0.53, 2.24], [0.055, 0.032], [DESK + 0.004, DESK + 0.035], COAL);
  place([wall + 0.4, wall + 0.52], [1.36, 1.5], [DESK, DESK + 0.1], 0xd9d6cf);
  place([wall + 0.43, wall + 0.49], [1.4, 1.46], [DESK + 0.1, DESK + 0.15], WHITE);
  // Practice amplifier under the desk with a checked blanket over it.
  place([wall + 0.12, wall + 0.42], [1.95, 2.4], [0, 0.4], COAL);
  place([wall + 0.42, wall + 0.424], [2.0, 2.35], [0.05, 0.2], ORANGE);
  for (let i = 0; i < 6; i++) place([wall + 0.1, wall + 0.44], [1.93 + i * 0.082, 2.012 + i * 0.082], [0.27, 0.43], [0xb9b8b4, 0x3e4042][i % 2]);

  chair(1.67, 2.05, 1);
  settle((x, y) => [y - 5.355, back + wall - x]);

  // ---- The long shelves, 150 x 30 cm, square to the wall between the desk and the room door. Their front faces the desk, and a
  // white pegboard closes the back. Drawn against the back wall. ----
  const S: Span = [4.09, 4.39];
  const X: Span = [-2.33, -0.83];
  shelving(X, S, 2, [0.14, 0.74, 1.44, 1.86]);
  place([X[0] + 0.04, X[1] - 0.04], [S[1] - 0.014, S[1] - 0.006], [0.08, 1.42], 0xe6e3dc);
  for (let i = 0; i < 26; i++) for (let k = 0; k < 9; k++) place([X[0] + 0.08 + i * 0.052, X[0] + 0.088 + i * 0.052], [S[1] - 0.006, S[1] - 0.005], [0.9 + k * 0.056, 0.908 + k * 0.056], 0x8d8b86);
  // Warm light strip below the third board.
  place([X[0] + 0.05, X[1] - 0.05], [S[0] + 0.03, S[0] + 0.05], [1.374, 1.384], GLOW);
  // White computer with a dark side, tablet, game console with its controller.
  place([X[0] + 0.05, X[0] + 0.43], [S[0] + 0.04, S[0] + 0.26], [0.74, 1.16], 0xe2e2df);
  place([X[0] + 0.07, X[0] + 0.41], [S[0] + 0.037, S[0] + 0.04], [0.78, 1.12], 0x26292c);
  place([X[0] + 0.14, X[0] + 0.26], [S[0] + 0.035, S[0] + 0.037], [0.98, 1], 0x5fd06a);
  const tablet: Frame = { origin: p(X[0] + 0.52, S[0] + 0.12, 0.745), along: [0, 0.3, 0.954], across: [1, 0, 0], out: [0, -0.954, 0.3] };
  board(tablet, [0, 0.19], () => 0, () => 0.27, [0, 0.01], COAL, 1);
  place([X[0] + 0.6, X[0] + 0.74], [S[0] + 0.02, S[0] + 0.08], [0.74, 0.765], BLACK);
  bar(p(X[0] + 1.0, S[0] + 0.14, 0.74), p(X[0] + 1.02, S[0] + 0.14, 0.88), 0.045, COAL);
  bar(p(X[0] + 0.95, S[0] + 0.14, 0.9), p(X[0] + 1.09, S[0] + 0.14, 0.9), 0.045, GREY);
  place([X[0] + 1.24, X[0] + 1.34], [S[0] + 0.03, S[0] + 0.27], [0.74, 1.13], WHITE);
  place([X[0] + 1.27, X[0] + 1.31], [S[0] + 0.02, S[0] + 0.28], [0.74, 1.12], COAL);
  // Boxes, folders and game cases above.
  place([X[0] + 0.05, X[0] + 0.28], [S[0] + 0.03, S[0] + 0.27], [1.44, 1.66], COAL);
  for (const [z, Z, colour] of [[1.44, 1.53, CARD], [1.535, 1.62, 0x9a744c]] as const) place([X[0] + 0.32, X[0] + 0.5], [S[0] + 0.03, S[0] + 0.27], [z, Z], colour);
  for (let i = 0; i < 4; i++) place([X[0] + 0.56 + i * 0.035, X[0] + 0.585 + i * 0.035], [S[0] + 0.03, S[0] + 0.27], [1.44, 1.74 - 0.02 * i], [0xcfd3d4, 0x8f979b][i % 2]);
  for (let k = 0; k < 18; k++) place([X[0] + 1.02 + 0.02 * random(k), X[0] + 1.21 + 0.02 * random(k)], [S[0] + 0.05, S[0] + 0.19], [1.44 + k * 0.0155, 1.454 + k * 0.0155], [0xe0dcc8, 0x7aa05a, 0xd8c45a, 0x5f6a70, 0xc9cfd2][k % 5]);
  // On top: tripod bag, a dark crate and an orange guitar amplifier.
  bar(p(X[0] + 0.06, S[0] + 0.2, 1.91), p(X[0] + 0.5, S[0] + 0.24, 1.91), 0.09, COAL);
  place([X[0] + 0.52, X[0] + 0.82], [S[0] + 0.03, S[0] + 0.27], [1.86, 2.2], 0x4b4e50);
  place([X[0] + 1.05, X[0] + 1.41], [S[0] + 0.04, S[0] + 0.28], [1.86, 2.22], ORANGE);
  place([X[0] + 1.08, X[0] + 1.38], [S[0] + 0.034, S[0] + 0.04], [1.89, 2.13], 0xc9a77a);
  place([X[0] + 1.08, X[0] + 1.38], [S[0] + 0.034, S[0] + 0.04], [2.15, 2.2], 0xe9ddc6);
  bar(p(X[0] + 1.15, S[0] + 0.16, 2.25), p(X[0] + 1.31, S[0] + 0.16, 2.25), 0.02, COAL);
  for (const x of [1.15, 1.31]) bar(p(X[0] + x, S[0] + 0.16, 2.21), p(X[0] + x, S[0] + 0.16, 2.25), 0.02, COAL);
  // Striped cloth in front of the lowest board, and headphones on the end post.
  for (let k = 0; k < 14; k++) place([X[0] + 0.03, X[1] - 0.03], [S[0] - 0.006, S[0] - 0.002], [0.1 + k * 0.036, 0.136 + k * 0.036], [0xe6dfcf, k > 5 ? COAL : 0xe6dfcf][k % 2]);
  for (let i = 0; i < 11; i++) {
    const [x, h] = [X[0] + 0.1 + i * 0.125, 0.07 + 0.05 * random(i + 7)];
    place([x, x + 0.06], [S[0] - 0.009, S[0] - 0.006], [0.1, 0.1 + h], COAL);
    for (const e of [0, 0.042]) bar([x + 0.009 + e, S[0] - 0.0075, FLOOR + 0.1 + h], [x + 0.009 + e, S[0] - 0.0075, FLOOR + 0.12 + h], 0.012, COAL);
  }
  const ear = (S[0] + S[1]) / 2;
  for (const y of [ear - 0.075, ear + 0.075]) rod(p(X[1] + 0.02, y, 0.6), p(X[1] + 0.055, y, 0.6), 0.045, COAL);
  for (let i = 0; i < 10; i++) {
    const arc = (n: number) => p(X[1] + 0.035, ear - 0.075 * Math.cos((n / 10) * Math.PI), 0.62 + 0.11 * Math.sin((n / 10) * Math.PI));
    bar(arc(i), arc(i + 1), 0.018, COAL);
  }
  // The back of the pegboard, seen from the door: a canvas bag, a cap and a coiled cable on hooks.
  const rear = S[1] - 0.006;
  for (let i = 0; i < 26; i++) for (let k = 0; k < 22; k++) place([X[0] + 0.08 + i * 0.052, X[0] + 0.088 + i * 0.052], [rear, rear + 0.001], [0.16 + k * 0.056, 0.168 + k * 0.056], 0x8d8b86);
  const hook = (x: number, z: number) => bar(p(X[0] + x, rear, z), p(X[0] + x, rear + 0.05, z + 0.01), 0.01, STEEL);
  for (const [x, z] of [[0.4, 1.32], [0.82, 1.3], [1.18, 1.3]] as const) hook(x, z);
  for (const side of [-1, 1]) bar(p(X[0] + 0.4, rear + 0.03, 1.32), p(X[0] + 0.4 + side * 0.1, rear + 0.03, 1.02), 0.014, 0xb9a883);
  place([X[0] + 0.23, X[0] + 0.57], [rear + 0.005, rear + 0.06], [0.66, 1.03], 0xddd3bd);
  oval([X[0] + 0.82, rear + 0.045], [0.09, 0.04], [1.16, 1.27], NAVY);
  place([X[0] + 0.75, X[0] + 0.89], [rear + 0.03, rear + 0.1], [1.15, 1.165], NAVY);
  for (let i = 0; i < 12; i++) {
    const loop = (n: number) => p(X[0] + 1.18 + 0.075 * Math.sin((n / 6) * Math.PI), rear + 0.025, 1.2 + 0.1 * Math.cos((n / 6) * Math.PI));
    bar(loop(i), loop(i + 1), 0.02, ORANGE);
  }
  settle((x, y) => [-2.095 - back + y, back + X[0] - x]);

  // ---- Chest of drawers on the bathroom wall between the long shelves and the room door, 75 x 42 x 80 cm. ----
  const [c, C, chestFront] = [-1.8, -1.05, back - 0.42];
  place([c + 0.03, C - 0.03], [chestFront + 0.05, back], [0, 0.06], COAL);
  place([c + 0.005, C - 0.005], [chestFront + 0.02, back], [0.06, 0.775], WHITE);
  place([c, C], [chestFront, back], [0.775, 0.8], PLY);
  for (let k = 0; k < 4; k++) {
    const z = 0.064 + k * 0.178;
    place([c + 0.008, C - 0.008], [chestFront + 0.002, chestFront + 0.018], [z, z + 0.173], WHITE);
    place([c + 0.295, c + 0.455], [chestFront - 0.012, chestFront + 0.002], [z + 0.125, z + 0.137], BLACK);
  }
  // On it: a tray for keys, and two books.
  place([c + 0.42, c + 0.68], [back - 0.31, back - 0.13], [0.8, 0.812], BENCH);
  oval([c + 0.5, back - 0.22], [0.045, 0.045], [0.812, 0.845], NAVY);
  place([c + 0.58, c + 0.65], [back - 0.24, back - 0.21], [0.812, 0.82], STEEL);
  place([c + 0.08, c + 0.3], [back - 0.3, back - 0.14], [0.8, 0.825], GREY);
  place([c + 0.09, c + 0.28], [back - 0.29, back - 0.15], [0.825, 0.845], 0xd9cbb4);
  return patch;
}
