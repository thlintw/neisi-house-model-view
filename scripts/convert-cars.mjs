// Reduces the two downloaded car models to the exterior shell used by the viewer.
//   node scripts/convert-cars.mjs <2021_volkswagen_tiguan.glb> <subaru_solterra.glb>
// Writes src/assets/model/cars.bin and cars.json. Sources and licences are listed in README.md.
import { writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';

const CARS = [
  // Published size in metres, width without mirrors; rear: materials that only occur at the back of the car.
  { file: process.argv[2], name: 'tiguan', length: 4.511, width: 1.859, height: 1.675, rear: /GlassRed|Red_Light/, triangles: 45000 },
  { file: process.argv[3], name: 'solterra', length: 4.69, width: 1.86, height: 1.65, rear: /MetallicRed|GlassRed/, triangles: 45000 },
];
const VIEW_SIZE = 1400;
const DEPTH_TOLERANCE = 0.006;

const linearToHex = (rgb) =>
  rgb.reduce((hex, c) => (hex << 8) | Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)), 0);

/** World-space triangles, three separate corners each, with a material index per triangle. */
async function read(file) {
  const document = await new NodeIO().read(file);
  const materials = document.getRoot().listMaterials();
  const positions = [];
  const normals = [];
  const triangleMaterial = [];
  for (const node of document.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const m = node.getWorldMatrix();
    const flip = m[0] * (m[5] * m[10] - m[6] * m[9]) - m[4] * (m[1] * m[10] - m[2] * m[9]) + m[8] * (m[1] * m[6] - m[2] * m[5]) < 0;
    for (const primitive of mesh.listPrimitives()) {
      const p = primitive.getAttribute('POSITION').getArray();
      const n = primitive.getAttribute('NORMAL').getArray();
      const index = primitive.getIndices()?.getArray() ?? Uint32Array.from({ length: p.length / 3 }, (_, i) => i);
      const material = materials.indexOf(primitive.getMaterial());
      for (let t = 0; t + 2 < index.length; t += 3) {
        for (const corner of flip ? [0, 2, 1] : [0, 1, 2]) {
          const v = index[t + corner] * 3;
          const [x, y, z] = [p[v], p[v + 1], p[v + 2]];
          // glTF is Y up, the house model is Z up.
          positions.push(m[0] * x + m[4] * y + m[8] * z + m[12], -(m[2] * x + m[6] * y + m[10] * z + m[14]), m[1] * x + m[5] * y + m[9] * z + m[13]);
          const [a, b, c] = [n[v], n[v + 1], n[v + 2]];
          const w = [m[0] * a + m[4] * b + m[8] * c, -(m[2] * a + m[6] * b + m[10] * c), m[1] * a + m[5] * b + m[9] * c];
          const l = Math.hypot(...w) || 1;
          normals.push(w[0] / l, w[1] / l, w[2] / l);
        }
        triangleMaterial.push(material);
      }
    }
  }
  return { materials, positions: Float32Array.from(positions), normals: Float32Array.from(normals), triangleMaterial };
}

function bounds(positions) {
  const low = [Infinity, Infinity, Infinity];
  const high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    low[i % 3] = Math.min(low[i % 3], positions[i]);
    high[i % 3] = Math.max(high[i % 3], positions[i]);
  }
  return { low, high };
}

/** Real size, wheels on z = 0, centred, front towards -y. */
function normalise({ materials, positions, normals, triangleMaterial }, car) {
  let { low, high } = bounds(positions);
  const lengthwise = high[0] - low[0] > high[1] - low[1] ? 0 : 1;
  const scale = car.length / (high[lengthwise] - low[lengthwise]);
  let rear = 0;
  let count = 0;
  triangleMaterial.forEach((m, t) => {
    if (!car.rear.test(materials[m].getName())) return;
    rear += positions[t * 9 + lengthwise] - (low[lengthwise] + high[lengthwise]) / 2;
    count++;
  });
  const sign = rear / count > 0 ? 1 : -1;
  for (let i = 0; i < positions.length; i += 3) {
    const p = [0, 1, 2].map((k) => (positions[i + k] - (k === 2 ? low[2] : (low[k] + high[k]) / 2)) * scale);
    const n = [normals[i], normals[i + 1], normals[i + 2]];
    // Proper rotations only, so that the car is never mirrored.
    const turn = ([x, y, z]) => (lengthwise === 1 ? [x * sign, y * sign, z] : [-y * sign, x * sign, z]);
    positions.set(turn(p), i);
    normals.set(turn(n), i);
  }
  // The downloaded proportions are a few per cent off, so correct width and height separately.
  // Everything below 0.95 m is bodywork; the mirrors sit higher.
  let halfWidth = 0;
  let top = 0;
  for (let i = 0; i < positions.length; i += 3) {
    if (positions[i + 2] < 0.95) halfWidth = Math.max(halfWidth, Math.abs(positions[i]));
    top = Math.max(top, positions[i + 2]);
  }
  const widen = car.width / (2 * halfWidth);
  const raise = car.height / top;
  console.log(car.name, 'width x', widen.toFixed(3), 'height x', raise.toFixed(3));
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] *= widen;
    positions[i + 2] *= raise;
  }
  ({ low, high } = bounds(positions));
  console.log(car.name, 'size', high.map((v, k) => (v - low[k]).toFixed(2)).join(' x '), 'triangles', triangleMaterial.length);
}

