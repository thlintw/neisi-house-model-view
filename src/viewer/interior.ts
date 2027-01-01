import type { Patch } from './planting.ts';
import { surveyed } from './survey.ts';

/**
 * Back faces of the building, in metres. The side walls are measured from the outside of the 2F
 * balcony (y = -0.25): 13 m on the left, 16.5 m on the right, and the left kitchen runs 5.3 m past
 * the left wall.
 */
export const BACK = { left: 12.75, right: 16.25, kitchen: 18.05 };
/** Outer face of the left kitchen, and both faces of the wall between the two houses. */
export const KITCHEN_X = -3.38;
export const PARTY_WALL = [0.265, 0.415] as const;

const WALL = 0.12;
const OUTER = 0.15;
const DOOR_HEIGHT = 2.1;
const FIRST = { floor: 0.13, ceiling: 3.16 };
const SECOND = { floor: 3.34, ceiling: 6.63 };
const RISER = (SECOND.floor - FIRST.floor) / 18;

/** Thickness of the stairs below each tread. */
const TREAD_DEPTH = 0.2;

/** Shades of the timber ceiling below the balcony in V16. */
const SOFFIT = [0xb57549, 0xa97a4b, 0xbd8154, 0xa47048];
const PAINT = 0xe2dfd8;
const FACADE = 0xc6bfb2;
const SLAB = 0xcdc9be;
const OAK = 0xe2c19a;
const JOINT = 0xb08d66;
/** Floor boards run front to back, 12 x 120 cm with 2 mm joints. */
const BOARD = { width: 0.12, length: 1.2, joint: 0.002 };
const TILE = 0xc3cfd0;
const KITCHEN = 0xd3cbbb;
const TREAD = 0x9e6c46;
const NOSING = 0xd9b48c;
const DOOR = 0xa9794f;
const SCREEN = 0x8d9294;
const RAIL = 0x5c5a55;
const FRAME = 0xe1e1e1;
const DOOR_WHITE = 0xd6d6d3;
const GLASS = 0x5f757c;
const PATTERNED_GLASS = 0xc3d3cf;

type Span = readonly [number, number];
type Storey = typeof FIRST;

/** Adds an axis-aligned box, with slightly different shades per side for the Canvas renderer. */
export function box(patch: Patch, [x, X]: Span, [y, Y]: Span, [z, Z]: Span, rgb: number, shaded = true) {
  const base = patch.vertices.length;
  for (const w of [z, Z]) for (const v of [y, Y]) for (const u of [x, X]) patch.vertices.push(u, v, w);
  const sides = [[0, 2, 3, 1, 0.8], [4, 5, 7, 6, 1], [0, 1, 5, 4, 0.94], [2, 6, 7, 3, 0.88], [0, 4, 6, 2, 0.9], [1, 3, 7, 5, 0.92]];
  for (const [a, b, c, d, shade] of sides) {
    const [red, green, blue] = [16, 8, 0].map((bits) => Math.round(((rgb >> bits) & 255) * (shaded ? shade : 1)));
    const colour = (0xff000000 | (blue << 16) | (green << 8) | red) >>> 0;
    for (const triangle of [[a, b, c], [a, c, d]]) patch.faces.push(...triangle.map((n) => base + 3 * n), colour);
  }
}

/** Flat rectangle facing up. */
function sheet(patch: Patch, [x, X]: Span, [y, Y]: Span, z: number, rgb: number, tone = 1) {
  if (X - x < 1e-6 || Y - y < 1e-6) return;
  const base = patch.vertices.length;
  patch.vertices.push(x, y, z, X, y, z, X, Y, z, x, Y, z);
  const [red, green, blue] = [16, 8, 0].map((bits) => Math.min(255, Math.round(((rgb >> bits) & 255) * tone)));
  const colour = (0xff000000 | (blue << 16) | (green << 8) | red) >>> 0;
  patch.faces.push(base, base + 3, base + 6, colour, base, base + 6, base + 9, colour);
}

/**
 * Wall above a round-headed opening in a wall running front to back: half an ellipse from height `spring` to
 * `crown`, solid up to `top`. The top has its own colour, to mark the opening in the plan view.
 */
function archHead(patch: Patch, [x, X]: Span, [y, Y]: Span, [spring, crown]: Span, top: number, wall: number, cap: number) {
  const segments = 64;
  const radius = (Y - y) / 2;
  const face = (corners: number[][], shade: number, rgb = wall) => {
    const base = patch.vertices.length;
    patch.vertices.push(...corners.flat());
    const [red, green, blue] = [16, 8, 0].map((bits) => Math.round(((rgb >> bits) & 255) * shade));
    const colour = (0xff000000 | (blue << 16) | (green << 8) | red) >>> 0;
    patch.faces.push(base, base + 3, base + 6, colour, base, base + 6, base + 9, colour);
  };
  const point = (i: number) => {
    const angle = (Math.PI * i) / segments;
    return [y + radius - radius * Math.cos(angle), spring + (crown - spring) * Math.sin(angle)];
  };
  for (let i = 0; i < segments; i++) {
    const [[a, low], [b, high]] = [point(i), point(i + 1)];
    face([[x, a, top], [x, b, top], [x, b, high], [x, a, low]], 0.9);
    face([[X, a, low], [X, b, high], [X, b, top], [X, a, top]], 0.92);
    face([[x, a, low], [x, b, high], [X, b, high], [X, a, low]], 0.86);
    face([[x, a, top], [X, a, top], [X, b, top], [x, b, top]], 1, cap);
  }
}

