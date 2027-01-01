import type { Patch } from './planting.ts';
import { tools } from './suite.ts';
import { surveyed } from './survey.ts';

/** Garage opening between the guide rails, and the depth of the curtain in them. */
const X = [-4.9, -0.64] as const;
const Y = [0.972, 1.028] as const;
const GROUND = 0.13;
/** Where the curtain goes into its box above the opening. */
export const SHUTTER_TOP = 2.7;
/** How far it rises. The bottom rail stays in sight below the box. */
export const SHUTTER_RISE = 2.49;
/** A person comes no closer to the closed shutter than this. */
const REACH = 0.24;

const SLAT = 0xc9c6bd;
const GROOVE = 0x8f8d86;
const RAIL = 0x6d6e6b;

/** Roller shutter of the garage, drawn closed. The renderers raise it. */
export function shutter(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place } = tools(patch, GROUND);
  const middle = (Y[0] + Y[1]) / 2;
  const height = SHUTTER_TOP - GROUND + 0.04;
  place(X, [middle - 0.016, middle + 0.016], [0.08, height], GROOVE);
  const pitch = 0.077;
  for (let z = 0.085; z < height; z += pitch) place(X, [Y[0] + 0.004, Y[1] - 0.004], [z, Math.min(height, z + pitch - 0.012)], SLAT);
  place(X, Y, [0, 0.08], RAIL);
  // Handles outside and inside.
  for (const y of [[Y[0] - 0.02, Y[0]], [Y[1], Y[1] + 0.02]] as const) place([-2.87, -2.67], y, [0.03, 0.05], 0x2f3133);
  return patch;
}

const [LEFT, RIGHT] = X.map((x) => surveyed([x, (Y[0] + Y[1]) / 2, GROUND]));

/** Whether a step from depth `from` to depth `to` runs into the closed shutter. Steps away from it are always free. */
export const blockedByShutter = (x: number, from: number, to: number, z: number) => {
  const middle = LEFT[1];
  return z < 1 && x > LEFT[0] - 0.2 && x < RIGHT[0] + 0.2 && Math.abs(to - middle) < REACH && Math.abs(to - middle) < Math.abs(from - middle);
};
