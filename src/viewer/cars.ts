import type { Patch } from './planting.ts';
import { MOUNTS, PLATE, platesFor } from './plates.ts';
import type { Model } from './refine.ts';

export interface CarPart {
  material: string;
  /** sRGB hex colour. */
  colour: string;
  glass: boolean;
  metalness: number;
  roughness: number;
  vertices: number;
  indices: number;
  /** Byte offsets into the file of the car. */
  position: number;
  normal: number;
  index: number;
  /** First vertex of the driver's door, which is stored open. The door runs to the last vertex. */
  door?: number;
}

export interface Car {
  name: string;
  /** Upright axis of the driver's door, and how far it is open in the file. */
  hinge: number[];
  angle: number;
  parts: CarPart[];
}

/** One car of the finished scene, ready to draw. */
export interface CarMesh {
  part: CarPart;
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint16Array;
}

export type CarName = 'tiguan' | 'swift' | 'solterra' | 'm5' | 'bz4x';
export const CAR_NAMES: Record<CarName, string> = { tiguan: 'Tiguan', swift: 'Swift', solterra: 'Solterra', m5: 'M5 Touring', bz4x: 'bZ4X Touring' };

/** Length, and half the width without and with mirrors. */
const SIZES: Record<CarName, { length: number; side: number; mirror: number }> = {
  tiguan: { length: 4.511, side: 0.93, mirror: 1.036 },
  swift: { length: 3.84, side: 0.868, mirror: 0.924 },
  solterra: { length: 4.69, side: 0.93, mirror: 1.085 },
  m5: { length: 5.096, side: 0.985, mirror: 1.069 },
  bz4x: { length: 4.83, side: 0.93, mirror: 1.046 },
};

/** Both in the garage, one facing out and one in, with a door open; one in the garage and one in front; or both in front. */
export type Parking = 'garage' | 'driveway' | 'yard';
export const PARKINGS: Record<Parking, { title: string; left: string; right: string }> = {
  garage: { title: '車庫雙車（一前一後）', left: '左', right: '右' },
  driveway: { title: '車庫、車道各一', left: '車庫', right: '車道' },
  yard: { title: '車道雙車', left: '左', right: '右' },
};

export interface Fleet {
  left: CarName;
  right: CarName;
  parking: Parking;
}
export const FLEET: Fleet = { left: 'tiguan', right: 'swift', parking: 'garage' };

/** Centre of a car on the ground. It faces the alley unless it is reversed. */
interface Place {
  name: CarName;
  x: number;
  y: number;
  reversed: boolean;
  /** Room for the driver's door, from the centre of the car. Without it the door is closed. */
  reach?: number;
}

/** Side walls of the garage, which is measured from y = 2.53 to 8.93, with storage from 8.34 on. */
const WALLS = [-4.635, 0.265];
/** Passenger side mirrors stand this far from the walls, so that both driver's doors open. */
const MIRROR_GAP = 0.05;
const DOOR_GAP = 0.07;
/** In line with the middle of the garage opening, and with the windows of the living room, which leaves the front door free. */
const [DRIVE, BESIDE] = [-2.43, 3.2];
/** Where the back of a car in front of the house is. */
const OUTSIDE = 0.72;
const FLOOR = 0.13;

function placesOf({ left, right, parking }: Fleet): [Place, Place] {
  const [a, b] = [SIZES[left], SIZES[right]];
  const outside = (name: CarName, x: number): Place => ({ name, x, y: OUTSIDE - SIZES[name].length / 2, reversed: false });
  if (parking === 'yard') return [outside(left, DRIVE), outside(right, BESIDE)];
  if (parking === 'driveway') return [{ name: left, x: DRIVE, y: Math.min(2.945 + a.length / 2, 7.9 - a.length / 2), reversed: false }, outside(right, DRIVE)];
  const [x, X] = [WALLS[0] + MIRROR_GAP + a.mirror, WALLS[1] - MIRROR_GAP - b.mirror];
  const y = 2.665 + a.length / 2;
  return [
    { name: left, x, y, reversed: false, reach: X - x - b.side - DOOR_GAP },
    // Never level with the other car, where the two doors would meet.
    { name: right, x: X, y: Math.max(7.82 - b.length / 2, y + 0.45), reversed: true, reach: X - x - a.side - DOOR_GAP },
  ];
}