/** Wooden floor. The boards follow one grid for the whole house, so that they line up through doorways. */
function boards(patch: Patch, x: Span, y: Span, bottom: number, top: number) {
  box(patch, x, y, [bottom, top - 0.003], JOINT);
  const { width, length, joint } = BOARD;
  const within = (from: number, to: number, [low, high]: Span): Span => [Math.max(from, low), Math.min(to, high)];
  const hash = (a: number, b: number) => {
    const value = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return value - Math.floor(value);
  };
  for (let column = Math.floor(x[0] / width); column * width < x[1]; column++) {
    const across = within(column * width, (column + 1) * width - joint, x);
    const shift = (((column % 3) + 3) % 3) * (length / 3) + 0.12 * hash(column, 7);
    for (let row = Math.floor((y[0] - shift) / length); row * length + shift < y[1]; row++) {
      const from = row * length + shift;
      sheet(patch, across, within(from, from + length - joint, y), top, OAK, 0.94 + 0.1 * hash(column, row));
    }
  }
}

/** A floor area where it really is. Its boards are laid there, because stretching them would bend them. */
function measured([x, X]: Span, [y, Y]: Span, z: number): [Span, Span] {
  const [u, v] = [(x + X) / 2, (y + Y) / 2];
  return [[surveyed([x, v, z])[0], surveyed([X, v, z])[0]], [surveyed([u, y, z])[1], surveyed([u, Y, z])[1]]];
}

interface Opening {
  /** Position along the wall, and height. */
  at: Span;
  z: Span;
  lights: number;
  transom?: number;
  frame: number;
}

/** Second floor front windows: the balcony windows, and the small panes that close the old air conditioner openings. */
const FRONT_WINDOWS: Opening[] = [
  { at: [-4.95, -4.21], z: [5.01, 5.47], lights: 1, frame: 0.05 },
  { at: [-3.88, -1.22], z: [3.48, 5.95], lights: 4, transom: 5.385, frame: 0.08 },
  { at: [1.04, 3.7], z: [3.48, 5.95], lights: 4, transom: 5.385, frame: 0.08 },
  { at: [4.21, 4.95], z: [5.01, 5.47], lights: 1, frame: 0.05 },
];

/** Second floor back windows. The right one is known from a photo, the left one is a guess. */
const REAR_WINDOW = { z: [4.3, 5.9] as Span, lights: 4, transom: 5.4, frame: 0.05 };
const REAR_LEFT_WINDOW: Opening = { ...REAR_WINDOW, lights: 3, at: [-2.35, -0.55] };
const REAR_RIGHT_WINDOW: Opening = { ...REAR_WINDOW, at: [1.95, 4.25] };

/** Small high window in the outer wall of the reading room, among the books. Its place is a guess, as the plan does not show it. */
export const READING_WINDOW: Opening = { at: [9.62, 10.94], z: [5.36, 5.93], lights: 2, frame: 0.045 };

/** Openings that let daylight in, for the renderer: rectangle, the way the light goes, and the room it reaches. */
export interface Daylight {
  at: Span;
  z: Span;
  /** Coordinate of the wall, in y when `inwards` is along y. */
  wall: number;
  inwards: readonly [number, number];
  room: { x: Span; y: Span };
  lights: number;
  /** Whether the sun stands on this side. */
  sunny: boolean;
}

/**
 * Kitchen windows on the first floor right, estimated from a photo by counting its wall tiles
 * (taken as 20 cm wide): two next to each other in the back wall and one in the right wall.
 */
const KITCHEN_WINDOW = { z: [1.2, 2.55] as Span, lights: 2, transom: 2.17, frame: 0.05 };
const KITCHEN_BACK_WINDOWS: Opening[] = [
  { ...KITCHEN_WINDOW, at: [1.78, 2.98] },
  { ...KITCHEN_WINDOW, at: [2.98, 4.15] },
];

/**
 * Windows in the side walls, in measured coordinates: `at` is the distance from the front. Estimated from photos of every
 * room by comparing them with the lengths of the walls. Small panes close the openings of old air conditioners.
 */
