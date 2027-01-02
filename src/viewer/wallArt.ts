import { FLOOR, kit } from './furnish.ts';
import { PARTY_WALL } from './interior.ts';
import type { Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import type { Span } from './shapes.ts';
import { tools } from './suite.ts';

const OAK = 0xa67c50;
const PAPER = 0xf7f2e7;
const MOUNT = 0xefe8da;
const STRAW = 0xd3b07a;
const STRAW_DARK = 0xa97f4c;
const SAGE = 0x8a9d84;
const CLAY = 0xbf7d5e;
const NAVY = 0x3f5a68;
const WALL = PARTY_WALL[1];
/** Point `out` from the wall. */
const p = (out: number, y: number, z: number): Vec3 => [WALL + out, y, FLOOR + z];

/**
 * Decoration on the long wall between the houses, from the stairs to the kitchen, on both sides of the parents' door. People walk along it, so
 * nothing stands out more than 5 cm.
 */
export function wallArt(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place } = tools(patch, FLOOR);
  const { rod, bar, face } = kit(patch);

  /** Oak frame around a sheet of paper whose surface is 2 cm from the wall. */
  function frame([y, Y]: Span, [z, Z]: Span, width: number, paper: number) {
    place([WALL, WALL + 0.02], [y + width, Y - width], [z + width, Z - width], paper);
    for (const v of [[y, y + width], [Y - width, Y]] as Span[]) place([WALL, WALL + 0.034], v, [z, Z], OAK);
    for (const w of [[z, z + width], [Z - width, Z]] as Span[]) place([WALL, WALL + 0.034], [y + width, Y - width], w, OAK);
  }

  // ---- One landscape of mountains and sea over three panels, between the parents' door and the kitchen. ----
  const [low, high] = [0.95, 2.05];
  const [wide, gap, middle] = [0.4, 0.045, 11.19];
  /** Outlines from the back to the front, over the distance from the middle. */
  const layers: [number, (u: number) => number][] = [
    [0xc5d3d3, (u) => 1.58 + 0.13 * Math.sin(u * 2.3 + 0.6) + 0.045 * Math.sin(u * 6.1)],
    [0x9cb4b6, (u) => 1.45 + 0.12 * Math.sin(u * 2.9 + 2.7) + 0.03 * Math.sin(u * 7.3 + 1)],
    [0x6d8f95, (u) => 1.31 + 0.05 * Math.sin(u * 2.1 + 4.4)],
    [SAGE, (u) => 1.21 + 0.085 * Math.sin(u * 1.9 + 1.2)],
    [0xdcc59b, (u) => 1.09 + 0.05 * Math.sin(u * 2.6 + 3.4)],
  ];
  for (const k of [-1, 0, 1]) {
    const from = middle + k * (wide + gap) - wide / 2;
    frame([from, from + wide], [low, high], 0.022, 0xf6ead6);
    const [a, b] = [from + 0.022, from + wide - 0.022];
    if (k === 1) rod(p(0.02, from + 0.2, 1.8), p(0.0206, from + 0.2, 1.8), 0.075, 0xe0a070, 44);
    for (const [i, [colour, line]] of layers.entries()) {
      const out = 0.0214 + i * 0.0008;
      for (let n = 0; n < 28; n++) {
        const [y, Y] = [a + ((b - a) * n) / 28, a + ((b - a) * (n + 1)) / 28];
        face([p(out, y, low + 0.022), p(out, Y, low + 0.022), p(out, Y, line(Y - middle)), p(out, y, line(y - middle))], colour);
      }
    }
  }

  // ---- Three woven trays between the landscape and the kitchen. ----
  for (const [y, z, r, accent] of [[12.12, 1.74, 0.2, CLAY], [12.33, 1.37, 0.14, SAGE], [12.02, 1.22, 0.12, NAVY]] as const) {
    const rings = Math.round(r / 0.02);
    for (let i = 0; i < rings; i++) {
      const radius = r - i * 0.02;
      const colour = i === 2 || i === 4 ? accent : i % 2 ? STRAW_DARK : STRAW;
      // The rim stands out, and each ring inside it lies a little in front of the last one.
      rod(p(0, y, z), p(i ? 0.012 + i * 0.001 : 0.012, y, z), radius, colour, 48);
    }
    const spot = (i: number) => p(0.018, y + r * Math.cos((i / 40) * 2 * Math.PI), z + r * Math.sin((i / 40) * 2 * Math.PI));
    for (let i = 0; i < 40; i++) rod(spot(i), spot(i + 1), 0.009, i % 2 ? STRAW : STRAW_DARK, 8);
  }

  // ---- Five pressed plants along the way past the stairs. ----
  const greens = [0x5f7f62, 0x7d9670, 0x4f7050, 0x8a9a5f, 0x6b8a78];
  for (let k = 0; k < 5; k++) {
    const y = 5.95 + k * 0.5;
    const [z, Z] = [1.27, 1.79];
    frame([y - 0.19, y + 0.19], [z, Z], 0.016, MOUNT);
    place([WALL + 0.02, WALL + 0.0208], [y - 0.13, y + 0.13], [z + 0.075, Z - 0.075], PAPER);
    // A bent stalk with leaves on both sides, longer and fewer on every other sheet.
    const bend = k % 2 ? -0.035 : 0.035;
    const stalk = (n: number) => p(0.0225, y - bend / 2 + bend * n * n, z + 0.1 + 0.29 * n);
    for (let i = 0; i < 10; i++) bar(stalk(i / 10), stalk((i + 1) / 10), 0.003, greens[k]);
    const pairs = [6, 4, 8, 5, 7][k];
    for (let i = 0; i < pairs; i++) {
      const root = stalk(0.2 + (0.75 * i) / pairs);
      const long = (k % 2 ? 0.095 : 0.075) * (1 - (0.5 * i) / pairs);
      for (const side of [-1, 1]) {
        const tip: Vec3 = [root[0], root[1] + side * long, root[2] + long * [0.7, 0.45, 0.3, 0.9, 0.55][k]];
        petal(root, tip, long * [0.2, 0.3, 0.13, 0.22, 0.17][k], greens[(k + (side > 0 ? 1 : 0)) % 5]);
      }
    }
    petal(stalk(0.93), stalk(1.12), 0.012, k === 1 || k === 3 ? CLAY : greens[k]);
  }
  /** Leaf that lies flat on the paper. */
  function petal(root: Vec3, tip: Vec3, half: number, colour: number) {
    const [dy, dz] = [tip[1] - root[1], tip[2] - root[2]];
    const long = Math.hypot(dy, dz);
    const at = (n: number, w: number): Vec3 => [root[0] + 0.001, root[1] + dy * n - (dz / long) * w, root[2] + dz * n + (dy / long) * w];
    face([at(0, 0), at(0.35, half), at(0.7, half * 0.75), at(1, 0)], colour);
    face([at(0, 0), at(0.35, -half), at(0.7, -half * 0.75), at(1, 0)], colour, 0.92);
  }
  return patch;
}
