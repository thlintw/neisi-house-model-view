import type { Vec3 } from './math.ts';

/**
 * Fits the model to the sizes measured in the house (see README.md).
 *
 * The walls and the furniture are drawn in the coordinates of the first, estimated plan. The tables below say where the
 * lines of that plan really are. Between two lines a wall is stretched evenly. Furniture keeps its size as far as it can:
 * its tables put the difference into free floor, and into things that may be longer or shorter, such as shelves.
 */
type Line = readonly [drawn: number, measured: number];
/** Lines in rising order, or one distance for everything. */
type Scale = readonly Line[] | number;

function along(scale: Scale, value: number) {
  if (typeof scale === 'number') return value + scale;
  const next = scale.findIndex(([drawn]) => drawn > value);
  // Beyond the ends everything moves along.
  if (next === 0) return value + scale[0][1] - scale[0][0];
  const [a, A] = scale.at(next < 0 ? -1 : next - 1)!;
  if (next < 0) return value + A - a;
  const [b, B] = scale[next];
  return A + ((value - a) * (B - A)) / (b - a);
}

/** Between the floors, in the slab: the beam over the garage opening ends at 3.21. */
const UPSTAIRS = 3.25;
/** What lies above this height and behind this line in front of the first floor hangs on the facade. */
const SUNSHADE = { above: 2.70, front: -2.02 };
/** Left of this is the left house. */
const MIDDLE = 0.33;

// Lines that several tables share. Inner widths are 4.90 m on the left, 2.60 m in the left rear room and 4.83 m on the right.
const LEFT: Line = [-5.28, -4.635];
const PARTY: Line = [0.265, 0.265];
const REAR: Line[] = [[-3.38, -2.485], [-3.23, -2.335]];
const RIGHT: Line[] = [[1.43, 1.43], [1.49, 1.455]];
const YARD: Line[] = [[-3.95, -4.5], [-0.25, -0.25]];
/** Front wall of the stairs, and the wall behind them. */
const STAIRS: Line[] = [[5.96, 6.69], [6.08, 6.81]];
const LANDING: Line[] = [[8.5, 8.93], [8.62, 9.05]];
const SUITE: Line[] = [[4.39, 5.07], [4.51, 5.19], [5.85, 6.53], ...STAIRS];
const LEFT_BACK: Line[] = [[12.6, 12.54], [12.63, 12.56], [12.75, 12.68]];
const KITCHEN_BACK: Line[] = [[17.9, 17.39], [18.05, 17.54]];
const RIGHT_BACK: Line[] = [[16.1, 15.96], [16.25, 16.11]];
/** Closet and bathroom of the parents. */
const CLOSET: Line[] = [[8.62, 9.05], [9.25, 9.63], [9.5, 9.72], [10.4, 10.57], [10.55, 10.66], [10.67, 10.78], ...LEFT_BACK];
/** Reading room, whose window belongs to the shelves. */
const READING: Line[] = [...STAIRS, [7.79, 8.52], [7.92, 8.55], [8.05, 8.68], [8.78, 8.98], [10.95, 11.15], [11.6, 11.55], ...LEFT_BACK];

/** The garage front stands 1.4 m behind the front of the living room. The lamp under the balcony stays round. */
const GARAGE_FRONT: Line[] = [...YARD, [0.15, 0.15], [0.17, 0.79], [0.51, 1.13], [0.55, 2.05], [1.03, 2.53]];
const LIVING_FRONT: Line[] = [...YARD, [0.55, 0.55], [0.7, 0.82], [1.01, 1.13]];

/** Wall between the houses, with its doors and the arch upstairs. */
const PARTY_DEPTH: Scale[] = [
  [[1.01, 1.13], [1.36, 2.58], [2.26, 3.4], STAIRS[0], ...LANDING, [9.5, 9.72], [10.4, 10.57], [16.1, 15.96], [17.9, 17.39], [18.05, 17.54]],
  [[1.16, 1.16], ...SUITE, [7.28, 7.85], [11.68, 11.58], ...LEFT_BACK, ...KITCHEN_BACK],
];

/**
 * The arches, the glass blocks below them, the balcony and the sunshade: even on both sides of the middle of the house,
 * whose halves are not equally wide. The blocks stay square.
 */