const SIDE_WINDOW = { lights: 2, frame: 0.05 };
const SIDE = {
  /** First floor left: garage, then the parents' bedroom. */
  left: [
    { ...SIDE_WINDOW, at: [3.7, 4.9], z: [1.03, 2.53], transom: 2.11 },
    { ...SIDE_WINDOW, at: [10, 10.6], z: [1.98, 2.6], lights: 1 },
    { ...SIDE_WINDOW, at: [10.85, 12.05], z: [1, 2.6], transom: 2.15 },
  ] as Opening[],
  /** First floor right: living room, bathroom below the stairs, dining room with two, and kitchen. */
  right: [
    { ...SIDE_WINDOW, at: [3.7, 4.9], z: [1.03, 2.53], transom: 2.11 },
    { ...SIDE_WINDOW, at: [8, 8.75], z: [1.68, 2.2] },
    { ...SIDE_WINDOW, at: [10, 10.8], z: [1.98, 2.6], lights: 1 },
    { ...SIDE_WINDOW, at: [11, 12.15], z: [1.2, 2.6], transom: 2.15 },
    { ...KITCHEN_WINDOW, at: [13.27, 14.61] },
  ] as Opening[],
  /** Second floor right: main bedroom, landing of the stairs, family room with two, and rear bedroom. */
  upperRight: [
    { ...SIDE_WINDOW, at: [2.9, 4.1], z: REAR_WINDOW.z, transom: REAR_WINDOW.transom },
    { ...SIDE_WINDOW, at: [7.25, 8.35], z: [3.85, 4.7] },
    { ...SIDE_WINDOW, at: [9.45, 10.1], z: [5.28, 5.9], lights: 1 },
    { ...SIDE_WINDOW, at: [10.4, 11.75], z: REAR_WINDOW.z, transom: REAR_WINDOW.transom },
    { ...SIDE_WINDOW, at: [13.4, 14.75], z: REAR_WINDOW.z, transom: REAR_WINDOW.transom },
  ] as Opening[],
  /** Left rear rooms, in the piece of wall behind the shorter right house. */
  step: [{ ...KITCHEN_WINDOW, at: [16.88, 17.34] }] as Opening[],
  upperStep: [{ ...SIDE_WINDOW, at: [16.4, 17], z: REAR_WINDOW.z, transom: REAR_WINDOW.transom }] as Opening[],
};
/** Where the side walls are: inner and outer faces, and their ends. */
const SIDES = { left: [-4.635, -4.785], right: [5.245, 5.395], garage: 2.53, living: 1.13, upper: 1.01, leftBack: 12.68, rightBack: 16.11, rightInner: 15.96, rearBack: 17.54 };

/**
 * A wall with real openings, white frames and glass. `face` is the side the frames stand out from,
 * and `inwards` points from there into the wall.
 */
function windowWall(wall: Patch, glass: Patch, alongX: boolean, along: Span, across: Span, height: Span, openings: Opening[], face: number, inwards: 1 | -1, stand: number, glassColour: number, paint = FACADE) {
  const place = (patch: Patch, u: Span, v: Span, z: Span, colour: number) => box(patch, alongX ? u : v, alongX ? v : u, z, colour, false);
  /** Depth range measured from the face into the wall. */
  const depth = (from: number, to: number): Span => (inwards > 0 ? [face + from, face + to] : [face - to, face - from]);
  let from = along[0];
  for (const { at, z, lights, transom, frame } of openings) {
    if (at[0] > from) place(wall, [from, at[0]], across, height, paint);
    place(wall, at, across, [height[0], z[0]], paint);
    place(wall, at, across, [z[1], height[1]], paint);
    from = at[1];

    const bar = (u: Span, w: Span, v = depth(-stand, 0.08)) => place(wall, u, v, w, FRAME);
    bar([at[0], at[0] + frame], z);
    bar([at[1] - frame, at[1]], z);
    const inner: Span = [at[0] + frame, at[1] - frame];
    bar(inner, [z[0], z[0] + frame]);
    bar(inner, [z[1] - frame, z[1]]);
    // Slimmer inner bars, set back a little from the outer frame.
    const clear: Span = [z[0] + frame, z[1] - frame];
    for (let i = 1; i < lights; i++) {
      const middle = at[0] + ((at[1] - at[0]) * i) / lights;
      bar([middle - 0.03, middle + 0.03], clear, depth(0.02 - stand, 0.06));
    }
    if (transom) bar(inner, [transom - 0.035, transom + 0.035], depth(0.015 - stand, 0.065));
    else bar([at[0] - 0.03, at[1] + 0.03], [z[0] - 0.025, z[0]], depth(-0.13, 0));
    place(glass, inner, depth(0.005, 0.011), clear, glassColour);
  }
  if (along[1] > from) place(wall, [from, along[1]], across, height, paint);
}

/**
 * Rear face of the front bedroom wall on the second floor. The bathrooms behind it are 1.45 m wide up to
 * y = 5.96: a photo shows 7.2 wall tiles of 20 cm across the window wall.
 */
export const SUITE_WALL = 4.51;

/** Left faces of the shower screens in the second floor bathrooms. */
export const UPPER_SCREENS = [-3.82, 4];

/** Door from the walk-in closet of the parents to the dining room and kitchen, in line with the way from their bedroom. */
const CLOSET_DOOR: Span = [9.5, 10.4];
/** First floor doors in the wall between the houses. */
const PARTY_DOORS: Span[] = [[1.36, 2.26], CLOSET_DOOR, [13.96, 14.86]];

/** Wide arch between the houses on the second floor, from straight ahead at the top of the stairs towards the back. Heights are above the floor. */
const ARCH = { at: [7.28, 11.68] as Span, spring: 1.65, crown: 2.75 };

/** Opening of the door to the back yard, where the photo has the fridge. */
export const YARD_DOOR: Span = [0.47, 1.4];
/** The same door from the laundry room, at the left end of its back wall, and the window between it and the other house. */
const LAUNDRY_DOOR: Span = [-3.08, -2.15];
const LAUNDRY_WINDOW: Opening = { ...KITCHEN_WINDOW, at: [-1.1, 0.1] };

