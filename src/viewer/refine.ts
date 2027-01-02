import { barWindow } from './barWindow.ts';
import { canopy } from './canopy.ts';
import { dining, diningHung } from './dining.ts';
import { entry } from './entry.ts';
import { elders, eldersCeiling } from './elders.ts';
import { storage } from './furniture.ts';
import { agaves, frontGarden } from './frontGarden.ts';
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
import { aroundStairs, FINISH_SIDES, HOUSE_AREA, rooftop, STAIRWELL } from './rooftop.ts';
import { shutter } from './shutter.ts';
import { furnished, surveyed, surveyedParty } from './survey.ts';
import { tatami } from './tatami.ts';
import { paintFront } from './terrazzo.ts';
import type { Vec3 } from './math.ts';
import type { Patch } from './planting.ts';

export interface Model {
  /** Vertex coordinates, three per vertex. */
  points: Float32Array;
  /** Four values per triangle: three offsets into `points` and an ABGR colour. */
  faces: Uint32Array;
  /** Named [start, end) ranges into `faces`, in draw order. */
  parts: Record<string, [number, number]>;
  /** A 1 for each triangle of the terrazzo walls. */
  stone: Uint8Array;
}

// Triangle ranges of the V16 mesh, as offsets into its face array.
const V16_PARTS: Record<string, [number, number]> = {
  main: [0, 35632], beam: [35632, 36480], upper: [36480, 172160], roof: [172160, 180112],
  plants: [180112, 484192], canopy: [484192, 500256], rear: [500256, 500496], road: [500496, 517968],
  neighbors: [517968, 609152], opposite: [609152, 670544], cars: [670544, 782960], glass: [782960, 783008],
  front: [783008, 787232], living: [787232, 808688],
};

/** First triangles of the boxes for the roof slab, where the roof part begins, for the parapets on three sides, which rooftop.ts replaces, and for the finish. */
const [SLAB, PARAPETS, FINISH] = [43040, 43312, 43348];