const FACADE: Line[] = [[-5.43, -4.785], [-4.8, -4.155], [-0.7, -0.395], [0.7, 1.005], [4.8, 4.765], [5.43, 5.395]];
/** The same for the lamps behind the arches, which stay round. */
const FACADE_LAMPS: Line[] = [FACADE[0], [-2.87, -2.435], [-2.53, -2.095], [2.53, 2.715], [2.87, 3.055], FACADE[5]];
/** Windows behind the right arch: the mirror image of those behind the left one. */
const RIGHT_WINDOWS: Line[] = [[0.415, 0.415], [1.04, 1.51], [3.7, 3.91], [4.21, 4.175], [5.28, 5.245]];

function wallWidth(x: number, y: number, z: number, storey: number): Scale {
  if (storey ? y < 0.98 : z > SUNSHADE.above && y > SUNSHADE.front && y < 0.55) return y > 0.1 && y < 0.52 ? FACADE_LAMPS : FACADE;
  if (storey && x >= MIDDLE && y < 1.2) return RIGHT_WINDOWS;
  if (x >= MIDDLE) return storey && y > 4.3 && y < 6 ? [[1.43, 1.43], [2.91, 2.975], [3.05, 3.115], [3.72, 3.785], [3.98, 4], [4.66, 4.625]] : RIGHT;
  // The bathroom ends at the same wall as the rear room, but belongs to the front.
  if (y >= (!storey && x > -2 ? 12.64 : 12.5)) {
    if (!storey) return [LEFT, ...REAR, [-3.08, -2.2], [-2.15, -1.3], [-1.1, -1.1], PARTY];
    return y > 17 ? [LEFT, ...REAR, [-2.35, -1.75], [-0.55, -0.35], PARTY] : [LEFT, ...REAR, [-0.8, -0.8]];
  }
  if (!storey) {
    if (y < 0.5) return [LEFT, PARTY];
    return y < 4 ? [LEFT, [-4.9, -4.255], [-0.64, -0.6], [-0.36, -0.34], [0, 0]] : [LEFT, [-1.72, -1.6], [-1.6, -1.48], PARTY];
  }
  if (y < 4.3) return [LEFT, [-4.21, -3.565], [-3.88, -3.3], [-1.22, -0.9], [-0.75, -0.75]];
  return y < 6.2 ? [LEFT, [-4.75, -4.105], [-3.85, -3.515], [-2.84, -2.505], [-2.72, -2.385], [-0.8, -0.8]] : [LEFT, PARTY];
}

function wallDepth(x: number, y: number, z: number, storey: number): Scale {
  // The ends of the rear wings at the wall between the houses belong to the longer one, or to the shorter one in its back wall.
  if (!storey && y < 1.04) {
    // Parts that reach across both fronts stay straight: the timber ceiling below the balcony follows the living room, the
    // pier beside the garage opening and the paving follow the garage.
    if (z > 3.11 && z < 3.165 && Math.abs(x) > 5.4) return LIVING_FRONT;
    if (x >= MIDDLE && ((x > 0.375 && x < 0.385 && y > 0.89) || (x < 1.82 && z < 0.115 && y > 1))) return GARAGE_FRONT;
  }
  const left = x < MIDDLE ? !(z > 6.5 && x > 0.2 && y > 16 && y < 16.3) : x < 0.43 && y > 16.3;
  if (left) return storey ? [...YARD, [1.16, 1.16], ...SUITE.slice(0, 3), ...READING, [13.65, 13.58], ...KITCHEN_BACK] : [...GARAGE_FRONT, [8.5, 8.93], ...CLOSET, ...KITCHEN_BACK];
  const stairs: Line[] = [[7.16, 7.78], [7.26, 7.88], ...LANDING];
  if (storey) return [...YARD, [1.16, 1.16], ...SUITE, ...stairs, [12.69, 12.54], [12.81, 12.66], ...RIGHT_BACK];
  return [...LIVING_FRONT, ...STAIRS, ...stairs, [12.7, 12.56], ...RIGHT_BACK];
}

/** Heights on the front of the second floor. The arches rise a third less: their feet stand higher, and so do the glass blocks below them. */
const FACADE_HEIGHT: Line[] = [[4.39, 4.39], [5.99, 6.16], [6.51, 6.51]];

