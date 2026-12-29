import type { Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import { tools } from './suite.ts';

const CHARCOAL = 0x33373a;
const GLOW = 0xfff3d2;

/** Lamps outside the house: where their light comes from, and how strong it is. */
export interface OutdoorLamp {
  at: Vec3;
  strength: number;
}

/** The round ceiling lamps of V16 in front of the house: two under the balcony and two above it. */
export const CEILING_LAMPS = { spots: [[-2.7, 0.34], [2.6, 0.34]] as [number, number][], radius: 0.16, levels: [3.09, 6.56], thick: 0.06, colour: GLOW };
/** Wall lamps at x, on a wall whose face is at y. */
const YARD_WALL: [number, number][] = [[-5.22, 0.81], [-0.07, 0.9], [5.19, 0.9]];
const YARD_LEVEL = 2.05;
/** Posts in the gravel, and spots that shine up into the plants. */
const POSTS: [number, number][] = [[2.05, -0.95], [2.05, -2.95], [3.55, -2.95]];
const SPOTS: [number, number][] = [[-4.25, -2], [3.95, -1.75]];
const GROUND = 0.13;

export const OUTDOOR_LAMPS: OutdoorLamp[] = [
  ...YARD_WALL.map(([x, y]): OutdoorLamp => ({ at: [x, y - 0.2, YARD_LEVEL], strength: 1.5 })),
  ...CEILING_LAMPS.levels.flatMap((z) => CEILING_LAMPS.spots.map(([x, y]): OutdoorLamp => ({ at: [x, y, z - 0.04], strength: 6 }))),
  ...POSTS.map(([x, y]): OutdoorLamp => ({ at: [x, y, GROUND + 0.55], strength: 0.9 })),
  ...SPOTS.map(([x, y]): OutdoorLamp => ({ at: [x, y, GROUND + 0.12], strength: 2.2 })),
];

/** Lamps in the front yard, by the part of the model they belong to. */
export function outdoorLamps(): { yard: Patch; garden: Patch } {
  const yard: Patch = { vertices: [], faces: [] };
  const garden: Patch = { vertices: [], faces: [] };

  // Slim cylinders on brackets that shine up and down the wall.
  const wall = tools(yard, YARD_LEVEL);
  for (const [x, y] of YARD_WALL) {
    wall.place([x - 0.035, x + 0.035], [y - 0.05, y], [-0.05, 0.05], CHARCOAL);
    wall.oval([x, y - 0.09], [0.045, 0.045], [-0.12, 0.12], CHARCOAL);
    for (const z of [-0.128, 0.12]) wall.oval([x, y - 0.09], [0.038, 0.038], [z, z + 0.008], GLOW);
  }

  const { oval } = tools(garden, GROUND);
  for (const spot of POSTS) {
    oval(spot, [0.045, 0.045], [0, 0.42], CHARCOAL);
    oval(spot, [0.04, 0.04], [0.42, 0.5], GLOW);
    oval(spot, [0.06, 0.06], [0.5, 0.525], CHARCOAL);
  }
  for (const spot of SPOTS) {
    oval(spot, [0.07, 0.07], [0, 0.03], CHARCOAL);
    oval(spot, [0.055, 0.055], [0.03, 0.034], GLOW);
  }
  return { yard, garden };
}