/** Marks triangles with a corner or centre that can be seen from outside, from just below eye level up to overhead. */
function visibleTriangles(positions) {
  const count = positions.length / 9;
  const seen = new Uint8Array(count);
  const depth = new Float32Array(VIEW_SIZE * VIEW_SIZE);
  const screen = new Float32Array(positions.length);
  const scale = VIEW_SIZE / 5.4;
  const views = [[0, 90]];
  for (const [elevation, steps] of [[-4, 12], [12, 16], [32, 12], [60, 6]])
    for (let i = 0; i < steps; i++) views.push([((i + (elevation === 32 ? 0.5 : 0)) * 360) / steps, elevation]);
  for (const [azimuth, elevation] of views) {
    const [a, e] = [(azimuth * Math.PI) / 180, (elevation * Math.PI) / 180];
    const R = [Math.cos(a), Math.sin(a), 0];
    const V = [-Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)];
    const U = [V[1] * R[2] - V[2] * R[1], V[2] * R[0] - V[0] * R[2], V[0] * R[1] - V[1] * R[0]];
    depth.fill(-Infinity);
    for (let i = 0; i < positions.length; i += 3) {
      const [x, y, z] = [positions[i], positions[i + 1], positions[i + 2] - 0.8];
      screen[i] = VIEW_SIZE / 2 + scale * (x * R[0] + y * R[1]);
      screen[i + 1] = VIEW_SIZE / 2 + scale * (x * U[0] + y * U[1] + z * U[2]);
      screen[i + 2] = x * V[0] + y * V[1] + z * V[2];
    }
    for (let i = 0; i < screen.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = screen.subarray(i, i + 9);
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (Math.abs(area) < 1e-6) continue;
      const x1 = Math.floor(Math.max(ax, bx, cx));
      const y1 = Math.floor(Math.max(ay, by, cy));
      const x0 = Math.ceil(Math.min(ax, bx, cx));
      for (let y = Math.ceil(Math.min(ay, by, cy)); y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const u = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / area;
          const v = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / area;
          if (u < 0 || v < 0 || u + v > 1) continue;
          const d = az + u * (bz - az) + v * (cz - az);
          const at = y * VIEW_SIZE + x;
          if (d > depth[at]) depth[at] = d;
        }
    }
    const isSeen = (x, y, d) => d >= depth[Math.round(y) * VIEW_SIZE + Math.round(x)] - DEPTH_TOLERANCE;
    for (let t = 0, i = 0; t < count; t++, i += 9) {
      if (seen[t]) continue;
      const s = screen;
      if (
        isSeen(s[i], s[i + 1], s[i + 2]) || isSeen(s[i + 3], s[i + 4], s[i + 5]) || isSeen(s[i + 6], s[i + 7], s[i + 8]) ||
        isSeen((s[i] + s[i + 3] + s[i + 6]) / 3, (s[i + 1] + s[i + 4] + s[i + 7]) / 3, (s[i + 2] + s[i + 5] + s[i + 8]) / 3)
      )
        seen[t] = 1;
    }
  }
  return seen;
}

/** Joins equal corners of the chosen triangles into an indexed mesh. */
function weld(positions, normals, triangles) {
  const lookup = new Map();
  const p = [];
  const n = [];
  const index = [];
  for (const t of triangles) {
    const corners = [];
    for (let c = 0; c < 3; c++) {
      const v = t * 9 + c * 3;
      const key = [0, 1, 2].map((k) => Math.round(positions[v + k] * 5000)).join() + '|' + [0, 1, 2].map((k) => Math.round(normals[v + k] * 12)).join();
      let id = lookup.get(key);
      if (id === undefined) {
        lookup.set(key, (id = p.length / 3));
        for (let k = 0; k < 3; k++) {
          p.push(positions[v + k]);
          n.push(normals[v + k]);
        }
      }
      corners.push(id);
    }
    if (corners[0] !== corners[1] && corners[1] !== corners[2] && corners[0] !== corners[2]) index.push(...corners);
  }
  return { p: Float32Array.from(p), n: Float32Array.from(n), index: Uint32Array.from(index) };
}

