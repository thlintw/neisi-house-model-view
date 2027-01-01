import { FLOOR, kit, leaning, mover, standing } from './furnish.ts';
import type { Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import { at, type Span } from './shapes.ts';
import { tools } from './suite.ts';

const OAK = 0xbd9264;
const OAK_DARK = 0x8f6942;
const WHITE = 0xf1efea;
const CREAM = 0xf0e9dc;
const LINEN = 0xe9e3d8;
const CHARCOAL = 0x2f3133;
const STEEL = 0xa9adae;
const BRASS = 0xb8935a;
const TEAL = 0x5f7f86;
const TAUPE = 0xa8957f;
const GLOW = 0xfff1d2;
const RED = 0xc8402f;
const p = (x: number, y: number, z: number): Vec3 => [x, y, FLOOR + z];

/**
 * Rooms for the parents on the first floor left, without stairs: a bedroom next to the walk-in closet and the
 * bathroom (measured: x -4.635 to -1.6, y 9.05 to 12.54), and aids for the bathroom and for the way to the kitchen.
 */
export function elders(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, FLOOR);
  const { bar, rod, board, cushion, turned, leaf, face } = kit(patch);
  const settle = mover(patch);

  /** Round handrail on brackets along a wall. `away` is the way from the wall into the room. */
  function handrail(from: Vec3, to: Vec3, away: Vec3, colour = OAK_DARK, radius = 0.018) {
    rod(from, to, radius, colour, 14);
    const count = Math.max(2, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / 0.7) + 1);
    for (let i = 0; i < count; i++) {
      const n = 0.08 + (0.84 * i) / (count - 1);
      const spot = from.map((v, k) => v + (to[k] - v) * n) as Vec3;
      const foot = spot.map((v, k) => v - away[k] * 0.06) as Vec3;
      bar(foot, spot, 0.014, STEEL);
      rod(foot, foot.map((v, k) => v + away[k] * 0.008) as Vec3, 0.026, STEEL, 12);
    }
  }
  /** Short curtains on a rod at both sides of a window in a wall at the back. */
  function curtains([from, to]: Span, wall: number, colour: number) {
    rod(p(from - 0.33, wall - 0.09, 2.62), p(to + 0.33, wall - 0.09, 2.62), 0.013, BRASS, 12);
    for (const start of [from - 0.3, to + 0.02])
      for (let i = 0; i < 14; i++) {
        const wave = (n: number) => wall - 0.09 + 0.028 * Math.sin(n * 1.57);
        const [a, b] = [start + i * 0.02, start + (i + 1) * 0.02];
        face([p(a, wave(i), 0.74), p(b, wave(i + 1), 0.74), p(b, wave(i + 1), 2.6), p(a, wave(i), 2.6)], colour, i % 2 ? 1 : 0.93);
      }
  }
  /** Night light just above the floor on a wall across x. */
  const nightLight = (wall: number, out: 1 | -1, y: number) => {
    place(out > 0 ? [wall, wall + 0.012] : [wall - 0.012, wall], [y - 0.06, y + 0.06], [0.22, 0.29], WHITE);
    place(out > 0 ? [wall + 0.012, wall + 0.014] : [wall - 0.014, wall - 0.012], [y - 0.045, y + 0.045], [0.23, 0.25], GLOW);
  };
  /** Call button with a pull cord down to the floor, on a wall across x. */
  const callButton = (wall: number, out: 1 | -1, y: number, z: number) => {
    place(out > 0 ? [wall, wall + 0.015] : [wall - 0.015, wall], [y - 0.04, y + 0.04], [z, z + 0.12], WHITE);
    rod(p(wall + out * 0.015, y, z + 0.07), p(wall + out * 0.024, y, z + 0.07), 0.02, RED, 16);
    bar(p(wall + out * 0.015, y, z), p(wall + out * 0.015, y, 0.2), 0.004, RED);
  };

  // ================= Bedroom =================
  // The bed is drawn against a left wall, and then turned to the back wall, with the window beside it.
  const [west, garage, closet, back] = [-4.635, 9.05, -1.61, 12.54];
  const left = -5.28;
  // Wooden panelling behind the bed.
  place([left, left + 0.015], [9.17, 12.2], [0, 1.2], 0xcdb596);
  for (let y = 9.17; y < 12.2; y += 0.25) place([left + 0.015, left + 0.018], [y, y + 0.006], [0, 1.2], OAK_DARK);
  place([left, left + 0.035], [9.17, 12.2], [1.2, 1.225], OAK);
  // Bed for two, 180 x 200 cm with two separate mattresses. Its top at 50 cm is easy to rise from.
  const [side, far] = [9.7, 11.5];
  const foot = left + 2.12;
  place([left + 0.05, foot], [side, far], [0.12, 0.3], OAK);
  for (const x of [left + 0.12, foot - 0.18]) for (const y of [side + 0.06, far - 0.12]) place([x, x + 0.06], [y, y + 0.06], [0, 0.12], OAK_DARK);
  place([foot + 0.01, foot + 0.04], [side - 0.04, far + 0.04], [0.12, 0.56], OAK);
  const bed = standing(left, (side + far) / 2);
  cushion(leaning(bed, 0.09, 0, 0.3, 0), [-0.055, 0.055], [-0.9, -0.005], [0, 0.78], 0.045, TAUPE);
  cushion(leaning(bed, 0.09, 0, 0.3, 0), [-0.055, 0.055], [0.005, 0.9], [0, 0.78], 0.045, TAUPE);
  for (const half of [-1, 1]) {
    const v: Span = half < 0 ? [-0.89, -0.004] : [0.004, 0.89];
    cushion(bed, [0.15, 2.1], v, [0.3, 0.5], 0.045, WHITE);
    // Two quilts, folded back at the pillows.
    cushion(bed, [0.72, 2.125], half < 0 ? [-0.905, -0.012] : [0.012, 0.905], [0.4, 0.545], 0.04, half < 0 ? 0xb7c4c2 : 0xd9cbb4);
    cushion(bed, [0.62, 0.86], half < 0 ? [-0.9, -0.014] : [0.014, 0.9], [0.5, 0.57], 0.03, LINEN);
    cushion(leaning({ ...bed, origin: at(bed, 0.38, half * 0.45, 0.55) }, 0, 0, 0, 0), [-0.21, 0.21], [-0.33, 0.33], [-0.06, 0.07], 0.06, LINEN);
    // Rail to hold on to when getting up.
    const w = half * 0.925;
    for (const u of [0.78, 1.12]) bar(at(bed, u, w, 0.24), at(bed, u, w, 0.8), 0.022, STEEL);
    bar(at(bed, 0.78, w, 0.8), at(bed, 1.12, w, 0.8), 0.026, OAK_DARK);
    bar(at(bed, 0.78, w, 0.62), at(bed, 1.12, w, 0.62), 0.014, STEEL);
  }
  cushion(bed, [1.6, 2.0], [-0.92, 0.92], [0.535, 0.562], 0.012, TEAL);
  for (const u of [1.66, 1.92]) for (const v of [-0.9]) board(bed, [u, u + 0.012], () => v, () => -v, [0.562, 0.5625], CREAM, 1);
  // Bedside tables with a lamp, and on one of them water, a pill box, glasses and a telephone.
  for (const [y, Y] of [[side - 0.52, side - 0.07], [far + 0.07, far + 0.52]] as Span[]) {
    place([left + 0.02, left + 0.44], [y, Y], [0.14, 0.58], OAK);
    place([left + 0.02, left + 0.46], [y - 0.01, Y + 0.01], [0.58, 0.6], OAK_DARK);
    place([left + 0.44, left + 0.452], [y + 0.006, Y - 0.006], [0.37, 0.572], WHITE);
    place([left + 0.44, left + 0.442], [y + 0.02, Y - 0.02], [0.17, 0.35], OAK_DARK);
    rod(p(left + 0.452, (y + Y) / 2, 0.47), p(left + 0.472, (y + Y) / 2, 0.47), 0.014, BRASS, 14);
    for (const u of [left + 0.05, left + 0.4]) for (const v of [y + 0.03, Y - 0.05]) place([u, u + 0.025], [v, v + 0.025], [0, 0.14], OAK_DARK);
    turned(left + 0.17, (y + Y) / 2, [[0.055, 0.6], [0.075, 0.64], [0.06, 0.72], [0.014, 0.76], [0.014, 0.83]], 0xd3cabb);
    turned(left + 0.17, (y + Y) / 2, [[0.125, 0.8], [0.09, 0.98], [0.085, 0.98], [0.12, 0.8]], GLOW, 26);
  }
  turned(left + 0.36, side - 0.18, [[0.028, 0.6], [0.032, 0.7], [0.029, 0.7], [0, 0.66]], 0xc6dade, 16);
  for (let i = 0; i < 7; i++) place([left + 0.32, left + 0.36], [side - 0.45 + i * 0.026, side - 0.426 + i * 0.026], [0.6, 0.622], [0x7fb0c0, 0xe0b45c][i % 2]);
  place([left + 0.26, left + 0.42], [far + 0.14, far + 0.32], [0.6, 0.64], WHITE);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) place([left + 0.28 + i * 0.026, left + 0.299 + i * 0.026], [far + 0.215 + k * 0.024, far + 0.233 + k * 0.024], [0.64, 0.646], CHARCOAL);
  bar(p(left + 0.29, far + 0.175, 0.655), p(left + 0.4, far + 0.175, 0.655), 0.03, WHITE);
  callButton(left + 0.018, 1, side - 0.02, 0.85);
  // Three quiet pictures over the panelling.
  for (const [y, colours] of [[9.9, [0xdfe3da, 0x9fb1a4, 0x6f8a80]], [10.6, [0xeadfca, 0xd3a77e, 0xa9705a]], [11.3, [0xdde6e8, 0x9db8c2, 0x64848f]]] as const) {
    place([left, left + 0.022], [y - 0.24, y + 0.24], [1.5, 2.1], OAK_DARK);
    place([left + 0.022, left + 0.024], [y - 0.22, y + 0.22], [1.52, 2.08], 0xf7f3ea);
    for (const [k, colour] of colours.entries())
      for (let i = 0; i < 12; i++) {
        const line = (n: number) => 1.98 - k * 0.14 - (k ? 0.035 * Math.sin((n / 12) * 5 + k * 2) : 0);
        const x = left + 0.0245 + k * 0.0006;
        face([p(x, y - 0.16 + (i * 0.32) / 12, 1.6), p(x, y - 0.16 + ((i + 1) * 0.32) / 12, 1.6), p(x, y - 0.16 + ((i + 1) * 0.32) / 12, line(i + 1)), p(x, y - 0.16 + (i * 0.32) / 12, line(i))], colour);
      }
  }
  settle((x, y) => [-3.2 + y - 10.6, back + left - x]);
  curtains([10.85, 12.05], 0, 0xd9cfbd);
  settle((x, y) => [west - y, x]);
  // Bench at the garage wall to put on shoes and clothes.
  place([-4.72, -3.88], [12.12, 12.48], [0.38, 0.42], OAK);
  cushion(standing(-4.3, 12.3), [-0.42, 0.42], [-0.18, 0.18], [0.42, 0.48], 0.025, TEAL);
  for (const x of [-4.68, -3.96]) for (const y of [12.15, 12.41]) place([x, x + 0.04], [y, y + 0.04], [0, 0.38], OAK_DARK);
  for (const x of [-4.55, -4.4]) cushion(standing(x, 12.2, 0.06), [-0.045, 0.045], [-0.13, 0.13], [0, 0.07], 0.03, 0x8a7762);

  settle((x, y) => [-7.43 - x, garage + 12.5 - y]);

  /** High-backed armchair with firm arms to push up from, facing +v of its own axes. */
  function armchair(x: number, y: number, angle: number, colour: number) {
    const frame = standing(x, y, angle);
    cushion(frame, [-0.34, 0.34], [-0.36, 0.34], [0.1, 0.32], 0.03, colour);
    cushion(frame, [-0.255, 0.255], [-0.3, 0.37], [0.31, 0.48], 0.05, colour);
    const back = leaning(frame, 0, -0.27, 0.4, -0.16);
    cushion(back, [-0.27, 0.27], [-0.13, 0.05], [0, 0.7], 0.06, colour);
    cushion(back, [-0.2, 0.2], [-0.03, 0.095], [0.47, 0.68], 0.045, CREAM);
    for (const u of [-0.32, 0.32]) {
      cushion(frame, [u - 0.06, u + 0.06], [-0.34, 0.33], [0.1, 0.62], 0.04, colour);
      place3(frame, [u - 0.045, u + 0.045], [-0.2, 0.32], [0.62, 0.64]);
      for (const v of [-0.28, 0.27]) rod(at(frame, u, v, 0), at(frame, u, v, 0.11), 0.02, OAK_DARK, 12);
    }
  }
  function place3(frame: ReturnType<typeof standing>, u: Span, v: Span, d: Span) {
    board(frame, u, () => v[0], () => v[1], d, OAK_DARK, 1);
  }
  // Reading chair with a lamp by the garage wall, and a stand with walking sticks.
  armchair(-3.94, 9.5, 0, TEAL);
  oval([-4.42, 10.05], [0.17, 0.17], [0.5, 0.52], OAK);
  rod(p(-4.42, 10.05, 0), p(-4.42, 10.05, 0.5), 0.018, OAK_DARK, 12);
  oval([-4.42, 10.05], [0.13, 0.13], [0, 0.018], OAK_DARK);
  for (const [i, colour] of [0x34424c, 0xd9cdb8].entries()) place([-4.51 + i * 0.01, -4.36], [9.97, 10.07], [0.52 + i * 0.022, 0.541 + i * 0.022], colour);
  oval([-4.47, 9.22], [0.13, 0.13], [0, 0.025], CHARCOAL);
  rod(p(-4.47, 9.22, 0.02), p(-4.47, 9.22, 1.5), 0.011, BRASS, 12);
  turned(-4.47, 9.22, [[0.15, 1.42], [0.1, 1.64], [0.095, 1.64], [0.145, 1.42]], GLOW, 26);
  settle();
  // Chest of drawers with family pictures, drawn against the closet and then turned to the garage wall beside the door.
  const chest: Span = [11.46, 12.5];
  place([-2.06, -1.72], chest, [0.08, 0.84], OAK);
  place([-2.08, -1.72], [chest[0] - 0.01, chest[1] + 0.01], [0.84, 0.865], OAK_DARK);
  place([-2.02, -1.72], [chest[0] + 0.03, chest[1] - 0.03], [0, 0.08], OAK_DARK);
  for (let k = 0; k < 4; k++)
    for (const [a, b] of [[chest[0], 11.98], [11.98, chest[1]]]) {
      const z = 0.09 + k * 0.187;
      place([-2.076, -2.06], [a + 0.004, b - 0.004], [z, z + 0.182], 0xc9a176);
      place([-2.092, -2.076], [(a + b) / 2 - 0.06, (a + b) / 2 + 0.06], [z + 0.11, z + 0.122], BRASS);
    }
  for (const [y, w, h, colour] of [[11.6, 0.13, 0.18, 0xb7c4c2], [11.78, 0.18, 0.13, 0xd3a77e], [11.95, 0.12, 0.16, 0x9db8c2]] as const) {
    place([-1.9, -1.885], [y - w / 2, y + w / 2], [0.865, 0.865 + h], BRASS);
    place([-1.902, -1.9], [y - w / 2 + 0.012, y + w / 2 - 0.012], [0.877, 0.853 + h], WHITE);
    place([-1.904, -1.902], [y - w / 2 + 0.03, y + w / 2 - 0.03], [0.895, 0.835 + h], colour);
  }
  turned(-1.92, 12.3, [[0.045, 0.865], [0.07, 0.9], [0.075, 0.97], [0.068, 0.97], [0, 0.95]], CREAM);
  orchid(-1.92, 12.3, 0.95);
  function orchid(x: number, y: number, z: number) {
    for (let i = 0; i < 6; i++) leaf(p(x, y, z), p(x + 0.14 * Math.cos(i * 1.05), y + 0.12 * Math.sin(i * 1.05), z + 0.05), 0.032, [0x4f7050, 0x638561][i % 2]);
    for (const way of [-1, 1]) {
      const stem = (n: number) => p(x - 0.05 * n, y + way * (0.03 * n + 0.1 * n * n), z + 0.36 * Math.sin(n * 1.75));
      for (let i = 0; i < 6; i++) bar(stem(i / 6), stem((i + 1) / 6), 0.006, 0x6f8a58);
      for (let i = 0; i < 5; i++) {
        const c = stem(0.55 + i * 0.11);
        for (let k = 0; k < 5; k++) leaf(c, [c[0] - 0.012, c[1] + 0.032 * Math.cos(k * 1.257 + 0.3), c[2] + 0.032 * Math.sin(k * 1.257 + 0.3)], 0.014, k ? 0xf2dfe6 : 0xe3b7c8);
        rod(c, [c[0] - 0.012, c[1], c[2]], 0.006, 0xd2a53c, 8);
      }
    }
  }
  settle((x, y) => [y - 14.13, garage - 1.72 - x]);
  // Rails on the way from the bed to the bathroom, and lights for the night.
  handrail(p(closet - 0.06, 10.7, 0.8), p(closet - 0.06, 11.45, 0.8), [-1, 0, 0]);
  nightLight(closet, -1, 10.9);
  nightLight(west, 1, 10.35);
  nightLight(0.265, -1, 10.9);

  // Lever handles on both faces of the two doors in the closet, which stand open: to the dining room and to the bathroom.
  const lever = (alongX: boolean, end: number, back: 1 | -1, [near, deep]: Span) => {
    const put = (u: Span, v: Span, z: Span) => place(alongX ? u : v, alongX ? v : u, z, STEEL);
    const arm: Span = back > 0 ? [end, end + 0.12] : [end - 0.12, end];
    for (const [from, to, grip] of [[near - 0.045, near, near - 0.045], [deep, deep + 0.045, deep + 0.03]]) {
      put([end - 0.01, end + 0.01], [from, to], [0.96, 0.98]);
      put(arm, [grip, grip + 0.015], [0.96, 0.98]);
    }
  };
  lever(true, -0.575, 1, [9.5, 9.54]);
  lever(false, 11.36, -1, [-0.44, -0.4]);

  // ================= Bathroom =================
  // Folding arm rests beside the toilet, rails and a folding seat in the shower, a mat and a call button.
  for (const y of [10.9, 11.5]) {
    bar(p(0.24, y, 0.7), p(-0.36, y, 0.7), 0.032, WHITE);
    bar(p(0.24, y, 0.52), p(-0.2, y, 0.68), 0.024, WHITE);
    place([0.24, 0.265], [y - 0.05, y + 0.05], [0.46, 0.8], STEEL);
  }
  callButton(0.265, -1, 10.78, 0.85);
  handrail(p(0.19, 12.42, 0.75), p(0.19, 12.42, 1.55), [-1, 0, 0], WHITE, 0.016);
  handrail(p(-1.4, 12.56, 0.85), p(0.0, 12.56, 0.85), [0, -1, 0], WHITE, 0.016);
  for (let i = 0; i < 6; i++) place([-1.56 + i * 0.058, -1.51 + i * 0.058], [11.98, 12.4], [0.44, 0.462], 0xd9c3a0);
  place([-1.6, -1.57], [12.0, 12.38], [0.34, 0.5], STEEL);
  for (const y of [12.03, 12.35]) bar(p(-1.58, y, 0.2), p(-1.28, y, 0.44), 0.02, STEEL);
  place([-1.02, -0.3], [11.86, 12.46], [0, 0.008], 0x93a5a6);
  for (let i = 0; i < 7; i++) place([-0.98 + i * 0.1, -0.95 + i * 0.1], [11.9, 12.42], [0.008, 0.012], 0xa9b9b9);

  // Curtain at the way into the shower, drawn to one side.
  for (let i = 0; i < 10; i++) {
    const wave = (n: number) => 11.715 + 0.022 * Math.sin(n * 1.57);
    const [a, b] = [-1.112 + i * 0.013, -1.112 + (i + 1) * 0.013];
    face([p(a, wave(i), 0.06), p(b, wave(i + 1), 0.06), p(b, wave(i + 1), 2.03), p(a, wave(i), 2.03)], 0xdde6e4, i % 2 ? 1 : 0.92);
  }

  // Walking frame beside the bed, clear of the door.
  const walker = standing(-1.91, 11.75);
  for (const u of [-0.24, 0.24]) {
    for (const v of [-0.2, 0.2]) {
      rod(at(walker, u, v, 0.03), at(walker, u * 0.96, v * 0.7, 0.82), 0.013, STEEL, 12);
      rod(at(walker, u, v, 0), at(walker, u, v, 0.04), 0.019, CHARCOAL, 12);
    }
    rod(at(walker, u * 0.96, -0.15, 0.82), at(walker, u * 0.96, 0.15, 0.82), 0.018, CHARCOAL, 12);
    rod(at(walker, u, -0.18, 0.3), at(walker, u, 0.18, 0.3), 0.01, STEEL, 10);
  }
  for (const d of [0.45, 0.7]) rod(at(walker, -0.235, 0.16, d), at(walker, 0.235, 0.16, d), 0.012, STEEL, 12);

  return patch;
}

/** Ceiling lights and the air conditioner of the parents' rooms, which plan views leave out. */
export function eldersCeiling(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, FLOOR);
  const { turned, cushion } = kit(patch);
  const ceiling = 3.01;
  for (const [x, y, r] of [[-3.1, 10.8, 0.3], [-0.9, 9.9, 0.16], [-0.7, 11.2, 0.15]]) {
    turned(x, y, [[r, ceiling - 0.001], [r, ceiling - 0.05], [r - 0.02, ceiling - 0.055]], OAK, 36);
    oval([x, y], [r - 0.02, r - 0.02], [ceiling - 0.07, ceiling - 0.03], GLOW);
  }
  {
    const [x, y] = [-3.1, 9.17];
    cushion(standing(x, y), [-0.42, 0.42], [-0.11, 0.11], [2.5, 2.78], 0.03, WHITE);
    place([x - 0.38, x + 0.38], [y + 0.02, y + 0.1], [2.497, 2.502], 0x8f9496);
  }
  return patch;
}
