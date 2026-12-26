import { carFaces, type CarMesh } from './cars.ts';
import { hedge, treeLeaves, type Patch } from './planting.ts';

export interface Model {
  /** Vertex coordinates, three per vertex. */
  points: Float32Array;
  /** Four values per triangle: three offsets into `points` and an ABGR colour. */
  faces: Uint32Array;
  /** Named [start, end) ranges into `faces`, in draw order. */
  parts: Record<string, [number, number]>;
  /** Smooth, indexed version of the 'cars' part. */
  cars: CarMesh[];
}

// Triangle ranges of the V16 mesh, as offsets into its face array.
const V16_PARTS: Record<string, [number, number]> = {
  main: [0, 35632], beam: [35632, 36480], upper: [36480, 172160], roof: [172160, 180112],
  plants: [180112, 484192], canopy: [484192, 500256], rear: [500256, 500496], road: [500496, 517968],
  neighbors: [517968, 609152], opposite: [609152, 670544], cars: [670544, 782960], glass: [782960, 783008],
  front: [783008, 787232], living: [787232, 808688],
};

/** Applies the V18 building changes, the V19 planting and the V21 cars to the V16 mesh. */
export function refine(source: Float32Array, faces: Uint32Array, cars: CarMesh[]): Model {
  // Give every triangle its own vertices so they can be moved independently.
  let points = new Float32Array((faces.length / 4) * 9);
  let cursor = 0;
  for (let i = 0; i < faces.length; i++)
    if (i % 4 !== 3) {
      const v = faces[i];
      faces[i] = cursor;
      for (let j = 0; j < 3; j++) points[cursor++] = source[v + j];
    }

  const ids = (a: number, b: number) => {
    const set = new Set<number>();
    for (let i = a * 4; i < b * 4; i += 4) for (let j = 0; j < 3; j++) set.add(faces[i + j]);
    return set;
  };
  const move = (a: number, b: number, fn: (i: number) => void) => {
    for (const i of ids(a, b)) fn(i);
  };
  const lift = (i: number) => (points[i + 2] += 0.22);
  move(43040, 43312, lift);
  move(44908, 45028, lift);
  move(43348, 43360, lift);
  move(8908, 43040, (i) => {
    if (points[i + 2] > 6.32) lift(i);
  });
  move(43312, 43336, (i) => {
    if (points[i + 1] < 1) points[i + 1] = -0.085;
  });
  move(43324, 43336, (i) => {
    if (points[i + 1] > 14) points[i + 1] = 17.51;
  });
  move(43336, 43348, (i) => {
    if (points[i] > 0) points[i] = -3.38;
  });
  // Extend the deck over the stepped rear wings.
  for (const a of [125076, 125100])
    move(a, a + 12, (i) => {
      points[i + 2] = points[i + 2] > 6.5 ? 6.81 : 6.41;
      if (points[i + 1] < 15) points[i + 1] = 14.49;
      if (a === 125100) points[i] = points[i] < 1 ? 0.32 : 5.445;
    });

  // Move the two front agave pots back to make room for the hedge.
  move(114604, 117826, (i) => (points[i + 1] += 0.2));
  move(117826, 121048, (i) => {
    points[i] -= 0.28;
    points[i + 1] += 0.5;
  });

  // Parapet walls, joined to the roof part below.
  const vertices: number[] = [];
  const indices: number[] = [];
  function wall(x: number, y: number, X: number, Y: number) {
    const base = points.length + vertices.length;
    for (const z of [6.78, 7.35]) for (const v of [y, Y]) for (const u of [x, X]) vertices.push(u, v, z);
    const sides = [[0, 2, 3, 1, 0xffaeaeb0], [4, 5, 7, 6, 0xffeeeef1], [0, 1, 5, 4, 0xffd6dfe3], [2, 6, 7, 3, 0xffbec9cd], [0, 4, 6, 2, 0xffb8c2c6], [1, 3, 7, 5, 0xffc8d2d6]];
    for (const [a, b, c, d, colour] of sides)
      for (const triangle of [[a, b, c], [a, c, d]]) indices.push(...triangle.map((n) => base + 3 * n), colour);
  }
  wall(-3.38, 14.26, -3.2, 18.9);
  wall(-3.2, 18.72, 0.32, 18.9);
  wall(0.14, 17.33, 0.32, 18.72);
  wall(0.32, 17.33, 5.25, 17.51);
  const append = (patch: Patch) => {
    const base = points.length + vertices.length;
    for (const value of patch.vertices) vertices.push(value);
    return patch.faces.map((value, i) => (i % 4 === 3 ? value : base + value));
  };
  const leaves = append(treeLeaves(points, faces));
  const shrubs = append(hedge(faces));
  const vehicles = append(carFaces(cars));
  const extended = new Float32Array(points.length + vertices.length);
  extended.set(points);
  extended.set(vertices, points.length);
  points = extended;

  // Rebuild the face array, dropping replaced triangles and regrouping parts.
  const all: number[] = [];
  const parts: Model['parts'] = {};
  function segment(name: string, ...ranges: [number, number][]) {
    const begin = all.length;
    for (const [a, b] of ranges) for (let i = a * 4; i < b * 4; i++) all.push(faces[i]);
    if (name === 'roof') all.push(...indices);
    if (name === 'plants') for (const value of leaves) all.push(value);
    if (name === 'cars') for (const value of vehicles) all.push(value);
    if (name === 'hedge') for (const value of shrubs) all.push(value);
    parts[name] = [begin, all.length];
  }
  for (const [name, [start, end]] of Object.entries(V16_PARTS)) {
    const a = start / 4;
    const b = end / 4;
    if (name === 'upper') segment(name, [a, 10292], [17492, 17864], [34664, 35372], [42572, b]);
    else if (name === 'cars') segment(name);
    else if (name === 'living') segment(name, [200088, b]);
    else if (name === 'front') segment(name, [a, 196256], [196448, b]);
    else if (name === 'rear') segment(name, [125064, 125076], [125088, 125100], [125112, b]);
    else if (name === 'roof') segment(name, [a, b], [125076, 125088], [125100, 125112]);
    else segment(name, [a, b]);
  }
  segment('hedge');
  segment('oak', [196256, 196400]);
  segment('crystal', [10292, 17492], [17864, 34664], [35372, 42572]);
  const result = new Uint32Array(all);

  for (let i = parts.roof[0]; i < parts.roof[1]; i += 4)
    if ([0, 1, 2].every((j) => Math.abs(points[result[i + j] + 2] - 6.81) < 0.001)) result[i + 3] = 0xff87988a;
  for (let i = parts.oak[0]; i < parts.oak[1]; i += 4) {
    const shade = (Math.floor((i - parts.oak[0]) / 48) * 7) % 13;
    result[i + 3] = 0xff98c1df + shade * 65793;
  }
  for (let i = parts.crystal[0]; i < parts.crystal[1]; i += 4) {
    const corners = [result[i], result[i + 1], result[i + 2]];
    const extent = (axis: number) => {
      const values = corners.map((c) => points[c + axis]);
      return Math.max(...values) - Math.min(...values);
    };
    result[i + 3] = extent(0) > 0.15 && extent(2) > 0.15 ? 0xffe8ede8 : 0xffb8bcb3;
  }
  return { points, faces: result, parts, cars };
}
