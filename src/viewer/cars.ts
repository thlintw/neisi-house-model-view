import type { Patch } from './planting.ts';
import { PLATE, PLATES } from './plates.ts';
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
  /** Byte offsets into cars.bin. */
  position: number;
  normal: number;
  index: number;
  /** First vertex of the driver's door, which is stored open. The door runs to the last vertex. */
  door?: number;
}

export interface Car {
  name: string;
  /** Upright axis of the driver's door, and how far it is open in cars.bin. */
  hinge: number[];
  angle: number;
  parts: CarPart[];
}

export interface CarMesh {
  part: CarPart;
  /** Writes the positions and normals for a way of parking. */
  park: (parking: Parking) => void;
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint16Array;
}

/** Both cars in the garage with a door open, or the Tiguan alone in it and the Swift in front, both closed. */
export type Parking = 'garage' | 'driveway';

interface Place {
  x: number;
  y: number;
  reversed: boolean;
}

/**
 * Centre of each car on the ground. A car faces the alley unless it is reversed.
 * In the garage, the passenger side mirror is 5 cm from the wall, so that both driver's doors open: left wall x = -4.635, right wall x = 0.265.
 * The garage is measured from y = 2.53 to 8.93.
 */
const PLACES: Record<Parking, Record<string, Place>> = {
  garage: {
    tiguan: { x: -3.549, y: 4.92, reversed: false },
    swift: { x: -0.709, y: 5.9, reversed: true },
  },
  // In line with the middle of the garage opening.
  driveway: {
    tiguan: { x: -2.43, y: 5.2, reversed: false },
    swift: { x: -2.43, y: -1.2, reversed: false },
  },
};
const FLOOR = 0.13;

/** Decodes cars.bin, written by scripts/convert-cars.mjs, and parks the cars in the garage. */
export function placeCars(cars: Car[], data: ArrayBuffer): CarMesh[] {
  return cars.flatMap(({ name, hinge, angle, parts }) =>
    parts.map((part) => {
      const packedPositions = new Int16Array(data, part.position, part.vertices * 3);
      const packedNormals = new Int8Array(data, part.normal, part.vertices * 3);
      const positions = new Float32Array(packedPositions.length);
      const normals = new Float32Array(packedNormals.length);
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const park = (parking: Parking) => {
        const { x, y, reversed } = PLACES[parking][name];
        const sign = reversed ? -1 : 1;
        const shut = parking === 'driveway' ? (part.door ?? part.vertices) * 3 : Infinity;
        for (let i = 0; i < positions.length; i += 3) {
          let [u, v] = [packedPositions[i] / 5000, packedPositions[i + 1] / 5000];
          let [nu, nv] = [packedNormals[i] / 127, packedNormals[i + 1] / 127];
          if (i >= shut) {
            const [du, dv] = [u - hinge[0], v - hinge[1]];
            [u, v] = [hinge[0] + du * cos - dv * sin, hinge[1] + du * sin + dv * cos];
            [nu, nv] = [nu * cos - nv * sin, nu * sin + nv * cos];
          }
          positions[i] = x + sign * u;
          positions[i + 1] = y + sign * v;
          positions[i + 2] = FLOOR + packedPositions[i + 2] / 5000;
          normals[i] = sign * nu;
          normals[i + 1] = sign * nv;
          normals[i + 2] = packedNormals[i + 2] / 127;
        }
      };
      park('garage');
      return { part, park, positions, normals, indices: new Uint16Array(data, part.index, part.indices) };
    }),
  );
}

/** Parks the cars of a finished model another way. Everything stays in the same arrays. */
export function parkCars({ points, faces, parts, cars }: Model, parking: Parking) {
  for (const { park } of cars) park(parking);
  const patch = carFaces(cars, parking);
  const [start] = parts.cars;
  points.set(patch.vertices, faces[start] - patch.faces[0]);
  for (let i = 3; i < patch.faces.length; i += 4) faces[start + i] = patch.faces[i];
}

/** The number plates of the parked cars: corners from the top left clockwise, as seen from outside. */
export function placePlates(parking: Parking) {
  return Object.entries(PLATES).flatMap(([name, { text, mounts }]) => {
    const { x, y, reversed } = PLACES[parking][name];
    const sign = reversed ? -1 : 1;
    return mounts.map((mount) => {
      const end = Math.sign(mount.y);
      const corner = (right: number, up: number) => {
        const rise = (up * PLATE.height) / 2;
        return [x - (sign * end * right * PLATE.width) / 2, y + sign * (mount.y - end * mount.lean * rise), FLOOR + mount.z + rise];
      };
      return { text, corners: [corner(-1, 1), corner(1, 1), corner(1, -1), corner(-1, -1)], normal: [0, sign * end, 0] };
    });
  });
}

/** Window glass is drawn opaque and dark, because the interiors were removed. Red lenses keep their colour. */
export function carColour({ glass, colour, material }: CarPart) {
  return glass && !/red/i.test(material) ? '#10161b' : colour;
}

/** Flat triangles with baked shading, for the Canvas renderer. */
export function carFaces(cars: CarMesh[], parking: Parking = 'garage'): Patch {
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
  for (const { corners } of placePlates(parking)) {
    const base = patch.vertices.length;
    patch.vertices.push(...corners.flat());
    for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) patch.faces.push(base + a * 3, base + b * 3, base + c * 3, 0xffe6e6e3);
  }
  return patch;
}
