import type { Vec3 } from './math.ts';
import { kitAt, leaning, mover } from './furnish.ts';
import { PARTY_WALL } from './interior.ts';
import type { Patch } from './planting.ts';
import type { Span } from './shapes.ts';

const FLOOR = 3.36;
const OAK = 0xd3b48a;
const EDGE = 0xb8956a;
const WHITE = 0xf3f0ea;
const LINEN = 0xe9e2d4;
const SAND = 0xd8cab2;
const ROSE = 0xc79a8b;
const SAGE = 0x8fa08a;
const BRASS = 0xb99a5e;
const SILVER = 0xc7cacb;
const GLOW = 0xfff3d2;

/**
 * Right part of the study, by the wall between the houses: desk, books, and drawers on the front wall beside the large
 * window. The room door opens against the wall between the houses, behind the bookcase. Drawn with x as the distance
 * from that wall.
 */
export function rightStudy(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval, bar, rod, board, cushion, turned, leaf, books, stand } = kitAt(patch, FLOOR);
  const p = (x: number, y: number, z: number): Vec3 => [x, y, FLOOR + z];
  const settle = mover(patch);
  const wall = 0;

  place([0.62, 1.86], [1.62, 3.3], [0, 0.01], SAND);
  place([0.67, 1.81], [1.67, 3.25], [0.01, 0.013], LINEN);

  // Desk, 110 x 55 cm and 74 cm high, with a flat drawer. Seated at it, one has the window on the right.
  const desk: Span = [1.2, 2.3];
  const front = wall + 0.55;
  place([wall, front], desk, [0.715, 0.74], OAK);
  place([wall + 0.02, front - 0.02], [desk[0] + 0.05, desk[1] - 0.05], [0.635, 0.715], WHITE);
  place([front - 0.02, front - 0.012], [1.71, 1.79], [0.67, 0.682], BRASS);
  for (const u of [wall + 0.01, front - 0.045]) for (const v of [desk[0] + 0.01, desk[1] - 0.045]) place([u, u + 0.035], [v, v + 0.035], [0, 0.715], OAK);
  // Laptop, notebook with a pen, cup and lamp.
  place([wall + 0.2, wall + 0.41], [1.7, 2], [0.74, 0.753], SILVER);
  place([wall + 0.27, wall + 0.34], [1.72, 1.98], [0.753, 0.755], 0x4b4e51);
  const lid = leaning(stand(0, 0), wall + 0.2, 1.85, 0.753, 0);
  board({ origin: lid.origin, along: [-0.26, 0, 0.966], across: [0, 1, 0], out: [0.966, 0, 0.26] }, [0, 0.2], () => -0.15, () => 0.15, [-0.006, 0], SILVER, 1);
  board({ origin: lid.origin, along: [-0.26, 0, 0.966], across: [0, 1, 0], out: [0.966, 0, 0.26] }, [0.012, 0.19], () => -0.14, () => 0.14, [0, 0.001], 0x8fb0b8, 1);
  place([wall + 0.25, wall + 0.43], [2.08, 2.21], [0.74, 0.755], ROSE);
  bar(p(wall + 0.27, 2.09, 0.76), p(wall + 0.4, 2.13, 0.76), 0.008, BRASS);
  turned(wall + 0.08, 2.2, [[0.03, 0.74], [0.036, 0.82], [0.031, 0.82], [0.028, 0.75]], WHITE);
  oval([wall + 0.1, 1.34], [0.06, 0.06], [0.74, 0.755], BRASS);
  bar(p(wall + 0.1, 1.34, 0.75), p(wall + 0.1, 1.34, 1.12), 0.012, BRASS);
  bar(p(wall + 0.1, 1.34, 1.12), p(wall + 0.24, 1.4, 1.14), 0.012, BRASS);
  turned(wall + 0.24, 1.4, [[0.075, 1.05], [0.03, 1.14], [0, 1.145]], WHITE);
  oval([wall + 0.24, 1.4], [0.045, 0.045], [1.052, 1.06], GLOW);

  // Two boards above the desk.
  for (const z of [1.32, 1.68]) {
    place([wall, wall + 0.2], desk, [z, z + 0.022], OAK);
    for (const v of [desk[0] + 0.1, desk[1] - 0.12]) place([wall, wall + 0.16], [v, v + 0.02], [z - 0.02, z], BRASS);
  }
  books(place, false, [1.25, 1.85], [wall + 0.02, wall + 0.17], 1.342, 0.23, 11);
  turned(wall + 0.1, 2.12, [[0.045, 1.342], [0.06, 1.44], [0.05, 1.44], [0.045, 1.42], [0, 1.42]], ROSE);
  for (let i = 0; i < 9; i++) leaf(p(wall + 0.1, 2.12, 1.42), p(wall + 0.1 + 0.08 * Math.cos(i * 0.7), 2.12 + 0.12 * Math.sin(i * 0.7), 1.5 + 0.03 * (i % 3)), 0.02, SAGE);
  place([wall + 0.02, wall + 0.17], [1.24, 1.5], [1.702, 1.84], SAND);
  books(place, false, [1.6, 2.2], [wall + 0.02, wall + 0.17], 1.702, 0.22, 23);

  // Small upholstered desk chair on wooden legs.
  const [cx, cy] = [0.62, 1.88];
  for (const a of [-1, 1]) for (const b of [-1, 1]) bar(p(cx + a * 0.15, cy + b * 0.15, 0.4), p(cx + a * 0.2, cy + b * 0.19, 0), 0.03, OAK);
  cushion(stand(cx, cy), [-0.22, 0.22], [-0.23, 0.23], [0.39, 0.47], 0.035, ROSE);
  for (const b of [-0.16, 0.16]) bar(p(cx + 0.18, cy + b, 0.43), p(cx + 0.235, cy + b, 0.64), 0.024, OAK);
  cushion(stand(cx, cy), [0.2, 0.26], [-0.21, 0.21], [0.58, 0.82], 0.028, ROSE);

  // Bookcase between the desk and the door: two doors below, open boards above.
  const shelf: Span = [2.42, 3.32];
  const deep: Span = [wall, wall + 0.3];
  place([wall, wall + 0.012], shelf, [0, 1.95], WHITE);
  for (const v of [shelf[0], 2.86, shelf[1] - 0.02]) place(deep, [v, v + 0.02], [0, 1.95], OAK);
  for (const z of [0.05, 0.7, 1.02, 1.34, 1.66, 1.93]) place(deep, shelf, [z, z + 0.02], OAK);
  for (const v of [shelf[0] + 0.003, 2.873]) place([deep[1], deep[1] + 0.018], [v, v + 0.444], [0.055, 0.715], WHITE);
  for (const v of [2.83, 2.9]) place([deep[1] + 0.018, deep[1] + 0.03], [v, v + 0.012], [0.5, 0.62], BRASS);
  const back: Span = [wall + 0.03, wall + 0.24];
  books(place, false, [2.46, 2.82], back, 0.72, 0.27, 31);
  for (const v of [2.9, 3.1]) place(back, [v, v + 0.18], [0.72, 0.9], SAND);
  books(place, false, [2.9, 3.2], back, 1.04, 0.26, 47);
  turned(wall + 0.15, 2.64, [[0.05, 1.04], [0.085, 1.12], [0.03, 1.22], [0.04, 1.25]], SAGE);
  books(place, false, [2.46, 2.74], back, 1.36, 0.26, 59);
  place([wall + 0.06, wall + 0.075], [2.95, 3.2], [1.36, 1.56], BRASS);
  place([wall + 0.075, wall + 0.078], [2.97, 3.18], [1.38, 1.54], LINEN);
  for (const [v, colour] of [[2.47, SAND], [2.9, ROSE]] as const) place(back, [v, v + 0.34], [1.68, 1.84], colour);

  // Chest of drawers on the front wall, with a vase and a tray, and two pictures above it.
  const chest: Span = [0.64, 1.38];
  const y = 1.16;
  place(chest, [y, y + 0.34], [0.08, 0.72], WHITE);
  place([chest[0] - 0.01, chest[1] + 0.01], [y, y + 0.36], [0.72, 0.742], OAK);
  for (const v of [y + 0.02, y + 0.29]) for (const u of [chest[0] + 0.02, chest[1] - 0.05]) place([u, u + 0.03], [v, v + 0.03], [0, 0.08], OAK);
  for (const z of [0.1, 0.305, 0.51]) {
    place([chest[0] + 0.008, chest[1] - 0.008], [y + 0.34, y + 0.355], [z, z + 0.197], WHITE);
    place([0.95, 1.07], [y + 0.355, y + 0.367], [z + 0.14, z + 0.152], BRASS);
  }
  turned(1.24, y + 0.17, [[0.04, 0.742], [0.075, 0.82], [0.03, 0.94], [0.035, 0.97]], LINEN);
  for (let i = 0; i < 8; i++) {
    const [a, tall] = [i * 0.8, 1.16 + 0.05 * (i % 3)];
    const tip = p(1.24 + 0.12 * Math.sin(a), y + 0.18 + 0.07 * Math.cos(a), tall);
    bar(p(1.24, y + 0.17, 0.94), tip, 0.005, EDGE);
    leaf(p(1.24, y + 0.17, 1), tip, 0.022, i % 2 ? SAGE : ROSE);
  }
  oval([0.86, y + 0.18], [0.13, 0.1], [0.742, 0.755], BRASS);
  oval([0.83, y + 0.18], [0.035, 0.035], [0.755, 0.83], ROSE);
  for (const [u, colour] of [[0.67, SAGE], [1.03, ROSE]] as const) {
    const z = 1.42;
    place([u, u + 0.28], [y, y + 0.02], [z, z + 0.38], OAK);
    place([u + 0.015, u + 0.265], [y + 0.02, y + 0.022], [z + 0.015, z + 0.365], WHITE);
    rod(p(u + 0.14, y + 0.022, z + 0.21), p(u + 0.14, y + 0.025, z + 0.21), 0.075, colour);
  }

  // Plant at the end of the window.
  const [px, py] = [1.62, 1.38];
  turned(px, py, [[0.09, 0], [0.13, 0.26], [0.115, 0.26], [0.11, 0.23], [0, 0.23]], WHITE);
  for (let i = 0; i < 15; i++) {
    const [a, tall] = [i * 2.4, 0.55 + 0.045 * i];
    const reach = 0.17 - 0.004 * i;
    const tip = p(px + reach * Math.cos(a), py + 0.01 + reach * 0.9 * Math.sin(a), tall);
    bar(p(px, py, 0.23), p(px + 0.03 * Math.cos(a), py + 0.03 * Math.sin(a), tall - 0.1), 0.007, 0x6f7f5a);
    leaf(p(px + 0.03 * Math.cos(a), py + 0.03 * Math.sin(a), tall - 0.1), tip, 0.045, i % 3 ? 0x5f7d55 : 0x7b9668);
  }
  settle((x, y) => [PARTY_WALL[0] - x, y]);
  return patch;
}
