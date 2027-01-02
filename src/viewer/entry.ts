import { box, FACADE, PAINT, PARTY_WALL, windowWall, type Opening } from './interior.ts';
import type { Patch } from './planting.ts';
import type { Span } from './shapes.ts';

const FRAME = 0xe1e1e1;
const WHITE = 0xf1efea;
const IRON = 0x3c4245;
const OAK = [0xdfc198, 0xd9ba90, 0xe2c69f];

const HEIGHT: Span = [0.12, 3.16];
const FLOOR = 0.13;
/** Front wall of the living room, in measured coordinates like everything here: white stone outside, painted inside. */
const FRONT = { x: [PARTY_WALL[0] - 0.012, 5.395] as Span, outside: [1.015, 1.08] as Span, inside: [1.08, 1.15] as Span };
/** The only opening in it, with the sizes taken from photos of the front: four lights below a row of smaller ones. */
export const FRONT_WINDOW: Opening = { at: [1.42, 4.05], z: [0.9, 2.6], lights: 4, transom: 2.02, frame: 0.07 };
/** The front of the left house stands back. The front door is in the side of that step, as on the floor plan, and leads from the porch into the living room. */
const STEP: Span = [1.15, 2.58];
/** Its opening stays clear of the front wall and of the pier beside the garage. */
const DOOR = { y: [1.24, 2.2] as Span, head: 2.36 };

const empty = (): Patch => ({ vertices: [], faces: [] });

/** Front wall of the living room and the front door. `lintel` goes with the ceiling, so that the plan shows the doorway. */
export function entry(): { wall: Patch; lintel: Patch; door: Patch; panes: Patch } {
  const [wall, lintel, door, panes] = [empty(), empty(), empty(), empty()];
  const { at, z } = FRONT_WINDOW;

  windowWall(wall, panes, true, FRONT.x, FRONT.outside, HEIGHT, [FRONT_WINDOW], FRONT.outside[0], 1, 0.03, 0x5f757c);
  const room: Span = [PARTY_WALL[1], 5.245];
  for (const [x, height] of [[[room[0], at[0]], HEIGHT], [[at[1], room[1]], HEIGHT], [at, [HEIGHT[0], z[0]]], [at, [z[1], HEIGHT[1]]]] as [Span, Span][]) box(wall, x, FRONT.inside, height, PAINT);
  // Sills outside and inside, and the skirting board.
  box(wall, [at[0] - 0.04, at[1] + 0.04], [FRONT.outside[0] - 0.05, FRONT.outside[0] + 0.02], [z[0] - 0.035, z[0]], FRAME);
  box(wall, [at[0] - 0.03, at[1] + 0.03], [FRONT.inside[0], FRONT.inside[1] + 0.03], [z[0] - 0.02, z[0] + 0.004], WHITE);
  box(wall, room, [FRONT.inside[1], FRONT.inside[1] + 0.012], [FLOOR, FLOOR + 0.1], WHITE);

  // Side of the step: the same two layers around the doorway.
  const [x, X] = PARTY_WALL;
  const skin: Span = [x - 0.012, x + 0.06];
  const core: Span = [x + 0.06, X];
  for (const y of [[STEP[0], DOOR.y[0]], [DOOR.y[1], STEP[1]]] as Span[]) {
    box(wall, skin, [y[0], Math.min(y[1], 2.5)], HEIGHT, FACADE, false);
    box(wall, core, y, HEIGHT, PAINT);
  }
  box(lintel, skin, DOOR.y, [DOOR.head, HEIGHT[1]], FACADE, false);
  box(lintel, core, DOOR.y, [DOOR.head, HEIGHT[1]], PAINT);

  // White frame, a little proud of the wall on both sides.
  const depth: Span = [x - 0.03, X + 0.012];
  const jamb = 0.055;
  for (const y of [[DOOR.y[0], DOOR.y[0] + jamb], [DOOR.y[1] - jamb, DOOR.y[1]]] as Span[]) box(wall, depth, y, [FLOOR, DOOR.head], FRAME);
  box(lintel, depth, DOOR.y, [DOOR.head - jamb, DOOR.head], FRAME);
  box(wall, depth, DOOR.y, [HEIGHT[0], FLOOR + 0.02], 0xb9b6ae);

  // Leaf of light oak boards, hung at the front and with a long handle at the back.
  const leaf: Span = [DOOR.y[0] + jamb + 0.004, DOOR.y[1] - jamb - 0.004];
  const tall: Span = [FLOOR + 0.026, DOOR.head - jamb - 0.004];
  box(door, [x + 0.032, x + 0.075], leaf, tall, 0xa98d66);
  const boards = 7;
  const width = (leaf[1] - leaf[0]) / boards;
  for (let i = 0; i < boards; i++) box(door, [x + 0.026, x + 0.081], [leaf[0] + i * width + 0.002, leaf[0] + (i + 1) * width - 0.002], tall, OAK[(i * 2) % 3]);
  const grip: Span = [leaf[1] - 0.1, leaf[1] - 0.072];
  for (const [from, to] of [[x - 0.028, x + 0.026], [x + 0.081, x + 0.135]]) {
    const outside = to < x + 0.05;
    box(wall, outside ? [from, from + 0.02] : [to - 0.02, to], grip, [0.9, 1.75], IRON);
    for (const z of [0.97, 1.66]) box(wall, [from, to], [grip[0] + 0.006, grip[1] - 0.006], [z, z + 0.02], IRON);
  }
  return { wall, lintel, door, panes };
}