const RIGHT_ROOMS: Span = [PARTY_WALL[1], 5.28];
const LEFT_ROOMS: Span = [-5.28, PARTY_WALL[0]];
const DRAWN_DAYLIGHT: Daylight[] = [
  // Garage, living room, and the two front rooms upstairs.
  { at: [-4.9, -0.6], z: [0.15, 2.67], wall: 0.95, inwards: [0, 1], room: { x: LEFT_ROOMS, y: [0.95, 8.5] }, lights: 1, sunny: false },
  { at: [1.9, 4.85], z: [0.25, 2.6], wall: 0.95, inwards: [0, 1], room: { x: RIGHT_ROOMS, y: [0.95, 5.96] }, lights: 3, sunny: true },
  { at: FRONT_WINDOWS[1].at, z: FRONT_WINDOWS[1].z, wall: 1.12, inwards: [0, 1], room: { x: LEFT_ROOMS, y: [1.1, 4.39] }, lights: 4, sunny: true },
  { at: FRONT_WINDOWS[2].at, z: FRONT_WINDOWS[2].z, wall: 1.12, inwards: [0, 1], room: { x: RIGHT_ROOMS, y: [1.1, 4.39] }, lights: 4, sunny: true },
  // Kitchen and dining room.
  { at: [1.78, 4.15], z: KITCHEN_WINDOW.z, wall: BACK.right - 0.15, inwards: [0, -1], room: { x: RIGHT_ROOMS, y: [8.62, 16.1] }, lights: 4, sunny: false },
  // Laundry room.
  { at: LAUNDRY_WINDOW.at, z: KITCHEN_WINDOW.z, wall: BACK.kitchen - 0.15, inwards: [0, -1], room: { x: [-3.23, PARTY_WALL[0]], y: [12.75, 17.9] }, lights: 2, sunny: false },
  // Reading room.
  { at: READING_WINDOW.at, z: READING_WINDOW.z, wall: -5.28, inwards: [1, 0], room: { x: LEFT_ROOMS, y: [6.08, 12.63] }, lights: 2, sunny: false },
  // Back rooms upstairs.
  { at: REAR_LEFT_WINDOW.at, z: REAR_WINDOW.z, wall: BACK.kitchen - 0.15, inwards: [0, -1], room: { x: [-3.23, PARTY_WALL[0]], y: [12.75, 17.9] }, lights: 3, sunny: false },
  { at: REAR_RIGHT_WINDOW.at, z: REAR_WINDOW.z, wall: BACK.right - 0.15, inwards: [0, -1], room: { x: RIGHT_ROOMS, y: [12.81, 16.1] }, lights: 3, sunny: false },
];
/** Light from the windows in the side walls, without the small panes of the old air conditioners. */
const sideLight = ({ at, z, lights }: Opening, side: 'left' | 'right', x: Span, y: Span): Daylight => ({ at, z, lights, wall: SIDES[side][0], inwards: [side === 'left' ? 1 : -1, 0], room: { x, y }, sunny: false });
const RIGHT_INNER: Span = [PARTY_WALL[1], SIDES.right[0]];
/** The same where the walls really are. */
export const DAYLIGHT = [...DRAWN_DAYLIGHT.map((light): Daylight => {
  const { at, z, wall, inwards, room } = light;
  const upright = inwards[0] !== 0;
  const [from, to] = at.map((u) => surveyed(upright ? [wall, u, z[0]] : [u, wall, z[0]]));
  const [low, high] = [0, 1].map((k) => surveyed([room.x[k], room.y[k], z[0]]));
  return { ...light, at: upright ? [from[1], to[1]] : [from[0], to[0]], wall: from[upright ? 0 : 1], room: { x: [low[0], high[0]], y: [low[1], high[1]] } };
}),
  sideLight(SIDE.left[0], 'left', [SIDES.left[0], PARTY_WALL[0]], [2.4, 8.93]),
  sideLight(SIDE.left[2], 'left', [SIDES.left[0], -1.6], [9.05, 12.54]),
  sideLight(SIDE.right[0], 'right', RIGHT_INNER, [1.1, 6.69]),
  sideLight(SIDE.right[1], 'right', [3.09, SIDES.right[0]], [7.88, 8.93]),
  sideLight(SIDE.right[3], 'right', RIGHT_INNER, [9.05, 15.96]),
  sideLight(SIDE.right[4], 'right', RIGHT_INNER, [9.05, 15.96]),
  sideLight(SIDE.upperRight[0], 'right', RIGHT_INNER, [1.16, 5.07]),
  sideLight(SIDE.upperRight[1], 'right', [1.5, SIDES.right[0]], [6.81, 8.93]),
  sideLight(SIDE.upperRight[3], 'right', RIGHT_INNER, [9.05, 12.54]),
  sideLight(SIDE.upperRight[4], 'right', RIGHT_INNER, [12.66, 15.96]),
];

