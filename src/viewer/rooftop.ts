import { FLOOR as GROUND, kit } from './furnish.ts';
import { box } from './interior.ts';
import type { Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import type { Span } from './shapes.ts';

/** Stairs from the second floor to the roof, and the small house above them, whose shape follows photos of the
 * existing one: plastered walls below a roof that falls towards the neighbour on the right. Everything here is in measured coordinates. */
const WALL = 0xcfcec8;
const CONCRETE = 0xb9b6ad;
const PLASTER = 0xdcdbd6;
const SLAB = 0xcdc9be;
const TREAD = 0x9e6c46;
const NOSING = 0xd9b48c;
const RAIL = 0x5c5a55;
const TILE = 0xa9aaa4;
const FRAME = 0xe1e1e1;
const GREEN = 0x3d5a4b;
/** The waterproof coat of the roof, which turns up at the foot of the walls. */
const COAT = 0x8fa091;
const BAR = 0x4a4d4c;
const GLASS = 0x5f757c;
const GLOW = 0xfff1d2;

const FLOOR = 3.36;
/** Top of the finish on the roof. */
export const ROOF = 6.84;
const DECK: Span = [6.63, 6.81];
const RISERS = 20;
const RISER = (ROOF - FLOOR) / RISERS;
/** The stairs stand right above those from the first floor: along the front wall, and back along the rear wall. */
const FIRST = { x: 1.455, y: [6.81, 7.78] as Span, treads: 12 };
const LANDING: Span = [4.405, 5.245];
const SECOND = { y: [7.88, 8.93] as Span, treads: RISERS - FIRST.treads - 2 };
const RUN = (LANDING[0] - FIRST.x) / FIRST.treads;
const ARRIVAL = LANDING[0] - SECOND.treads * RUN;

/** Opening in the roof as [x, X, y, Y]. */
export const STAIRWELL = [ARRIVAL, LANDING[1], FIRST.y[0], SECOND.y[1]] as const;
/** The stair house: outer faces, height of its ceiling at the left and at the right, and the door to the roof on the left. */
const HOUSE = { x: [1.6, 5.41] as Span, y: [6.69, 9.05] as Span, ceiling: [9.34, 8.54], wall: 0.12 } as const;
const DOOR_AT: Span = [7.93, 8.83];
const DOOR_TOP = ROOF + 2.05;
/** Parapets on the three sides away from the street, and how far they stand back from the edge of the roof. */
const PARAPET = { inset: 0.3, thick: 0.18, top: 7.35 };
/** Their outer faces. The left rear room and its roof reach further back than the right house, and that further than the left one. */
const [WEST, REAR_WEST] = [-4.8, -2.485].map((edge) => edge + PARAPET.inset);
const [REAR_EAST, EAST] = [0.415, 5.41].map((edge) => edge - PARAPET.inset);
const [NORTH_LEFT, NORTH_RIGHT, NORTH_REAR] = [12.68, 16.11, 17.54].map((edge) => edge - PARAPET.inset);
/** Inside of the parapet along the street. */
const STREET = -0.07;
/** The finish of the roof ends below the side parapets. */
export const FINISH_SIDES = [WEST + PARAPET.thick / 2, EAST - PARAPET.thick / 2];
/** Space inside the stair house, above the second floor. */
export const SHAFT = { x: [HOUSE.x[0] + HOUSE.wall, LANDING[1]], y: [FIRST.y[0], SECOND.y[1]] } as const;
/** Height of the ceiling is `high - fall * (x - from)`. */
export const CEILING = { from: HOUSE.x[0], high: HOUSE.ceiling[0], fall: (HOUSE.ceiling[0] - HOUSE.ceiling[1]) / (HOUSE.x[1] - HOUSE.x[0]) };
const under = (x: number) => CEILING.high - CEILING.fall * (x - CEILING.from);

export function rooftop(): { stairs: Patch; house: Patch; panes: Patch } {
  const stairs: Patch = { vertices: [], faces: [] };
  const house: Patch = { vertices: [], faces: [] };
  const panes: Patch = { vertices: [], faces: [] };

  /** Steps from x towards `way`, the first one `risers` above the second floor. */
  const flight = (x: number, y: Span, way: 1 | -1, risers: number, count: number) => {
    for (let i = 0; i < count; i++) {
      const edge = x + way * i * RUN;
      const top = FLOOR + (risers + i) * RISER;
      const tread: Span = way > 0 ? [edge, edge + RUN] : [edge - RUN, edge];
      box(stairs, tread, y, [Math.max(FLOOR - 0.02, top - 0.2), top - 0.03], SLAB);
      box(stairs, tread, y, [top - 0.03, top], TREAD);
      box(stairs, [edge - 0.02, edge + 0.02], y, [top - 0.03, top + 0.004], NOSING);
    }
  };
  flight(FIRST.x, FIRST.y, 1, 1, FIRST.treads);
  const landing = FLOOR + (FIRST.treads + 1) * RISER;
  box(stairs, LANDING, [FIRST.y[0], SECOND.y[1]], [landing - 0.15, landing], TREAD);
  flight(LANDING[0], SECOND.y, -1, FIRST.treads + 2, SECOND.treads);

  // A post on every step below a sloping handrail, on the open side of both flights.
  const { bar } = kit(stairs);
  const banister = (x: number, y: number, way: 1 | -1, risers: number, count: number) => {
    const at = (i: number): Vec3 => [x + way * (i + 0.5) * RUN, y, FLOOR + (risers + i) * RISER];
    for (let i = 0; i < count; i++) {
      const [u, v, z] = at(i);
      box(stairs, [u - 0.01, u + 0.01], [v - 0.01, v + 0.01], [z, z + 0.9], RAIL);
    }
    const [a, b] = [at(0), at(count - 1)];
    bar([a[0], a[1], a[2] + 0.92], [b[0], b[1], b[2] + 0.92], 0.045, RAIL);
  };
  banister(FIRST.x, FIRST.y[1] - 0.03, 1, 1, FIRST.treads);
  banister(LANDING[0], SECOND.y[0] + 0.03, -1, FIRST.treads + 2, SECOND.treads);

  // ---- Stair house ----
  const [inner, front, back] = [HOUSE.x[0] + HOUSE.wall, FIRST.y[0], SECOND.y[1]];
  const height: Span = [DECK[1], HOUSE.ceiling[0]];
  const walls = house.vertices.length;
  box(house, HOUSE.x, [back, HOUSE.y[1]], height, WALL, false);
  box(house, [LANDING[1], HOUSE.x[1]], [front, back], height, WALL, false);
  const left: Span = [HOUSE.x[0], inner];
  box(house, left, [front, DOOR_AT[0]], height, WALL, false);
  box(house, left, [DOOR_AT[1], back], height, WALL, false);
  box(house, left, DOOR_AT, [DOOR_TOP, height[1]], WALL, false);
  // Front wall with a barred window.
  const window = { at: [2.95, 3.9] as Span, z: [ROOF + 0.85, ROOF + 1.7] as Span };
  const wall: Span = [HOUSE.y[0], front];
  box(house, [HOUSE.x[0], window.at[0]], wall, height, WALL, false);
  box(house, [window.at[1], HOUSE.x[1]], wall, height, WALL, false);
  box(house, window.at, wall, [height[0], window.z[0]], WALL, false);
  box(house, window.at, wall, [window.z[1], height[1]], WALL, false);
  // All of them end below the sloping roof.
  for (let i = walls; i < house.vertices.length; i += 3) if (house.vertices[i + 2] === height[1]) house.vertices[i + 2] = under(house.vertices[i]);

  const [u, U, z, Z] = [...window.at, ...window.z];
  const frame: Span = [wall[0] + 0.03, wall[0] + 0.09];
  for (const x of [[u, u + 0.045], [(u + U) / 2 - 0.025, (u + U) / 2 + 0.025], [U - 0.045, U]] as Span[]) box(house, x, frame, [z, Z], FRAME);
  for (const at of [[z, z + 0.045], [Z - 0.045, Z]] as Span[]) box(house, [u, U], frame, at, FRAME);
  box(panes, [u + 0.04, U - 0.04], [wall[0] + 0.055, wall[0] + 0.061], [z + 0.04, Z - 0.04], GLASS, false);
  box(house, [u - 0.05, U + 0.05], [wall[0] - 0.05, wall[0] + 0.03], [z - 0.05, z], CONCRETE);
  for (let i = 0; i <= 8; i++) {
    const x = u + 0.02 + ((U - u - 0.04) * i) / 8;
    box(house, [x - 0.007, x + 0.007], [wall[0] - 0.022, wall[0] - 0.008], [z, Z], BAR);
  }
  for (const at of [z + 0.06, (z + Z) / 2, Z - 0.06]) box(house, [u, U], [wall[0] - 0.03, wall[0] - 0.008], [at - 0.01, at + 0.01], BAR);

  // Floor, and the coat of the roof at the foot of the walls.
  box(house, [inner, ARRIVAL], [front, back], [DECK[1], ROOF], TILE);
  box(house, left, DOOR_AT, [DECK[1], ROOF + 0.02], CONCRETE);
  const foot: Span = [ROOF, ROOF + 0.14];
  box(house, [HOUSE.x[0] - 0.008, HOUSE.x[1]], [wall[0] - 0.008, wall[0]], foot, COAT);
  box(house, [HOUSE.x[0] - 0.008, HOUSE.x[1]], [HOUSE.y[1], HOUSE.y[1] + 0.008], foot, COAT);
  for (const y of [[wall[0], DOOR_AT[0]], [DOOR_AT[1], HOUSE.y[1]]] as Span[]) box(house, [HOUSE.x[0] - 0.008, HOUSE.x[0]], y, foot, COAT);

  // Door frame, and the door standing open along the rear wall.
  const jamb = 0.05;
  const lining: Span = [left[0] - 0.015, left[1] + 0.015];
  for (const y of [DOOR_AT[0], DOOR_AT[1] - jamb]) box(house, lining, [y, y + jamb], [ROOF + 0.02, DOOR_TOP], GREEN);
  box(house, lining, DOOR_AT, [DOOR_TOP - jamb, DOOR_TOP], GREEN);
  const leaf: Span = [inner + 0.02, inner + 0.82];
  const face: Span = [DOOR_AT[1] - 0.04, DOOR_AT[1]];
  box(house, leaf, face, [ROOF + 0.01, DOOR_TOP - jamb], GREEN);
  box(house, [leaf[1] - 0.17, leaf[1] - 0.05], [face[0] - 0.045, face[0] - 0.03], [ROOF + 0.98, ROOF + 1], RAIL);
  box(house, [leaf[1] - 0.07, leaf[1] - 0.05], [face[0] - 0.045, face[0]], [ROOF + 0.98, ROOF + 1], RAIL);

  // Plain sloping roof with a small overhang, and a round lamp above the arrival.
  const cover = house.vertices.length;
  box(house, [HOUSE.x[0] - 0.22, HOUSE.x[1]], [HOUSE.y[0] - 0.2, HOUSE.y[1] + 0.2], [0, 0.12], CONCRETE);
  for (let i = cover; i < house.vertices.length; i += 3) house.vertices[i + 2] += under(house.vertices[i]);
  const lamp = under(2.5) - GROUND;
  kit(house).turned(2.35, 8.3, [[0, lamp - 0.06], [0.14, lamp - 0.06], [0.15, lamp - 0.03], [0.15, lamp + 0.05]], GLOW, 32);

  // ---- Parapets. Except along the street they stand back from the edge of the roof. ----
  const parapet = (x: Span, y: Span) => box(house, x, y, [6.7, PARAPET.top], PLASTER);
  const { thick } = PARAPET;
  parapet([WEST, WEST + thick], [STREET, NORTH_LEFT]);
  parapet([WEST + thick, REAR_WEST + thick], [NORTH_LEFT - thick, NORTH_LEFT]);
  parapet([REAR_WEST, REAR_WEST + thick], [NORTH_LEFT, NORTH_REAR]);
  parapet([REAR_WEST + thick, REAR_EAST], [NORTH_REAR - thick, NORTH_REAR]);
  parapet([REAR_EAST - thick, REAR_EAST], [NORTH_RIGHT - thick, NORTH_REAR - thick]);
  parapet([REAR_EAST, EAST], [NORTH_RIGHT - thick, NORTH_RIGHT]);
  parapet([EAST - thick, EAST], [STREET, HOUSE.y[0]]);
  parapet([EAST - thick, EAST], [HOUSE.y[1], NORTH_RIGHT - thick]);

  // Railing at the edge of the opening, next to the arrival.
  const edge: Span = [front, SECOND.y[0]];
  box(house, [ARRIVAL - 0.04, ARRIVAL], edge, [ROOF + 0.92, ROOF + 0.97], RAIL);
  for (let i = 0; i <= 8; i++) {
    const y = edge[0] + ((edge[1] - edge[0] - 0.02) * i) / 8;
    box(house, [ARRIVAL - 0.03, ARRIVAL - 0.01], [y, y + 0.02], [ROOF, ROOF + 0.92], RAIL);
  }
  return { stairs, house, panes };
}

/** Parts of the roof slab and of its finish that remain around the stairs, as [x, X, y, Y], given their outer limits. */
export function aroundStairs([x, X]: Span, [y, Y]: Span, [a, A, b, B]: readonly [number, number, number, number]): [number, number, number, number][] {
  const parts: [number, number, number, number][] = [[x, a, y, Y], [a, X, y, b], [a, X, B, Y]];
  if (A < X) parts.push([A, X, b, B]);
  return parts;
}
export const HOUSE_AREA = [...HOUSE.x, ...HOUSE.y] as [number, number, number, number];
