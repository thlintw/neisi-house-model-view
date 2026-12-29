import { FLOOR, kit, random, standing } from './furnish.ts';
import { add, type Vec3 } from './math.ts';
import type { Patch } from './planting.ts';
import { at, type Span } from './shapes.ts';
import { tools } from './suite.ts';

const OAK = 0xc79f70;
const OAK_DARK = 0xa67c50;
const WHITE = 0xf1efea;
const CREAM = 0xf0e9dc;
const STONE = 0xd8d4cb;
const CHARCOAL = 0x2a2c2e;
const STEEL = 0xb5b8b9;
const BRASS = 0xb8935a;
const SAGE = 0x8a9d84;
const CLAY = 0xbf7d5e;
const GLOW = 0xfff4dc;
const p = (x: number, y: number, z: number): Vec3 => [x, y, FLOOR + z];

/** Long table for six in the middle of the room, parallel to the island: 220 x 90 cm, 75 cm high. */
const TABLE = { x: 2.85, y: 10.5, half: [1.1, 0.45], height: 0.75 };
/** Appliance wall on the outer wall, up to the fridge at y = 12.09: a counter and a tall cupboard. */
const SIDE = { wall: 5.28, depth: 0.45, counter: [9.3, 11.42] as Span, tall: [11.42, 12.06] as Span, top: 0.9 };

