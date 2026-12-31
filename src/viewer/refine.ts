import { canopy } from './canopy.ts';
import { carFaces, type CarMesh } from './cars.ts';
import { dining, diningHung } from './dining.ts';
import { elders, eldersCeiling } from './elders.ts';
import { storage } from './furniture.ts';
import { garage, garageCeiling } from './garage.ts';
import { BACK, interior, KITCHEN_X, PARTY_WALL } from './interior.ts';
import { kitchen, type KitchenData } from './kitchen.ts';
import { ceilingLights, rooms as upperRooms } from './rooms.ts';
import { kitchenware, kitchenwareHung } from './kitchenware.ts';
import { laundry, laundryCeiling } from './laundry.ts';
import { living, livingCeiling } from './living.ts';
import { lounge } from './lounge.ts';
import { master, masterCeiling } from './master.ts';
import { music } from './music.ts';
import { storeroom } from './storeroom.ts';
import { suite, upperSuites } from './suite.ts';
import { wallArt } from './wallArt.ts';
import { workshop } from './workshop.ts';
import { CEILING_LAMPS, outdoorLamps } from './outdoor.ts';
import { rightStudy } from './rightStudy.ts';
import { shutter } from './shutter.ts';
import { tatami } from './tatami.ts';
import { paintFront } from './terrazzo.ts';
import { hedge, treeLeaves, type Patch } from './planting.ts';