/** Real place of a point of the building or the surroundings. */
export function surveyed([x, y, z]: Vec3): Vec3 {
  const storey = Number(z > UPSTAIRS);
  const height = Math.abs(x) < 5.44 && y > -0.31 && y < 0.03 && z > 4.39 ? along(FACADE_HEIGHT, z) : z;
  return [along(wallWidth(x, y, z, storey), x), along(wallDepth(x, y, z, storey), y), height];
}

/** The same for the wall between the houses. */
export const surveyedParty = ([x, y, z]: Vec3): Vec3 => [x, along(PARTY_DEPTH[Number(z > UPSTAIRS)], y), z];

interface Area {
  /** Part of the plan as [x, X, y, Y], and heights if it is not the whole storey. */
  at: readonly [number, number, number, number];
  z?: readonly [number, number];
  x: Scale;
  y: Scale;
}

const ANY = 99;
const SHIFTED = 0.645;
const GARAGE_WIDTH: Line[] = [LEFT, [-3.5, -3.205], [-3.43, -3.175], [-2.3, -2.045], [-2.25, -2.035], [-2, -1.785], [-1.9, -1.79], [-0.12, -0.01], [0.04, 0.04]];
const GARAGE_DEPTH: Line[] = [[1.03, 2.53], [6.6, 7.03], [8.5, 8.93]];
const TO_LIVING: Line[] = [[1.01, 1.13], [2.36, 2.48], [2.42, 3.15], STAIRS[0]];
const AFTER_STAIRS: Line[] = [STAIRS[0], ...LANDING];