/** Dining room (x 0.415 to 5.28, y 8.62 to 12.4): the table, a wall of cupboards with appliances, and a sideboard. */
export function dining(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, FLOOR);
  const { bar, rod, board, cushion, turned, leaf, face } = kit(patch);

  // ---- Table with round corners on slanted legs. ----
  const { x: tx, y: ty, height } = TABLE;
  const table = standing(tx, ty);
  const [long, wide] = TABLE.half;
  const edge = (u: number) => wide - 0.1 * (1 - Math.sqrt(Math.max(0, 1 - Math.max(0, (Math.abs(u) - long + 0.1) / 0.1) ** 2)));
  board(table, [-long, long], (u) => -edge(u), edge, [height - 0.035, height], OAK, 60);
  for (const v of [-0.3, -0.16, 0.01, 0.17, 0.31]) board(table, [-long + 0.04, long - 0.04], () => v, () => v + 0.0025, [height, height + 0.0004], OAK_DARK, 1);
  for (const v of [-0.33, 0.33]) bar(at(table, -0.85, v, height - 0.07), at(table, 0.85, v, height - 0.07), 0.045, OAK_DARK);
  for (const u of [-0.85, 0.85]) {
    bar(at(table, u, -0.33, height - 0.07), at(table, u, 0.33, height - 0.07), 0.045, OAK_DARK);
    for (const v of [-0.33, 0.33]) rod(at(table, u * 1.1, v * 1.12, 0), at(table, u, v, height - 0.04), 0.027, OAK_DARK, 14);
  }

  /** Chair with a woven seat and a bent back rail, facing +v of its own axes. */
  function chair(x: number, y: number, angle: number, pad: number) {
    const frame = standing(x, y, angle);
    for (const u of [-0.2, 0.2]) {
      rod(at(frame, u * 1.08, 0.21, 0), at(frame, u, 0.19, 0.43), 0.015, OAK_DARK, 10);
      rod(at(frame, u * 1.08, -0.24, 0), at(frame, u, -0.2, 0.43), 0.015, OAK_DARK, 10);
      rod(at(frame, u, -0.2, 0.43), at(frame, u * 1.05, -0.25, 0.77), 0.013, OAK_DARK, 10);
      bar(at(frame, u, -0.2, 0.25), at(frame, u, 0.19, 0.25), 0.016, OAK_DARK);
    }
    board(frame, [-0.225, 0.225], () => -0.22, (u) => 0.225 - 0.3 * u * u, [0.42, 0.45], OAK, 10);
    cushion(frame, [-0.205, 0.205], [-0.195, 0.2], [0.448, 0.485], 0.018, pad);
    const rail = (n: number) => at(frame, -0.235 + 0.47 * n, -0.25 - 0.05 * Math.sin(n * Math.PI), 0.76);
    for (let i = 0; i < 8; i++) {
      const [a, b] = [rail(i / 8), rail((i + 1) / 8)];
      for (const [low, high] of [[-0.06, 0.05]]) face([add(a, [0, 0, low]), add(b, [0, 0, low]), add(b, [0, 0, high]), add(a, [0, 0, high])], OAK);
      bar(add(a, [0, 0, 0.05]), add(b, [0, 0, 0.05]), 0.022, OAK);
      bar(add(a, [0, 0, -0.06]), add(b, [0, 0, -0.06]), 0.018, OAK);
    }
    for (const n of [0.35, 0.5, 0.65]) rod(at(frame, -0.2 + 0.4 * n, -0.2, 0.44), add(rail(n), [0, 0, -0.06]), 0.007, OAK_DARK, 8);
  }
  const seats = [-0.7, 0, 0.7];
  for (const [i, u] of seats.entries()) {
    chair(tx + u, ty - 0.58, 0, [SAGE, CREAM, SAGE][i]);
    chair(tx + u, ty + 0.58, Math.PI, [CREAM, SAGE, CREAM][i]);
  }

  // Table runner with fringes, and a place setting in front of every chair.
  place([tx - 0.82, tx + 0.82], [ty - 0.13, ty + 0.13], [height + 0.001, height + 0.003], 0xe6dfd0);
  for (const v of [-0.11, 0.1]) place([tx - 0.82, tx + 0.82], [ty + v, ty + v + 0.008], [height + 0.003, height + 0.0035], SAGE);
  for (const side of [-1, 1]) for (let i = 0; i < 13; i++) bar(p(tx + side * 0.82, ty - 0.12 + i * 0.02, height + 0.003), p(tx + side * 0.855, ty - 0.12 + i * 0.02, height + 0.003), 0.003, 0xe6dfd0);
  for (const u of seats)
    for (const side of [-1, 1]) {
      const [x, y] = [tx + u, ty + side * 0.29];
      place([x - 0.19, x + 0.19], [y - 0.13, y + 0.13], [height + 0.0005, height + 0.0025], 0xb9ad97);
      turned(x, y, [[0.05, height + 0.003], [0.095, height + 0.012], [0.105, height + 0.018], [0.095, height + 0.016], [0, height + 0.008]], WHITE, 24);
      turned(x, y, [[0.025, height + 0.01], [0.05, height + 0.03], [0.058, height + 0.062], [0.054, height + 0.062], [0.045, height + 0.035], [0, height + 0.025]], 0xdfe5df, 20);
      const right = x - side * 0.135;
      place([right - 0.012, right + 0.012], [y - side * 0.05 - 0.008, y - side * 0.05 + 0.008], [height + 0.0025, height + 0.012], CLAY);
      for (const d of [-0.005, 0.005]) bar(p(right + d, y - side * 0.07, height + 0.014), p(right + d, y + side * 0.115, height + 0.007), 0.005, 0x5b3a26);
      turned(x + side * 0.14, y - side * 0.09, [[0.022, height + 0.0025], [0.03, height + 0.05], [0.032, height + 0.075], [0.029, height + 0.075], [0.026, height + 0.05], [0, height + 0.02]], 0x7b8f8a, 16);
    }
  // In the middle: a fruit bowl, a vase with branches, and a teapot on a stand.
  turned(tx - 0.42, ty, [[0.05, height + 0.004], [0.12, height + 0.03], [0.15, height + 0.07], [0.142, height + 0.07], [0.11, height + 0.035], [0, height + 0.02]], OAK_DARK, 24);
  for (const [i, colour] of [0xc9572f, 0xe0a032, 0xc8442f, 0x9aa84e, 0xe08a2e].entries()) {
    const [u, v, z] = [0.06 * Math.cos(i * 1.4), 0.06 * Math.sin(i * 1.4), height + 0.035 + (i === 4 ? 0.035 : 0)];
    turned(tx - 0.42 + (i === 4 ? 0 : u), ty + (i === 4 ? 0 : v), [[0, z], [0.028, z + 0.01], [0.037, z + 0.034], [0.028, z + 0.058], [0, z + 0.066]], colour, 12);
  }
  turned(tx + 0.06, ty, [[0.04, height + 0.004], [0.065, height + 0.06], [0.055, height + 0.13], [0.022, height + 0.19], [0.026, height + 0.21]], 0x6f8284);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + 0.3;
    const [root, tip] = [p(tx + 0.06, ty, height + 0.18), p(tx + 0.06 + 0.13 * Math.cos(a), ty + 0.1 * Math.sin(a), height + 0.4 + 0.08 * random(i))];
    bar(root, tip, 0.004, 0x7a5f42);
    for (let k = 1; k < 5; k++) {
      const n = 0.3 + k * 0.17;
      const stalk: Vec3 = [root[0] + (tip[0] - root[0]) * n, root[1] + (tip[1] - root[1]) * n, root[2] + (tip[2] - root[2]) * n];
      leaf(stalk, add(stalk, [0.05 * Math.cos(a + k * 2.2), 0.05 * Math.sin(a + k * 2.2), 0.02]), 0.015, k % 2 ? 0x7f966f : 0x94a885);
    }
  }
  oval([tx + 0.46, ty], [0.09, 0.09], [height + 0.003, height + 0.015], OAK_DARK);
  turned(tx + 0.46, ty, [[0.045, height + 0.015], [0.075, height + 0.045], [0.075, height + 0.08], [0.045, height + 0.115], [0.012, height + 0.122], [0.012, height + 0.138], [0, height + 0.14]], CREAM);
  bar(p(tx + 0.53, ty, height + 0.06), p(tx + 0.585, ty, height + 0.105), 0.016, CREAM);

  // ---- Appliance wall: drawers, a counter and a tall cupboard next to the fridge. ----
  const { wall, depth, counter, tall, top } = SIDE;
  const front = wall - depth;
  const skirt = 0.08;
  place([front + 0.05, wall], [counter[0] + 0.02, tall[1] - 0.02], [0, skirt], CHARCOAL);
  place([front, wall], [tall[0], tall[1]], [skirt, 2.3], OAK);
  for (const [low, high] of [[skirt + 0.004, 0.98], [0.986, 2.296]]) place([front - 0.018, front], [tall[0] + 0.003, tall[1] - 0.003], [low, high], WHITE);
  for (const z of [0.7, 1.06]) place([front - 0.036, front - 0.018], [tall[0] + 0.04, tall[0] + 0.052], [z, z + 0.2], BRASS);
  // Base units: drawers at both ends, and an open bay with pull-out shelves for what gives off steam.
  const bays: Span[] = [[counter[0], 10.0], [10.0, 10.72], [10.72, counter[1]]];
  place([wall - 0.015, wall], counter, [skirt, top], OAK_DARK);
  for (const y of [counter[0], 9.991, 10.711, counter[1] - 0.018]) place([front, wall], [y, y + 0.018], [skirt, top - 0.03], OAK);
  for (const z of [skirt, top - 0.048]) place([front, wall], counter, [z, z + 0.018], OAK);
  for (const [i, [a, b]] of bays.entries()) {
    if (i === 1) continue;
    for (let k = 0; k < 3; k++) {
      const [z, Z] = [skirt + 0.004 + k * 0.264, skirt + 0.26 + k * 0.264];
      place([front - 0.018, front], [a + 0.003, b - 0.003], [z, Z], WHITE);
      place([front - 0.034, front - 0.018], [(a + b) / 2 - 0.09, (a + b) / 2 + 0.09], [Z - 0.05, Z - 0.038], BRASS);
    }
  }
  place([front - 0.022, wall], [counter[0] - 0.01, counter[1]], [top - 0.03, top], STONE);
  // Tiles behind the counter, staggered.
  for (let row = 0; row < 7; row++)
    for (let y = counter[0] - (row % 2) * 0.075; y < counter[1]; y += 0.15) {
      const [a, b] = [Math.max(counter[0], y), Math.min(counter[1], y + 0.147)];
      if (b > a) place([wall - 0.01, wall], [a, b], [top + 0.002 + row * 0.075, top + 0.074 + row * 0.075], [0xe3e6e0, 0xdbe0da, 0xe8eae5][Math.floor(random(row * 31 + y * 7) * 3)]);
    }
  // Two shelves on runners: a rice cooker pulled out a little, and a steamer below.
  for (const [z, out] of [[0.48, 0.1], [0.12, 0]] as const) {
    place([front - out, wall - 0.05 - out], [10.02, 10.7], [z, z + 0.018], OAK);
    place([front - out - 0.012, front - out], [10.012, 10.708], [z - 0.012, z + 0.045], WHITE);
  }
  const cooker = (x: number, y: number, z: number, shell: number) => {
    turned(x, y, [[0.115, z], [0.135, z + 0.03], [0.14, z + 0.13], [0.132, z + 0.15]], shell, 28);
    turned(x, y, [[0.137, z + 0.15], [0.132, z + 0.175], [0.09, z + 0.205], [0, z + 0.212]], 0xf7f6f2, 28);
    place([x - 0.17, x - 0.125], [y - 0.06, y + 0.06], [z + 0.03, z + 0.12], CHARCOAL);
    place([x - 0.172, x - 0.17], [y - 0.035, y + 0.035], [z + 0.075, z + 0.108], 0x9cc9b8);
    for (const v of [-0.03, 0, 0.03]) place([x - 0.173, x - 0.17], [y + v - 0.007, y + v + 0.007], [z + 0.046, z + 0.058], STEEL);
    bar(p(x, y - 0.142, z + 0.14), p(x, y - 0.142, z + 0.215), 0.014, shell);
    bar(p(x, y + 0.142, z + 0.14), p(x, y + 0.142, z + 0.215), 0.014, shell);
    bar(p(x, y - 0.142, z + 0.215), p(x, y + 0.142, z + 0.215), 0.016, shell);
  };
  cooker(front + 0.14, 10.22, 0.498, WHITE);
  // Classic steam cooker with a steel lid, in green.
  const steamer = (x: number, y: number, z: number) => {
    turned(x, y, [[0.12, z], [0.125, z + 0.015], [0.125, z + 0.17], [0.13, z + 0.175]], 0x5f8f6a, 28);
    turned(x, y, [[0.132, z + 0.175], [0.128, z + 0.187], [0.07, z + 0.21], [0, z + 0.216]], STEEL, 28);
    turned(x, y, [[0.014, z + 0.214], [0.02, z + 0.235], [0, z + 0.24]], CHARCOAL, 14);
    for (const side of [-1, 1]) place([x - 0.03, x + 0.03], side > 0 ? [y + 0.123, y + 0.155] : [y - 0.155, y - 0.123], [z + 0.12, z + 0.14], CHARCOAL);
    place([x - 0.13, x - 0.115], [y - 0.022, y + 0.022], [z + 0.03, z + 0.075], CHARCOAL);
    place([x - 0.137, x - 0.13], [y - 0.008, y + 0.008], [z + 0.045, z + 0.058], WHITE);
  };
  steamer(front + 0.13, 10.53, 0.498);
  for (const [i, y] of [10.12, 10.34, 10.56].entries()) turned(front + 0.2, y, [[0.085, 0.138], [0.09, 0.15], [0.09, 0.26 + 0.03 * i], [0.08, 0.27 + 0.03 * i], [0, 0.275 + 0.03 * i]], [STEEL, CLAY, STEEL][i], 22);
  // On the counter, from the window side of the wall to the fridge: coffee machine, kettle, microwave with toaster oven, toaster.
  const x0 = front + 0.05;
  place([x0 + 0.02, x0 + 0.35], [9.4, 9.62], [top, top + 0.04], CHARCOAL);
  place([x0 + 0.17, x0 + 0.35], [9.4, 9.62], [top + 0.04, top + 0.36], CHARCOAL);
  place([x0 + 0.02, x0 + 0.35], [9.4, 9.62], [top + 0.27, top + 0.36], STEEL);
  rod(p(x0 + 0.09, 9.51, top + 0.27), p(x0 + 0.09, 9.51, top + 0.225), 0.03, STEEL, 16);
  bar(p(x0 + 0.09, 9.51, top + 0.24), p(x0 - 0.05, 9.51, top + 0.235), 0.02, CHARCOAL);
  for (const y of [9.45, 9.51, 9.57]) rod(p(x0 + 0.02, y, top + 0.32), p(x0 + 0.012, y, top + 0.32), 0.012, y === 9.51 ? CLAY : WHITE, 12);
  for (let i = 0; i < 9; i++) place([x0 + 0.03, x0 + 0.16], [9.41 + i * 0.023, 9.422 + i * 0.023], [top + 0.04, top + 0.044], STEEL);
  turned(x0 + 0.09, 9.51, [[0.026, top + 0.044], [0.036, top + 0.09], [0.033, top + 0.09], [0, top + 0.06]], WHITE, 16);
  // Kettle.
  oval([x0 + 0.15, 9.8], [0.085, 0.085], [top, top + 0.022], CHARCOAL);
  turned(x0 + 0.15, 9.8, [[0.078, top + 0.022], [0.075, top + 0.1], [0.055, top + 0.19], [0.05, top + 0.2], [0.012, top + 0.207], [0.012, top + 0.225], [0, top + 0.228]], CREAM, 24);
  bar(p(x0 + 0.15, 9.74, top + 0.165), p(x0 + 0.15, 9.7, top + 0.195), 0.022, CREAM);
  bar(p(x0 + 0.15, 9.86, top + 0.19), p(x0 + 0.15, 9.915, top + 0.18), 0.018, OAK_DARK);
  bar(p(x0 + 0.15, 9.915, top + 0.18), p(x0 + 0.15, 9.9, top + 0.06), 0.018, OAK_DARK);
  // Microwave, with a small oven on top.
  const [m, M] = [10.05, 10.55];
  place([x0, wall - 0.03], [m, M], [top + 0.012, top + 0.295], WHITE);
  place([x0 - 0.006, x0], [m + 0.012, M - 0.13], [top + 0.026, top + 0.282], 0x23282b);
  place([x0 - 0.008, x0 - 0.006], [m + 0.05, M - 0.17], [top + 0.065, top + 0.245], 0x3d474c);
  place([x0 - 0.03, x0 - 0.006], [M - 0.15, M - 0.138], [top + 0.05, top + 0.26], STEEL);
  place([x0 - 0.004, x0], [M - 0.115, M - 0.02], [top + 0.215, top + 0.262], 0x1d3a36);
  for (let i = 0; i < 4; i++) place([x0 - 0.0055, x0 - 0.004], [M - 0.105 + i * 0.02, M - 0.093 + i * 0.02], [top + 0.226, top + 0.251], 0x8fe0c0);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) place([x0 - 0.004, x0], [M - 0.11 + i * 0.031, M - 0.088 + i * 0.031], [top + 0.06 + k * 0.035, top + 0.082 + k * 0.035], 0xcfcdc6);
  for (const y of [m + 0.04, M - 0.06]) place([x0 + 0.04, wall - 0.06], [y, y + 0.03], [top, top + 0.012], CHARCOAL);
  place([x0 + 0.03, wall - 0.04], [m + 0.04, M - 0.04], [top + 0.307, top + 0.5], 0x9db0a4);
  place([x0 + 0.024, x0 + 0.03], [m + 0.055, M - 0.14], [top + 0.325, top + 0.485], CHARCOAL);
  place([x0 + 0.022, x0 + 0.024], [m + 0.08, M - 0.165], [top + 0.345, top + 0.45], 0x5b4636);
  bar(p(x0 + 0.005, m + 0.08, top + 0.468), p(x0 + 0.005, M - 0.165, top + 0.468), 0.012, STEEL);
  for (const z of [0.35, 0.4, 0.45]) rod(p(x0 + 0.03, M - 0.085, top + z), p(x0 + 0.014, M - 0.085, top + z), 0.014, CREAM, 14);
  // Toaster and an air fryer.
  cushion(standing(x0 + 0.15, 10.75, Math.PI / 2), [-0.14, 0.14], [-0.085, 0.085], [top + 0.01, top + 0.2], 0.035, CLAY);
  for (const u of [-0.03, 0.03]) place([x0 + 0.15 + u - 0.012, x0 + 0.15 + u + 0.012], [10.65, 10.85], [top + 0.2, top + 0.202], CHARCOAL);
  for (const u of [-0.03, 0.03]) place([x0 + 0.15 + u - 0.007, x0 + 0.15 + u + 0.007], [10.68, 10.82], [top + 0.19, top + 0.245], 0xd9a96a);
  cushion(standing(x0 + 0.17, 11.14, Math.PI / 2), [-0.14, 0.14], [-0.15, 0.15], [top, top + 0.32], 0.05, CHARCOAL);
  place([x0 + 0.012, x0 + 0.03], [11.04, 11.24], [top + 0.04, top + 0.19], 0x3b3e41);
  place([x0 - 0.05, x0 + 0.012], [11.125, 11.155], [top + 0.1, top + 0.13], 0x3b3e41);
  oval([x0 + 0.17, 11.14], [0.05, 0.05], [top + 0.32, top + 0.323], 0x9cc4d8);
  // Sockets on the tiles.
  for (const y of [9.7, 10.62, 10.93, 11.33]) {
    place([wall - 0.016, wall - 0.01], [y - 0.03, y + 0.03], [top + 0.26, top + 0.35], WHITE);
    for (const z of [0.285, 0.325]) for (const d of [-0.008, 0.008]) place([wall - 0.018, wall - 0.016], [y + d - 0.002, y + d + 0.002], [top + z - 0.006, top + z + 0.006], CHARCOAL);
  }

  // ---- Sideboard with glass doors on the wall to the bathroom, a round mirror above. ----
  const back = 8.62;
  const [s, e] = [2.25, 3.95];
  const lid = 0.88;
  place([s, e], [back, back + 0.02], [0.14, lid - 0.025], OAK_DARK);
  for (const x of [s, 2.81, 3.373, e - 0.018]) place([x, x + 0.018], [back, back + 0.36], [0.14, lid - 0.025], OAK);
  for (const z of [0.14, 0.49]) place([s, e], [back, back + 0.35], [z, z + 0.018], OAK);
  place([s - 0.01, e + 0.01], [back, back + 0.38], [lid - 0.025, lid], OAK);
  for (const x of [s + 0.06, e - 0.06]) for (const y of [back + 0.05, back + 0.31]) rod(p(x, y, 0), p(x, y, 0.14), 0.017, OAK_DARK, 12);
  for (const [i, x] of [s, 2.81, 3.373].entries()) {
    const [a, b] = [x + 0.012, x + 0.57];
    if (i === 1) {
      // Drawers between the two glazed parts.
      for (let k = 0; k < 4; k++) {
        const z = 0.16 + k * 0.174;
        place([a, b], [back + 0.35, back + 0.366], [z, z + 0.169], SAGE);
        rod(p((a + b) / 2, back + 0.366, z + 0.085), p((a + b) / 2, back + 0.385, z + 0.085), 0.012, BRASS, 12);
      }
      continue;
    }
    for (const [u, w] of [[[a, a + 0.035], [0.16, lid - 0.03]], [[b - 0.035, b], [0.16, lid - 0.03]], [[a, b], [0.16, 0.195]], [[a, b], [lid - 0.065, lid - 0.03]], [[(a + b) / 2 - 0.01, (a + b) / 2 + 0.01], [0.195, lid - 0.065]]] as [Span, Span][]) place(u, [back + 0.35, back + 0.366], w, SAGE);
    // Crockery behind the open bars of the doors.
    for (let k = 0; k < 7; k++) for (const u of [a + 0.14, b - 0.14]) oval([u, back + 0.19], [0.1, 0.1], [0.158 + k * 0.011, 0.166 + k * 0.011], k % 2 ? WHITE : 0xdde3de);
    for (let k = 0; k < 4; k++) turned(a + 0.13 + k * 0.1, back + 0.2, [[0.025, 0.508], [0.04, 0.55], [0.043, 0.58], [0.036, 0.58], [0, 0.53]], [CLAY, 0xdfe5df, SAGE, WHITE][k], 16);
    for (let k = 0; k < 4; k++) turned(a + 0.13 + k * 0.1, back + 0.09, [[0.03, 0.508], [0.034, 0.62], [0.031, 0.62], [0, 0.52]], 0xcfdcdc, 14);
  }
  // On the sideboard: a water dispenser, jars, a lamp and a plant.
  place([2.33, 2.58], [back + 0.06, back + 0.34], [lid, lid + 0.38], WHITE);
  place([2.35, 2.56], [back + 0.34, back + 0.344], [lid + 0.2, lid + 0.36], CHARCOAL);
  place([2.42, 2.49], [back + 0.344, back + 0.346], [lid + 0.3, lid + 0.335], 0x7fc3d8);
  place([2.43, 2.48], [back + 0.34, back + 0.375], [lid + 0.165, lid + 0.195], STEEL);
  place([2.37, 2.54], [back + 0.34, back + 0.37], [lid, lid + 0.018], CHARCOAL);
  for (const [i, x] of [2.72, 2.84, 2.95].entries()) {
    turned(x, back + 0.17, [[0.045, lid], [0.048, lid + 0.02], [0.048, lid + 0.11 + 0.03 * i], [0.044, lid + 0.115 + 0.03 * i]], [0xdcd3bf, 0xb98a5c, 0xe9dfc9][i], 20);
    oval([x, back + 0.17], [0.05, 0.05], [lid + 0.115 + 0.03 * i, lid + 0.135 + 0.03 * i], OAK_DARK);
  }
  turned(3.72, back + 0.19, [[0.055, lid], [0.08, lid + 0.04], [0.085, lid + 0.13], [0.077, lid + 0.13], [0, lid + 0.11]], CLAY, 22);
  for (let i = 0; i < 34; i++) {
    const [a, r] = [i * 2.4, 0.07 + 0.13 * random(i + 5)];
    leaf(p(3.72, back + 0.19, lid + 0.11), p(3.72 + r * Math.cos(a), Math.max(back + 0.02, back + 0.19 + r * Math.sin(a)), lid + 0.16 + 0.22 * random(i + 51)), 0.028, [0x5f8058, 0x7a9a6b, 0x4f7050][i % 3]);
  }
  turned(3.32, back + 0.18, [[0.06, lid], [0.06, lid + 0.012], [0.011, lid + 0.025], [0.011, lid + 0.26]], BRASS, 18);
  turned(3.32, back + 0.18, [[0.12, lid + 0.22], [0.075, lid + 0.38], [0.07, lid + 0.38], [0.115, lid + 0.22]], GLOW, 24);
  // Round mirror with a thin frame.
  rod(p(3.1, back, 1.72), p(3.1, back + 0.025, 1.72), 0.36, OAK_DARK, 48);
  rod(p(3.1, back + 0.025, 1.72), p(3.1, back + 0.028, 1.72), 0.338, 0xb9cacf, 48);
  // Wall clock towards the corridor.
  rod(p(2.35, back, 1.86), p(2.35, back + 0.03, 1.86), 0.15, CHARCOAL, 36);
  rod(p(2.35, back + 0.03, 1.86), p(2.35, back + 0.032, 1.86), 0.138, WHITE, 36);
  for (let i = 0; i < 12; i++) {
    const [c, d] = [Math.cos((i / 6) * Math.PI), Math.sin((i / 6) * Math.PI)];
    bar(p(2.35 + 0.112 * c, back + 0.033, 1.86 + 0.112 * d), p(2.35 + 0.128 * c, back + 0.033, 1.86 + 0.128 * d), 0.005, CHARCOAL);
  }
  bar(p(2.35, back + 0.035, 1.86), p(2.41, back + 0.035, 1.895), 0.008, CHARCOAL);
  bar(p(2.35, back + 0.035, 1.86), p(2.32, back + 0.035, 1.96), 0.006, CHARCOAL);
  // On the island: a chopping board with bread, and a pot of herbs.
  const slab = 0.9;
  const cutting = standing(2.35, 13.075, 0.25);
  board(cutting, [-0.19, 0.19], () => -0.12, () => 0.12, [slab, slab + 0.02], OAK_DARK, 1);
  cushion(cutting, [-0.13, 0.1], [-0.05, 0.05], [slab + 0.02, slab + 0.1], 0.035, 0xc58d4f);
  for (let i = 0; i < 4; i++) bar(at(cutting, -0.09 + i * 0.05, -0.035, slab + 0.101), at(cutting, -0.07 + i * 0.05, 0.035, slab + 0.101), 0.006, 0xe6c492);
  turned(3.1, 13.055, [[0.05, slab], [0.065, slab + 0.1], [0.06, slab + 0.1], [0, slab + 0.085]], WHITE, 20);
  for (let i = 0; i < 26; i++) {
    const [a, r] = [i * 2.4, 0.03 + 0.07 * random(i + 90)];
    leaf(p(3.1, 13.055, slab + 0.09), p(3.1 + r * Math.cos(a), 13.055 + r * Math.sin(a), slab + 0.14 + 0.12 * random(i + 12)), 0.02, [0x6f9a5c, 0x86ad70][i % 2]);
  }
  return patch;
}

