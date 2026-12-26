import { box, UPPER_SCREENS } from './interior.ts';
import type { Patch } from './planting.ts';

type Span = readonly [number, number];

const FLOOR = 0.15;
const WHITE = 0xeeeeea;
const BASIN = 0xc9cfd0;
const METAL = 0x8d9294;
const WOOD = 0xc4a07a;
const DARK = 0x5d4a33;
const MIRROR = 0xa9bcc2;
const CLOTHES = [0x7b8c92, 0xd8d0c2, 0x59636b, 0xa98f7a, 0xe4e1d9, 0x6f7f6c, 0x8f7f86];

/** Drawing helpers for one patch, with heights measured from the finished floor. */
function tools(patch: Patch, ground: number) {
  const place = (x: Span, y: Span, [low, high]: Span, colour: number) => box(patch, x, y, [ground + low, ground + high], colour);

  /** Upright oval cylinder. */
  function oval([u, v]: Span, [a, b]: Span, [low, high]: Span, colour: number) {
    const sides = 24;
    const base = patch.vertices.length;
    const tint = (shade: number) => {
      const [red, green, blue] = [16, 8, 0].map((bits) => Math.round(((colour >> bits) & 255) * shade));
      return (0xff000000 | (blue << 16) | (green << 8) | red) >>> 0;
    };
    for (let i = 0; i < sides; i++) {
      const angle = (i / sides) * 2 * Math.PI;
      for (const z of [low, high]) patch.vertices.push(u + a * Math.cos(angle), v + b * Math.sin(angle), ground + z);
    }
    const at = (i: number, top: 0 | 1) => base + 3 * (2 * (i % sides) + top);
    for (let i = 0; i < sides; i++) {
      patch.faces.push(at(i, 0), at(i + 1, 0), at(i + 1, 1), tint(0.9), at(i, 0), at(i + 1, 1), at(i, 1), tint(0.9));
      if (i > 1) patch.faces.push(at(0, 1), at(i - 1, 1), at(i, 1), tint(1));
    }
  }
  return { place, oval };
}

/** Fittings of the left bedroom's walk-in closet (y 8.62-10.55) and bathroom (y 10.67-12.63), x -1.6 to 0.265. */
export function suite(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, FLOOR);

  // Closet: 60 cm deep wardrobe with three doors on the garage wall.
  place([-1.59, -0.145], [8.62, 9.2], [0, 2.3], WOOD);
  for (let i = 0; i < 3; i++) {
    const from = -1.59 + i * 0.4817;
    place([from + 0.002, from + 0.4797], [9.202, 9.22], [0.06, 2.297], WOOD);
    if (i) place([from - 0.002, from + 0.002], [9.2, 9.212], [0.06, 2.297], DARK);
    place([from + 0.43, from + 0.442], [9.22, 9.245], [0.95, 1.25], METAL);
  }
  // Closet: 40 cm deep open unit on the wall between the houses, hanging space and shelves.
  const open: Span = [-0.135, 0.265];
  const bays = [8.62, 9.56, 10.5];
  place([0.253, 0.265], [8.62, 10.5], [0, 2.3], WOOD);
  for (const y of bays) place(open, [Math.max(8.62, y - 0.01), Math.min(10.5, y + 0.01)], [0, 2.3], WOOD);
  for (const z of [0.06, 2.282]) place(open, [8.62, 10.5], [z, z + 0.018], WOOD);
  for (const z of [0.5, 0.9, 1.3, 1.7]) place(open, [9.57, 10.49], [z, z + 0.018], WOOD);
  place([0.055, 0.08], [8.63, 9.55], [1.95, 1.975], METAL);
  for (let i = 0; i < 9; i++) {
    const y = 9.28 + ((i * 0.028) % 0.25);
    place([-0.1, 0.235], [y, y + 0.02], [i % 2 ? 0.95 : 0.8, 1.94], CLOTHES[i % CLOTHES.length]);
  }
  for (const [i, z] of [0.078, 0.518, 0.918, 1.318].entries())
    for (const j of [0, 1]) place([-0.09, 0.22], [9.64 + j * 0.43, 9.98 + j * 0.43], [z, z + 0.12 + 0.05 * ((i + j) % 3)], CLOTHES[(i * 2 + j) % CLOTHES.length]);

  // Bathroom, dry side: 80 x 42 cm vanity with mirror on the bedroom side, toilet opposite.
  place([-1.6, -1.18], [10.8, 11.6], [0.35, 0.8], WOOD);
  place([-1.6, -1.17], [10.79, 11.61], [0.8, 0.83], WHITE);
  oval([-1.36, 11.2], [0.15, 0.24], [0.83, 0.86], WHITE);
  oval([-1.36, 11.2], [0.13, 0.22], [0.86, 0.862], BASIN);
  place([-1.575, -1.55], [11.188, 11.212], [0.83, 1.02], METAL);
  place([-1.575, -1.43], [11.188, 11.212], [1, 1.02], METAL);
  place([-1.6, -1.58], [10.85, 11.55], [1.1, 1.95], MIRROR);
  place([0.095, 0.265], [11.01, 11.39], [0.38, 0.8], WHITE);
  place([-0.1, 0.265], [11.09, 11.31], [0, 0.38], WHITE);
  oval([-0.13, 11.2], [0.255, 0.185], [0.2, 0.41], WHITE);
  oval([-0.13, 11.2], [0.245, 0.175], [0.41, 0.435], WHITE);

  // Bathroom, wet side: rain shower, hand shower and mixer on the wall between the houses, and a drain.
  place([0.235, 0.25], [12.17, 12.185], [1, 2.15], METAL);
  place([-0.12, 0.25], [12.17, 12.185], [2.135, 2.15], METAL);
  oval([-0.12, 12.178], [0.12, 0.12], [2.115, 2.135], METAL);
  place([0.215, 0.265], [12.06, 12.3], [0.98, 1.03], METAL);
  place([0.185, 0.215], [12.165, 12.19], [1.45, 1.68], METAL);
  place([-1.5, -1.4], [12.13, 12.23], [0, 0.008], METAL);
  return patch;
}

