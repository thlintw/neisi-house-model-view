import { BACK, box } from './interior.ts';
import type { Patch } from './planting.ts';

export interface KitchenData {
  palette: { colour: string; steel: boolean }[];
  /** Byte offsets into kitchen.bin. */
  units: {
    name: string;
    vertices: number;
    triangles: number;
    position: number;
    index: number;
    colour: number;
    /** Distance of the fronts from the rear, and the lines between them as [x, x, z, z], in millimetres. */
    front: number;
    seams: number[][];
  }[];
}

type Span = readonly [number, number];
type Run = 'back' | 'right' | 'island';

// Inner faces of the kitchen on the first floor right: back wall, right wall, finished floor.
const ROOM = { back: BACK.right - 0.15, right: 5.28, floor: 0.15 };
/** Room behind the carcasses, as in the catalogue: the worktop reaches 10 mm further back. */
const GAP = 0.01;
const LEG = 0.15;
const BODY = 0.74;
const DEPTH = 0.588;
const WORKTOP = { thickness: 0.01, overhang: 0.012 };
const WALL_UNITS = 1.5;
const STEEL = 0xb9bbbb;
const WOOD = 0xcfae7e;
/**
 * Finished-back island (美背中島) where the bedroom wall was: drawers towards the kitchen, and one
 * continuous 18 mm panel towards the dining room that the worktop covers. `rear` is the back of the carcasses,
 * level with the side of the tall oven unit, so that the island stands in line with it.
 */
const ISLAND = { x: [1.615, 3.715] as Span, rear: 12.815, panel: 0.018, overhang: 0.0045 };
const FRIDGE = 0xc9cdce;
const FRIDGE_Y: Span = [9.87, 10.57];
const SEAM = 0x5d4a33;

/**
 * Units in order along each run, `at` being the left end as seen from the front: x on the back wall,
 * y on the right wall and x (counting down) on the island. The sink is below the back windows, the cooktop on the solid wall beside the
 * right window, and the tall unit on the solid wall in front of it. The corner unit stands 17 cm off
 * the right wall, so that its door clears the drawers of the right run.
 */
const BASE: { name: string; run: Run; at: number; width: number; worktop?: boolean }[] = [
  { name: 'A2-1-600', run: 'back', at: 1.51, width: 0.6, worktop: true },
  { name: 'C1-600', run: 'back', at: 2.11, width: 0.6, worktop: true },
  { name: 'B3-900', run: 'back', at: 2.71, width: 0.9 },
  { name: 'A3-1-600', run: 'back', at: 3.61, width: 0.6, worktop: true },
  { name: 'E1-900-L', run: 'back', at: 4.21, width: 0.9, worktop: true },
  { name: 'A4-900', run: 'right', at: 15.48, width: 0.9 },
  { name: 'A1-250', run: 'right', at: 14.58, width: 0.25, worktop: true },
  { name: 'A3-2-900', run: 'right', at: 14.33, width: 0.9, worktop: true },
  { name: 'H1-600', run: 'right', at: 13.415, width: 0.6 },
  { name: 'A2-1-600', run: 'island', at: 3.715, width: 0.6 },
  { name: 'A3-2-900', run: 'island', at: 3.115, width: 0.9 },
  { name: 'A3-1-600', run: 'island', at: 2.215, width: 0.6 },
];

