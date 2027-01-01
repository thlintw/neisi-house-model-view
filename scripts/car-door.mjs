// Cuts the driver's door out of a normalised car (front towards -y, driver at +x) and swings it open.

/** Splits a convex polygon along the line through a and b in the side view (y, z). */
function split(polygon, a, b) {
  const side = (p) => (b[0] - a[0]) * (p[2] - a[1]) - (b[1] - a[1]) * (p[1] - a[0]);
  const parts = [[], []];
  polygon.forEach((p, i) => {
    const q = polygon[(i + 1) % polygon.length];
    const [d, e] = [side(p), side(q)];
    if (d >= 0) parts[0].push(p);
    if (d <= 0) parts[1].push(p);
    if (d * e < 0) {
      const cut = p.map((v, k) => v + (q[k] - v) * (d / (d - e)));
      parts[0].push(cut);
      parts[1].push(cut);
    }
  });
  return parts.filter((part) => part.length > 2);
}

function inside(outline, y, z) {
  let result = false;
  outline.forEach(([y0, z0], i) => {
    const [y1, z1] = outline[(i + 1) % outline.length];
    if (z0 > z !== z1 > z && y < ((y1 - y0) * (z - z0)) / (z1 - z0) + y0) result = !result;
  });
  return result;
}

/** Gives every triangle the number of the connected piece it belongs to, with the bounds of each piece. */
export function pieces(positions, objects) {
  const parent = [];
  const find = (i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  const ids = new Map();
  const corner = (t, c) => {
    const i = t * 9 + c * 3;
    const key = `${objects[t]}|${Math.round(positions[i] * 4000)},${Math.round(positions[i + 1] * 4000)},${Math.round(positions[i + 2] * 4000)}`;
    if (!ids.has(key)) {
      ids.set(key, parent.length);
      parent.push(parent.length);
    }
    return ids.get(key);
  };
  const first = objects.map((_, t) => {
    const [a, b, c] = [corner(t, 0), corner(t, 1), corner(t, 2)];
    parent[find(b)] = find(a);
    parent[find(c)] = find(a);
    return a;
  });
  const bounds = new Map();
  const piece = first.map((v, t) => {
    const id = find(v);
    if (!bounds.has(id)) bounds.set(id, { low: [9, 9, 9], high: [-9, -9, -9] });
    const { low, high } = bounds.get(id);
    for (let i = 0; i < 9; i++) {
      low[i % 3] = Math.min(low[i % 3], positions[t * 9 + i]);
      high[i % 3] = Math.max(high[i % 3], positions[t * 9 + i]);
    }
    return id;
  });
  return { piece, bounds };
}

export function openDoor({ positions, normals, triangleMaterial, objects }, { outline, hinge, angle, sill, fixed, paint }) {
  const { piece, bounds } = pieces(positions, objects);
  const ys = outline.map((p) => p[0]);
  const zs = outline.map((p) => p[1]);
  const box = { low: [0.6, Math.min(...ys) - 0.03, Math.min(...zs) - 0.03], high: [9, Math.max(...ys) + 0.04, Math.max(...zs) + 0.03] };
  /** Cabin side of the door: the body leans inwards above the waistline. */
  const inner = (z) => 0.68 - Math.max(0, z - 1.08) * 0.36;

  const body = { positions: [], normals: [], material: [], object: [] };
  const door = { positions: [], normals: [], material: [], object: [] };
  const skin = [];
  const add = (target, p, n, material, object) => {
    target.positions.push(...p.flat());
    target.normals.push(...n.flat());
    target.material.push(material);
    target.object.push(object);
  };
  for (let t = 0; t < triangleMaterial.length; t++) {
    const at = (array, c) => Array.from(array.subarray(t * 9 + c * 3, t * 9 + c * 3 + 3));
    const p = [at(positions, 0), at(positions, 1), at(positions, 2)];
    const n = [at(normals, 0), at(normals, 1), at(normals, 2)];
    const keep = (target) => add(target, p, n, triangleMaterial[t], objects[t]);
    const { low, high } = bounds.get(piece[t]);
    const name = objects[t];
    if (high[0] < 0.6 || fixed(name, low, high)) {
      keep(body);
      continue;
    }
    if (low.every((v, k) => v >= box.low[k]) && high.every((v, k) => v <= box.high[k])) {
      keep(door);
      if (high[0] < 0.96) skin.push(p);
      continue;
    }
    const centre = [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3);
    if (
      Math.max(p[0][0], p[1][0], p[2][0]) < inner(centre[2]) - 0.05 ||
      p.every((q) => q[1] < box.low[1]) || p.every((q) => q[1] > box.high[1]) || p.every((q) => q[2] < box.low[2]) || p.every((q) => q[2] > box.high[2])
    ) {
      keep(body);
      continue;
    }
    // Carry the normals along while cutting.
    let fragments = [p.map((q, i) => [...q, ...n[i]])];
    outline.forEach((a, i) => (fragments = fragments.flatMap((f) => split(f, a, outline[(i + 1) % outline.length]))));
    for (const f of fragments) {
      const c = [0, 1, 2].map((k) => f.reduce((s, q) => s + q[k], 0) / f.length);
      const target = inside(outline, c[1], c[2]) && c[0] > inner(c[2]) - 0.05 ? door : body;
      for (let i = 2; i < f.length; i++) {
        const corners = [f[0], f[i - 1], f[i]];
        add(target, corners.map((q) => q.slice(0, 3)), corners.map((q) => q.slice(3)), triangleMaterial[t], objects[t]);
        if (target === door) skin.push(corners.map((q) => q.slice(0, 3)));
      }
    }
  }

  // Outer surface of the door on a 5 mm grid of the side view.
  const [y0, z0, cell] = [Math.min(...ys) - 0.05, Math.min(...zs) - 0.05, 0.005];
  const columns = Math.ceil((Math.max(...ys) + 0.05 - y0) / cell);
  const grid = new Float32Array(columns * Math.ceil((Math.max(...zs) + 0.05 - z0) / cell));
  for (const [a, b, c] of skin) {
    const area = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    if (Math.abs(area) < 1e-9) continue;
    const range = (k, origin) => [Math.floor((Math.min(a[k], b[k], c[k]) - origin) / cell), Math.ceil((Math.max(a[k], b[k], c[k]) - origin) / cell)];
    const [i0, i1] = range(1, y0);
    const [j0, j1] = range(2, z0);
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const [y, z] = [y0 + i * cell, z0 + j * cell];
        const u = ((y - a[1]) * (c[2] - a[2]) - (z - a[2]) * (c[1] - a[1])) / area;
        const v = ((b[1] - a[1]) * (z - a[2]) - (b[2] - a[2]) * (y - a[1])) / area;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const at = j * columns + i;
        grid[at] = Math.max(grid[at], a[0] + u * (b[0] - a[0]) + v * (c[0] - a[0]));
      }
  }
  const surface = (y, z) => grid[Math.round((z - z0) / cell) * columns + Math.round((y - y0) / cell)] || 0;

  // Drop loose trim behind the skin; a clean inner panel replaces it.
  const shell = { positions: [], normals: [], material: [], object: [] };
  door.material.forEach((material, t) => {
    const at = (array, c) => array.slice(t * 9 + c * 3, t * 9 + c * 3 + 3);
    const p = [0, 1, 2].map((c) => at(door.positions, c));
    const [x, y, z] = [0, 1, 2].map((k) => (p[0][k] + p[1][k] + p[2][k]) / 3);
    if (material !== paint && (x < (surface(y, z) || 0.85) - 0.045 || (z < 1 && x < 0.82))) return;
    add(shell, p, [0, 1, 2].map((c) => at(door.normals, c)), material, door.object[t]);
  });
  Object.assign(door, shell);

  // Rims that give the door and the opening their thickness.
  const middle = [ys.reduce((a, b) => a + b) / ys.length, zs.reduce((a, b) => a + b) / zs.length];
  const rim = [];
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length];
    const steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05));
    for (let s = 0; s < steps; s++) rim.push([a[0] + ((b[0] - a[0]) * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps]);
  });
  const towards = ([y, z], d) => {
    const l = Math.hypot(middle[0] - y, middle[1] - z);
    return [y + ((middle[0] - y) * d) / l, z + ((middle[1] - z) * d) / l];
  };
  let last = 0.8;
  const sampled = rim.map((point) => (last = surface(...towards(point, 0.03)) || surface(...towards(point, 0.06)) || last));
  // A median over the neighbours removes the odd sample that hit a handle or a gap.
  const outer = sampled.map((_, i) => [-2, -1, 0, 1, 2].map((k) => sampled.at((i + k) % sampled.length)).sort((a, b) => a - b)[2]);
  const strip = (target, inset, depth, outwards) => {
    rim.forEach((point, i) => {
      const j = (i + 1) % rim.length;
      const [a, b] = [towards(point, inset), towards(rim[j], inset)];
      const [xa, xb] = [outer[i] - 0.006, outer[j] - 0.006];
      const corners = [[xa, ...a], [xb, ...b], [xb - depth(b[1], xb), ...b], [xa - depth(a[1], xa), ...a]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      let normal = [0, (b[1] - a[1]) / l, -(b[0] - a[0]) / l];
      if (normal[1] * (middle[0] - a[0]) + normal[2] * (middle[1] - a[1]) > 0 === outwards) normal = normal.map((v) => -v);
      for (const f of [[0, 1, 2], [0, 2, 3]]) add(target, f.map((k) => corners[k]), [normal, normal, normal], paint, 'Rim');
    });
  };
  strip(door, 0.006, (z) => (z < 1.06 ? 0.13 : 0.035), true);
  strip(body, 0, (z, x) => (z < sill ? x - 0.62 : z < 1.06 ? 0.16 : 0.06), false);

  // Inner panel up to the waistline, with a ledge below the window and an armrest.
  const waist = 1.06;
  const low = rim.map((point, i) => [outer[i] - 0.136, ...towards(point, 0.006)]).filter((p) => p[2] <= waist);
  const front = low.reduce((a, b) => (b[2] - b[1] > a[2] - a[1] ? b : a));
  const back = low.reduce((a, b) => (b[2] + b[1] > a[2] + a[1] ? b : a));
  const hub = [low.reduce((sum, p) => sum + p[0], 0) / low.length, (front[1] + back[1]) / 2, 0.7];
  const quad = (corners, normal) => {
    for (const f of [[0, 1, 2], [0, 2, 3]]) add(door, f.map((k) => corners[k]), [normal, normal, normal], paint, 'Trim');
  };
  // Start the fan at the gap that the window leaves in the ring.
  const start = low.findIndex((p, i) => Math.hypot(p[1] - low.at(i - 1)[1], p[2] - low.at(i - 1)[2]) > 0.4);
  const ordered = low.slice(start).concat(low.slice(0, start));
  ordered.forEach((p, i) => add(door, [hub, p, ordered[(i + 1) % ordered.length]], [[-1, 0, 0], [-1, 0, 0], [-1, 0, 0]], paint, 'Trim'));
  quad([front, back, [back[0] + 0.13, back[1], back[2] + 0.02], [front[0] + 0.13, front[1], front[2] + 0.02]], [0, 0, 1]);
  const [x0, x1, ya, yb, za, zb] = [hub[0] - 0.06, hub[0] + 0.02, -0.42, 0.08, 0.7, 0.76];
  quad([[x0, ya, zb], [x0, yb, zb], [x1, yb, zb], [x1, ya, zb]], [0, 0, 1]);
  quad([[x0, ya, za], [x0, yb, za], [x0, yb, zb], [x0, ya, zb]], [-1, 0, 0]);
  quad([[x0, ya, za], [x1, ya, za], [x1, ya, zb], [x0, ya, zb]], [0, -1, 0]);
  quad([[x0, yb, za], [x1, yb, za], [x1, yb, zb], [x0, yb, zb]], [0, 1, 0]);

  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  for (const [array, ox, oy] of [[door.positions, ...hinge], [door.normals, 0, 0]])
    for (let i = 0; i < array.length; i += 3) {
      const [x, y] = [array[i] - ox, array[i + 1] - oy];
      array[i] = ox + x * cos + y * sin;
      array[i + 1] = oy - x * sin + y * cos;
    }
  console.log('  door triangles', door.material.length);
  return {
    positions: Float32Array.from([body.positions, door.positions].flatMap((a) => a)),
    normals: Float32Array.from([body.normals, door.normals].flatMap((a) => a)),
    triangleMaterial: body.material.concat(door.material),
    objects: body.object.concat(door.object),
  };
}