/** Interior geometry, grouped by the model part (and so the layer) that shows it. */
export function interior(): { main: Patch; upper: Patch; floor: Patch; floorUpper: Patch; divider: Patch; dividerUpper: Patch; roof: Patch; panes: Patch; patterned: Patch; sides: Record<'main' | 'upper' | 'panes' | 'patterned', Patch> } {
  const main: Patch = { vertices: [], faces: [] };
  const upper: Patch = { vertices: [], faces: [] };
  /** Wooden floors, already in measured coordinates. */
  const floor: Patch = { vertices: [], faces: [] };
  const floorUpper: Patch = { vertices: [], faces: [] };
  /** The wall between the houses stands apart, because its doors serve rooms of different depths. */
  const divider: Patch = { vertices: [], faces: [] };
  const dividerUpper: Patch = { vertices: [], faces: [] };
  const roof: Patch = { vertices: [], faces: [] };
  const panes: Patch = { vertices: [], faces: [] };
  const patterned: Patch = { vertices: [], faces: [] };
  /** Side walls with their windows, already in measured coordinates. */
  const part = (): Patch => ({ vertices: [], faces: [] });
  const sides = { main: part(), upper: part(), panes: part(), patterned: part() };

  /** Walls and door openings of one storey. Lintels go with the ceiling, so plan views show the openings. */
  function storey(patch: Patch, above: Patch, wooden: Patch, { floor, ceiling }: Storey) {
    const place = (target: Patch, alongX: boolean, along: Span, across: Span, height: Span, colour: number) =>
      box(target, alongX ? along : across, alongX ? across : along, height, colour);
    const wood = (x: Span, y: Span) => boards(wooden, ...measured(x, y, floor), floor, floor + 0.02);
    const wall = (alongX: boolean) => (at: number, [from, to]: Span, door?: Span) => {
      const across: Span = [at, at + WALL];
      if (!door) return place(patch, alongX, [from, to], across, [floor, ceiling], PAINT);
      if (door[0] > from) place(patch, alongX, [from, door[0]], across, [floor, ceiling], PAINT);
      if (door[1] < to) place(patch, alongX, [door[1], to], across, [floor, ceiling], PAINT);
      wood(alongX ? door : across, alongX ? across : door);
      place(above, alongX, door, across, [floor + DOOR_HEIGHT, ceiling], PAINT);
    };
    return {
      /** Wall running left to right with its front face at y. */
      across: wall(true),
      /** Wall running front to back with its left face at x. */
      along: wall(false),
      outer: (x: Span, y: Span) => box(patch, x, y, [floor, ceiling], FACADE),
      wood,
      tiles: (x: Span, y: Span) => box(patch, x, y, [floor, floor + 0.02], TILE),
      leaf: (x: Span, y: Span) => box(patch, x, y, [floor + 0.02, floor + DOOR_HEIGHT - 0.03], DOOR),
    };
  }

  const [party, PARTY] = PARTY_WALL;
  const LEFT = -5.28;
  const RIGHT = 5.28;

  /** Outer side wall of the rear room, the same on both storeys. */
  function shell({ outer }: ReturnType<typeof storey>) {
    outer([KITCHEN_X, KITCHEN_X + OUTER], [BACK.left - OUTER, BACK.kitchen]);
  }

  /** Back wall with a white half-glazed door to the yard. `handle` is the side of the leaf with the handle. */
  function yardDoor(along: Span, across: Span, [floor, ceiling]: Span, [from, to]: Span, handle: 'left' | 'right') {
    const sill = floor + 0.02;
    const head = sill + DOOR_HEIGHT;
    const jamb = 0.045;
    const place = (x: Span, y: Span, z: Span, colour: number, patch = main) => box(patch, x, y, z, colour, false);
    place([along[0], from], across, [floor, ceiling], FACADE);
    if (along[1] > to) place([to, along[1]], across, [floor, ceiling], FACADE);
    place([from, to], across, [head, ceiling], FACADE, upper);
    place([from, to], across, [floor, sill], KITCHEN);
    const frame: Span = [across[0] - 0.015, across[1] + 0.015];
    for (const x of [from, to - jamb]) place([x, x + jamb], frame, [sill, head], FRAME);
    place([from + jamb, to - jamb], frame, [head - jamb, head], FRAME);
    // The leaf, with its handle on the given side.
    const leaf: Span = [from + jamb + 0.004, to - jamb - 0.004];
    const depth: Span = [across[0] + 0.05, across[0] + 0.09];
    const glass: Span = [sill + 1, head - jamb - 0.13];
    const inner: Span = [leaf[0] + 0.11, leaf[1] - 0.11];
    place([leaf[0], inner[0]], depth, [sill + 0.008, head - jamb - 0.004], DOOR_WHITE);
    place([inner[1], leaf[1]], depth, [sill + 0.008, head - jamb - 0.004], DOOR_WHITE);
    place(inner, depth, [sill + 0.008, glass[0]], DOOR_WHITE);
    place(inner, depth, [glass[1], head - jamb - 0.004], DOOR_WHITE);
    place(inner, [depth[0] + 0.015, depth[0] + 0.025], glass, PATTERNED_GLASS, patterned);
    const grip = (near: number, far: number): Span => (handle === 'right' ? [leaf[1] - far, leaf[1] - near] : [leaf[0] + near, leaf[0] + far]);
    for (const y of [depth[0] - 0.045, depth[1] + 0.03]) place(grip(0.04, 0.16), [y, y + 0.015], [sill + 0.96, sill + 0.98], RAIL);
    for (const y of [[depth[0] - 0.045, depth[0]], [depth[1], depth[1] + 0.045]] as const) place(grip(0.04, 0.06), y, [sill + 0.96, sill + 0.98], RAIL);
  }

  // The only staircase is on the right: the garage replaced the left one and its bathroom.
  const right = { x: [1.5, RIGHT] as Span, y: [6.08, 8.5] as Span, landing: 4.44, arrival: 3.46, split: 7.16 };

  // First floor.
  box(main, [KITCHEN_X, 0.34], [BACK.left, BACK.kitchen], [0, FIRST.floor], SLAB);
  const one = storey(main, upper, floor, FIRST);
  shell(one);
  const storeyHeight: Span = [FIRST.floor, FIRST.ceiling];
  windowWall(main, patterned, true, [LEFT, KITCHEN_X], [BACK.left - OUTER, BACK.left], storeyHeight, [], BACK.left - OUTER, 1, 0.015, PATTERNED_GLASS);
  yardDoor([KITCHEN_X + OUTER, LAUNDRY_DOOR[1]], [BACK.kitchen - OUTER, BACK.kitchen], storeyHeight, LAUNDRY_DOOR, 'right');
  windowWall(main, patterned, true, [LAUNDRY_DOOR[1], party], [BACK.kitchen - OUTER, BACK.kitchen], storeyHeight, [LAUNDRY_WINDOW], BACK.kitchen - OUTER, 1, 0.015, PATTERNED_GLASS);
  // The rest of the same wall belongs to the laundry room, and gets the same face on this side.
  box(sides.main, [-2.49, -1.6], [12.54, 12.57], storeyHeight, FACADE, false);
  const back = BACK.right - OUTER;
  yardDoor([PARTY, YARD_DOOR[1]], [back, BACK.right], storeyHeight, YARD_DOOR, 'right');
  windowWall(main, patterned, true, [YARD_DOOR[1], RIGHT], [back, BACK.right], storeyHeight, KITCHEN_BACK_WINDOWS, back, 1, 0.015, PATTERNED_GLASS);
  const [west, east] = [[SIDES.left[1], SIDES.left[0]], SIDES.right] as unknown as Span[];
  windowWall(sides.main, sides.patterned, false, [SIDES.garage, SIDES.leftBack], west, storeyHeight, SIDE.left, west[1], -1, 0.015, PATTERNED_GLASS);
  windowWall(sides.main, sides.patterned, false, [SIDES.living, SIDES.rightBack], east, storeyHeight, SIDE.right, east[0], 1, 0.015, PATTERNED_GLASS);
  windowWall(sides.main, sides.patterned, false, [SIDES.rightInner, SIDES.rearBack], PARTY_WALL, storeyHeight, SIDE.step, party, 1, 0.015, PATTERNED_GLASS, PAINT);
  // Left: garage, then the rear room, the bedroom behind it, and its walk-in closet and bathroom. The garage ends in line with the right bedroom.
  one.across(right.y[1], [LEFT, party]);
  one.along(-1.72, [8.62, 12.63], [9.5, 10.4]);
  one.across(12.63, [KITCHEN_X + OUTER, party]);
  one.wood([LEFT, -1.72], [8.62, 12.6]);
  one.wood([-1.6, party], [8.62, 10.61]);
  one.tiles([-1.6, party], [10.61, 12.63]);
  one.across(10.55, [-1.6, party], [-1.15, -0.4]);
  // Both doors of the closet stay clear of the way through it: one opens into the bathroom, the other along the wardrobe.
  one.leaf([-0.44, -0.4], [10.67, 11.42]);
  one.leaf([party - 0.9, party], [CLOSET_DOOR[0], CLOSET_DOOR[0] + 0.04]);
  // Glass screen with a 70 cm wide way in without a door or a step, between the dry side and the 90 cm deep shower.
  const screen = (x: Span, z: Span, y: Span = [11.7, 11.73]) => box(main, x, y, [FIRST.floor + z[0], FIRST.floor + z[1]], SCREEN);
  box(main, [-1.6, party], [11.67, 11.76], [FIRST.floor, FIRST.floor + 0.024], SCREEN);
  screen([-1.6, party], [2.05, 2.08]);
  for (const x of [-1.6, -1.145, -0.415, party - 0.03]) screen([x, x + 0.03], [0.024, 2.05]);
  for (const x of [[-1.57, -1.145], [-0.385, party - 0.03]] as Span[]) box(patterned, x, [11.711, 11.719], [FIRST.floor + 0.024, FIRST.floor + 2.05], PATTERNED_GLASS, false);
  one.wood([-3.23, party], [12.75, 17.9]);
  // Wall between the houses, with a door from the garage to the living room, one from the parents' closet to the dining room, and an open doorway from the kitchen to the laundry room.
  let wallFrom = 1.01;
  for (const door of PARTY_DOORS) {
    box(divider, PARTY_WALL, [wallFrom, door[0]], storeyHeight, PAINT);
    boards(divider, PARTY_WALL, door, FIRST.floor, FIRST.floor + 0.02);
    box(dividerUpper, PARTY_WALL, door, [FIRST.floor + DOOR_HEIGHT, FIRST.ceiling], PAINT);
    wallFrom = door[1];
  }
  box(divider, PARTY_WALL, [wallFrom, 16.1], storeyHeight, PAINT);
  box(divider, [PARTY, PARTY + 0.9], [PARTY_DOORS[0][0], PARTY_DOORS[0][0] + 0.04], [FIRST.floor + 0.02, FIRST.floor + DOOR_HEIGHT - 0.03], DOOR);
  // The garage front stands further back, so this end of the wall is part of the facade.
  box(divider, [PARTY_WALL[0] - 0.012, PARTY_WALL[0]], [1.01, 1.33], storeyHeight, FACADE, false);
  box(divider, [PARTY_WALL[0] - 0.012, 0.38], [0.9, 1.01], storeyHeight, FACADE, false);
  // Timber ceiling in front of the garage, which continues the one below the balcony.
  for (let y = 1.14, i = 0; y < 2.5; y += 0.125, i++) box(floorUpper, [-4.77, PARTY_WALL[0] - 0.012], [y, Math.min(y + 0.12, 2.52)], [3.12, 3.145], SOFFIT[(i * 3) % SOFFIT.length]);
  // Right: living room, stairs, bathroom under the upper flight, then one open dining room and kitchen up to the back wall.
  one.across(5.96, [1.4, RIGHT]);
  // Storage room under the lower flight, with a low door from the corridor that follows the stairs.
  one.wood([right.x[0], RIGHT], [6.08, 7.16]);
  for (let i = 0; i < 6; i++) {
    const under = FIRST.floor + (i + 1) * RISER - TREAD_DEPTH;
    const from = right.x[0] + i * 0.245;
    if (under <= FIRST.floor) continue;
    if (i < 3) box(main, [from, from + 0.245], [7.1, 7.16], [FIRST.floor, under], PAINT);
    else box(main, [from + (i === 3 ? 0.008 : 0), from + (i === 5 ? 0.237 : 0.245)], [7.12, 7.15], [FIRST.floor + 0.03, under - 0.008], DOOR);
  }
  box(main, [2.29, 2.31], [7.15, 7.18], [FIRST.floor + 0.25, FIRST.floor + 0.4], RAIL);
  box(main, [2.97, right.landing], [7.16, 7.26], [FIRST.floor, FIRST.ceiling], PAINT);
  box(main, [right.landing, RIGHT], [7.16, 7.26], [FIRST.floor, 2.3], PAINT);
  one.along(2.97, [7.26, 8.5], [7.45, 8.2]);
  one.leaf([3.09, 3.84], [8.16, 8.2]);
  one.across(8.5, [1.83, RIGHT]);
  one.tiles([3.09, RIGHT], [7.26, 8.5]);
  one.wood([PARTY, RIGHT], [1.01, 5.96]);
  one.wood([PARTY, 1.4], [5.96, 7.26]);
  one.wood([PARTY, 2.97], [7.26, 8.5]);
  one.wood([PARTY, 1.83], [8.5, 8.62]);
  one.wood([PARTY, RIGHT], [8.62, 16.1]);

  // Second floor slab, open only above the right staircase.
  const slab = (x: Span, y: Span) => box(upper, x, y, [FIRST.ceiling, SECOND.floor], SLAB);
  slab([-5.445, 5.445], [-0.235, right.y[0]]);
  slab([-5.445, 0.34], [right.y[0], BACK.left]);
  slab([KITCHEN_X, 0.34], [BACK.left, BACK.kitchen]);
  slab([0.34, right.x[0]], [right.y[0], right.split]);
  slab([0.34, right.arrival], [right.split, right.y[1]]);
  slab([RIGHT, 5.445], right.y);
  slab([0.34, 5.445], [right.y[1], BACK.right]);

  // Second floor walls.
  const two = storey(upper, roof, floorUpper, SECOND);
  shell(two);
  two.outer([LEFT, KITCHEN_X], [BACK.left - OUTER, BACK.left]);
  const upperHeight: Span = [SECOND.floor, SECOND.ceiling];
  windowWall(upper, panes, true, [KITCHEN_X + OUTER, party], [BACK.kitchen - OUTER, BACK.kitchen], upperHeight, [REAR_LEFT_WINDOW], BACK.kitchen - OUTER, 1, 0.015, GLASS);
  windowWall(upper, panes, true, [PARTY, RIGHT], [back, BACK.right], upperHeight, [REAR_RIGHT_WINDOW], back, 1, 0.015, GLASS);
  windowWall(upper, panes, true, [LEFT, RIGHT], [1.01, 1.16], [SECOND.floor, SECOND.ceiling], FRONT_WINDOWS, 1.01, 1, 0.06, GLASS);
  // These replace the outer walls of V16.
  const fullHeight: Span = [SECOND.floor, 6.67];
  const reading: Span = [surveyed([LEFT, READING_WINDOW.at[0], 5.5])[1], surveyed([LEFT, READING_WINDOW.at[1], 5.5])[1]];
  windowWall(sides.upper, sides.panes, false, [SIDES.upper, SIDES.leftBack], west, fullHeight, [{ ...READING_WINDOW, at: reading }], west[1], -1, 0.015, GLASS);
  windowWall(sides.upper, sides.panes, false, [SIDES.upper, SIDES.rightBack], east, fullHeight, SIDE.upperRight, east[0], 1, 0.015, GLASS);
  windowWall(sides.upper, sides.panes, false, [SIDES.rightInner, SIDES.rearBack], PARTY_WALL, upperHeight, SIDE.upperStep, party, 1, 0.015, GLASS, PAINT);
  // 16.336 is where the party wall reaches the inside of the right back wall.
  for (const y of [[1.16, ARCH.at[0]], [ARCH.at[1], 16.336]] as Span[]) box(dividerUpper, PARTY_WALL, y, [SECOND.floor, SECOND.ceiling], PAINT);
  boards(dividerUpper, PARTY_WALL, ARCH.at, SECOND.floor, SECOND.floor + 0.02);
  // Unlike the lintels this stays with the walls, so that the arch also shows with the roof hidden.
  const upstairs = SECOND.floor + 0.02;
  archHead(dividerUpper, PARTY_WALL, ARCH.at, [upstairs + ARCH.spring, upstairs + ARCH.crown], SECOND.ceiling, PAINT, OAK);
  // Left: study, bathroom, music and reading room, rear bedroom.
  two.across(SUITE_WALL - WALL, [LEFT, party], [-0.75, 0.15]);
  two.along(-2.84, [SUITE_WALL, 5.96], [5.21, 5.93]);
  two.leaf([-2.72, -2], [5.89, 5.93]);
  // Behind each front room: a Japanese style washroom and a bathroom. The right ones belong to the main bedroom, whose door is next to the stairs.
  for (const x of UPPER_SCREENS)
    for (const y of [[SUITE_WALL + 0.03, 5.27], [5.3, 5.93]] as Span[]) box(panes, [x + 0.011, x + 0.019], y, [SECOND.floor + 0.07, SECOND.floor + 2.05], PATTERNED_GLASS, false);
  two.across(5.96, [LEFT, party], [-0.75, 0.15]);
  // The study door closes the study alone, so that the washroom and the bathroom behind it serve the whole floor.
  two.leaf([0.15, 0.19], [3.49, 4.39]);
  two.across(12.63, [KITCHEN_X + OUTER, party], [-0.75, 0.15]);
  two.leaf([0.15, 0.19], [12.75, 13.65]);
  two.wood([LEFT, party], [1.16, SUITE_WALL - WALL]);
  two.tiles([LEFT, -2.84], [SUITE_WALL, 5.96]);
  two.wood([-2.72, party], [SUITE_WALL, 5.96]);
  two.wood([LEFT, party], [6.08, 12.6]);
  two.wood([-3.23, party], [12.75, 17.9]);
  // Right.
  two.across(SUITE_WALL - WALL, [PARTY, RIGHT], [0.53, 1.43]);
  two.along(2.93, [SUITE_WALL, 5.96], [5.21, 5.93]);
  two.leaf([2.21, 2.93], [5.89, 5.93]);
  two.across(5.96, [PARTY, RIGHT], [0.53, 1.43]);
  two.leaf([0.49, 0.53], [5.06, 5.96]);
  two.across(right.y[1], [1.7, RIGHT]);
  two.across(12.69, [PARTY, RIGHT], [0.53, 1.43]);
  two.leaf([0.49, 0.53], [12.81, 13.71]);
  two.wood([PARTY, RIGHT], [1.16, SUITE_WALL - WALL]);
  two.tiles([3.05, RIGHT], [SUITE_WALL, 5.96]);
  two.wood([PARTY, 2.93], [SUITE_WALL, 5.96]);
  two.wood([PARTY, right.x[0]], [5.96, right.split]);
  two.wood([PARTY, right.arrival], [right.split, right.y[1]]);
  two.wood([PARTY, 1.7], [right.y[1], 8.62]);
  two.wood([PARTY, RIGHT], [8.62, 12.69]);
  two.wood([PARTY, RIGHT], [12.81, 16.1]);

  /** Treads from x in steps of `run`, the first one `risers` above the first floor. */
  function flight(patch: Patch, x: number, y: Span, run: number, risers: number, count: number) {
    for (let i = 0; i < count; i++) {
      const edge = x + i * run;
      const top = FIRST.floor + (risers + i) * RISER;
      const tread: Span = [Math.min(edge, edge + run), Math.max(edge, edge + run)];
      box(patch, tread, y, [Math.max(FIRST.floor, top - TREAD_DEPTH), top - 0.03], SLAB);
      box(patch, tread, y, [top - 0.03, top], TREAD);
      // Lighter nosings, so the treads can be told apart from above.
      box(patch, [edge - 0.02, edge + 0.02], y, [top - 0.03, top + 0.004], NOSING);
    }
  }
  const landing = (patch: Patch, x: Span, y: Span, risers: number) => {
    const top = FIRST.floor + risers * RISER;
    box(patch, x, y, [top - 0.15, top], TREAD);
  };
  // 13 + 5 risers, which leaves 2.17 m of headroom in the bathroom below the landing.
  flight(main, right.x[0], [right.y[0], right.split], 0.245, 1, 12);
  landing(main, [right.landing, RIGHT], [right.y[0], 7.26], 13);
  landing(upper, [right.landing, RIGHT], [7.26, right.y[1]], 13);
  flight(upper, right.landing, [7.26, right.y[1]], -0.245, 14, 4);

  /** Railing on the second floor along an open edge. */
  function railing(x: Span, y: Span) {
    const alongX = x[1] - x[0] > y[1] - y[0];
    const [from, to] = alongX ? x : y;
    box(upper, x, y, [SECOND.floor + 0.92, SECOND.floor + 0.97], RAIL);
    const count = Math.ceil((to - from) / 0.14);
    for (let i = 0; i <= count; i++) {
      const at = from + ((to - from - 0.02) * i) / count;
      const post: Span = [at, at + 0.02];
      box(upper, alongX ? post : [x[0] + 0.01, x[1] - 0.01], alongX ? [y[0] + 0.01, y[1] - 0.01] : post, [SECOND.floor, SECOND.floor + 0.92], RAIL);
    }
  }
  // The stairs to the roof start beside it (see rooftop.ts).
  railing([right.x[0], right.arrival], [right.split, right.split + 0.04]);

  return { main, upper, floor, floorUpper, divider, dividerUpper, roof, panes, patterned, sides };
}
