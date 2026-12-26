import type { Patch } from './planting.ts';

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

const PAINT = 0xe2dfd8;
const FACADE = 0xc6bfb2;
const SLAB = 0xcdc9be;
const OAK = 0xc4a987;
const TILE = 0xc3cfd0;
const KITCHEN = 0xd3cbbb;
const TREAD = 0x9e6c46;
const NOSING = 0xd9b48c;
const DOOR = 0xa9794f;
const RAIL = 0x5c5a55;

type Span = readonly [number, number];
type Storey = typeof FIRST;

/** Adds an axis-aligned box, with slightly different shades per side for the Canvas renderer. */
function box(patch: Patch, [x, X]: Span, [y, Y]: Span, [z, Z]: Span, rgb: number) {
  const base = patch.vertices.length;
  for (const w of [z, Z]) for (const v of [y, Y]) for (const u of [x, X]) patch.vertices.push(u, v, w);
  const sides = [[0, 2, 3, 1, 0.8], [4, 5, 7, 6, 1], [0, 1, 5, 4, 0.94], [2, 6, 7, 3, 0.88], [0, 4, 6, 2, 0.9], [1, 3, 7, 5, 0.92]];
  for (const [a, b, c, d, shade] of sides) {
    const [red, green, blue] = [16, 8, 0].map((bits) => Math.round(((rgb >> bits) & 255) * shade));
    const colour = (0xff000000 | (blue << 16) | (green << 8) | red) >>> 0;
    for (const triangle of [[a, b, c], [a, c, d]]) patch.faces.push(...triangle.map((n) => base + 3 * n), colour);
  }
}

