import { FLOOR as GROUND, kit, random, standing } from './furnish.ts';
import { PARTY_WALL, SUITE_WALL } from './interior.ts';
import type { Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import { at, type Span } from './shapes.ts';
import { tools } from './suite.ts';

const FLOOR = 3.36;
/** Top of the tatami platform, see tatami.ts. */
const MAT = 0.45;
const ROOM = { left: -5.28, right: PARTY_WALL[0], front: 1.16, rear: SUITE_WALL - 0.12, ceiling: 3.27 };
/** Shelves and alcove along the rear wall, beyond the foot of the bed. */
const SHELVES: Span = [-3.12, -2.52];
const ALCOVE: Span = [-2.43, -1.02];
const DEPTH = 0.4;

const HINOKI = 0xc9a273;
const CEDAR = 0x8a6240;
const LACQUER = 0x2e2522;
const PAPER = 0xfbf6e8;
const GLOW = 0xfff1d0;
const CLAY = 0xb7ab8c;
const MOSS = 0x7c8762;
const INDIGO = 0x34506b;
const INDIGO_PALE = 0x8fa3ad;
const LINEN = 0xf1ede3;
const PERSIMMON = 0xb9674a;
const INK = 0x3d4144;
const IRON = 0x33312f;
const LEAVES = [0x4f6b45, 0x5e7a4d, 0x6f8a58];
const p = (x: number, y: number, z: number): Vec3 => [x, y, FLOOR + z];

function drawing(patch: Patch) {
  const draw = kit(patch);
  const up = FLOOR - GROUND;
  return {
    ...tools(patch, FLOOR),
    ...draw,
    turned: (x: number, y: number, profile: [number, number][], colour: number, count = 24) => draw.turned(x, y, profile.map(([r, z]) => [r, z + up]), colour, count),
    stand: (x: number, y: number, angle = 0) => standing(x, y, angle, up),
  };
}

/** Japanese style fittings of the main bedroom, on and around the L-shaped tatami platform. */
export function master(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval, face, bar, rod, cushion, pillow, turned, leaf, books, stand } = drawing(patch);
  const { left, right, front, rear } = ROOM;

  // ---- Timber rail around the walls, above the doors and the window. ----
  const RAIL: Span = [2.12, 2.2];
  place([left, left + 0.025], [front, rear], RAIL, HINOKI);
  place([right - 0.025, right], [front, rear], RAIL, HINOKI);
  place([left, right], [rear - 0.025, rear], RAIL, HINOKI);
  for (const x of [left, right - 0.07]) for (const y of [front, rear - 0.07]) place([x, x + 0.07], [y, y + 0.07], [x < 0 ? MAT : 0, 3.2], HINOKI);

  // ---- Paper screens in front of the window, left partly open. ----
  /** Sliding screen: paper behind thin bars, and optionally a board at its foot. */
  function screen([x, X]: Span, y: number, [low, high]: Span, columns: number, rows: number, foot = 0) {
    const stile = 0.03;
    for (const u of [x, X - stile]) place([u, u + stile], [y, y + 0.024], [low, high], HINOKI);
    for (const z of [low, high - stile]) place([x + stile, X - stile], [y, y + 0.024], [z, z + stile], HINOKI);
    if (foot) place([x + stile, X - stile], [y + 0.006, y + 0.018], [low + stile, low + foot], CEDAR);
    const base = low + (foot || stile);
    place([x + stile, X - stile], [y + 0.009, y + 0.013], [base, high - stile], PAPER);
    for (let i = 1; i < columns; i++) {
      const u = x + ((X - x) * i) / columns;
      place([u - 0.004, u + 0.004], [y + 0.013, y + 0.022], [base, high - stile], HINOKI);
    }
    for (let k = foot ? 0 : 1; k < rows; k++) {
      const z = base + ((high - stile - base) * k) / rows;
      place([x + stile, X - stile], [y + 0.013, y + 0.022], [z - 0.004, z + 0.004], HINOKI);
    }
  }
  const track: Span = [-3.92, -0.48];
  place(track, [1.18, 1.27], [0, 0.02], CEDAR);
  place(track, [front, 1.28], [2.6, 2.68], HINOKI);
  screen([-3.9, -3.2], 1.192, [0.02, 2.6], 4, 9, 0.34);
  screen([-1.9, -1.2], 1.192, [0.02, 2.6], 4, 9, 0.34);
  screen([-1.2, -0.5], 1.192, [0.02, 2.6], 4, 9, 0.34);
  screen([-1.24, -0.54], 1.236, [0.02, 2.6], 4, 9, 0.34);
  // A small one at the former air conditioner opening.
  for (const z of [1.6, 2.13]) place([-5.02, -4.14], [front, 1.23], [z - 0.025, z], HINOKI);
  screen([-4.6, -4.18], 1.192, [1.6, 2.105], 3, 3);

  // ---- Bed: slatted headboard, round window with a light behind it, futon and quilts. ----
  const bed: Span = [2.7, 4.22];
  place([left, left + 0.02], [2.5, rear - 0.07], [MAT, 1.2], CEDAR);
  for (let y = 2.52; y < rear - 0.1; y += 0.052) place([left + 0.02, left + 0.045], [y, y + 0.03], [MAT, 1.2], HINOKI);
  place([left, left + 0.075], [2.5, rear - 0.07], [1.2, 1.23], CEDAR);
  place([left + 0.002, left + 0.03], [2.54, rear - 0.1], [1.23, 1.238], GLOW);
  const [cy, cz, radius] = [(bed[0] + bed[1]) / 2, 1.68, 0.36];
  const disc = (angle: number, r: number, x: number) => p(x, cy + r * Math.cos(angle), cz + r * Math.sin(angle));
  for (let i = 0; i < 48; i++) {
    const [a, b] = [i, i + 1].map((n) => (n / 48) * 2 * Math.PI);
    face([disc(a, 0, left + 0.012), disc(a, radius, left + 0.012), disc(b, radius, left + 0.012), disc(b, 0, left + 0.012)], GLOW);
    face([disc(a, radius, left + 0.04), disc(a, radius + 0.035, left + 0.04), disc(b, radius + 0.035, left + 0.04), disc(b, radius, left + 0.04)], CEDAR);
    face([disc(a, radius, left), disc(a, radius, left + 0.04), disc(b, radius, left + 0.04), disc(b, radius, left)], CEDAR, 0.8);
    face([disc(a, radius + 0.035, left), disc(a, radius + 0.035, left + 0.04), disc(b, radius + 0.035, left + 0.04), disc(b, radius + 0.035, left)], CEDAR, 0.9);
  }
  for (const s of [-0.27, -0.16, -0.05, 0.05, 0.16, 0.27]) {
    const half = Math.sqrt(radius ** 2 - s ** 2);
    place([left + 0.014, left + 0.026], [cy + s - 0.004, cy + s + 0.004], [cz - half, cz + half], CEDAR);
  }
  for (const s of [-0.2, 0, 0.2]) {
    const half = Math.sqrt(radius ** 2 - s ** 2);
    place([left + 0.014, left + 0.024], [cy - half, cy + half], [cz + s - 0.004, cz + s + 0.004], CEDAR);
  }
  const futon = stand(-5.2, bed[0]);
  const width = bed[1] - bed[0];
  cushion(futon, [0, 1.98], [0, width], [MAT, MAT + 0.09], 0.035, LINEN);
  cushion(futon, [0.01, 1.96], [0.02, width - 0.02], [MAT + 0.08, MAT + 0.16], 0.035, 0xf8f5ee);
  cushion(futon, [0.66, 2.0], [-0.03, width + 0.03], [MAT + 0.13, MAT + 0.235], 0.045, INDIGO);
  cushion(futon, [0.56, 0.88], [-0.035, width + 0.035], [MAT + 0.15, MAT + 0.25], 0.04, LINEN);
  // Rows of white stitches on the indigo quilt.
  for (let i = 0; i < 9; i++)
    for (let k = 0; k < 13; k++) {
      const [x, y] = [-5.2 + 0.96 + i * 0.115, bed[0] + 0.05 + k * 0.118];
      place([x - 0.022, x + 0.022], [y - 0.003, y + 0.003], [MAT + 0.235, MAT + 0.2365], LINEN);
      if (k < 12 && i < 8) place([x + 0.0545, x + 0.0605], [y + 0.037, y + 0.081], [MAT + 0.235, MAT + 0.2365], LINEN);
    }
  for (const v of [0.08, 0.8]) {
    cushion(futon, [0.08, 0.46], [v, v + 0.64], [MAT + 0.15, MAT + 0.27], 0.055, 0xfaf8f2);
    cushion(futon, [0.2, 0.44], [v + 0.1, v + 0.54], [MAT + 0.26, MAT + 0.34], 0.038, v < 0.5 ? INDIGO_PALE : PERSIMMON);
  }
  // Folded throw at the foot.
  cushion(futon, [1.6, 1.93], [0.05, width - 0.05], [MAT + 0.225, MAT + 0.265], 0.018, 0xd8c9a8);
  for (const u of [1.68, 1.82]) place([-5.2 + u, -5.2 + u + 0.012], [bed[0] + 0.07, bed[1] - 0.07], [MAT + 0.265, MAT + 0.2665], PERSIMMON);

  /** Paper lantern in a timber frame. */
  function lantern(x: number, y: number, z: number, half: number, height: number) {
    place([x - half - 0.02, x + half + 0.02], [y - half - 0.02, y + half + 0.02], [z, z + 0.025], CEDAR);
    for (const u of [x - half, x + half - 0.016]) for (const v of [y - half, y + half - 0.016]) place([u, u + 0.016], [v, v + 0.016], [z + 0.025, z + height], CEDAR);
    place([x - half + 0.008, x + half - 0.008], [y - half + 0.008, y + half - 0.008], [z + 0.08, z + height - 0.03], GLOW);
    for (const s of [0.08, height * 0.4, height * 0.7, height - 0.03]) place([x - half, x + half], [y - half, y + half], [z + s, z + s + 0.008], CEDAR);
  }
  lantern(-5.08, 2.32, MAT, 0.1, 0.46);
  lantern(-1.18, 2.82, MAT, 0.11, 0.58);

  // ---- Alcove: earthen wall, a raised black board, a hanging scroll and a flower arrangement. ----
  const [a, A] = ALCOVE;
  const middle = (a + A) / 2;
  const lip = rear - DEPTH;
  place([SHELVES[0], A], [rear - 0.012, rear], [MAT, 2.12], CLAY);
  place([SHELVES[0], A], [lip, rear - 0.012], [2.02, 2.12], HINOKI);
  place([SHELVES[0], A], [lip, rear - 0.026], [2.2, 3.2], 0xd9d3c2);
  place([SHELVES[0], A], [lip, rear - 0.026], [2.12, 2.2], HINOKI);
  place([a, A - 0.03], [lip, rear - 0.012], [MAT, MAT + 0.1], LACQUER);
  place([a, A - 0.03], [lip - 0.002, lip], [MAT + 0.02, MAT + 0.08], CEDAR);
  place([A - 0.03, A], [lip, rear], [MAT, 2.02], HINOKI);
  place([a + 0.05, A - 0.08], [lip + 0.03, lip + 0.05], [2.012, 2.02], GLOW);
  // Post between the alcove and the shelves: a trunk that kept its shape.
  const post = a - 0.045;
  const trunk = Array.from({ length: 15 }, (_, i): [number, number] => [0.05 + 0.006 * Math.sin(i * 1.7), MAT + ((2.02 - MAT) * i) / 14]);
  turned(post, lip + 0.055, trunk, 0x9c7650, 20);
  place([post - 0.02, post + 0.02], [lip + 0.08, rear - 0.012], [MAT, 2.02], HINOKI);

  // Scroll: hills in the mist below a red sun.
  const paint = (points: [number, number][], colour: number, depth: number, shade = 1) => {
    for (let i = 1; i < points.length - 1; i++) face([points[0], points[i], points[i + 1], points[i + 1]].map(([x, z]) => p(middle + x, rear - depth, z)), colour, shade);
  };
  const sheet = ([x, X]: Span, z: Span, colour: number, depth: number) => place([middle + x, middle + X], [rear - depth, rear - depth + 0.002], z, colour);
  sheet([-0.24, 0.24], [0.78, 1.92], 0x6d7a72, 0.018);
  sheet([-0.19, 0.19], [0.95, 1.76], 0xcfc4a4, 0.02);
  sheet([-0.175, 0.175], [0.97, 1.74], 0xf5f0e2, 0.022);
  for (const x of [-0.1, 0.1]) sheet([x - 0.007, x + 0.007], [1.78, 1.92], 0xcfc4a4, 0.021);
  const sun = Array.from({ length: 24 }, (_, i): [number, number] => [0.07 + 0.042 * Math.cos((i / 24) * 2 * Math.PI), 1.58 + 0.042 * Math.sin((i / 24) * 2 * Math.PI)]);
  paint(sun, 0xb8452f, 0.0225);
  const hills: [number, number, number, number, number][] = [[1.36, 0.1, 0xc9cbc4, 0.8, 0.023], [1.27, 0.09, 0xa1a8a5, 2.3, 0.0235], [1.16, 0.08, 0x6f7a7b, 4.1, 0.024], [1.06, 0.05, INK, 5.6, 0.0245]];
  for (const [level, rise, colour, phase, depth] of hills) {
    const ridge = (x: number) => level + rise * (0.6 * Math.sin(x * 11 + phase) + 0.4 * Math.sin(x * 25 + phase * 2));
    for (let i = 0; i < 24; i++) {
      const [u, w] = [i, i + 1].map((n) => -0.175 + (0.35 * n) / 24);
      const foot = Math.max(0.97, level - 0.13);
      face([[u, foot], [w, foot], [w, Math.max(foot, ridge(w))], [u, Math.max(foot, ridge(u))]].map(([x, z]) => p(middle + x, rear - depth, z)), colour);
    }
  }
  sheet([0.12, 0.14], [1.0, 1.02], 0xb8452f, 0.026);
  rod(p(middle - 0.27, rear - 0.025, 0.775), p(middle + 0.27, rear - 0.025, 0.775), 0.013, LACQUER, 12);
  rod(p(middle - 0.25, rear - 0.02, 1.925), p(middle + 0.25, rear - 0.02, 1.925), 0.007, LACQUER, 10);
  for (const s of [-1, 1]) rod(p(middle + s * 0.12, rear - 0.02, 1.93), p(middle, rear - 0.02, 2.01), 0.0025, CEDAR, 6);

  // A branch with blossoms in a dark vase, and an incense burner.
  const board = MAT + 0.1;
  const [vx, vy] = [A - 0.36, rear - 0.2];
  place([vx - 0.17, vx + 0.17], [vy - 0.12, vy + 0.12], [board, board + 0.018], CEDAR);
  turned(vx, vy, [[0.05, board + 0.018], [0.085, board + 0.07], [0.09, board + 0.12], [0.045, board + 0.19], [0.03, board + 0.23], [0.04, board + 0.25], [0.028, board + 0.25]], 0x3f4a4c);
  const twigs: Vec3[][] = [
    [[0, 0, 0.23], [-0.06, -0.01, 0.42], [-0.17, 0, 0.56], [-0.32, -0.02, 0.62]],
    [[0, 0, 0.23], [0.03, 0.01, 0.46], [0, 0.02, 0.64], [0.07, 0, 0.8]],
    [[-0.06, -0.01, 0.42], [-0.05, -0.04, 0.54], [-0.12, -0.05, 0.7]],
    [[0.03, 0.01, 0.46], [0.13, -0.03, 0.54], [0.2, -0.04, 0.52]],
  ];
  for (const [t, twig] of twigs.entries())
    for (let i = 1; i < twig.length; i++) {
      const [from, to] = [twig[i - 1], twig[i]].map(([x, y, z]) => p(vx + x, vy + y, board + z));
      rod(from, to, 0.007 - 0.0015 * i, 0x5b4636, 8);
      for (let n = 0; n < 4; n++) {
        const s = (n + random(t * 9 + i * 3 + n)) / 4;
        const [x, y, z] = from.map((v, d) => v + (to[d] - v) * s + 0.012 * (random(t + i * 7 + n * 5 + d) - 0.5));
        for (let q = 0; q < 5; q++) {
          const angle = (q / 5) * 2 * Math.PI + n;
          leaf([x, y, z], [x + 0.017 * Math.cos(angle), y - 0.012, z + 0.017 * Math.sin(angle)], 0.008, n % 3 ? 0xf3dcd8 : 0xe3aaa6);
        }
      }
    }
  turned(a + 0.3, rear - 0.2, [[0.03, board], [0.052, board + 0.025], [0.055, board + 0.055], [0.045, board + 0.07], [0, board + 0.062]], 0x7f9488);
  for (const s of [-0.008, 0.01]) rod(p(a + 0.3 + s, rear - 0.2, board + 0.06), p(a + 0.3 + s * 2.2, rear - 0.2, board + 0.17), 0.0018, MOSS, 6);

  // ---- Staggered shelves beside it, over a low cupboard with paper doors. ----
  const [s, S] = SHELVES;
  place([s, s + 0.02], [lip, rear - 0.012], [MAT, 2.02], HINOKI);
  place([s + 0.02, S], [lip + 0.02, rear - 0.012], [MAT, MAT + 0.34], HINOKI);
  place([s + 0.02, S + 0.02], [lip + 0.002, rear - 0.012], [MAT + 0.34, MAT + 0.365], CEDAR);
  const half = (s + 0.02 + S) / 2;
  for (const [x, X] of [[s + 0.035, half], [half, S - 0.015]]) {
    place([x, X], [lip + 0.012, lip + 0.02], [MAT + 0.03, MAT + 0.31], 0xe6dfcc);
    for (const z of [MAT + 0.03, MAT + 0.302]) place([x, X], [lip + 0.008, lip + 0.02], [z, z + 0.008], LACQUER);
    for (const u of [x, X - 0.008]) place([u, u + 0.008], [lip + 0.008, lip + 0.02], [MAT + 0.03, MAT + 0.31], LACQUER);
    // Gold leaf clouds on the doors.
    for (const [u, z, w] of [[0.04, 0.11, 0.12], [0.08, 0.13, 0.13], [0.11, 0.2, 0.1]]) place([x + u, Math.min(X - 0.012, x + u + w)], [lip + 0.011, lip + 0.012], [MAT + z, MAT + z + 0.018], 0xc9ad6a);
  }
  place([s + 0.02, s + 0.4], [lip + 0.08, rear - 0.012], [1.18, 1.2], CEDAR);
  place([s + 0.24, S + 0.03], [lip + 0.08, rear - 0.012], [1.42, 1.44], CEDAR);
  for (const y of [lip + 0.1, rear - 0.05]) place([s + 0.31, s + 0.33], [y, y + 0.02], [1.2, 1.42], CEDAR);
  const shelf = MAT + 0.365;
  // Bonsai.
  const [bx, by] = [s + 0.24, rear - 0.19];
  place([bx - 0.12, bx + 0.12], [by - 0.08, by + 0.08], [shelf, shelf + 0.055], 0x5d6f7a);
  place([bx - 0.105, bx + 0.105], [by - 0.065, by + 0.065], [shelf + 0.055, shelf + 0.06], MOSS);
  const stem: Vec3[] = [p(bx + 0.03, by, shelf + 0.05), p(bx - 0.02, by, shelf + 0.12), p(bx + 0.03, by, shelf + 0.18), p(bx, by, shelf + 0.25)];
  for (let i = 1; i < stem.length; i++) rod(stem[i - 1], stem[i], 0.015 - 0.003 * i, 0x6b5036, 10);
  for (const [x, z, r] of [[-0.09, 0.16, 0.075], [0.1, 0.2, 0.075], [0, 0.27, 0.085]])
    for (let i = 0; i < 90; i++) {
      const [angle, reach] = [i * 2.4, r * Math.sqrt(random(i + z * 100))];
      const root = p(bx + x + reach * Math.cos(angle), by + 0.8 * reach * Math.sin(angle), shelf + z + 0.03 * (1 - reach / r) * random(i * 3));
      leaf(root, [root[0] + 0.018 * Math.cos(angle), root[1] + 0.018 * Math.sin(angle), root[2] + 0.016], 0.006, LEAVES[i % 3]);
    }
  turned(s + 0.15, rear - 0.17, [[0.035, 1.2], [0.06, 1.24], [0.065, 1.29], [0.05, 1.33], [0.052, 1.34], [0, 1.325]], 0xb98a5c);
  turned(S - 0.12, rear - 0.17, [[0.03, 1.44], [0.055, 1.5], [0.05, 1.58], [0.018, 1.64], [0.024, 1.68], [0.014, 1.68]], 0xdfe4e2);
  books(place, true, [s + 0.27, s + 0.4], [rear - 0.03, rear - 0.2], 1.44, 0.21, 31);

  // ---- Tea on the tatami: a low table, two floor cushions, an iron pot. ----
  const [tx, ty] = [-2.15, 3.17];
  const table = stand(tx, ty);
  cushion(table, [-0.42, 0.42], [-0.27, 0.27], [MAT + 0.27, MAT + 0.305], 0.017, CEDAR);
  for (const u of [-0.34, 0.34]) for (const v of [-0.2, 0.2]) rod(at(table, u * 1.06, v * 1.06, MAT), at(table, u, v, MAT + 0.28), 0.018, CEDAR, 12);
  const top = MAT + 0.305;
  for (const [v, colour] of [[-0.52, INDIGO], [0.52, MOSS]]) {
    cushion(stand(tx, ty + v), [-0.27, 0.27], [-0.24, 0.24], [MAT, MAT + 0.065], 0.03, colour);
    for (const q of [-0.006, 0.006]) place([tx + q - 0.002, tx + q + 0.002], [ty + v - 0.02, ty + v + 0.02], [MAT + 0.065, MAT + 0.067], LINEN);
  }
  oval([tx - 0.08, ty], [0.17, 0.13], [top, top + 0.012], LACQUER);
  const [ix, iy] = [tx - 0.13, ty + 0.01];
  turned(ix, iy, [[0.045, top + 0.012], [0.07, top + 0.035], [0.072, top + 0.07], [0.045, top + 0.095], [0.04, top + 0.102], [0.012, top + 0.108], [0.012, top + 0.122], [0, top + 0.124]], IRON);
  rod(p(ix + 0.06, iy, top + 0.055), p(ix + 0.11, iy, top + 0.09), 0.009, IRON, 10);
  for (let i = 0; i < 8; i++) {
    const [b, c] = [i, i + 1].map((n) => (n / 8) * Math.PI);
    rod(p(ix, iy + 0.055 * Math.cos(b), top + 0.09 + 0.09 * Math.sin(b)), p(ix, iy + 0.055 * Math.cos(c), top + 0.09 + 0.09 * Math.sin(c)), 0.004, IRON, 8);
  }
  for (const [x, y] of [[0.02, -0.07], [0.02, 0.07]]) turned(tx + x, ty + y, [[0.02, top + 0.012], [0.032, top + 0.035], [0.034, top + 0.062], [0.03, top + 0.062], [0, top + 0.045]], 0xc7d0c4, 18);
  turned(tx + 0.26, ty + 0.06, [[0.03, top], [0.075, top + 0.012], [0.078, top + 0.018], [0, top + 0.012]], 0x8b9b9c);
  for (const [i, colour] of [0xe8b7b2, 0xb9c98d, 0xf3efe4].entries()) turned(tx + 0.235 + i * 0.03, ty + 0.04 + 0.022 * i, [[0.012, top + 0.013], [0.016, top + 0.026], [0, top + 0.036]], colour, 14);

  // ---- Seat by the window: a legless chair, a reading tray. ----
  const seat = stand(-4.93, 1.72, -Math.PI / 2);
  cushion(seat, [-0.24, 0.24], [-0.1, 0.42], [MAT, MAT + 0.08], 0.035, MOSS);
  cushion({ ...seat, across: [0.98, 0, 0.2], out: [-0.2, 0, 0.98] }, [-0.23, 0.23], [-0.15, -0.09], [MAT + 0.02, MAT + 0.55], 0.028, 0xd8c9a8);
  pillow({ origin: p(-4.96, 1.72, MAT + 0.26), along: [0, 1, 0], across: [0.95, 0, 0.3], out: [-0.3, 0, 0.95] }, 0.17, 0.05, PERSIMMON, LINEN);
  place([-4.36, -4.1], [1.56, 1.9], [MAT, MAT + 0.09], CEDAR);
  place([-4.33, -4.17], [1.6, 1.82], [MAT + 0.09, MAT + 0.11], INDIGO);
  place([-4.32, -4.18], [1.61, 1.81], [MAT + 0.11, MAT + 0.125], 0xd9cdb8);

  // Step up to the platform.
  place([-2.75, -1.85], [2.17, 2.48], [0.19, 0.225], CEDAR);
  for (const x of [-2.7, -1.93]) place([x, x + 0.03], [2.2, 2.46], [0, 0.19], CEDAR);

  // ---- Chest with iron fittings on the wall between the houses, a fan above it. ----
  const chest: Span = [1.95, 3.05];
  const depth = 0.34;
  place([right - depth, right], chest, [0.05, 0.76], 0x7a5235);
  place([right - depth + 0.02, right], [chest[0] + 0.02, chest[1] - 0.02], [0, 0.05], LACQUER);
  place([right - depth - 0.012, right], [chest[0] - 0.012, chest[1] + 0.012], [0.76, 0.785], CEDAR);
  const face0 = right - depth;
  for (const [low, high, count] of [[0.07, 0.3, 2], [0.31, 0.53, 2], [0.54, 0.75, 3]]) {
    const w = (chest[1] - chest[0] - 0.02) / count;
    for (let i = 0; i < count; i++) {
      const y = chest[0] + 0.01 + i * w;
      place([face0 - 0.01, face0], [y + 0.005, y + w - 0.005], [low, high], 0x8c6040);
      for (const v of [y + 0.005, y + w - 0.045]) for (const z of [low, high - 0.04]) place([face0 - 0.013, face0 - 0.01], [v, v + 0.04], [z, z + 0.04], IRON);
      const [m, z] = [y + w / 2, (low + high) / 2];
      place([face0 - 0.013, face0 - 0.01], [m - 0.06, m + 0.06], [z - 0.01, z + 0.03], IRON);
      bar(p(face0 - 0.025, m - 0.045, z - 0.012), p(face0 - 0.025, m + 0.045, z - 0.012), 0.009, IRON);
      for (const v of [-0.045, 0.045]) bar(p(face0 - 0.025, m + v, z - 0.012), p(face0 - 0.01, m + v, z + 0.015), 0.008, IRON);
    }
  }
  lantern(right - 0.17, 2.18, 0.785, 0.075, 0.32);
  turned(right - 0.17, 2.82, [[0.05, 0.785], [0.09, 0.83], [0.095, 0.88], [0.05, 0.95], [0.055, 0.97], [0.04, 0.97]], INDIGO);
  for (let i = 0; i < 16; i++) {
    const [angle, out] = [i * 2.4, 0.05 + 0.09 * random(i + 5)];
    const tip = p(right - 0.17 + Math.min(0.12, out * Math.cos(angle)), 2.82 + out * Math.sin(angle) * 1.3, 1.2 + 0.2 * random(i + 40));
    rod(p(right - 0.17, 2.82, 0.95), tip, 0.0022, MOSS, 5);
    for (let k = 0; k < 4; k++) leaf([tip[0], tip[1], tip[2] - k * 0.022], [tip[0] + 0.02 * Math.cos(k * 2 + i), tip[1] + 0.02 * Math.sin(k * 2 + i), tip[2] + 0.02 - k * 0.022], 0.006, 0xd9c48f);
  }
  // Open fan, painted with waves.
  const [fy, fz] = [2.5, 1.32];
  const ribs = 22;
  for (let i = 0; i < ribs; i++) {
    const [b, c] = [i, i + 1].map((n) => Math.PI * (0.1 + (0.8 * n) / ribs));
    const spot = (angle: number, r: number, x: number) => p(right - x, fy + r * Math.cos(angle), fz + r * Math.sin(angle));
    const [x0, x1] = i % 2 ? [0.012, 0.022] : [0.022, 0.012];
    for (const [r, R, colour] of [[0.17, 0.27, INDIGO], [0.27, 0.36, INDIGO_PALE], [0.36, 0.46, 0xf5f0e2]]) face([spot(b, r, x0), spot(b, R, x0), spot(c, R, x1), spot(c, r, x1)], colour, i % 2 ? 1 : 0.94);
    bar(spot(b, 0, 0.012), spot(b, 0.17, 0.012), 0.006, CEDAR);
  }

  // ---- Short curtain over the washroom door, high enough to walk under. ----
  const cloth = rear - 0.05;
  rod(p(-0.8, cloth, 2.07), p(0.2, cloth, 2.07), 0.011, CEDAR, 12);
  for (let i = 0; i < 3; i++) {
    const [x, X] = [-0.745 + i * 0.297, -0.745 + i * 0.297 + 0.29];
    place([x, X], [cloth - 0.004, cloth + 0.004], [1.72, 2.06], INDIGO);
    for (const u of [x + 0.04, (x + X) / 2 - 0.02, X - 0.08]) place([u, u + 0.04], [cloth - 0.014, cloth + 0.014], [2.045, 2.086], INDIGO);
    const [mx, mz] = [(x + X) / 2, 1.89];
    for (let n = 0; n < 24; n++) {
      const [b, c] = [n, n + 1].map((k) => (k / 24) * 2 * Math.PI);
      const spot = (angle: number, r: number) => p(mx + r * Math.cos(angle), cloth - 0.005, mz + r * Math.sin(angle));
      // Plain thick ring, the "snake's eye" crest.
      face([spot(b, 0.036), spot(b, 0.068), spot(c, 0.068), spot(c, 0.036)], LINEN);
    }
  }
  return patch;
}