/** L-shaped kitchen with an island. `hung` holds what plan views leave out: wall units and the hood. */
export function kitchen({ palette, units }: KitchenData, data: ArrayBuffer): { base: Patch; steel: Patch; hung: Patch } {
  const base: Patch = { vertices: [], faces: [] };
  const steel: Patch = { vertices: [], faces: [] };
  const hung: Patch = { vertices: [], faces: [] };

  /** Room coordinates of a point `along` the run, `out` from the wall and `up` from the finished floor. */
  const point = (run: Run, at: number, along: number, out: number, up: number) =>
    run === 'back'
      ? [at + along, ROOM.back - out, ROOM.floor + up]
      : run === 'right'
        ? [ROOM.right - out, at - along, ROOM.floor + up]
        : [at - along, ISLAND.rear + out, ROOM.floor + up];

  function place(name: string, run: Run, at: number, height: number, gap: number, wood: Patch, metal: Patch) {
    const unit = units.find((u) => u.name === name)!;
    const position = new Int16Array(data, unit.position, unit.vertices * 3);
    const index = new Uint16Array(data, unit.index, unit.triangles * 3);
    const colours = new Uint8Array(data, unit.colour, unit.triangles);
    for (let t = 0; t < unit.triangles; t++) {
      const { colour, steel: isSteel } = palette[colours[t]];
      const patch = isSteel ? metal : wood;
      const corners = [0, 1, 2].map((j) => {
        const v = index[t * 3 + j] * 3;
        return point(run, at, position[v] / 10000, gap - position[v + 1] / 10000, height + position[v + 2] / 10000);
      });
      // The Canvas renderer has no shading of its own.
      const [a, b, c] = corners;
      const [u, w] = [b.map((v, k) => v - a[k]), c.map((v, k) => v - a[k])];
      const normal = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]].map(Math.abs);
      const length = Math.hypot(...normal) || 1;
      const shade = (0.88 * normal[0] + 0.94 * normal[1] + normal[2]) / length;
      const rgb = parseInt(colour.slice(1), 16);
      const channel = (shift: number) => Math.min(255, Math.round(((rgb >> shift) & 255) * Math.min(1, shade)));
      for (const corner of corners) {
        patch.faces.push(patch.vertices.length);
        patch.vertices.push(...corner);
      }
      patch.faces.push((0xff000000 | (channel(0) << 16) | (channel(8) << 8) | channel(16)) >>> 0);
    }
    for (const [x, X, z, Z] of unit.seams) {
      const from = run === 'back' ? at + x / 1000 : at - X / 1000;
      const front = gap + unit.front / 1000;
      const half = 0.0015;
      bar(wood, run, [from - half, from + (X - x) / 1000 + half], [front - half, front + 0.001], [height + z / 1000 - half, height + Z / 1000 + half], SEAM);
    }
  }

  /** Box along a run, measured like `point`. */
  function bar(patch: Patch, run: Run, [from, to]: Span, [near, far]: Span, [low, high]: Span, colour: number) {
    const z: Span = [ROOM.floor + low, ROOM.floor + high];
    if (run === 'back') box(patch, [from, to], [ROOM.back - far, ROOM.back - near], z, colour);
    else if (run === 'right') box(patch, [ROOM.right - far, ROOM.right - near], [from, to], z, colour);
    else box(patch, [from, to], [ISLAND.rear + near, ISLAND.rear + far], z, colour);
  }

  const top = LEG + BODY + WORKTOP.thickness;
  const front = GAP + DEPTH;
  const edge = front + WORKTOP.overhang;
  for (const { name, run, at, width, worktop } of BASE) {
    const gap = run === 'island' ? 0 : GAP;
    place(name, run, at, LEG, gap, base, steel);
    const span: Span = run === 'back' ? [at, at + width] : [at - width, at];
    if (worktop) bar(steel, run, span, [0, edge], [top - WORKTOP.thickness, top], STEEL);
    // 25 x 25 mm steel frame and legs under every unit.
    for (const out of [0.03, gap + DEPTH - 0.052]) {
      bar(steel, run, span, [out, out + 0.025], [LEG - 0.025, LEG], STEEL);
      for (const end of [span[0] + 0.01, span[1] - 0.035]) bar(steel, run, [end, end + 0.025], [out, out + 0.025], [0, LEG - 0.025], STEEL);
    }
  }
  // Worktop behind the corner unit, behind the sink, and across the joints of the right run.
  const slab: Span = [top - WORKTOP.thickness, top];
  bar(steel, 'back', [5.11, ROOM.right], [0, edge], slab, STEEL);
  bar(steel, 'back', [2.71, 3.61], [0, GAP], slab, STEEL);
  bar(steel, 'right', [15.48, ROOM.back - edge], [0, edge], slab, STEEL);
  bar(steel, 'right', [13.415, 13.43], [0, edge], slab, STEEL);
  // Filler panels where the two runs meet and beside the tall unit.
  bar(base, 'right', [15.48, ROOM.back - front], [front - 0.03, front - 0.012], [LEG, LEG + BODY], WOOD);
  bar(base, 'right', [13.415, 13.43], [front - 0.018, front], [LEG, LEG + BODY], WOOD);
  // Island: one worktop over all units and the panel behind them.
  bar(steel, 'island', ISLAND.x, [-ISLAND.panel - ISLAND.overhang, DEPTH + WORKTOP.overhang], slab, STEEL);
  bar(base, 'island', ISLAND.x, [-ISLAND.panel, 0], [LEG, LEG + BODY], WOOD);
  // Stand-in for the owner's fridge, 70 x 70 x 175 cm, between the cupboard and the counter of the dining room.
  bar(base, 'right', FRIDGE_Y, [0.03, 0.66], [0.02, 1.75], FRIDGE);
  bar(base, 'right', FRIDGE_Y, [0.665, 0.73], [0.05, 1.14], FRIDGE);
  bar(base, 'right', FRIDGE_Y, [0.665, 0.73], [1.15, 1.75], FRIDGE);
  bar(steel, 'right', [FRIDGE_Y[1] - 0.07, FRIDGE_Y[1] - 0.05], [0.73, 0.765], [0.7, 1.1], STEEL);
  bar(steel, 'right', [FRIDGE_Y[1] - 0.07, FRIDGE_Y[1] - 0.05], [0.73, 0.765], [1.19, 1.5], STEEL);

  place('wall-doors-600', 'back', 4.67, WALL_UNITS, 0, hung, hung);
  // Simple hood over the cooktop. The catalogue has none, so this one is only a stand-in.
  bar(hung, 'right', [14.655, 15.405], [0, 0.5], [1.6, 1.66], STEEL);
  bar(hung, 'right', [14.88, 15.18], [0, 0.28], [1.66, 3.16 - ROOM.floor], STEEL);

  return { base, steel, hung };
}