/** Decodes a car written by scripts/convert-cars.mjs and puts it in its place. */
function placeCar({ hinge, angle, parts }: Car, data: ArrayBuffer, { x, y, reversed, reach }: Place): CarMesh[] {
  const sign = reversed ? -1 : 1;
  const packed = parts.map((part) => ({ positions: new Int16Array(data, part.position, part.vertices * 3), normals: new Int8Array(data, part.normal, part.vertices * 3) }));
  /** How far the door stands out when it is turned back by an angle. */
  const extent = (back: number) => {
    const [cos, sin] = [Math.cos(back), Math.sin(back)];
    let most = 0;
    parts.forEach(({ door, vertices }, k) => {
      const { positions } = packed[k];
      for (let i = (door ?? vertices) * 3; i < positions.length; i += 3) most = Math.max(most, hinge[0] + (positions[i] / 5000 - hinge[0]) * cos - (positions[i + 1] / 5000 - hinge[1]) * sin);
    });
    return most;
  };
  // Open as far as the other car allows.
  let back = reach === undefined ? angle : 0;
  while (reach !== undefined && back < angle && extent(back) > reach) back = Math.min(angle, back + 0.03);
  const [cos, sin] = [Math.cos(back), Math.sin(back)];

  return parts.map((part, k) => {
    const from = packed[k];
    const positions = new Float32Array(from.positions.length);
    const normals = new Float32Array(from.normals.length);
    const door = (part.door ?? part.vertices) * 3;
    for (let i = 0; i < positions.length; i += 3) {
      let [u, v] = [from.positions[i] / 5000, from.positions[i + 1] / 5000];
      let [nu, nv] = [from.normals[i] / 127, from.normals[i + 1] / 127];
      if (i >= door && back) {
        const [du, dv] = [u - hinge[0], v - hinge[1]];
        [u, v] = [hinge[0] + du * cos - dv * sin, hinge[1] + du * sin + dv * cos];
        [nu, nv] = [nu * cos - nv * sin, nu * sin + nv * cos];
      }
      positions[i] = x + sign * u;
      positions[i + 1] = y + sign * v;
      positions[i + 2] = FLOOR + from.positions[i + 2] / 5000;
      normals[i] = sign * nu;
      normals[i + 1] = sign * nv;
      normals[i + 2] = from.normals[i + 2] / 127;
    }
    return { part, positions, normals, indices: new Uint16Array(data, part.index, part.indices) };
  });
}

export interface PlacedPlate {
  text: string;
  /** From the top left clockwise, as seen from outside. */
  corners: number[][];
  normal: number[];
}

/** The two cars of a fleet in their places, with their number plates. */
export function park(fleet: Fleet, files: { car: Car; data: ArrayBuffer }[]): { cars: CarMesh[]; plates: PlacedPlate[] } {
  const places = placesOf(fleet);
  const texts = platesFor(fleet.left, fleet.right);
  const plates = places.flatMap(({ name, x, y, reversed }, k) => {
    const sign = reversed ? -1 : 1;
    return MOUNTS[name].map((mount) => {
      const end = Math.sign(mount.y);
      const corner = (right: number, up: number) => {
        const rise = (up * PLATE.height) / 2;
        return [x - (sign * end * right * PLATE.width) / 2, y + sign * (mount.y - end * mount.lean * rise), FLOOR + mount.z + rise];
      };
      return { text: texts[k], corners: [corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1)], normal: [0, sign * end, 0] };
    });
  });
  return { cars: places.flatMap((place, k) => placeCar(files[k].car, files[k].data, place)), plates };
}

/** A copy of the model of the house with cars in it. */
export function withCars(house: Model, cars: CarMesh[], plates: PlacedPlate[]): Model {
  const patch = carFaces(cars, plates);
  const base = house.points.length;
  const points = new Float32Array(base + patch.vertices.length);
  points.set(house.points);
  points.set(patch.vertices, base);
  const [at, end] = house.parts.cars;
  const more = patch.faces.length - (end - at);
  const faces = new Uint32Array(house.faces.length + more);
  faces.set(house.faces.subarray(0, at));
  patch.faces.forEach((value, i) => (faces[at + i] = i % 4 === 3 ? value : base + value));
  faces.set(house.faces.subarray(end), at + patch.faces.length);
  const parts = Object.fromEntries(Object.entries(house.parts).map(([name, [a, b]]) => [name, name === 'cars' ? [at, at + patch.faces.length] : a >= end ? [a + more, b + more] : [a, b]])) as Model['parts'];
  return { ...house, points, faces, parts };
}

/** Window glass is drawn opaque and dark, because the interiors were removed. Red lenses keep their colour. */
export function carColour({ glass, colour, material }: CarPart) {
  return glass && !/red/i.test(material) ? '#10161b' : colour;
}

/** Flat triangles with baked shading, for the Canvas renderer. */
function carFaces(cars: CarMesh[], plates: PlacedPlate[]): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  for (const { part, positions, normals, indices } of cars) {
    const base = patch.vertices.length;
    for (const value of positions) patch.vertices.push(value);
    const colour = parseInt(carColour(part).slice(1), 16);
    for (let i = 0; i < indices.length; i += 3) {
      let light = 0;
      for (let j = 0; j < 3; j++) {
        const n = indices[i + j] * 3;
        light += Math.max(0, -0.39 * normals[n] - 0.43 * normals[n + 1] + 0.82 * normals[n + 2]) / 3;
        patch.faces.push(base + n);
      }
      const channel = (shift: number) => Math.min(255, Math.round((((colour >> shift) & 255) + 8) * (0.72 + 0.42 * light)));
      patch.faces.push((0xff000000 | (channel(0) << 16) | (channel(8) << 8) | channel(16)) >>> 0);
    }
  }
  // Plates are blank here; the WebGL renderer draws their numbers.
  for (const { corners } of plates) {
    const base = patch.vertices.length;
    patch.vertices.push(...corners.flat());
    for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) patch.faces.push(base + a * 3, base + b * 3, base + c * 3, 0xffe6e6e3);
  }
  return patch;
}
