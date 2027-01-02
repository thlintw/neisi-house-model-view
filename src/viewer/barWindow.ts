import { FLOOR, kit } from './furnish.ts';
import { box } from './interior.ts';
import type { Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import type { Span } from './shapes.ts';
import { tools } from './suite.ts';

const PAINT = 0xe2dfd8;
const OAK = 0xc79f70;
const OAK_DARK = 0xa67c50;
const CREAM = 0xf0e9dc;
const SAGE = 0x8a9d84;
const CLAY = 0xbf7d5e;
const GREENS = [0x5f8a4c, 0x76a05c, 0x8bb06e];

/**
 * Wall between the dining room and the kitchen, where the rear wall of the old bedroom is, in measured coordinates. The third
 * next to the corridor stays closed. The rest has a window with a bar counter, up to a pier in front of the fridge.
 */
const WALL = { x: [1.475, 5.245] as Span, y: [12.525, 12.645] as Span, z: [0.13, 3.16] as Span };
const OPENING = { x: [1.475 + (5.245 - 1.475) / 3, 4.5] as Span, head: FLOOR + 2.15 };
/** The counter stands out towards the dining room. Heights are above the floor. */
const COUNTER = { y: [12.235, 12.7] as Span, z: [1.01, 1.05] as Span };
const LINING = 0.02;

/** `lintel` goes with the ceiling, so that the plan shows the opening. */
export function barWindow(): { wall: Patch; lintel: Patch; furniture: Patch } {
  const wall: Patch = { vertices: [], faces: [] };
  const lintel: Patch = { vertices: [], faces: [] };
  const furniture: Patch = { vertices: [], faces: [] };
  const [x, X] = OPENING.x;
  box(wall, [WALL.x[0], x], WALL.y, WALL.z, PAINT);
  box(wall, [X, WALL.x[1]], WALL.y, WALL.z, PAINT);
  box(wall, [x, X], WALL.y, [WALL.z[0], FLOOR + COUNTER.z[0]], PAINT);
  box(lintel, [x, X], WALL.y, [OPENING.head, WALL.z[1]], PAINT);
  // Oak lining, a little proud of the wall.
  const lining: Span = [WALL.y[0] - 0.01, WALL.y[1] + 0.01];
  for (const side of [[x, x + LINING], [X - LINING, X]] as Span[]) box(wall, side, lining, [FLOOR + COUNTER.z[1], OPENING.head], OAK);
  box(lintel, [x, X], lining, [OPENING.head - LINING, OPENING.head], OAK);

  const { place, oval } = tools(furniture, FLOOR);
  const { bar, turned, leaf } = kit(furniture);
  place([x, X], [WALL.y[0], COUNTER.y[1]], COUNTER.z, OAK);
  place([x - 0.05, X + 0.05], [COUNTER.y[0], WALL.y[0]], COUNTER.z, OAK);
  // Brackets below it.
  for (const u of [x + 0.02, (x + X) / 2 - 0.34, (x + X) / 2 + 0.3, X - 0.06]) {
    place([u, u + 0.04], [COUNTER.y[0] + 0.05, WALL.y[0]], [COUNTER.z[0] - 0.04, COUNTER.z[0]], OAK_DARK);
    place([u, u + 0.04], [WALL.y[0] - 0.03, WALL.y[0]], [COUNTER.z[0] - 0.24, COUNTER.z[0] - 0.04], OAK_DARK);
  }

  const p = (u: number, v: number, z: number): Vec3 => [u, v, FLOOR + z];
  /** Bar stool, 72 cm high, pushed halfway under the counter. */
  const stool = (u: number, v: number, pad: number) => {
    const leg = (i: number, r: number, z: number) => p(u + r * Math.cos(i * 1.571 + 0.785), v + r * Math.sin(i * 1.571 + 0.785), z);
    for (let i = 0; i < 4; i++) {
      bar(leg(i, 0.2, 0), leg(i, 0.12, 0.67), 0.028, OAK_DARK);
      bar(leg(i, 0.172, 0.24), leg(i + 1, 0.172, 0.24), 0.018, OAK_DARK);
    }
    oval([u, v], [0.17, 0.17], [0.66, 0.69], OAK);
    turned(u, v, [[0.165, 0.69], [0.168, 0.71], [0.15, 0.725], [0, 0.73]], pad, 28);
  };
  for (const [i, pad] of [SAGE, CREAM, SAGE].entries()) stool((x + X) / 2 + (i - 1) * 0.6, 12.2, pad);

  // A small plant at the closed side and two cups.
  const top = COUNTER.z[1];
  const [a, b] = [x + 0.18, 12.58];
  turned(a, b, [[0.045, top], [0.06, top + 0.09], [0.054, top + 0.09], [0, top + 0.075]], CLAY, 20);
  for (let i = 0; i < 28; i++) {
    const [angle, r] = [i * 2.4, 0.035 + 0.055 * ((i * 0.618) % 1)];
    leaf(p(a, b, top + 0.08), p(a + r * Math.cos(angle), b + r * Math.sin(angle), top + 0.13 + 0.11 * ((i * 0.382) % 1)), 0.02, GREENS[i % 3]);
  }
  for (const [u, colour] of [[3.72, CREAM], [3.84, SAGE]] as const)
    turned(u, 12.5, [[0, top], [0.034, top], [0.038, top + 0.085], [0.034, top + 0.085], [0.03, top + 0.02], [0, top + 0.02]], colour, 18);
  return { wall, lintel, furniture };
}