/** Timber ceiling and paper lamp of the main bedroom, which the plan view leaves out. */
export function masterCeiling(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, rod, turned } = drawing(patch);
  const { left, right, front, rear } = ROOM;
  const boards = 10;
  const width = (rear - front) / boards;
  for (let i = 0; i < boards; i++) place([left, right], [front + i * width, front + (i + 1) * width - 0.004], [3.205, 3.265], [0xd3b083, 0xcba678, 0xd8b88d][i % 3]);
  for (let x = left + 0.4; x < right; x += 0.46) place([x, x + 0.03], [front, rear], [3.17, 3.206], CEDAR);
  for (const y of [front, rear - 0.045]) place([left, right], [y, y + 0.045], [3.14, 3.206], HINOKI);
  for (const x of [left, right - 0.045]) place([x, x + 0.045], [front, rear], [3.14, 3.206], HINOKI);
  // Round lamp of paper on thin rings, over the middle of the room.
  const [x, y, z, r] = [-2.35, 2.35, 2.62, 0.27];
  rod(p(x, y, z + r), p(x, y, 3.17), 0.004, IRON, 8);
  const rings = 22;
  const ribbed: [number, number][] = [];
  for (let i = 0; i <= rings; i++) {
    const angle = -Math.PI / 2 + (Math.PI * i) / rings;
    ribbed.push([Math.max(0.03, r * Math.cos(angle)) + (i % 2 ? 0.004 : 0), z + 0.88 * r * Math.sin(angle)]);
  }
  turned(x, y, ribbed, GLOW, 36);
  turned(x, y, [[0, 3.145], [0.055, 3.145], [0.055, 3.172]], CEDAR);
  return patch;
}
