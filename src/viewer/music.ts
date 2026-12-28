import { add, cross, len, mul, sub, type Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import { tools } from './suite.ts';

type Span = readonly [number, number];
/** Local axes of an instrument: along its length, across it, and out of its top. */
interface Frame {
  origin: Vec3;
  along: Vec3;
  across: Vec3;
  out: Vec3;
}

const FLOOR = 3.36;
const EBONY = 0x1d1e20;
const LACQUER = 0x2a2b2e;
const IVORY = 0xf5f2ea;
const BRASS = 0xc9a24f;
const SPRUCE = 0xd6ab6c;
const VARNISH = 0xa4562c;
const STEEL = 0x9a9d9e;
const TEAL = 0x5f7a80;

const smooth = (from: number, to: number, value: number) => {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Music corner on the second floor right, facing the arch: a baby grand, a cello and a place to play it. */
export function music(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, FLOOR);

  function face(corners: Vec3[], colour: number, shade = 1) {
    const base = patch.vertices.length;
    patch.vertices.push(...corners.flat());
    const [red, green, blue] = [16, 8, 0].map((bits) => Math.round(((colour >> bits) & 255) * shade));
    const tint = (0xff000000 | (blue << 16) | (green << 8) | red) >>> 0;
    patch.faces.push(base, base + 3, base + 6, tint, base, base + 6, base + 9, tint);
  }
  const at = ({ origin, along, across, out }: Frame, u: number, v: number, d: number) => add(origin, add(mul(along, u), add(mul(across, v), mul(out, d))));

  /** Square bar between two points. */
  function bar(from: Vec3, to: Vec3, size: number, colour: number) {
    const way = mul(sub(to, from), 1 / len(sub(to, from)));
    const side = cross(way, Math.abs(way[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]);
    const a = mul(side, size / 2 / len(side));
    const b = cross(way, a);
    const ring = (p: Vec3) => [add(add(p, a), b), add(sub(p, a), b), sub(sub(p, a), b), sub(add(p, a), b)];
    const [low, high] = [ring(from), ring(to)];
    for (let i = 0; i < 4; i++) face([low[i], low[(i + 1) % 4], high[(i + 1) % 4], high[i]], colour, 0.88 + 0.04 * i);
    face(low, colour);
    face(high, colour);
  }

  /** Board whose edges `low` and `high` change along its length. */
  function board(frame: Frame, [from, to]: Span, low: (u: number) => number, high: (u: number) => number, [d, D]: Span, colour: number, steps = 40, rimOnly = false) {
    for (let i = 0; i < steps; i++) {
      const [u, w] = [from + ((to - from) * i) / steps, from + ((to - from) * (i + 1)) / steps];
      for (const edge of [low, high]) face([at(frame, u, edge(u), d), at(frame, w, edge(w), d), at(frame, w, edge(w), D), at(frame, u, edge(u), D)], colour, 0.88);
      if (rimOnly) continue;
      for (const [level, shade] of [[d, 0.8], [D, 1]]) face([at(frame, u, low(u), level), at(frame, w, low(w), level), at(frame, w, high(w), level), at(frame, u, high(u), level)], colour, shade);
    }
    if (rimOnly) return;
    for (const u of [from, to]) face([at(frame, u, low(u), d), at(frame, u, high(u), d), at(frame, u, high(u), D), at(frame, u, low(u), D)], colour, 0.92);
  }

  // Baby grand, 148 x 160 cm. The pianist looks at the outer wall; the lid opens towards the room.
  const WIDTH = 1.48;
  const LENGTH = 1.38;
  const piano: Frame = { origin: [3.52, 11.02, FLOOR], along: [1, 0, 0], across: [0, 1, 0], out: [0, 0, 1] };
  const tail = (u: number) => 0.2 * (1 - Math.sqrt(Math.max(0, 1 - Math.max(0, (u - LENGTH + 0.2) / 0.2) ** 2)));
  const curve = (u: number) => 0.78 * smooth(0.3, 1.2, u) + tail(u);
  const straight = (u: number) => WIDTH - tail(u);
  board(piano, [0, LENGTH], curve, straight, [0.66, 0.9], EBONY);
  board(piano, [0, LENGTH], curve, straight, [0.9, 1], EBONY, 40, true);
  board(piano, [0.02, LENGTH - 0.02], (u) => curve(u) + 0.025, (u) => straight(u) - 0.025, [0.9, 0.985], LACQUER, 40, true);
  for (const edge of [curve, straight]) {
    const inner = edge === curve ? 0.025 : -0.025;
    for (let i = 0; i < 40; i++) {
      const [u, w] = [(LENGTH * i) / 40, (LENGTH * (i + 1)) / 40];
      face([at(piano, u, edge(u), 1), at(piano, w, edge(w), 1), at(piano, w, edge(w) + inner, 1), at(piano, u, edge(u) + inner, 1)], EBONY);
    }
  }
  // Soundboard, iron frame and strings.
  board(piano, [0.03, LENGTH - 0.04], (u) => curve(u) + 0.03, (u) => straight(u) - 0.03, [0.9, 0.905], SPRUCE);
  place([3.7, 3.78], [11.06, 12.46], [0.905, 0.95], BRASS);
  for (let i = 0; i < 5; i++) {
    const v = 0.2 + i * 0.27;
    let end = LENGTH - 0.08;
    while (end > 0.4 && curve(end) + 0.05 > v) end -= 0.02;
    bar(at(piano, 0.2, v, 0.94), at(piano, end, Math.min(v, straight(end) - 0.05), 0.94), 0.022, BRASS);
  }
  for (let i = 0; i < 30; i++) {
    const v = 0.08 + i * 0.045;
    let end = LENGTH - 0.07;
    while (end > 0.32 && curve(end) + 0.04 > v) end -= 0.02;
    bar(at(piano, 0.24, v, 0.925), at(piano, end, Math.min(v, straight(end) - 0.05), 0.925), 0.003, 0xe3ddcf);
  }
  // Lid: the front part folded back, the rest propped open from the straight side.
  const tilt = 0.62;
  const lid: Frame = { ...piano, origin: at(piano, 0, WIDTH, 1.01), across: [0, Math.cos(tilt), -Math.sin(tilt)], out: [0, Math.sin(tilt), Math.cos(tilt)] };
  board(lid, [0.36, LENGTH + 0.015], (u) => curve(u) - WIDTH - 0.015, (u) => straight(u) - WIDTH, [0, 0.022], EBONY);
  board(lid, [0.37, 0.7], () => -WIDTH + 0.12, () => -0.02, [0.024, 0.046], EBONY, 1);
  bar(at(piano, 0.62, 0.24, 0.98), at(lid, 0.62, 0.42 - WIDTH, 0), 0.018, EBONY);
  // Keyboard: 52 white and 36 black keys between the cheeks, with the fallboard and the music desk behind.
  place([3.24, 3.52], [11.02, 12.5], [0.6, 0.68], EBONY);
  for (const y of [11.02, 12.41]) place([3.24, 3.52], [y, y + 0.09], [0.68, 0.84], EBONY);
  const key = 1.3 / 52;
  for (let i = 0; i < 52; i++) place([3.27, 3.42], [11.11 + i * key + 0.0008, 11.11 + (i + 1) * key - 0.0008], [0.68, 0.715], IVORY);
  // Seen by the pianist the lowest note is at the left, so towards the back wall.
  for (let i = 0; i < 51; i++) if (![1, 4].includes(i % 7)) place([3.325, 3.42], [12.41 - (i + 1) * key - 0.006, 12.41 - (i + 1) * key + 0.006], [0.715, 0.727], EBONY);
  place([3.42, 3.44], [11.11, 12.41], [0.68, 0.86], EBONY);
  place([3.44, 3.52], [11.02, 12.5], [0.68, 1], EBONY);
  bar([3.66, 11.42, FLOOR + 1.1], [3.66, 12.1, FLOOR + 1.1], 0.012, EBONY);
  place([3.62, 3.64], [11.42, 12.1], [1, 1.2], EBONY);
  for (const y of [11.56, 11.77]) place([3.612, 3.619], [y, y + 0.2], [1.01, 1.27], IVORY);
  // Legs on casters, and the pedals.
  for (const [u, v] of [[0.06, 0.1], [0.06, WIDTH - 0.1], [LENGTH - 0.28, WIDTH - 0.28]]) {
    const [x, y] = [3.52 + u, 11.02 + v];
    place([x - 0.055, x + 0.055], [y - 0.055, y + 0.055], [0.07, 0.66], EBONY);
    oval([x, y], [0.045, 0.045], [0.015, 0.07], BRASS);
    oval([x, y], [0.07, 0.07], [0, 0.015], LACQUER);
  }
  place([3.66, 3.72], [11.62, 11.9], [0.06, 0.13], EBONY);
  for (const y of [11.65, 11.87]) place([3.68, 3.7], [y - 0.01, y + 0.01], [0.13, 0.66], EBONY);
  for (const y of [11.68, 11.76, 11.84]) place([3.53, 3.66], [y - 0.012, y + 0.012], [0.075, 0.09], BRASS);
  // Bench.
  place([2.62, 2.97], [11.38, 12.14], [0.4, 0.49], LACQUER);
  place([2.61, 2.98], [11.37, 12.15], [0.49, 0.53], 0x3a3532);
  for (const x of [2.64, 2.9]) for (const y of [11.4, 12.07]) place([x, x + 0.05], [y, y + 0.05], [0, 0.4], LACQUER);

  // Full-size cello, leaning back in its stand and turned to the arch.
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

  // Rug, player's chair and music stand.
  place([2.15, 4.95], [9.02, 10.72], [0, 0.01], 0xe0d8c8);
  place([2.23, 4.87], [9.1, 10.64], [0.01, 0.013], 0x7f8f8c);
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

  // Fabric sound panels on the outer wall.
  for (const [i, colour] of [0x8d9a98, 0xcfc4b0, TEAL, 0xcfc4b0, 0x8d9a98].entries()) place([5.235, 5.28], [8.98 + i * 0.7, 9.6 + i * 0.7], [1.15, 2.35], colour);
  // Plant beside the shelves.
  oval([4.95, 8.9], [0.15, 0.15], [0, 0.32], 0xd9d2c5);
  for (let i = 0; i < 22; i++) {
    const [angle, reach, height] = [i * 2.4, 0.12 + 0.012 * (i % 9), 1.25 - 0.03 * i];
    const way: Vec3 = [Math.cos(angle), Math.sin(angle), 0];
    const side: Vec3 = [-way[1] * 0.045, way[0] * 0.045, 0];
    const spot = (r: number, z: number) => add([4.95, 8.9, FLOOR + z], mul(way, r));
    const [root, middle, tip] = [spot(0.03, 0.3), spot(reach, height * 0.72), spot(reach * 1.9, height)];
    const green = [0x5f7d55, 0x6f8f60, 0x537049][i % 3];
    face([root, add(middle, side), tip, sub(middle, side)], green);
  }
  return patch;
}