/** Dark box inside the body, so that gaps in the grille do not show the far side of the car. */
function core(length) {
  const [x, y, low, high] = [0.6, length / 2 - 0.38, 0.32, 0.78];
  const p = [];
  const n = [];
  const index = [];
  for (const [axis, sign] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
    const base = p.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const c = [0, 0, 0];
      c[axis] = sign;
      c[(axis + 1) % 3] = a * sign;
      c[(axis + 2) % 3] = b;
      p.push(c[0] * x, c[1] * y, c[2] < 0 ? low : c[2] > 0 ? high : 0);
      n.push(...[0, 1, 2].map((k) => (k === axis ? sign : 0)));
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return { p, n, index };
}

await MeshoptSimplifier.ready;
const chunks = [];
let size = 0;
const write = (array) => {
  const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength);
  const offset = size;
  const padded = Buffer.concat([bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4)]);
  chunks.push(padded);
  size += padded.length;
  return offset;
};
const result = [];
for (const car of CARS) {
  const source = await read(car.file);
  normalise(source, car);
  const seen = visibleTriangles(source.positions);
  const groups = new Map();
  let exterior = 0;
  source.triangleMaterial.forEach((m, t) => {
    if (!seen[t]) return;
    exterior++;
    // Clear glass low on the front corners is a headlight, not a window.
    const p = source.positions;
    const middle = (k) => (p[t * 9 + k] + p[t * 9 + 3 + k] + p[t * 9 + 6 + k]) / 3;
    const headlight = /^Glass(Black)?$/.test(source.materials[m].getName()) && middle(2) < 1 && middle(1) < -1.2;
    const key = headlight ? `${m}:Headlight` : `${m}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  });
  const parts = [];
  let total = 0;
  for (const [key, triangles] of groups) {
    const [m, special] = key.split(':');
    const mesh = weld(source.positions, source.normals, triangles);
    // Paint and glass carry the shape of the car, so they keep more of their detail.
    const important = /paint|glass|^material$/i.test(source.materials[m].getName());
    const target = Math.min(mesh.index.length, Math.max(600, Math.round(triangles.length * (car.triangles / exterior) * (important ? 1.6 : 0.8))) * 3);
    const [index] = MeshoptSimplifier.simplifyWithAttributes(mesh.index, mesh.p, 3, mesh.n, 3, [0.25, 0.25, 0.25], null, target, 0.02, ['Prune']);
    const remap = new Map();
    const compact = Array.from(index, (v) => remap.get(v) ?? (remap.set(v, remap.size), remap.size - 1));
    if (!compact.length) continue;
    if (remap.size > 65535) throw Error('Too many vertices for 16-bit indices');
    const position = new Int16Array(remap.size * 3);
    const normal = new Int8Array(remap.size * 3);
    for (const [from, to] of remap)
      for (let k = 0; k < 3; k++) {
        position[to * 3 + k] = Math.round(mesh.p[from * 3 + k] * 5000);
        normal[to * 3 + k] = Math.round(mesh.n[from * 3 + k] * 127);
      }
    const material = source.materials[m];
    const colour = material.getBaseColorFactor();
    parts.push({
      material: special ?? material.getName(),
      colour: special ? '#8d979d' : '#' + linearToHex(colour.slice(0, 3)).toString(16).padStart(6, '0'),
      glass: !special && material.getAlphaMode() === 'BLEND',
      metalness: +material.getMetallicFactor().toFixed(2),
      roughness: +material.getRoughnessFactor().toFixed(2),
      vertices: remap.size,
      indices: compact.length,
      position: write(position),
      normal: write(normal),
      index: write(Uint16Array.from(compact)),
    });
    total += compact.length / 3;
    console.log(' ', special ?? material.getName(), triangles.length, '->', compact.length / 3);
  }
  const box = core(car.length);
  parts.push({
    material: 'Core',
    colour: '#0b0b0b',
    glass: false,
    metalness: 0,
    roughness: 1,
    vertices: box.p.length / 3,
    indices: box.index.length,
    position: write(Int16Array.from(box.p, (v) => Math.round(v * 5000))),
    normal: write(Int8Array.from(box.n, (v) => v * 127)),
    index: write(Uint16Array.from(box.index)),
  });
  console.log(car.name, 'exterior', exterior, 'final', total);
  result.push({ name: car.name, parts });
}
writeFileSync(new URL('../src/assets/model/cars.bin', import.meta.url), Buffer.concat(chunks));
writeFileSync(new URL('../src/assets/model/cars.json', import.meta.url), JSON.stringify(result, null, 1) + '\n');
console.log('bytes', size);
