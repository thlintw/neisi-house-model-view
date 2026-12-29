import { add, cross, mul, sub, type Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import { at, shapes, type Frame } from './shapes.ts';
import { tools } from './suite.ts';

const FLOOR = 3.36;
const EBONY = 0x1d1e20;
const LACQUER = 0x2a2b2e;
const IVORY = 0xf5f2ea;
const BRASS = 0xc9a24f;
const SPRUCE = 0xd6ab6c;
const VARNISH = 0xa4562c;
const STEEL = 0x9a9d9e;
const TEAL = 0x5f7a80;

/**
 * Music corner at the front of the tatami room, on the wooden floor before the platform (x -4.98 to -1.28, y 6.08 to
 * `ROOM.y[0]` in tatami.ts): a digital piano and a cello with a place to play it. The washroom and bathroom of the main
 * bedroom lie behind its wall. Each piece is drawn with its back towards +x, and then turned with its back to that wall.
 */
export function music(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, FLOOR);

  const { bar, board } = shapes(patch);
  let settled = 0;
  /** Turns what was drawn since the last call, and moves the point (x, y) of it to (X, Y). */
  function settle([x, y]: [number, number], [X, Y]: [number, number]) {
    const { vertices } = patch;
    for (; settled < vertices.length; settled += 3) [vertices[settled], vertices[settled + 1]] = [X + vertices[settled + 1] - y, Y + x - vertices[settled]];
  }

  // Digital home piano the size of a Roland RP701, 137 x 46 x 103 cm with its music rest, on the outer wall.
  const [low, high] = [11, 12.366];
  const [player, rear] = [4.767, 5.23];
  for (const y of [low, high - 0.03]) {
    place([4.98, rear], [y, y + 0.03], [0.04, 0.62], EBONY);
    place([player + 0.03, rear], [y - 0.004, y + 0.034], [0, 0.04], EBONY);
    place([player + 0.035, player + 0.075], [y, y + 0.03], [0.04, 0.62], EBONY);
  }
  place([5.19, 5.21], [low + 0.03, high - 0.03], [0.24, 0.62], LACQUER);
  place([player, rear], [low, high], [0.62, 0.71], EBONY);
  for (const y of [low, high - 0.07]) place([player, 4.955], [y, y + 0.07], [0.71, 0.775], EBONY);
  // 52 white and 36 black keys. Seen by the pianist the lowest note is at the left, so towards the back wall.
  const [first, last] = [low + 0.07, high - 0.07];
  const key = (last - first) / 52;
  for (let i = 0; i < 52; i++) place([player + 0.025, 4.945], [first + i * key + 0.0008, first + (i + 1) * key - 0.0008], [0.71, 0.745], IVORY);
  for (let i = 0; i < 51; i++) if (![1, 4].includes(i % 7)) place([4.85, 4.945], [last - (i + 1) * key - 0.006, last - (i + 1) * key + 0.006], [0.745, 0.757], EBONY);
  place([4.943, 4.95], [first, last], [0.745, 0.75], 0x7c2f33);
  // Control panel with buttons and a small display, and the lid slid back into the top.
  place([4.95, 5.05], [low, high], [0.71, 0.785], LACQUER);
  place([5.05, rear], [low, high], [0.71, 0.8], EBONY);
  place([4.985, 5.015], [11.65, 11.72], [0.785, 0.787], 0x9cc4d8);
  for (const y of [11.44, 11.49, 11.54, 11.59, 11.78, 11.83, 11.88, 11.93]) place([4.993, 5.007], [y - 0.012, y + 0.012], [0.785, 0.789], STEEL);
  oval([5, 12.24], [0.012, 0.012], [0.785, 0.79], IVORY);
  // Music rest with an open score.
  const rest: Frame = { origin: [5.08, 11.683, FLOOR + 0.8], along: [0.35, 0, 0.937], across: [0, 1, 0], out: [-0.937, 0, 0.35] };
  board(rest, [0, 0.242], () => -0.42, () => 0.42, [-0.012, 0], EBONY, 1);
  board(rest, [0, 0.012], () => -0.42, () => 0.42, [0, 0.03], EBONY, 1);
  for (const side of [-1, 1]) {
    board(rest, [0.012, 0.236], () => Math.min(0, side * 0.2), () => Math.max(0, side * 0.2), [0.001, 0.004], side > 0 ? IVORY : 0xebe6da, 1);
    for (let i = 0; i < 5; i++) board(rest, [0.035 + i * 0.038, 0.046 + i * 0.038], () => side * 0.1 - 0.08, () => side * 0.1 + 0.08, [0.004, 0.0045], 0x8d8d8d, 1);
  }
  // Pedal board between the side panels.
  place([5.06, 5.19], [low + 0.03, high - 0.03], [0.05, 0.15], EBONY);
  for (const y of [11.603, 11.683, 11.763]) place([4.94, 5.06], [y - 0.012, y + 0.012], [0.075, 0.09], BRASS);
  // Bench.
  place([4.1, 4.42], [11.403, 11.963], [0.4, 0.47], EBONY);
  place([4.09, 4.43], [11.393, 11.973], [0.47, 0.51], 0x3a3532);
  for (const x of [4.115, 4.365]) for (const y of [11.418, 11.908]) place([x, x + 0.04], [y, y + 0.04], [0, 0.4], EBONY);

  settle([5.23, 11.683], [-4.05, 6.1]);

  // Full-size cello, leaning back in its stand and turned to the passage.
  const lean = 0.2;
  const turn = 0.35;
  const facing: Vec3 = [-Math.cos(turn), Math.sin(turn), 0];
  const up = add(mul([0, 0, 1], Math.cos(lean)), mul(facing, -Math.sin(lean)));
  const front = add(mul(facing, Math.cos(lean)), mul([0, 0, 1], Math.sin(lean)));
  const cello: Frame = { origin: [4.5, 9.35, FLOOR + 0.05], along: up, across: cross(front, up), out: front };
  // Half width of the body from the lower bout over the waist to the upper bout, and round ends.
  const BOUTS = [[0, 0.06], [0.03, 0.15], [0.09, 0.204], [0.17, 0.22], [0.25, 0.202], [0.3, 0.17], [0.34, 0.132], [0.4, 0.116], [0.46, 0.126], [0.5, 0.15], [0.56, 0.168], [0.62, 0.168], [0.68, 0.145], [0.72, 0.1], [0.75, 0.04]];
  const half = (u: number) => {
    const i = Math.max(1, BOUTS.findIndex(([end]) => end >= u - 1e-9));
    const [[a, p], [b, q]] = [BOUTS[i - 1], BOUTS[i]];
    // Cubic curve through the points, with the slope of their neighbours.
    const slope = (k: number) => {
      const [[c, r], [d, s]] = [BOUTS[Math.max(0, k - 1)], BOUTS[Math.min(BOUTS.length - 1, k + 1)]];
      return (s - r) / (d - c);
    };
    const [t, h] = [(u - a) / (b - a), b - a];
    return p * (1 + 2 * t) * (1 - t) ** 2 + slope(i - 1) * h * t * (1 - t) ** 2 + q * t * t * (3 - 2 * t) + slope(i) * h * t * t * (t - 1);
  };
  const BODY = 0.1;
  const body: Frame = { ...cello, origin: at(cello, BODY, 0, 0) };
  board(body, [0, 0.75], (u) => -half(u), half, [-0.06, 0.055], VARNISH, 60);
  board(body, [0.004, 0.746], (u) => -half(u) - 0.006, (u) => half(u) + 0.006, [0.055, 0.062], 0xc0763a, 60);
  // The arched belly.
  board(body, [0.06, 0.7], (u) => -half(u) * 0.6, (u) => half(u) * 0.6, [0.062, 0.07], 0xc67d40, 40);
  for (const side of [-1, 1]) {
    bar(at(body, 0.27, side * 0.095, 0.071), at(body, 0.39, side * 0.068, 0.071), 0.007, EBONY);
    for (const [u, v] of [[0.27, 0.088], [0.39, 0.074]]) bar(at(body, u - 0.006, side * v, 0.071), at(body, u + 0.006, side * v, 0.071), 0.014, EBONY);
  }
  // Tailpiece, bridge, fingerboard, neck, scroll with pegs, strings and end pin.
  board(body, [0.03, 0.26], (u) => -0.018 - u * 0.05, (u) => 0.018 + u * 0.05, [0.085, 0.1], EBONY, 4);
  board(body, [0.326, 0.334], () => -0.045, () => 0.045, [0.07, 0.14], SPRUCE, 1);
  board(body, [0.44, 1.03], (u) => -0.032 + (u - 0.44) * 0.017, (u) => 0.032 - (u - 0.44) * 0.017, [0.1, 0.115], EBONY, 4);
  board(body, [0.72, 1.04], () => -0.017, () => 0.017, [0.055, 0.1], VARNISH, 1);
  board(body, [1.03, 1.17], (u) => -0.022 + (u - 1.03) * 0.05, (u) => 0.022 - (u - 1.03) * 0.05, [0.05, 0.095], VARNISH, 3);
  board(body, [1.15, 1.21], (u) => -0.03 * Math.sqrt(Math.max(0, 1 - ((u - 1.18) / 0.031) ** 2)), (u) => 0.03 * Math.sqrt(Math.max(0, 1 - ((u - 1.18) / 0.031) ** 2)), [0.055, 0.11], VARNISH, 12);
  for (const [i, u] of [1.06, 1.085, 1.11, 1.135].entries()) bar(at(body, u, i % 2 ? 0.01 : -0.01, 0.07), at(body, u, i % 2 ? 0.075 : -0.075, 0.07), 0.011, EBONY);
  for (let i = 0; i < 4; i++) {
    const v = -0.0225 + i * 0.015;
    bar(at(body, 0.25, v * 0.9, 0.102), at(body, 0.33, v * 1.3, 0.142), 0.0025, STEEL);
    bar(at(body, 0.33, v * 1.3, 0.142), at(body, 1.03, v * 0.75, 0.118), 0.0025, STEEL);
  }
  bar(at(cello, -0.03, 0, 0), at(cello, BODY, 0, 0), 0.012, STEEL);
  // Stand: two feet, a post behind the instrument and arms around the lower bout and the neck.
  const ground = (u: number, v: number): Vec3 => [...add(cello.origin, add(mul(facing, u), mul(cello.across, v)))].map((n, k) => (k === 2 ? FLOOR + 0.015 : n)) as Vec3;
  for (const side of [-1, 1]) {
    bar(ground(0.14, side * 0.24), ground(-0.28, side * 0.03), 0.022, EBONY);
    bar(at(cello, 0.16, side * 0.03, -0.085), at(cello, 0.13, side * 0.2, -0.075), 0.02, EBONY);
    bar(at(cello, 0.13, side * 0.2, -0.075), at(cello, 0.11, side * 0.2, 0.085), 0.02, EBONY);
  }
  bar(ground(-0.24, 0), at(cello, 0.95, 0, -0.085), 0.022, EBONY);
  bar(at(cello, 0.95, -0.03, -0.085), at(cello, 0.95, -0.03, 0.04), 0.014, EBONY);
  bar(at(cello, 0.95, 0.03, -0.085), at(cello, 0.95, 0.03, 0.04), 0.014, EBONY);
  // Bow, hanging from the stand.
  bar(at(cello, 0.9, -0.24, -0.03), at(cello, 0.17, -0.27, -0.03), 0.009, 0x6b3a22);
  bar(at(cello, 0.89, -0.225, -0.03), at(cello, 0.19, -0.25, -0.03), 0.004, IVORY);
  bar(at(cello, 0.9, -0.24, -0.03), at(cello, 0.92, 0, -0.085), 0.008, EBONY);

  settle([4.5, 9.35], [-2.85, 6.56]);

  // Player's chair and music stand.
  const wood = 0x8a6142;
  place([3.55, 3.99], [9.68, 10.12], [0.42, 0.46], wood);
  place([3.56, 3.98], [9.69, 10.11], [0.46, 0.49], TEAL);
  for (const x of [3.56, 3.94]) for (const y of [9.69, 10.07]) place([x, x + 0.035], [y, y + 0.035], [0.013, x > 3.9 ? 0.86 : 0.42], wood);
  place([3.945, 3.97], [9.7, 10.1], [0.62, 0.84], wood);
  const stand: Vec3 = [2.95, 9.9, FLOOR];
  for (const angle of [0.3, 2.4, 4.5]) bar(add(stand, [0.26 * Math.cos(angle), 0.26 * Math.sin(angle), 0.025]), add(stand, [0, 0, 0.2]), 0.014, LACQUER);
  bar(add(stand, [0, 0, 0.14]), add(stand, [0, 0, 1.05]), 0.018, LACQUER);
  const desk: Frame = { origin: add(stand, [0.02, 0, 0.98]), along: [-0.34, 0, 0.94], across: [0, 1, 0], out: [0.94, 0, 0.34] };
  board(desk, [0, 0.33], () => -0.25, () => 0.25, [0, 0.008], LACQUER, 1);
  board(desk, [-0.008, 0], () => -0.25, () => 0.25, [0, 0.05], LACQUER, 1);
  for (const side of [-1, 1]) board(desk, [0.005, 0.3], () => Math.min(0, side * 0.215), () => Math.max(0, side * 0.215), [0.009, 0.012], side > 0 ? IVORY : 0xebe6da, 1);
  for (let i = 0; i < 6; i++) for (const v of [-0.11, 0.11]) board(desk, [0.035 + i * 0.042, 0.047 + i * 0.042], () => v - 0.085, () => v + 0.085, [0.012, 0.0125], 0x8d8d8d, 1);

  settle([3.77, 9.9], [-1.98, 6.72]);

  // Rug below the player, and fabric sound panels on the wall.
  place([-3.2, -1.36], [6.2, 7.84], [0, 0.01], 0xe0d8c8);
  place([-3.13, -1.43], [6.27, 7.77], [0.01, 0.013], 0x7f8f8c);
  for (const [i, colour] of [0x8d9a98, 0xcfc4b0, TEAL, 0xcfc4b0, 0x8d9a98].entries()) place([-4.85 + i * 0.7, -4.23 + i * 0.7], [6.08, 6.125], [1.25, 2.45], colour);
  return patch;
}
