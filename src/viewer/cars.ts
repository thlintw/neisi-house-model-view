import type { Patch } from './planting.ts';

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
}

export interface CarMesh {
  part: CarPart;
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint16Array;
}

/**
 * Centre of each car on the garage floor. A car faces the alley unless it is reversed.
 * The passenger side mirror is 10 cm from the wall: left wall x = -5.28, right wall x = 0.265.
 * The Tiguan stands behind the thicker part of the left wall, which ends at y = 2.01.
 */
const PLACES: Record<string, { x: number; y: number; reversed: boolean }> = {
  tiguan: { x: -4.144, y: 4.365, reversed: false },
  solterra: { x: -0.92, y: 6.735, reversed: true },
};
const FLOOR = 0.13;

/** Decodes cars.bin, written by scripts/convert-cars.mjs, and parks the cars. */
export function placeCars(cars: { name: string; parts: CarPart[] }[], data: ArrayBuffer): CarMesh[] {
  return cars.flatMap(({ name, parts }) => {
    const { x, y, reversed } = PLACES[name];
    const sign = reversed ? -1 : 1;
    return parts.map((part) => {
      const packedPositions = new Int16Array(data, part.position, part.vertices * 3);
      const packedNormals = new Int8Array(data, part.normal, part.vertices * 3);
      const positions = new Float32Array(packedPositions.length);
      const normals = new Float32Array(packedNormals.length);
      for (let i = 0; i < positions.length; i += 3) {
        positions[i] = x + (sign * packedPositions[i]) / 5000;
        positions[i + 1] = y + (sign * packedPositions[i + 1]) / 5000;
        positions[i + 2] = FLOOR + packedPositions[i + 2] / 5000;
        normals[i] = (sign * packedNormals[i]) / 127;
        normals[i + 1] = (sign * packedNormals[i + 1]) / 127;
        normals[i + 2] = packedNormals[i + 2] / 127;
      }
      return { part, positions, normals, indices: new Uint16Array(data, part.index, part.indices) };
    });
  });
}

/** Window glass is drawn opaque and dark, because the interiors were removed. Red lenses keep their colour. */
export function carColour({ glass, colour, material }: CarPart) {
  return glass && !/red/i.test(material) ? '#10161b' : colour;
}

/** Flat triangles with baked shading, for the Canvas renderer. */
export function carFaces(cars: CarMesh[]): Patch {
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
  return patch;
}
