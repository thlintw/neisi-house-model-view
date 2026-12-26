import { add, cross, len, mul, sub, type Vec3 } from './math.ts';

/** Triangles to append to a model: coordinates, and faces offset from the first new vertex. */
export interface Patch {
  vertices: number[];
  /** Three offsets into `vertices` and an ABGR colour per triangle. */
  faces: number[];
}

/** Deterministic random numbers, so the plants look the same on every visit. */
function random(seed: number) {
  let state = seed;
  return () => (state = (state * 16807) % 2147483647) / 2147483647;
}

function pushTriangle(patch: Patch, corners: Vec3[], colour: number) {
  for (const corner of corners) {
    patch.faces.push(patch.vertices.length);
    patch.vertices.push(...corner);
  }
  patch.faces.push(colour);
}

// Leaf clusters of the two trees beside the gravel, as V16 triangle ranges with their centres.
const LOWER_LEAVES = { range: [45064, 49552], centre: [6.44, -2.61, 4.48] as Vec3 };
const UPPER_LEAVES = { range: [77596, 80484], centre: [6.18, -3.39, 5.21] as Vec3 };

// Tips of the branches that have no leaves in V16. They all lean towards the house entrance.
const BARE_TIPS: { source: typeof LOWER_LEAVES; tip: Vec3; turn: number; scale: number }[] = [
  { source: LOWER_LEAVES, tip: [5.14, -2.1, 3.92], turn: 2.6, scale: 0.86 },
  { source: LOWER_LEAVES, tip: [5.76, -3.34, 4.5], turn: 4.1, scale: 0.86 },
  { source: LOWER_LEAVES, tip: [4.95, -2.73, 4.14], turn: 3.4, scale: 0.9 },
  { source: LOWER_LEAVES, tip: [5.49, -1.89, 3.75], turn: 1.7, scale: 0.8 },
  { source: UPPER_LEAVES, tip: [5.41, -2.81, 5.5], turn: 2.9, scale: 1.05 },
  { source: UPPER_LEAVES, tip: [5.81, -3.6, 5.18], turn: 4.6, scale: 1 },
  { source: UPPER_LEAVES, tip: [5.29, -3.21, 5.03], turn: 3.7, scale: 1.05 },
  { source: UPPER_LEAVES, tip: [5.64, -2.67, 5.2], turn: 1.2, scale: 1 },
];

/** Fills in the missing half of the tree crowns by copying existing leaf clusters to the bare tips. */
export function treeLeaves(points: Float32Array, faces: Uint32Array): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  for (const { source, tip, turn, scale } of BARE_TIPS) {
    const cos = Math.cos(turn) * scale;
    const sin = Math.sin(turn) * scale;
    for (let i = source.range[0] * 4; i < source.range[1] * 4; i += 4) {
      const corners = [0, 1, 2].map((j): Vec3 => {
        const v = faces[i + j];
        const [x, y, z] = sub([points[v], points[v + 1], points[v + 2]], source.centre);
        return add(tip, [x * cos - y * sin, x * sin + y * cos, z * scale]);
      });
      pushTriangle(patch, corners, faces[i + 3]);
    }
  }
  return patch;
}

const HEDGE = {
  /** Along the street edge of the gravel, inside the plot. */
  from: 1.86,
  to: 5.36,
  y: -3.66,
  ground: 0.12,
  /** Overall height in metres, including the outermost leaves. */
  height: 1.8,
  halfDepth: 0.21,
  shrubs: 7,
  leavesPerShrub: 2000,
};

/** A row of upright privacy shrubs, coloured like the existing trees. */
export function hedge(faces: Uint32Array): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const rand = random(1807);
  const between = (low: number, high: number) => low + (high - low) * rand();
  const [first, last] = LOWER_LEAVES.range;
  const leafColour = () => faces[(first + Math.floor(rand() * (last - first))) * 4 + 3];
  const spacing = (HEDGE.to - HEDGE.from) / HEDGE.shrubs;

  for (let s = 0; s < HEDGE.shrubs; s++) {
    const cx = HEDGE.from + spacing * (s + 0.5);
    const height = HEDGE.height - 0.06 - between(0, 0.07);
    const rx = spacing * 0.54;
    const ry = HEDGE.halfDepth * between(0.92, 1);

    /** Point on the shrub: t is the height fraction, inset 1 is the surface. */
    const at = (angle: number, t: number, inset: number): Vec3 => {
      // A squarish outline keeps neighbouring shrubs touching; the shoulders and foot are rounded.
      const c = Math.cos(angle);
      const n = Math.sin(angle);
      const outline = inset / (Math.abs(c) ** 3 + Math.abs(n) ** 3) ** (1 / 3);
      const taper = Math.min(1, 0.86 + t * 0.9) * (t > 0.86 ? Math.sqrt(1 - 0.6 * ((t - 0.86) / 0.14) ** 2) : 1);
      return [cx + rx * outline * taper * c, HEDGE.y + ry * outline * taper * n, HEDGE.ground + height * t];
    };

    // Dark core, so that gaps between leaves do not show daylight.
    const rings = [0.01, 0.3, 0.6, 0.86, 0.95];
    const sides = 12;
    const step = (Math.PI * 2) / sides;
    for (let k = 0; k < sides; k++) {
      for (let r = 1; r < rings.length; r++) {
        const a = at(k * step, rings[r - 1], 0.62);
        const b = at((k + 1) * step, rings[r - 1], 0.62);
        const c = at((k + 1) * step, rings[r], 0.62);
        const d = at(k * step, rings[r], 0.62);
        pushTriangle(patch, [a, b, c], 0xff223527);
        pushTriangle(patch, [a, c, d], 0xff223527);
      }
      pushTriangle(patch, [at(k * step, 0.95, 0.62), at((k + 1) * step, 0.95, 0.62), at(0, 0.95, 0)], 0xff223527);
    }

    for (let i = 0; i < HEDGE.leavesPerShrub; i++) {
      // Even spacing along the outline: the long street and garden sides get more leaves than the ends.
      const angle = Math.atan2(between(-1, 1), between(-1, 1));
      const top = rand() < 0.16;
      const base = top ? at(angle, between(0.95, 1), Math.sqrt(rand())) : at(angle, between(0.015, 0.99), between(0.66, 1));
      const outward: Vec3 = top ? [0, 0, 1] : [Math.cos(angle), Math.sin(angle), 0.35];
      const jitter: Vec3 = [between(-0.8, 0.8), between(-0.8, 0.8), between(-0.5, 0.7)];
      const direction = add(outward, jitter);
      const length = between(0.085, 0.145);
      const axis = mul(direction, length / len(direction));
      const across = cross(axis, [between(-1, 1), between(-1, 1), between(-1, 1)]);
      const half = mul(across, (length * between(0.26, 0.36)) / Math.max(1e-6, len(across)));
      const fold = cross(half, axis);
      const middle = add(add(base, mul(axis, 0.45)), mul(fold, (length * 0.1) / Math.max(1e-6, len(fold))));
      const tip = add(base, axis);
      // Keep leaves within the overall height, above the gravel and inside the plot.
      const corners = [base, tip, add(middle, half), sub(middle, half)].map(
        ([x, y, z]): Vec3 => [Math.min(5.43, x), Math.max(-3.94, y), Math.min(HEDGE.ground + HEDGE.height, Math.max(HEDGE.ground, z))],
      );
      const colour = leafColour();
      pushTriangle(patch, [corners[0], corners[2], corners[1]], colour);
      pushTriangle(patch, [corners[0], corners[1], corners[3]], colour);
    }
  }
  return patch;
}