/** Interior geometry, grouped by the model part (and so the layer) that shows it. */
export function interior(): { main: Patch; upper: Patch; roof: Patch } {
  const main: Patch = { vertices: [], faces: [] };
  const upper: Patch = { vertices: [], faces: [] };
  const roof: Patch = { vertices: [], faces: [] };

  /** Walls and door openings of one storey. Lintels go with the ceiling, so plan views show the openings. */
  function storey(patch: Patch, above: Patch, { floor, ceiling }: Storey, threshold: number) {
    const place = (target: Patch, alongX: boolean, along: Span, across: Span, height: Span, colour: number) =>
      box(target, alongX ? along : across, alongX ? across : along, height, colour);
    const wall = (alongX: boolean) => (at: number, [from, to]: Span, door?: Span) => {
      const across: Span = [at, at + WALL];
      if (!door) return place(patch, alongX, [from, to], across, [floor, ceiling], PAINT);
      if (door[0] > from) place(patch, alongX, [from, door[0]], across, [floor, ceiling], PAINT);
      if (door[1] < to) place(patch, alongX, [door[1], to], across, [floor, ceiling], PAINT);
      place(patch, alongX, door, across, [floor, floor + 0.02], threshold);
      place(above, alongX, door, across, [floor + DOOR_HEIGHT, ceiling], PAINT);
    };
    return {
      /** Wall running left to right with its front face at y. */
      across: wall(true),
      /** Wall running front to back with its left face at x. */
      along: wall(false),
      outer: (x: Span, y: Span) => box(patch, x, y, [floor, ceiling], FACADE),
      floor: (x: Span, y: Span, colour: number) => box(patch, x, y, [floor, floor + 0.02], colour),
      leaf: (x: Span, y: Span) => box(patch, x, y, [floor + 0.02, floor + DOOR_HEIGHT - 0.03], DOOR),
    };
  }

  const [party, PARTY] = PARTY_WALL;
  const LEFT = -5.28;
  const RIGHT = 5.28;

  /** Outer walls behind the original front block, the same on both storeys. */
  function shell({ outer }: ReturnType<typeof storey>) {
    outer([LEFT, KITCHEN_X], [BACK.left - OUTER, BACK.left]);
    outer([KITCHEN_X, KITCHEN_X + OUTER], [BACK.left - OUTER, BACK.kitchen]);
    outer([KITCHEN_X + OUTER, party], [BACK.kitchen - OUTER, BACK.kitchen]);
    outer([PARTY, RIGHT], [BACK.right - OUTER, BACK.right]);
  }

  // Stairwells. The left one sits behind the Tiguan, so its lower flight is the rear one.
  const left = { x: [LEFT, -2.46] as Span, y: [6.7, 8.68] as Span };
  const right = { x: [1.5, RIGHT] as Span, y: [6.08, 8.5] as Span, landing: 4.44, arrival: 3.46, split: 7.16 };

  // First floor.
  box(main, [KITCHEN_X, 0.34], [BACK.left, BACK.kitchen], [0, FIRST.floor], SLAB);
  const one = storey(main, upper, FIRST, KITCHEN);
  shell(one);
  // Left: bathroom, garage back wall, bedroom.
  one.across(left.y[1], [LEFT, -3.26]);
  one.along(KITCHEN_X, [8.8, 10.28], [9.55, 10.23]);
  one.leaf([-4.06, KITCHEN_X], [10.19, 10.23]);
  one.across(9.37, [-3.26, party], [-2.4, -1.6]);
  one.leaf([-3.22, -2.38], [9.5, 9.54]); // Sliding door: a hinged one would hit the car or the stairs.
  one.across(10.28, [LEFT, -1.6]);
  one.along(-1.72, [10.4, 12.6], [10.6, 11.5]);
  one.across(12.63, [-3.23, -1.6]);
  one.leaf([-2.62, -1.72], [10.6, 10.64]);
  one.floor([LEFT, KITCHEN_X], [8.8, 10.28], TILE);
  one.floor([LEFT, -1.72], [10.4, 12.6], OAK);
  one.floor([-3.26, party], [9.49, 10.28], KITCHEN);
  one.floor([-1.6, party], [10.28, 12.75], KITCHEN);
  one.floor([-3.23, party], [12.75, 17.9], KITCHEN);
  // Right: stairs, bathroom under the upper flight, bedroom, corridor to the kitchen.
  one.across(5.96, [1.4, RIGHT]);
  box(main, [2.97, right.landing], [7.16, 7.26], [FIRST.floor, FIRST.ceiling], PAINT);
  box(main, [right.landing, RIGHT], [7.16, 7.26], [FIRST.floor, 2.3], PAINT);
  one.along(2.97, [7.26, 8.5], [7.45, 8.2]);
  one.leaf([3.09, 3.84], [8.16, 8.2]);
  one.across(8.5, [1.83, RIGHT]);
  one.along(1.83, [8.62, 12.69], [9.5, 10.4]);
  one.leaf([1.95, 2.85], [9.5, 9.54]);
  one.across(12.69, [1.83, RIGHT]);
  one.floor([3.09, RIGHT], [7.26, 8.5], TILE);
  one.floor([1.95, RIGHT], [8.62, 12.69], OAK);
  one.floor([PARTY, 1.4], [5.83, 7.26], KITCHEN);
  one.floor([PARTY, 2.97], [7.26, 8.5], KITCHEN);
  one.floor([PARTY, 1.83], [8.5, 12.81], KITCHEN);
  one.floor([PARTY, RIGHT], [12.81, 16.1], KITCHEN);

  // Second floor slab, around the stairwells.
  const slab = (x: Span, y: Span) => box(upper, x, y, [FIRST.ceiling, SECOND.floor], SLAB);
  slab([-5.445, 5.445], [-0.235, right.y[0]]);
  slab([-5.445, 0.34], [right.y[0], left.y[0]]);
  slab([-5.445, LEFT], left.y);
  slab([left.x[1], 0.34], left.y);
  slab([-5.445, 0.34], [left.y[1], BACK.left]);
  slab([KITCHEN_X, 0.34], [BACK.left, BACK.kitchen]);
  slab([0.34, right.x[0]], [right.y[0], right.split]);
  slab([0.34, right.arrival], [right.split, right.y[1]]);
  slab([RIGHT, 5.445], right.y);
  slab([0.34, 5.445], [right.y[1], BACK.right]);

  // Second floor walls.
  const two = storey(upper, roof, SECOND, OAK);
  shell(two);
  box(upper, PARTY_WALL, [1.16, BACK.kitchen], [SECOND.floor, SECOND.ceiling], PAINT);
  // Left: bedroom, bathroom, stairs, family room, rear bedroom.
  two.across(4.6, [LEFT, party], [-0.75, 0.15]);
  two.leaf([0.15, 0.19], [3.7, 4.6]);
  two.along(-2.84, [4.72, 6.58], [5.5, 6.25]);
  two.leaf([-3.59, -2.84], [6.21, 6.25]);
  two.across(6.58, [LEFT, -1.39]);
  two.across(left.y[1], [LEFT, -1.82]);
  two.across(12.63, [KITCHEN_X + OUTER, party], [-0.75, 0.15]);
  two.leaf([0.15, 0.19], [12.75, 13.65]);
  two.floor([LEFT, party], [1.16, 4.6], OAK);
  two.floor([LEFT, -2.84], [4.72, 6.58], TILE);
  two.floor([-2.72, party], [4.72, 6.58], OAK);
  two.floor([-1.39, party], [6.58, 6.7], OAK);
  two.floor([left.x[1], party], left.y, OAK);
  two.floor([-1.82, party], [left.y[1], 8.8], OAK);
  two.floor([LEFT, party], [8.8, 12.6], OAK);
  two.floor([-3.23, party], [12.75, 17.9], OAK);
  // Right.
  two.across(4.6, [PARTY, RIGHT], [0.53, 1.43]);
  two.leaf([0.49, 0.53], [3.7, 4.6]);
  two.along(2.93, [4.72, 5.96], [4.95, 5.7]);
  two.leaf([3.05, 3.8], [5.66, 5.7]);
  two.across(5.96, [right.x[0], RIGHT]);
  two.across(right.y[1], [1.7, RIGHT]);
  two.across(12.69, [PARTY, RIGHT], [0.53, 1.43]);
  two.leaf([0.49, 0.53], [12.81, 13.71]);
  two.floor([PARTY, RIGHT], [1.16, 4.6], OAK);
  two.floor([3.05, RIGHT], [4.72, 5.96], TILE);
  two.floor([PARTY, 2.93], [4.72, 5.96], OAK);
  two.floor([PARTY, right.x[0]], [5.96, right.split], OAK);
  two.floor([PARTY, right.arrival], [right.split, right.y[1]], OAK);
  two.floor([PARTY, 1.7], [right.y[1], 8.62], OAK);
  two.floor([PARTY, RIGHT], [8.62, 12.69], OAK);
  two.floor([PARTY, RIGHT], [12.81, 16.1], OAK);

  /** Treads from x in steps of `run`, the first one `risers` above the first floor. */
  function flight(patch: Patch, x: number, y: Span, run: number, risers: number, count: number) {
    for (let i = 0; i < count; i++) {
      const edge = x + i * run;
      const top = FIRST.floor + (risers + i) * RISER;
      const tread: Span = [Math.min(edge, edge + run), Math.max(edge, edge + run)];
      box(patch, tread, y, [Math.max(FIRST.floor, top - 0.3), top - 0.03], SLAB);
      box(patch, tread, y, [top - 0.03, top], TREAD);
      // Lighter nosings, so the treads can be told apart from above.
      box(patch, [edge - 0.02, edge + 0.02], y, [top - 0.03, top + 0.004], NOSING);
    }
  }
  const landing = (patch: Patch, x: Span, y: Span, risers: number) => {
    const top = FIRST.floor + risers * RISER;
    box(patch, x, y, [top - 0.15, top], TREAD);
  };
  // Left: 9 + 9 risers.
  flight(main, left.x[1], [7.74, left.y[1]], -0.24, 1, 8);
  landing(main, [LEFT, left.x[1] - 8 * 0.24], left.y, 9);
  flight(upper, left.x[1] - 8 * 0.24, [left.y[0], 7.66], 0.24, 10, 8);
  // Right: 13 + 5 risers, which leaves 2.17 m of headroom in the bathroom below the landing.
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
  railing([left.x[1], left.x[1] + 0.04], [7.7, left.y[1]]);
  railing([right.x[0] - 0.04, right.x[0]], [right.y[0], right.split]);
  railing([right.x[0], right.arrival], [right.split, right.split + 0.04]);

  return { main, upper, roof };
}
