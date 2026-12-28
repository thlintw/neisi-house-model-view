import { box, SUITE_WALL, UPPER_SCREENS } from './interior.ts';
import type { Patch } from './planting.ts';

type Span = readonly [number, number];

const FLOOR = 0.15;
const WHITE = 0xeeeeea;
const BASIN = 0xc9cfd0;
const METAL = 0x8d9294;
const WOOD = 0xc4a07a;
const DARK = 0x5d4a33;
const MIRROR = 0xa9bcc2;
const TOWELS = [0xf1efe9, 0xc9d3cf, 0xdccfbd];
const CLOTHES = [0x7b8c92, 0xd8d0c2, 0x59636b, 0xa98f7a, 0xe4e1d9, 0x6f7f6c, 0x8f7f86];

/** Drawing helpers for one patch, with heights measured from the finished floor. */
export function tools(patch: Patch, ground: number) {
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
 * Fittings between the second floor front bedrooms and family rooms (up to y = 5.96). Everything stands
 * against the bedroom wall, which leaves a straight way along the other wall from the washroom to the shower.
 */
export function upperSuites(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, 3.36);
  const wall = SUITE_WALL;
  /** Round disc facing the room, for the washer door. */
  function porthole([u, height]: Span, radius: number, [from, to]: Span, colour: number) {
    const rings = 40;
    for (let i = 0; i < rings; i++) {
      const [low, high] = [i, i + 1].map((k) => height - radius + (2 * radius * k) / rings);
      const half = Math.sqrt(Math.max(0, radius ** 2 - ((low + high) / 2 - height) ** 2));
      place([u - half, u + half], [from, to], [low, high], colour);
    }
  }
  /** Folded towels side by side on a shelf. */
  function towels(from: number, to: number, z: number) {
    const count = Math.max(1, Math.round((to - from) / 0.25));
    const width = (to - from) / count;
    for (let i = 0; i < count; i++)
      for (let k = 0; k < 3; k++) place([from + i * width + 0.01, from + (i + 1) * width - 0.01], [wall + 0.03, wall + 0.27], [z + k * 0.06, z + k * 0.06 + 0.052], TOWELS[(i + k) % 3]);
  }
  // `door` is the bathroom face of the wall with the door, `out` the direction from there to the outer wall.
  for (const { door, out, end, room } of [
    { door: -2.84, out: -1, end: 2.44, room: 1.87 },
    { door: 3.05, out: 1, end: 2.23, room: 1.4 },
  ]) {
    const span = (from: number, to: number): Span => {
      const [a, b] = [door + out * from, door + out * to];
      return [Math.min(a, b), Math.max(a, b)];
    };

    // Japanese style washroom. Next to the bathroom door a 60 cm front-loading washer on its pan, with a cabinet above.
    const washer = span(-0.76, -0.14);
    const middle = (washer[0] + washer[1]) / 2;
    place(washer, [wall, wall + 0.64], [0, 0.05], WHITE);
    place([washer[0] + 0.01, washer[1] - 0.01], [wall + 0.03, wall + 0.6], [0.05, 1.05], WHITE);
    place([washer[0] + 0.03, washer[1] - 0.03], [wall + 0.6, wall + 0.605], [0.93, 1.02], BASIN);
    porthole([middle, 0.55], 0.215, [wall + 0.6, wall + 0.625], METAL);
    porthole([middle, 0.55], 0.165, [wall + 0.625, wall + 0.632], 0x3b4448);
    place(washer, [wall, wall + 0.35], [1.7, 2.25], WOOD);
    place([middle - 0.002, middle + 0.002], [wall + 0.35, wall + 0.352], [1.71, 2.24], DARK);
    place(washer, [wall, wall + 0.3], [1.36, 1.38], WOOD);
    towels(washer[0] + 0.05, washer[1] - 0.05, 1.38);

    // Vanity with a one-piece basin top, drawers and a three-door mirror cabinet with a light.
    const wide = room > 1.6;
    const vanity = span(wide ? -1.67 : -1.52, -0.77);
    const centre = (vanity[0] + vanity[1]) / 2;
    place(vanity, [wall, wall + 0.48], [0.08, 0.76], WOOD);
    place([vanity[0], vanity[1]], [wall + 0.48, wall + 0.482], [0.4, 0.404], DARK);
    place([centre - 0.002, centre + 0.002], [wall + 0.48, wall + 0.482], [0.09, 0.4], DARK);
    place(vanity, [wall, wall + 0.5], [0.76, 0.8], WHITE);
    place(vanity, [wall, wall + 0.02], [0.8, 0.95], WHITE);
    oval([centre, wall + 0.27], [0.26, 0.17], [0.8, 0.803], BASIN);
    place([centre - 0.015, centre + 0.015], [wall + 0.05, wall + 0.08], [0.8, 0.98], METAL);
    place([centre - 0.015, centre + 0.015], [wall + 0.05, wall + 0.22], [0.96, 0.98], METAL);
    place(vanity, [wall, wall + 0.14], [1.02, 1.85], WHITE);
    const third = (vanity[1] - vanity[0]) / 3;
    for (let i = 0; i < 3; i++) place([vanity[0] + i * third + 0.004, vanity[0] + (i + 1) * third - 0.004], [wall + 0.14, wall + 0.146], [1.025, 1.845], MIRROR);
    place(vanity, [wall, wall + 0.12], [1.87, 1.92], 0xfff6df);

    // Tall narrow shelf for towels and laundry baskets, where there is room for it.
    if (wide) {
      const shelf = span(-1.99, -1.68);
      for (const x of [shelf[0], shelf[1] - 0.018]) place([x, x + 0.018], [wall, wall + 0.45], [0, 2.25], WOOD);
      for (const z of [0.05, 0.55, 0.95, 1.35, 1.75, 2.232]) place(shelf, [wall, wall + 0.45], [z, z + 0.018], WOOD);
      place([shelf[0] + 0.03, shelf[1] - 0.03], [wall + 0.05, wall + 0.42], [0.068, 0.42], 0xcdb58f);
      for (const z of [0.568, 0.968, 1.368]) towels(shelf[0] + 0.03, shelf[1] - 0.03, z);
    }
    // Bath mat in front of the bathroom door.
    place(span(-0.74, -0.18), [wall + 0.72, wall + 1.12], [0, 0.012], 0xb9c4bf);

    // Dry side of the bathroom: the toilet.
    const screen = Math.abs((out > 0 ? UPPER_SCREENS[1] : UPPER_SCREENS[0] + 0.03) - door);
    const toilet = door + (out * screen) / 2;
    place([toilet - 0.19, toilet + 0.19], [wall, wall + 0.17], [0.38, 0.8], WHITE);
    place([toilet - 0.11, toilet + 0.11], [wall, wall + 0.36], [0, 0.38], WHITE);
    oval([toilet, wall + 0.38], [0.185, 0.235], [0.2, 0.41], WHITE);
    oval([toilet, wall + 0.38], [0.175, 0.225], [0.41, 0.435], WHITE);

    // Wet side: kerb, frame of the glass screen with its door, rain shower on the outer wall, drain.
    place(span(screen - 0.02, screen + 0.05), [wall, 5.96], [0, 0.05], WHITE);
    place(span(screen, screen + 0.03), [wall, 5.96], [2.03, 2.06], METAL);
    for (const y of [wall, 5.27, 5.93]) place(span(screen, screen + 0.03), [y, y + 0.03], [0.05, 2.03], METAL);
    place(span(screen - 0.04, screen - 0.02), [5.36, 5.38], [0.9, 1.2], METAL);
    place(span(end - 0.03, end - 0.015), [5.23, 5.245], [1, 2.15], METAL);
    place(span(end - 0.38, end - 0.015), [5.23, 5.245], [2.135, 2.15], METAL);
    oval([door + out * (end - 0.38), 5.238], [0.11, 0.11], [2.115, 2.135], METAL);
    place(span(end - 0.05, end), [5.12, 5.36], [0.98, 1.03], METAL);
    place(span(end - 0.2, end - 0.1), [5.8, 5.9], [0, 0.008], METAL);
  }
  return patch;
}