/** Furniture, room by room. The first area that holds a point counts. */
const ROOMS: Area[][] = [
  [
    // Garage: what hangs on the left wall, and the row along the back.
    { at: [-ANY, -3.45, -ANY, 8.6], x: GARAGE_WIDTH, y: GARAGE_DEPTH },
    { at: [-3.45, MIDDLE, -ANY, 8.53], x: GARAGE_WIDTH, y: GARAGE_DEPTH },
    // The parents' bedroom is furnished in measured coordinates.
    { at: [-ANY, -1.605, 8.57, 12.7], x: 0, y: 0 },
    { at: [-1.605, MIDDLE, 8.57, 12.7], x: [[-1.6, -1.48], PARTY], y: CLOSET },
    // Laundry: both parts of the corner shelf. The rest is furnished in measured coordinates.
    { at: [-ANY, MIDDLE, 12.7, 13.165], x: [REAR[1], PARTY], y: -0.07 },
    { at: [-0.9, MIDDLE, 13.165, 14.1], x: 0, y: -0.07 },
    { at: [-ANY, MIDDLE, 13.165, ANY], x: 0, y: 0 },
    // Living room, and the corridor beside the stairs.
    { at: [MIDDLE, ANY, -ANY, 5.97], x: RIGHT, y: TO_LIVING },
    { at: [MIDDLE, ANY, 5.97, 8.57], x: RIGHT, y: AFTER_STAIRS },
    // Dining room and kitchen: along the wall between the houses, along the right wall, and the table, the clock and the cupboard for the crockery.
    { at: [MIDDLE, 0.9, 8.57, ANY], x: 0, y: PARTY_DEPTH[0] },
    { at: [4.5, ANY, 8.57, ANY], x: RIGHT, y: -0.14 },
    { at: [0.9, 4.5, 8.57, ANY], x: RIGHT, y: [[8.7, 9.13], [8.95, 9.28], [11.45, 11.78], [12.75, 12.61]] },
  ],
  [
    // Left half of the study: shelves and bench along the outer wall, the computer desk, and the long shelves between the halves.
    { at: [-4.62, -4.2, 2.25, 2.62], x: SHIFTED, y: 0 },
    { at: [-4.42, -3.98, 2.9, 3.46], x: 0.62, y: 0.68 },
    { at: [-ANY, -1.98, -ANY, 2.62], x: [LEFT, [-4.36, -3.715], [-3.6, -3.255], [-2.8, -2.455], [-2, -1.9]], y: [[2.383, 2.383], [2.388, 3.068]] },
    { at: [-ANY, -1.98, 2.62, 4.45], x: [LEFT, [-4.6, -3.955], [-4.14, -3.765], [-2.52, -2.145], [-2.43, -2.135], [-2.02, -1.725]], y: 0.68 },
    // Right half.
    { at: [-1.98, MIDDLE, -ANY, 4.45], x: [[-2, -1.9], [-1.05, -0.95], [-0.78, -0.78]], y: [[3.34, 3.34], [3.47, 4.15]] },
    { at: [-ANY, MIDDLE, 4.45, 6.02], x: [LEFT, [-4.75, -4.105], [-3.85, -3.515], [-2.72, -2.385], [-0.8, -0.8]], y: SUITE },
    // Music, and the reading room on its platform.
    { at: [-ANY, MIDDLE, 6.02, 7.925], x: [LEFT, [-4.96, -4.315], [-4.75, -4.25], [-3.34, -2.84], [-3.14, -2.84], [-1.4, -1.1], [-0.9, -0.69], [0.1, 0.1]], y: READING },
    { at: [-5.22, -4.98, 8.48, 8.66], x: SHIFTED, y: 0.33 },
    { at: [-ANY, MIDDLE, 7.925, 12.7], x: [LEFT, [-4.96, -4.315], [-4.62, -4.135], [-2.5, -2.015], [-1.8, -1.485], [-0.97, -0.655], [0.1, 0.1]], y: READING },
    // Left rear bedroom: the bedside table goes to the foot of the bed.
    { at: [-1.945, -1.5, 17.3, 17.82], z: [3.3, 4.5], x: -0.38, y: -2.54 },
    { at: [-ANY, -1.94, 15.7, ANY], x: 0.895, y: -0.51 },
    { at: [-1.94, MIDDLE, 16.8, ANY], x: [[-1.46, -0.99], [0.15, 0.15]], y: -0.51 },
    { at: [-2.5, -0.65, 14.2, 16], z: [3.3, 3.4], x: 0.35, y: -0.3 },
    { at: [-ANY, MIDDLE, 12.7, ANY], x: [REAR[1], [-2.28, -1.385], [-0.7, -0.7]], y: [[12.75, 12.68], [13.65, 13.58], [14.03, 13.78], [15.07, 14.82], [15.33, 14.83]] },
    // Main bedroom: the curtains hang beside the window, and the platform grows at the foot of the mattress.
    { at: [0.85, 3.9, -ANY, 1.36], z: [3.35, 6.3], x: [[0.9, 1.38], [1.35, 1.8], [3.4, 3.5], [3.82, 3.9]], y: 0 },
    { at: [3.19, ANY, -ANY, 4.45], x: RIGHT, y: [[2.02, 2.02], [2.34, 3.02]] },
    { at: [MIDDLE, 3.19, -ANY, 4.45], x: RIGHT, y: [[3.2, 3.2], [3.78, 4.46]] },
    { at: [MIDDLE, ANY, 4.45, 6.02], x: [[1.43, 1.43], [2.91, 2.975], [3.05, 3.115], [3.72, 3.785], [3.98, 4], [4.66, 4.625]], y: SUITE },
    { at: [MIDDLE, ANY, 6.02, 8.57], x: RIGHT, y: AFTER_STAIRS },
    // Family room: the desks with their chairs, then the sofa and the television.
    { at: [4.6, ANY, 8.57, 12.75], x: RIGHT, y: [[8.62, 9.05], [8.93, 9.23], [10.97, 11.27], [11.06, 11.27], [11.5, 11.71], [12.25, 12.1]] },
    { at: [4.2, 4.6, 9.07, 11], x: RIGHT, y: 0.3 },
    { at: [MIDDLE, ANY, 8.57, 12.75], x: RIGHT, y: [[9.04, 9.47], [9.81, 9.84], [11.35, 11.38], [11.74, 11.59]] },
    { at: [MIDDLE, ANY, 12.75, ANY], x: RIGHT, y: -0.145 },
  ],
];

/** Real place of a point of the furniture. */
export function furnished([x, y, z]: Vec3): Vec3 {
  for (const { at: [left, right, front, back], z: heights, ...area } of ROOMS[Number(z > UPSTAIRS)])
    if (x >= left && x < right && y >= front && y < back && (!heights || (z > heights[0] && z < heights[1]))) return [along(area.x, x), along(area.y, y), z];
  return [x, y, z];
}