/** Applies the V18 building changes, the V19 planting, the V22 interior, V23 windows and V25 kitchen to the V16 mesh. */
export function refine(source: Float32Array, faces: Uint32Array, kitchenData: KitchenData, kitchenBuffer: ArrayBuffer): Model {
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
  // Move the back of the building to the measured wall lengths.
  const extend = (a: number, back: number) =>
    move(a, a + 12, (i) => {
      if (points[i + 1] > 9) points[i + 1] = back;
    });
  extend(0, BACK.kitchen + 0.25);
  for (const a of [8308, 8332, 42992, 43040]) extend(a, BACK.left);
  for (const a of [8320, 43004]) extend(a, BACK.right);
  extend(43348, BACK.left - 0.35);
  // The floor of the left house ends within the wall between the houses, so that its front stays in line with the garage.
  move(8308, 8320, (i) => {
    if (points[i] > 0) points[i] = 0.32;
  });
  // Keep the garage pier below the second floor, and end it at the inside of the garage front, so that it stays clear of the car.
  move(12, 24, (i) => {
    if (points[i + 2] > 3) points[i + 2] = 3.16;
    if (points[i + 1] > 1.5) points[i + 1] = 1.03;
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

  // Paint the first floor front wall the same off-white as the balcony above it.
  for (let i = 195752; i < 195788; i++) faces[i * 4 + 3] = faces[9404 * 4 + 3];

  // Hang the curtains on both sides of the window of the living room.
  move(200088, 201560, (i) => (points[i] -= points[i] < 3.3 ? 0.72 : 0.45));

  const vertices: number[] = [];
  /** Later on, `place` moves the new corners to where they really are. */
  const fitted: { from: number; to: number; place: (point: Vec3) => Vec3 }[] = [];
  const append = (patch: Patch, place: (point: Vec3) => Vec3) => {
    const base = points.length + vertices.length;
    fitted.push({ from: base, to: base + patch.vertices.length, place });
    for (const value of patch.vertices) vertices.push(value);
    return patch.faces.map((value, i) => (i % 4 === 3 ? value : base + value));
  };
  fitted.push({ from: 0, to: points.length + vertices.length, place: surveyed });
  const build = (patch: Patch) => append(patch, surveyed);
  const furnish = (patch: Patch) => append(patch, furnished);
  // The floor boards are laid in measured rooms.
  const keep = (patch: Patch) => append(patch, (point) => point);
  const yard = frontGarden();
  const rooms = interior();
  const top = rooftop();
  const hatch = barWindow();
  const entrance = entry();
  /** Copies of a V16 box with other limits, in measured coordinates. */
  // They overlap by 2 mm, and `joined` leaves out the sides between them, so that no seams show.
  const copies = (a: number, areas: [number, number, number, number][], joined = false) => {
    const outer = [0, 1].map((k) => [Math.min(...areas.map((area) => area[2 * k])) - 0.001, Math.max(...areas.map((area) => area[2 * k + 1])) + 0.001]);
    const patch: Patch = { vertices: [], faces: [] };
    const corners = [...ids(a, a + 12)];
    const middle = [0, 1].map((k) => corners.reduce((sum, i) => sum + points[i + k], 0) / corners.length);
    for (const [x, X, y, Y] of areas)
      for (let i = a * 4; i < (a + 12) * 4; i += 4) {
        const base = patch.vertices.length;
        for (let j = 0; j < 3; j++) {
          const v = faces[i + j];
          patch.vertices.push(points[v] < middle[0] ? x - 0.001 : X + 0.001, points[v + 1] < middle[1] ? y - 0.001 : Y + 0.001, points[v + 2]);
        }
        const between = [0, 1].some((k) => {
          const [u, v, w] = [0, 3, 6].map((corner) => patch.vertices[base + corner + k]);
          return u === v && v === w && !outer[k].includes(u);
        });
        if (!joined || !between) patch.faces.push(base, base + 3, base + 6, faces[i + 3]);
      }
    return keep(patch);
  };
  // The slab and the finish of the roof, open above the stairs. The two houses are not equally deep.
  const limits = (x: number, X: number, y: number, Y: number) => {
    const [[left, front], [right, back]] = [surveyed([x, y, 6.8]), surveyed([X, Y, 6.8])];
    return [[left, right], [front, back]] as const;
  };
  const [half, quarter] = [PARTY_WALL[1] - 0.075, BACK.left - 0.35];
  const [leftSlab, leftFinish] = [limits(-5.445, half - 0.02, -0.24, BACK.left), limits(-5.24, half - 0.02, 1.03, quarter)];
  const slab = copies(SLAB, [[leftSlab[0][0], half, ...leftSlab[1]], ...aroundStairs([half, limits(half, 5.445, 0, 1)[0][1]], limits(half, 5.445, -0.24, BACK.left)[1], STAIRWELL)]);
  const finish = copies(FINISH, [[FINISH_SIDES[0], half, ...leftFinish[1]], ...aroundStairs([half, FINISH_SIDES[1]], limits(half, 5.24, 1.03, quarter)[1], HOUSE_AREA).filter(([x, X]) => X > x)], true);
  const outside = outdoorLamps();
  const units = kitchen(kitchenData, kitchenBuffer);
  const additions: Record<string, number[]> = {
    main: [...build(rooms.main), ...keep(rooms.sides.main), ...keep(hatch.wall), ...keep(rooms.floor), ...keep(yard.paving), ...append(rooms.divider, surveyedParty)],
    upper: [...build(rooms.upper), ...keep(rooms.sides.upper), ...keep(hatch.lintel), ...keep(entrance.lintel), ...keep(rooms.floorUpper), ...keep(top.stairs), ...append(rooms.dividerUpper, surveyedParty), ...furnish(livingCeiling()), ...furnish(diningHung()), ...furnish(eldersCeiling()), ...furnish(laundryCeiling()), ...furnish(garageCeiling())],
    front: [...build(outside.yard), ...keep(entrance.wall)],
    oak: keep(entrance.door),
    shutter: build(shutter()),
    roof: [...slab, ...finish, ...keep(top.house), ...build(rooms.roof), ...furnish(ceilingLights()), ...furnish(masterCeiling())],
    panes: [...build(rooms.panes), ...keep(entrance.panes), ...keep(rooms.sides.panes)],
    panesRoof: keep(top.panes),
    patterned: [...build(rooms.patterned), ...keep(rooms.sides.patterned)],
    kitchen: [...furnish(units.base), ...furnish(kitchenware())],
    kitchenSteel: furnish(units.steel),
    kitchenHung: [...furnish(units.hung), ...furnish(kitchenwareHung())],
    living: [...furnish(dining()), ...keep(hatch.furniture), ...furnish(suite()), ...furnish(elders()), ...furnish(laundry()), ...furnish(storeroom()), ...furnish(wallArt()), ...furnish(living()), ...furnish(storage()), ...furnish(garage())],
    livingUpper: [...furnish(upperSuites()), ...furnish(tatami()), ...furnish(master()), ...furnish(upperRooms()), ...furnish(music()), ...furnish(lounge()), ...furnish(workshop()), ...furnish(rightStudy())],
    canopy: build(canopy()),
    plants: [...keep(agaves(points, faces)), ...build(outside.garden)],
    fence: keep(yard.wall),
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
    // The outer side walls, the old staircase, the first floor wall between the houses, the wide floor boards, the painted-on windows, the empty second floor and the solid rear blocks give way to the interior.
    if (name === 'main') segment(name, [a, 8332]);
    else if (name === 'upper') segment(name, [a, 9440], [9656, 9776], [10280, 10292], [17492, 17864], [34664, 35372], [42572, 42944]);
    else if (name === 'rear') continue;
    // The V35 sunshade replaces the canopy over the garage entrance.
    // cars.ts parks other cars in place of those of V16.
    else if (name === 'cars' || name === 'canopy') segment(name);
    // The tree and the pots at the left. The gravel garden at the right made way for the wall and the bed.
    else if (name === 'plants') segment(name, [55932, 71736], [80496, 82968]);
    // Only the curtains; the sofa, the table and the lamp are replaced.
    else if (name === 'living') segment(name, [200088, 201560], [202172, b]);
    // Only the pier beside the garage. The front wall and the door of the right house are in entry.ts.
    else if (name === 'front') segment(name, [a, 195764]);
    else if (name === 'roof') segment(name, [SLAB + 12, PARAPETS], [FINISH + 12, b], [125076, 125088], [125100, 125112]);
    else segment(name, [a, b]);
  }
  segment('fence');
  segment('shutter');
  segment('livingUpper');
  segment('kitchen');
  segment('kitchenSteel');
  segment('kitchenHung');
  segment('oak');
  segment('panes');
  // Apart from the others, as it is hidden with the roof.
  segment('panesRoof');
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
  for (let i = parts.crystal[0]; i < parts.crystal[1]; i += 4) {
    const corners = [result[i], result[i + 1], result[i + 2]];
    const extent = (axis: number) => {
      const values = corners.map((c) => points[c + axis]);
      return Math.max(...values) - Math.min(...values);
    };
    result[i + 3] = extent(0) > 0.15 && extent(2) > 0.15 ? 0xffe8ede8 : 0xffb8bcb3;
  }
  const stone = paintFront(points, result, parts);
  for (const { from, to, place } of fitted) for (let i = from; i < to; i += 3) points.set(place([points[i], points[i + 1], points[i + 2]]), i);
  return { points, faces: result, parts, stone };
}