export interface Model {
  /** Vertex coordinates, three per vertex. */
  points: Float32Array;
  /** Four values per triangle: three offsets into `points` and an ABGR colour. */
  faces: Uint32Array;
  /** Named [start, end) ranges into `faces`, in draw order. */
  parts: Record<string, [number, number]>;
  /** A 1 for each triangle of the terrazzo walls. */
  stone: Uint8Array;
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

/** Applies the V18 building changes, the V19 planting, the V21 cars and the V22 interior, V23 windows and V25 kitchen to the V16 mesh. */
export function refine(source: Float32Array, faces: Uint32Array, cars: CarMesh[], kitchenData: KitchenData, kitchenBuffer: ArrayBuffer): Model {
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
  // Move the back of the building to the measured wall lengths.
  const extend = (a: number, back: number) =>
    move(a, a + 12, (i) => {
      if (points[i + 1] > 9) points[i + 1] = back;
    });
  extend(0, BACK.kitchen + 0.25);
  for (const a of [8308, 8332, 42992, 43040, 43312]) extend(a, BACK.left);
  for (const a of [8320, 43004, 43324]) extend(a, BACK.right);
  extend(43348, BACK.left - 0.35);
  // Keep the garage pier below the second floor.
  move(12, 24, (i) => {
    if (points[i + 2] > 3) points[i + 2] = 3.16;
  });
  move(43336, 43348, (i) => {
    if (points[i] > 0) points[i] = KITCHEN_X;
    points[i + 1] += BACK.left - 14.44;
  });
  // The roofs of the stepped rear wings continue the deck.
  for (const a of [125076, 125100]) {
    for (let i = a; i < a + 12; i++) faces[i * 4 + 3] = faces[43040 * 4 + 3];
    move(a, a + 12, (i) => {
      const wing = a === 125076 ? [KITCHEN_X, PARTY_WALL[1], BACK.kitchen] : [PARTY_WALL[1], 5.445, BACK.right];
      points[i] = points[i] < (wing[0] + wing[1]) / 2 ? wing[0] : wing[1];
      points[i + 1] = points[i + 1] < 15 ? BACK.left : wing[2];
      points[i + 2] = points[i + 2] > 6.5 ? 6.81 : 6.63;
    });
  }

  // Move the two front agave pots back to make room for the hedge.
  move(114604, 117826, (i) => (points[i + 1] += 0.2));
  move(117826, 121048, (i) => {
    points[i] -= 0.28;
    points[i + 1] += 0.5;
  });

  // Paint the first floor front wall the same off-white as the balcony above it.
  for (let i = 195752; i < 195788; i++) faces[i * 4 + 3] = faces[9404 * 4 + 3];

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
  const inner = PARTY_WALL[1] - 0.18;
  wall(KITCHEN_X, BACK.left - 0.18, KITCHEN_X + 0.18, BACK.kitchen);
  wall(KITCHEN_X + 0.18, BACK.kitchen - 0.18, PARTY_WALL[1], BACK.kitchen);
  wall(inner, BACK.right - 0.18, PARTY_WALL[1], BACK.kitchen - 0.18);
  wall(PARTY_WALL[1], BACK.right - 0.18, 5.25, BACK.right);
  const append = (patch: Patch) => {
    const base = points.length + vertices.length;
    for (const value of patch.vertices) vertices.push(value);
    return patch.faces.map((value, i) => (i % 4 === 3 ? value : base + value));
  };
  const leaves = append(treeLeaves(points, faces));
  const shrubs = append(hedge(faces));
  const vehicles = append(carFaces(cars));
  const rooms = interior();
  const outside = outdoorLamps();
  const units = kitchen(kitchenData, kitchenBuffer);
  const additions: Record<string, number[]> = {
    main: append(rooms.main),
    upper: [...append(rooms.upper), ...append(livingCeiling()), ...append(diningHung()), ...append(eldersCeiling()), ...append(laundryCeiling()), ...append(garageCeiling())],
    front: append(outside.yard),
    shutter: append(shutter()),
    roof: [...indices, ...append(rooms.roof), ...append(ceilingLights()), ...append(masterCeiling())],
    panes: append(rooms.panes),
    patterned: append(rooms.patterned),
    kitchen: [...append(units.base), ...append(kitchenware())],
    kitchenSteel: append(units.steel),
    kitchenHung: [...append(units.hung), ...append(kitchenwareHung())],
    living: [...append(dining()), ...append(suite()), ...append(elders()), ...append(laundry()), ...append(storeroom()), ...append(wallArt()), ...append(living()), ...append(storage()), ...append(garage())],
    livingUpper: [...append(upperSuites()), ...append(tatami()), ...append(master()), ...append(upperRooms()), ...append(music()), ...append(lounge()), ...append(workshop()), ...append(rightStudy())],
    canopy: append(canopy()),
    plants: [...leaves, ...append(outside.garden)],
    cars: vehicles,
    hedge: shrubs,
  };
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
    for (const value of additions[name] ?? []) all.push(value);
    parts[name] = [begin, all.length];
  }
  for (const [name, [start, end]] of Object.entries(V16_PARTS)) {
    const a = start / 4;
    const b = end / 4;
    // The left outer wall upstairs, the old staircase, the first floor wall between the houses, the wide floor boards, the painted-on windows, the empty second floor and the solid rear blocks give way to the interior.
    if (name === 'main') segment(name, [a, 8344]);
    else if (name === 'upper') segment(name, [a, 9440], [9656, 9776], [10280, 10292], [17492, 17864], [34664, 35372], [42572, 42944], [43004, 43016]);
    else if (name === 'rear') continue;
    // The V35 sunshade replaces the canopy over the garage entrance.
    else if (name === 'cars' || name === 'canopy') segment(name);
    // Only the curtains; the sofa, the table and the lamp are replaced.
    else if (name === 'living') segment(name, [200088, 201560], [202172, b]);
    // Plain wall without the V16 cladding boards.
    else if (name === 'front') segment(name, [a, 195788], [196196, 196256], [196448, b]);
    else if (name === 'roof') segment(name, [a, b], [125076, 125088], [125100, 125112]);
    else segment(name, [a, b]);
  }
  segment('hedge');
  segment('shutter');
  segment('livingUpper');
  segment('kitchen');
  segment('kitchenSteel');
  segment('kitchenHung');
  segment('oak', [196256, 196400]);
  segment('panes');
  segment('patterned');
  segment('crystal', [10292, 17492], [17864, 34664], [35372, 42572]);
  const result = new Uint32Array(all);

  for (let i = parts.roof[0]; i < parts.roof[1]; i += 4)
    if ([0, 1, 2].every((j) => Math.abs(points[result[i + j] + 2] - 6.81) < 0.001)) result[i + 3] = 0xff87988a;
  // Opal glass for the ceiling lamps in front of the house, which are timber coloured in V16.
  const { spots, radius, levels, thick, colour } = CEILING_LAMPS;
  const opal = (0xff000000 | ((colour & 255) << 16) | (colour & 0xff00) | (colour >> 16)) >>> 0;
  const inLamp = (v: number) => {
    const [x, y, z] = [points[v], points[v + 1], points[v + 2]];
    return levels.some((low) => z > low - 0.005 && z < low + thick + 0.005) && spots.some(([u, w]) => Math.hypot(x - u, y - w) < radius + 0.005);
  };
  for (const part of ['upper', 'roof'])
    for (let i = parts[part][0]; i < parts[part][1]; i += 4) if (inLamp(result[i]) && inLamp(result[i + 1]) && inLamp(result[i + 2])) result[i + 3] = opal;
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
  return { points, faces: result, parts, stone: paintFront(points, result, parts), cars };
}