/** Moves the vertices of the open driver's door to the end of a finished part, and stores the first of them as `door`. */
export function sortDoor(buffer, part, { hinge, angle }) {
  const { vertices, indices } = part;
  delete part.door;
  const position = Array.from({ length: vertices }, (_, v) => [0, 1, 2].map((k) => buffer.readInt16LE(part.position + v * 6 + k * 2)));
  const normal = Array.from({ length: vertices }, (_, v) => [0, 1, 2].map((k) => buffer.readInt8(part.normal + v * 3 + k)));
  const index = Array.from({ length: indices }, (_, i) => buffer.readUInt16LE(part.index + i * 2));
  const parent = position.map((_, v) => v);
  const find = (v) => {
    while (parent[v] !== v) v = parent[v] = parent[parent[v]];
    return v;
  };
  const same = new Map();
  position.forEach((p, v) => (same.has(p.join()) ? (parent[find(v)] = find(same.get(p.join()))) : same.set(p.join(), v)));
  index.forEach((v, i) => (parent[find(v)] = find(index[i - (i % 3)])));

  // A connected piece is part of the door when it lies in the doorway once it is turned back, and sticks out now.
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const fits = new Map();
  position.forEach((p, v) => {
    const [x, y, z] = p.map((n) => n / 5000);
    const [dx, dy] = [x - hinge[0], y - hinge[1]];
    const [u, w] = [hinge[0] + dx * cos - dy * sin, hinge[1] + dx * sin + dy * cos];
    const piece = fits.get(find(v)) ?? { inside: true, out: false };
    piece.inside &&= u > 0.5 && u < 1.1 && w > hinge[1] - 0.04 && w < hinge[1] + 1.32 && z > 0.26;
    piece.out ||= x > 0.87;
    fits.set(find(v), piece);
  });
  const isDoor = position.map((_, v) => fits.get(find(v)).inside && fits.get(find(v)).out);
  const order = [false, true].flatMap((side) => position.map((_, v) => v).filter((v) => isDoor[v] === side));
  const first = isDoor.filter((door) => !door).length;
  if (first === vertices) return;
  const moved = [];
  order.forEach((v, to) => {
    moved[v] = to;
    position[v].forEach((n, k) => buffer.writeInt16LE(n, part.position + to * 6 + k * 2));
    normal[v].forEach((n, k) => buffer.writeInt8(n, part.normal + to * 3 + k));
  });
  index.forEach((v, i) => buffer.writeUInt16LE(moved[v], part.index + i * 2));
  part.door = first;
}