/**
 * Fittings between the second floor front bedrooms and family rooms (y 4.72-5.96). Everything stands
 * against the bedroom wall, which leaves a straight way along the other wall from the closet to the shower.
 */
export function upperSuites(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, 3.36);
  const wall = 4.72;
  // `door` is the bathroom face of the wall with the door, `out` the direction from there to the outer wall.
  for (const { door, out, end, closet } of [
    { door: -2.84, out: -1, end: 2.44, closet: 1.87 },
    { door: 3.05, out: 1, end: 2.23, closet: 1.4 },
  ]) {
    const span = (from: number, to: number): Span => {
      const [a, b] = [door + out * from, door + out * to];
      return [Math.min(a, b), Math.max(a, b)];
    };

    // Closet: 55 cm deep open unit, one bay for hanging and one with shelves.
    const near = -0.13;
    const far = -0.12 - closet;
    const middle = (near + far) / 2;
    place(span(far, near), [wall, wall + 0.012], [0, 2.3], WOOD);
    for (const u of [near, middle, far]) place(span(u - 0.01, u + 0.01), [wall, 5.27], [0, 2.3], WOOD);
    for (const z of [0.06, 2.282]) place(span(far, near), [wall, 5.27], [z, z + 0.018], WOOD);
    for (const z of [0.5, 0.9, 1.3, 1.7]) place(span(far, middle), [wall, 5.25], [z, z + 0.018], WOOD);
    place(span(middle, near), [4.98, 5.005], [1.95, 1.975], METAL);
    const count = Math.floor((near - middle - 0.12) / 0.06);
    for (let i = 0; i < count; i++) {
      const u = middle + 0.06 + i * 0.06;
      place(span(u, u + 0.025), [4.78, 5.22], [i % 3 ? 0.95 : 0.7, 1.94], CLOTHES[i % CLOTHES.length]);
    }
    for (const [i, z] of [0.078, 0.518, 0.918, 1.318].entries())
      place(span(far + 0.08, middle - 0.12 - 0.08 * (i % 2)), [4.8, 5.18], [z, z + 0.14 + 0.05 * (i % 3)], CLOTHES[(i * 2 + 1) % CLOTHES.length]);

    // Dry side: 60 x 42 cm vanity with mirror, then the toilet.
    place(span(0.04, 0.64), [wall, 5.13], [0.35, 0.8], WOOD);
    place(span(0.03, 0.65), [wall, 5.14], [0.8, 0.83], WHITE);
    const basin: Span = [door + out * 0.34, 4.95];
    oval(basin, [0.22, 0.14], [0.83, 0.86], WHITE);
    oval(basin, [0.2, 0.12], [0.86, 0.862], BASIN);
    place([basin[0] - 0.012, basin[0] + 0.012], [4.745, 4.77], [0.83, 1.02], METAL);
    place([basin[0] - 0.012, basin[0] + 0.012], [4.745, 4.89], [1, 1.02], METAL);
    place(span(0.06, 0.62), [wall, wall + 0.02], [1.1, 1.95], MIRROR);
    const screen = Math.abs((out > 0 ? UPPER_SCREENS[1] : UPPER_SCREENS[0] + 0.03) - door);
    const toilet = door + (out * (0.64 + screen)) / 2;
    place([toilet - 0.19, toilet + 0.19], [wall, wall + 0.17], [0.38, 0.8], WHITE);
    place([toilet - 0.11, toilet + 0.11], [wall, 5.08], [0, 0.38], WHITE);
    oval([toilet, 5.1], [0.185, 0.235], [0.2, 0.41], WHITE);
    oval([toilet, 5.1], [0.175, 0.225], [0.41, 0.435], WHITE);

    // Wet side: kerb, frame of the glass screen with its door, rain shower on the outer wall, drain.
    place(span(screen - 0.02, screen + 0.05), [wall, 5.96], [0, 0.05], WHITE);
    place(span(screen, screen + 0.03), [wall, 5.96], [2.03, 2.06], METAL);
    for (const y of [wall, 5.27, 5.93]) place(span(screen, screen + 0.03), [y, y + 0.03], [0.05, 2.03], METAL);
    place(span(screen - 0.04, screen - 0.02), [5.36, 5.38], [0.9, 1.2], METAL);
    place(span(end - 0.03, end - 0.015), [5.33, 5.345], [1, 2.15], METAL);
    place(span(end - 0.38, end - 0.015), [5.33, 5.345], [2.135, 2.15], METAL);
    oval([door + out * (end - 0.38), 5.338], [0.11, 0.11], [2.115, 2.135], METAL);
    place(span(end - 0.05, end), [5.22, 5.46], [0.98, 1.03], METAL);
    place(span(end - 0.2, end - 0.1), [5.8, 5.9], [0, 0.008], METAL);
  }
  return patch;
}
