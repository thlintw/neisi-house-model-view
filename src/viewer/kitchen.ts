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
type Run = 'back' | 'right';

// Inner faces of the kitchen on the first floor right: back wall, right wall, bedroom wall, finished floor.
const ROOM = { back: BACK.right - 0.15, right: 5.28, front: 12.81, floor: 0.15 };
/** Room behind the carcasses, as in the catalogue: the worktop reaches 10 mm further back. */
const GAP = 0.01;
const LEG = 0.15;
const BODY = 0.74;
const DEPTH = 0.588;
const WORKTOP = { thickness: 0.01, overhang: 0.012 };
const WALL_UNITS = 1.5;
const STEEL = 0xb9bbbb;
const WOOD = 0xcfae7e;
const SEAM = 0x5d4a33;

/**
 * Units in order along each run, `at` being the left end as seen from the front: x on the back wall,
 * y on the right wall. The corner unit stands 17 cm off the back wall, so that its door clears the
 * drawers of the back run. The empty stretch left of x = 2.26 is for a fridge.
 */
const BASE: { name: string; run: Run; at: number; width: number; worktop?: boolean }[] = [
  { name: 'H1-600', run: 'back', at: 2.26, width: 0.6 },
  { name: 'A1-300', run: 'back', at: 2.86, width: 0.3, worktop: true },
  { name: 'A4-900', run: 'back', at: 3.16, width: 0.9 },
  { name: 'A3-1-600', run: 'back', at: 4.06, width: 0.6, worktop: true },
  { name: 'E1-900-R', run: 'right', at: 15.93, width: 0.9, worktop: true },
  { name: 'B3-900', run: 'right', at: 15.03, width: 0.9 },
  { name: 'C1-600', run: 'right', at: 14.13, width: 0.6, worktop: true },
  { name: 'A2-1-600', run: 'right', at: 13.53, width: 0.6, worktop: true },
];
const HUNG: { name: string; run: Run; at: number; height: number }[] = [
  { name: 'wall-doors-600', run: 'back', at: 4.06, height: WALL_UNITS },
  { name: 'I1-600', run: 'back', at: 4.67, height: WALL_UNITS },
  { name: 'I3-1200', run: 'right', at: 15.3, height: WALL_UNITS },
  { name: 'I3-1200', run: 'right', at: 15.3, height: WALL_UNITS + 0.36 },
  { name: 'rail-1200', run: 'right', at: 15.3, height: WALL_UNITS - 0.09 },
  { name: 'wall-doors-600', run: 'right', at: 14.09, height: WALL_UNITS },
  { name: 'wall-doors-600', run: 'right', at: 13.49, height: WALL_UNITS },
];

/** L-shaped kitchen. `hung` holds what plan views leave out: wall units and the hood. */
export function kitchen({ palette, units }: KitchenData, data: ArrayBuffer): { base: Patch; steel: Patch; hung: Patch } {
  const base: Patch = { vertices: [], faces: [] };
  const steel: Patch = { vertices: [], faces: [] };
  const hung: Patch = { vertices: [], faces: [] };

  /** Room coordinates of a point `along` the run, `out` from the wall and `up` from the finished floor. */
  const point = (run: Run, at: number, along: number, out: number, up: number) =>
    run === 'back' ? [at + along, ROOM.back - out, ROOM.floor + up] : [ROOM.right - out, at - along, ROOM.floor + up];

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
    else box(patch, [ROOM.right - far, ROOM.right - near], [from, to], z, colour);
  }

  const top = LEG + BODY + WORKTOP.thickness;
  const front = GAP + DEPTH;
  const edge = front + WORKTOP.overhang;
  for (const { name, run, at, width, worktop } of BASE) {
    place(name, run, at, LEG, GAP, base, steel);
    const span: Span = run === 'back' ? [at, at + width] : [at - width, at];
    if (worktop) bar(steel, run, span, [0, edge], [top - WORKTOP.thickness, top], STEEL);
    // 25 x 25 mm steel frame and legs under every unit.
    for (const out of [0.03, front - 0.052]) {
      bar(steel, run, span, [out, out + 0.025], [LEG - 0.025, LEG], STEEL);
      for (const end of [span[0] + 0.01, span[1] - 0.035]) bar(steel, run, [end, end + 0.025], [out, out + 0.025], [0, LEG - 0.025], STEEL);
    }
  }
  // Worktop across the corner joint, behind the corner unit, behind the sink, and up to the bedroom wall.
  bar(steel, 'back', [4.66, ROOM.right - edge], [0, edge], [top - WORKTOP.thickness, top], STEEL);
  bar(steel, 'right', [15.93, ROOM.back], [0, edge], [top - WORKTOP.thickness, top], STEEL);
  bar(steel, 'right', [14.13, 15.03], [0, GAP], [top - WORKTOP.thickness, top], STEEL);
  bar(steel, 'right', [ROOM.front, 12.93], [0, edge], [top - WORKTOP.thickness, top], STEEL);
  // Filler panels: at the bedroom wall, and where the two runs meet.
  bar(base, 'right', [ROOM.front, 12.93], [front - 0.018, front], [LEG, LEG + BODY], WOOD);
  bar(base, 'back', [4.66, ROOM.right - front], [front - 0.03, front - 0.012], [LEG, LEG + BODY], WOOD);

  for (const { name, run, at, height } of HUNG) place(name, run, at, height, 0, hung, hung);
  // Simple hood over the cooktop. The catalogue has none, so this one is only a stand-in.
  bar(hung, 'back', [3.16, 4.06], [0, 0.5], [1.6, 1.66], STEEL);
  bar(hung, 'back', [3.46, 3.76], [0, 0.28], [1.66, 3.16 - ROOM.floor], STEEL);

  return { base, steel, hung };
}
