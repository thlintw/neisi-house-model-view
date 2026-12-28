import { box } from './interior.ts';
import type { Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import { shapes, type Span } from './shapes.ts';

/** The full width of the house. */
const WIDTH: Span = [-5.43, 5.43];
/** From half way across the courtyard, which is 3.95 m deep, to the edge of the balcony. */
const DEPTH: Span = [-1.97, 0.11];
/** Top of the panels at the house, and how much they drop per metre towards the street. */
const TOP = 3.035;
const FALL = 0.052;
const PANELS = 13;
/** Between the two houses; carries the middle support. */
const MIDDLE = 0.34;

const PANEL = 0xf3f3f3;
const FRAME = 0xf3efe2;
const GUTTER = 0x9c9990;
const PLATE = 0x7c7b73;
const JOINT = 0x474a47;
const TIE = 0x5c615c;

/** Sunshade over the front half of the courtyard, hung from the balcony. */
export function canopy(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { face, rod } = shapes(patch);
  const top = (y: number) => TOP - FALL * (DEPTH[1] - y);

  /** Block that follows the slope, between two depths below the top of the panels. */
  function sloped([x, X]: Span, [y, Y]: Span, [upper, lower]: Span, colour: number) {
    const at = (u: number, v: number, d: number): Vec3 => [u, v, top(v) - d];
    face([at(x, y, upper), at(X, y, upper), at(X, Y, upper), at(x, Y, upper)], colour);
    face([at(x, y, lower), at(x, Y, lower), at(X, Y, lower), at(X, y, lower)], colour, 0.8);
    face([at(x, y, lower), at(X, y, lower), at(X, y, upper), at(x, y, upper)], colour, 0.94);
    face([at(x, Y, lower), at(x, Y, upper), at(X, Y, upper), at(X, Y, lower)], colour, 0.88);
    face([at(x, y, lower), at(x, y, upper), at(x, Y, upper), at(x, Y, lower)], colour, 0.9);
    face([at(X, y, lower), at(X, Y, lower), at(X, Y, upper), at(X, y, upper)], colour, 0.92);
  }

  const [x, X] = WIDTH;
  const [front, back] = DEPTH;
  const beam = 0.16;
  const pitch = (X - x) / PANELS;
  const inside: Span = [front + beam, back - 0.12];

  // Frame: a beam along the street with a gutter strip, one along the house, and one at each support.
  sloped([x, X], [front, front + beam], [-0.012, 0.19], FRAME);
  sloped([x + 0.01, X - 0.01], [front + 0.01, front + beam - 0.02], [0.19, 0.206], GUTTER);
  sloped([x, X], [back - 0.12, back], [0.028, 0.18], FRAME);
  for (const u of [x, MIDDLE - beam / 2, X - beam]) sloped([u, u + beam], inside, [0.028, 0.2], FRAME);
  for (let i = 1; i < PANELS; i++) {
    const u = x + pitch * i;
    // The middle support already carries the joint next to it.
    if (Math.abs(u - MIDDLE) > 0.2) sloped([u - 0.03, u + 0.03], inside, [0.028, 0.13], FRAME);
  }
  // Panels, with a narrow joint between them.
  for (let i = 0; i < PANELS; i++) sloped([x + pitch * i + (i ? 0.004 : 0), x + pitch * (i + 1) - (i < PANELS - 1 ? 0.004 : 0)], [front + beam, back], [0, 0.028], PANEL);

  // Ties up to the balcony wall.
  for (const u of [x + beam / 2, MIDDLE, X - beam / 2]) {
    const foot: Vec3 = [u, front + 0.27, top(front + 0.27) + 0.06];
    const head: Vec3 = [u, -0.35, 4.18];
    box(patch, [u - 0.08, u + 0.08], [-0.31, -0.25], [4.04, 4.32], PLATE);
    sloped([u - 0.07, u + 0.07], [foot[1] - 0.11, foot[1] + 0.11], [-0.02, 0], PLATE);
    for (const side of [-1, 1]) {
      box(patch, [u + side * 0.045 - 0.008, u + side * 0.045 + 0.008], [head[1] - 0.05, -0.31], [head[2] - 0.055, head[2] + 0.055], PLATE);
      box(patch, [u + side * 0.045 - 0.008, u + side * 0.045 + 0.008], [foot[1] - 0.05, foot[1] + 0.05], [foot[2] - 0.055, foot[2] + 0.045], PLATE);
    }
    for (const [, y, z] of [foot, head]) rod([u - 0.06, y, z], [u + 0.06, y, z], 0.018, JOINT, 12);
    rod(foot, head, 0.02, TIE, 12);
  }
  return patch;
}