/** What plan views of the dining room leave out: wall cupboards and the lamps over the table. */
export function diningHung(): Patch {
  const patch: Patch = { vertices: [], faces: [] };
  const { place, oval } = tools(patch, FLOOR);
  const { rod, turned, books } = kit(patch);
  const { wall, counter } = SIDE;
  const face = wall - 0.33;
  // Doors at both ends, open shelves in the middle, and a strip of light below.
  const [low, high] = [1.5, 2.3];
  place([wall - 0.015, wall], counter, [low, high], OAK_DARK);
  for (const y of [counter[0], 9.991, 10.711, counter[1] - 0.018]) place([face, wall], [y, y + 0.018], [low, high], OAK);
  for (const z of [low, high - 0.018]) place([face, wall], counter, [z, z + 0.018], OAK);
  for (const z of [1.76, 2.03]) place([face + 0.02, wall], [10.0, 10.72], [z, z + 0.018], OAK);
  for (const [a, b] of [[counter[0], 10.0], [10.72, counter[1]]]) {
    const half = (a + b) / 2;
    for (const [s, e] of [[a, half], [half, b]]) place([face - 0.018, face], [s + 0.002, e - 0.002], [low - 0.01, high], WHITE);
    for (const y of [half - 0.035, half + 0.023]) place([face - 0.034, face - 0.018], [y, y + 0.012], [low + 0.04, low + 0.18], BRASS);
  }
  place([face + 0.03, face + 0.05], [counter[0] + 0.04, counter[1] - 0.04], [low - 0.008, low], GLOW);
  for (const [i, colour] of [0xdcd3bf, 0xb98a5c, 0xe9dfc9, 0x8b5a3a, 0xcfd6c8].entries()) {
    turned(wall - 0.16, 10.09 + i * 0.13, [[0.045, 1.518], [0.047, 1.65], [0.04, 1.655]], colour, 18);
    oval([wall - 0.16, 10.09 + i * 0.13], [0.047, 0.047], [1.655, 1.675], OAK_DARK);
  }
  for (let i = 0; i < 6; i++) turned(wall - 0.12 - 0.1 * (i % 2), 10.08 + i * 0.075, [[0.025, 1.778], [0.037, 1.82], [0.039, 1.855], [0.034, 1.855], [0, 1.8]], [CLAY, WHITE, SAGE][i % 3], 16);
  books(place, false, [10.56, 10.7], [wall - 0.26, wall - 0.05], 1.778, 0.22, 63);
  books(place, false, [10.03, 10.34], [wall - 0.26, wall - 0.05], 2.048, 0.2, 77);
  turned(wall - 0.16, 10.54, [[0.05, 2.048], [0.085, 2.08], [0.075, 2.15], [0.03, 2.2], [0.035, 2.215]], 0x6f8284, 20);
  // Three lamps of clay and brass over the table.
  const { x, y } = TABLE;
  const ceiling = 3.01;
  place([x - 0.62, x + 0.62], [y - 0.03, y + 0.03], [ceiling - 0.03, ceiling - 0.001], CHARCOAL);
  for (const [i, u] of [-0.5, 0, 0.5].entries()) {
    const z = 1.72 + (i === 1 ? 0.06 : 0);
    rod(p(x + u, y, z + 0.27), p(x + u, y, ceiling - 0.02), 0.004, CHARCOAL, 8);
    turned(x + u, y, [[0.022, z + 0.28], [0.03, z + 0.23]], BRASS, 16);
    turned(x + u, y, [[0.03, z + 0.23], [0.075, z + 0.19], [0.13, z + 0.09], [0.15, z]], [SAGE, CREAM, CLAY][i], 28);
    turned(x + u, y, [[0, z + 0.13], [0.04, z + 0.11], [0.055, z + 0.06], [0.04, z + 0.02], [0, z + 0.005]], GLOW, 18);
  }
  for (const u of [1.2, 4.6]) for (const v of [9.4, 11.7]) {
    oval([u, v], [0.055, 0.055], [ceiling - 0.008, ceiling - 0.001], WHITE);
    oval([u, v], [0.04, 0.04], [ceiling - 0.01, ceiling - 0.008], GLOW);
  }
  return patch;
}
