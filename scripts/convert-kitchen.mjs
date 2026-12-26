// Extracts the kitchen units used by the viewer from the projectK catalogue model.
//   node scripts/convert-kitchen.mjs <projectktpe-web-svelte>/static/models/source_20261104.glb
// Writes src/assets/model/kitchen.bin and kitchen.json. Node numbers belong to this exact export and
// follow src/lib/designer-beta/plinth-models.ts of that project.
import { writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';

// The first node is the cabinet; its left, rear and bottom faces become the origin of the unit.
const UNITS = [
  { name: 'A1-250', nodes: [2076] },
  { name: 'A1-300', nodes: [162] },
  { name: 'A3-1-600', nodes: [470] },
  { name: 'A3-2-900', nodes: [1312] },
  { name: 'A4-900', nodes: [1202, 1160, 1220] },
  { name: 'B3-900', nodes: [488, 177] },
  { name: 'C1-600', nodes: [226, 235, 238] },
  { name: 'A2-1-600', nodes: [144] },
  { name: 'E1-900-L', nodes: [406, 1811] },
  { name: 'H1-600', nodes: [269] },
  { name: 'wall-doors-600', nodes: [1000, 1019, 1022] },
];

// Average colours of the textures; plain materials keep their own colour.
const COLOURS = [
  [/^(Birch plywood|PLYWOOD1$)/, '#cfae7e'],
  [/^(Baltic Birch|\*25|PLYWOOD1#)/, '#b3946a'],
  [/^Metal Rings/, '#88878c', true],
  [/^\[?Metal|^Mtl|^\[0131/, '#b9bbbb', true],
  [/^MCSA/, '#393b3e'],
  // Finger holes in the fronts. The cabinet sides share this material; see below.
  [/^材料/, '#33302c'],
];
const DEFAULT = '#d5d7d6';
const srgb = (c) => Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055));

function look(material) {
  const name = material?.getName() ?? '';
  const known = COLOURS.find(([pattern]) => pattern.test(name));
  if (known) return { colour: known[1], steel: !!known[2] };
  if (!name) return { colour: DEFAULT, steel: false };
  return { colour: '#' + material.getBaseColorFactor().slice(0, 3).map((c) => srgb(c).toString(16).padStart(2, '0')).join(''), steel: false };
}

const document = await new NodeIO().read(process.argv[2]);
const nodes = document.getRoot().listNodes();
const birch = document.getRoot().listMaterials().find((m) => m.getName() === 'Birch plywood');
const palette = [];
const paletteIndex = (material) => {
  const entry = look(material);
  const at = palette.findIndex((p) => p.colour === entry.colour && p.steel === entry.steel);
  return at >= 0 ? at : palette.push(entry) - 1;
};

const chunks = [];
let size = 0;
function write(array) {
  const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength);
  const offset = size;
  chunks.push(bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4));
  size += Math.ceil(bytes.length / 4) * 4;
  return offset;
}

const units = UNITS.map(({ name, nodes: roots }) => {
  const triangles = [];
  const origin = [Infinity, Infinity, Infinity];
  roots.forEach((root, r) => {
    nodes[root].traverse((node) => {
      const m = node.getWorldMatrix();
      for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
        const p = primitive.getAttribute('POSITION').getArray();
        const index = primitive.getIndices()?.getArray() ?? Uint32Array.from({ length: p.length / 3 }, (_, i) => i);
        const material = primitive.getMaterial();
        const plain = paletteIndex(material);
        const wood = /^材料/.test(material?.getName() ?? '') ? paletteIndex(birch) : plain;
        const at = (v) => {
          const [x, y, z] = [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]];
          return [0, 1, 2].map((k) => m[k] * x + m[4 + k] * y + m[8 + k] * z + m[12 + k]);
        };
        for (let i = 0; i + 2 < index.length; i += 3) {
          const corners = [at(index[i]), at(index[i + 1]), at(index[i + 2])];
          if (r === 0) for (const c of corners) for (let k = 0; k < 3; k++) origin[k] = Math.min(origin[k], c[k]);
          const large = [0, 1, 2].some((k) => Math.hypot(...corners[k].map((v, a) => v - corners[(k + 1) % 3][a])) > 0.1);
          triangles.push({ corners, colour: large ? wood : plain });
        }
      }
    });
  });
  const lookup = new Map();
  const position = [];
  const index = [];
  const colours = [];
  for (const { corners, colour } of triangles) {
    // Y up to Z up: width along x, front towards -y, rear face on y = 0. Tenths of a millimetre.
    const ids = corners.map(([x, y, z]) => {
      const q = [x - origin[0], origin[2] - z, y - origin[1]].map((v) => Math.round(v * 10000));
      const key = q.join();
      if (!lookup.has(key)) {
        lookup.set(key, position.length / 3);
        position.push(...q);
      }
      return lookup.get(key);
    });
    if (new Set(ids).size < 3) continue;
    index.push(...ids);
    colours.push(colour);
  }
  // Outlines of the doors and drawers: long straight edges in the plane of the wooden fronts, which touch
  // each other in the source and would otherwise look like one panel.
  const fronts = triangles.filter(({ colour }) => palette[colour].colour === COLOURS[0][1] || palette[colour].colour === COLOURS[1][1]);
  const plane = Math.max(...fronts.flatMap(({ corners }) => corners.map((c) => c[2])));
  const seams = new Map();
  for (const { corners } of fronts)
    for (let i = 0; i < 3; i++) {
      const [a, b] = [corners[i], corners[(i + 1) % 3]];
      if (Math.abs(a[2] - plane) > 0.0002 || Math.abs(b[2] - plane) > 0.0002) continue;
      const ends = [a, b].map((p) => [Math.round((p[0] - origin[0]) * 1000), Math.round((p[1] - origin[1]) * 1000)]);
      const [w, h] = [0, 1].map((k) => Math.abs(ends[0][k] - ends[1][k]));
      if (Math.min(w, h) > 0 || Math.max(w, h) < 200) continue;
      const seam = [0, 1].flatMap((k) => [Math.min(ends[0][k], ends[1][k]), Math.max(ends[0][k], ends[1][k])]);
      seams.set(seam.join(), seam);
    }
  const vertices = position.length / 3;
  if (vertices > 65535 || position.some((v) => Math.abs(v) > 32767)) throw Error(`${name} does not fit in 16 bits`);
  const range = (k) => {
    const values = position.filter((_, i) => i % 3 === k);
    return `${values.reduce((a, b) => Math.min(a, b)) / 10}..${values.reduce((a, b) => Math.max(a, b)) / 10}`;
  };
  console.log(name, colours.length, 'triangles, mm:', range(0), range(1), range(2));
  return { name, vertices, triangles: colours.length, position: write(Int16Array.from(position)), index: write(Uint16Array.from(index)), colour: write(Uint8Array.from(colours)), front: fronts.length ? Math.round((plane - origin[2]) * 1000) : 0, seams: [...seams.values()] };
});
writeFileSync(new URL('../src/assets/model/kitchen.bin', import.meta.url), Buffer.concat(chunks));
writeFileSync(new URL('../src/assets/model/kitchen.json', import.meta.url), JSON.stringify({ palette, units }) + '\n');
console.log('bytes', size, palette.map((p) => p.colour).join(' '));
