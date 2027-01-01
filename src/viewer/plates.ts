import type { CarName } from './cars.ts';

/** A plate in its car's own coordinates: middle, and how far it leans back per metre of height. */
interface Mount {
  y: number;
  z: number;
  lean: number;
}

/** Taiwanese plates of 2012: 380 x 160 mm, characters of 45 x 90 mm in steps of 50 mm. */
export const PLATE = { width: 0.38, height: 0.16 };

/** Front and rear plate of each car. */
export const MOUNTS: Record<CarName, Mount[]> = {
  tiguan: [{ y: -2.251, z: 0.59, lean: 0 }, { y: 2.164, z: 0.817, lean: 0 }],
  swift: [{ y: -1.92, z: 0.485, lean: 0 }, { y: 1.886, z: 0.472, lean: 0.18 }],
  solterra: [{ y: -2.306, z: 0.545, lean: 0 }, { y: 2.267, z: 0.92, lean: 0.2 }],
  m5: [{ y: -2.526, z: 0.62, lean: 0 }, { y: 2.398, z: 0.79, lean: 0.2 }],
  bz4x: [{ y: -2.413, z: 0.585, lean: 0 }, { y: 2.331, z: 0.855, lean: 0.2 }],
};

const TEXTS = ['DCB-9876', 'DEF-5566'];
const OWN: Partial<Record<CarName, string>> = { tiguan: TEXTS[0], swift: TEXTS[1] };

/** Plates of the left and right car. Two cars have their own; the others get what is left, so that no plate is there twice. */
export function platesFor(left: CarName, right: CarName) {
  const other = (text: string) => TEXTS.find((each) => each !== text)!;
  const first = OWN[left] ?? (OWN[right] ? other(OWN[right]) : TEXTS[0]);
  return [first, other(first)];
}

type Glyph = (ctx: CanvasRenderingContext2D) => void;

const polygon = (loop: number[]): Glyph => (ctx) => {
  ctx.beginPath();
  for (let i = 0; i < loop.length; i += 2) ctx.lineTo(loop[i], loop[i + 1]);
  ctx.fill();
};
/** Strokes along SVG paths, 13 mm wide. */
const strokes = (path: string, cap: CanvasLineCap = 'butt'): Glyph => (ctx) => {
  ctx.lineCap = cap;
  ctx.stroke(new Path2D(path));
};

const six: Glyph = (ctx) => {
  strokes('M36 6.5 Q6.5 33 6.5 67', 'round')(ctx);
  strokes('M6.5 67 a16 16.5 0 1 0 32 0 a16 16.5 0 1 0 -32 0')(ctx);
};

/** The characters in use, in millimetres from their top left corner, after the drawing of the Directorate General of Highways. */
const GLYPHS: Record<string, Glyph> = {
  B: strokes('M6.5 6.5 H27 Q37.5 6.5 37.5 16 V35 Q37.5 44.5 27 44.5 H6.5 Z M6.5 44.5 H28 Q38.5 44.5 38.5 54.5 V73.5 Q38.5 83.5 28 83.5 H6.5 Z'),
  C: strokes('M38.5 17 V16.5 Q38.5 6.5 28.5 6.5 H16.5 Q6.5 6.5 6.5 16.5 V73.5 Q6.5 83.5 16.5 83.5 H28.5 Q38.5 83.5 38.5 73.5 V73'),
  D: strokes('M6.5 6.5 H27 Q38.5 6.5 38.5 18 V72 Q38.5 83.5 27 83.5 H6.5 Z'),
  E: strokes('M45 6.5 H6.5 V83.5 H45 M6.5 44.5 H38'),
  F: strokes('M45 6.5 H6.5 V90 M6.5 44.5 H38'),
  '5': strokes('M45 6.5 H7.5 V50 M7.5 54 Q9 50 16.5 50 H28.5 Q38.5 50 38.5 60 V73.5 Q38.5 83.5 28.5 83.5 H16.5 Q6.5 83.5 6.5 73.5 V70'),
  '6': six,
  '7': polygon([0, 0, 45, 0, 45, 5, 16, 90, 2, 90, 29, 13, 12, 13, 12, 21, 0, 21]),
  '8': strokes('M17 6.5 H28 Q37.5 6.5 37.5 16 V35 Q37.5 44.5 28 44.5 H17 Q7.5 44.5 7.5 35 V16 Q7.5 6.5 17 6.5 Z M16.5 44.5 H28.5 Q38.5 44.5 38.5 54.5 V73.5 Q38.5 83.5 28.5 83.5 H16.5 Q6.5 83.5 6.5 73.5 V54.5 Q6.5 44.5 16.5 44.5 Z'),
  '9': (ctx) => {
    ctx.translate(45, 90);
    ctx.rotate(Math.PI);
    six(ctx);
  },
};

/** Draws a plate at 2.7 pixels per millimetre. The corners outside the rounded edge stay transparent. */
export function drawPlate(text: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 431;
  const main = canvas.getContext('2d')!;
  main.scale(1024 / 380, 1024 / 380);
  main.fillStyle = '#f4f4f1';
  main.beginPath();
  main.roundRect(0, 0, 380, 160, 15);
  main.fill();
  // Pressed rim.
  main.strokeStyle = '#b9bab8';
  main.lineWidth = 1.2;
  main.beginPath();
  main.roundRect(4.5, 4.5, 371, 151, 11);
  main.stroke();
  // Two slots for the screws, and the three plum blossoms below.
  for (const x of [95, 285]) {
    main.fillStyle = '#8f9192';
    main.beginPath();
    main.roundRect(x - 15, 15, 30, 10, 5);
    main.fill();
  }
  main.fillStyle = '#cfd1cf';
  for (const x of [95, 190, 285])
    for (let i = 0; i < 5; i++) {
      const angle = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      main.beginPath();
      main.arc(x + 4.2 * Math.cos(angle), 141 + 4.2 * Math.sin(angle), 3, 0, 2 * Math.PI);
      main.fill();
    }
  main.fillStyle = main.strokeStyle = '#141414';
  main.lineWidth = 13;
  main.fillRect(160, 78, 10.5, 10.5);
  const [letters, digits] = text.split('-');
  const put = (character: string, x: number) => {
    main.save();
    main.translate(x, 39);
    GLYPHS[character](main);
    main.restore();
  };
  [...letters].forEach((character, i) => put(character, 10 + 50 * i));
  [...digits].forEach((character, i) => put(character, 175 + 50 * i));
  return canvas;
}
