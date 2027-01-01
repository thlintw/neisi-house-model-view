export interface Space {
  id: string;
  name: string;
  /** Left, top, right and bottom. */
  box: readonly [number, number, number, number];
  outdoor?: boolean;
}

/** A stretch of wall measured from outside; `out` is the side its dimension line stands on. */
export interface Edge {
  id: string;
  name: string;
  out: 'up' | 'down' | 'left' | 'right';
  from: readonly [number, number];
  to: readonly [number, number];
  /** Shown while empty. */
  label?: string;
}

export interface FloorPlan {
  title: string;
  size: readonly [number, number];
  spaces: Space[];
  edges: Edge[];
  /** Everything under the roof. */
  outline: string;
  walls: string;
  doors: string;
  stairs: { box: Space['box']; up: 'left' | 'right' }[];
  /** Edge of the courtyard. */
  dashed?: string;
}

const space = (id: string, name: string, ...box: [number, number, number, number]): Space => ({ id, name, box });
const outdoor = (...args: Parameters<typeof space>): Space => ({ ...space(...args), outdoor: true });

const edge = (id: string, name: string, out: Edge['out'], from: Edge['from'], to: Edge['to'], label?: string): Edge => ({ id, name, out, from, to, label });

/**
 * Redrawn after references/plans/floors.jpeg, one unit to a pixel of that image. Like the original it is not to scale:
 * the rows with the bathrooms and the stairs, and the balcony, are deeper here, so that their numbers fit.
 */
export const PLANS: FloorPlan[] = [
  {
    title: '一樓',
    size: [502, 1020],
    spaces: [
      space('1f-kitchen-left', '廚房', 94, 0, 268, 219),
      space('1f-kitchen-right', '廚房', 268, 64, 500, 224),
      space('1f-bedroom-left', '臥室', 0, 219, 177, 430),
      space('1f-hall-left', '走道', 177, 219, 268, 610),
      space('1f-hall-right', '走道', 268, 224, 336, 530),
      space('1f-bedroom-right', '臥室', 336, 224, 500, 430),
      space('1f-bath-left', '浴室', 0, 430, 95, 530),
      space('1f-bath-right', '浴室', 389, 430, 500, 530),
      space('1f-stairs-left', '樓梯', 0, 530, 177, 610),
      space('1f-stairs-right', '樓梯', 316, 530, 500, 610),
      space('1f-living-left', '車庫', 0, 610, 268, 835),
      space('1f-living-right', '客廳', 268, 610, 500, 882),
      outdoor('1f-yard-left', '庭院', 0, 835, 255, 1020),
      outdoor('1f-yard-right', '庭院', 255, 882, 500, 1020),
    ],
    edges: [
      edge('1f-out-back-left', '左後牆', 'up', [94, 0], [268, 0]),
      edge('1f-out-back-step', '後牆中間轉折', 'right', [268, 0], [268, 64]),
      edge('1f-out-back-right', '右後牆', 'up', [268, 64], [500, 64]),
      edge('1f-out-right', '右側外牆', 'right', [500, 64], [500, 882]),
      edge('1f-out-front-step', '正面中間轉折', 'left', [255, 835], [255, 882]),
      edge('1f-out-left', '左側外牆前段', 'left', [0, 219], [0, 835]),
      edge('1f-out-left-step', '左側轉折', 'up', [0, 219], [94, 219]),
      edge('1f-out-left-back', '左側外牆後段', 'left', [94, 0], [94, 219]),
      edge('1f-yard-total', '庭院總寬', 'down', [0, 1020], [500, 1020], '總寬'),
    ],
    outline: 'M94 0H268V64H500V882H255V835H0V219H94Z',
    walls: 'M94 219V0H268V64H500V882H255V835H0V219H177V319M177 383V430H0M268 64V690M500 224H336V319M336 383V430H500M95 430V530H0M389 430V530H500M0 610H183M316 610H500',
    doors: 'M177 319V383M177 319A66 64 0 0 0 111 383M336 319V383M336 319A57 62 0 0 1 393 381M255 835A47 47 0 0 1 302 882',
    stairs: [{ box: [30, 530, 177, 610], up: 'left' }, { box: [316, 530, 467, 610], up: 'right' }],
    dashed: 'M0 835V1020H500V882M255 882V1020',
  },
  {
    title: '二樓',
    size: [502, 908],
    spaces: [
      space('2f-back-left', '臥室', 93, 0, 272, 219),
      space('2f-back-right', '臥室', 272, 64, 502, 223),
      space('2f-family-left', '起居室', 0, 219, 272, 410),
      space('2f-family-right', '起居室', 272, 223, 502, 408),
      space('2f-stairs-left', '樓梯', 0, 410, 186, 530),
      space('2f-hall-left', '走道', 186, 410, 272, 630),
      space('2f-hall-right', '走道', 272, 408, 340, 630),
      space('2f-stairs-right', '樓梯', 340, 408, 502, 530),
      space('2f-bath-left', '浴室', 0, 530, 121, 630),
      space('2f-bath-right', '浴室', 387, 530, 502, 630),
      space('2f-front-left', '臥室', 0, 630, 272, 828),
      space('2f-front-right', '臥室', 272, 630, 502, 828),
      outdoor('2f-balcony', '陽台', 0, 828, 502, 908),
    ],
    edges: [
      edge('2f-out-back-left', '左後牆', 'up', [93, 0], [272, 0]),
      edge('2f-out-back-step', '後牆中間轉折', 'right', [272, 0], [272, 64]),
      edge('2f-out-back-right', '右後牆', 'up', [272, 64], [502, 64]),
      edge('2f-out-right', '右側外牆', 'right', [502, 64], [502, 828]),
      edge('2f-out-right-balcony', '陽台右側', 'right', [502, 828], [502, 908]),
      edge('2f-out-front', '正面總寬', 'down', [0, 908], [502, 908], '總寬'),
      edge('2f-out-left-balcony', '陽台左側', 'left', [0, 828], [0, 908]),
      edge('2f-out-left', '左側外牆前段', 'left', [0, 219], [0, 828]),
      edge('2f-out-left-step', '左側轉折', 'up', [0, 219], [93, 219]),
      edge('2f-out-left-back', '左側外牆後段', 'left', [93, 0], [93, 219]),
    ],
    outline: 'M93 0H272V64H502V908H0V219H93Z',
    walls: 'M93 219V0H272V828M272 64H502V908H0V219H191M336 223H502M0 410H167M330 408H502M0 530H186M342 530H502M121 530V630M387 530V630M0 630H207M338 630H502M0 828H502',
    doors: 'M191 219H272M191 219A76 76 0 0 1 267 143M336 223H272M336 223A64 66 0 0 0 272 157M207 630H272M207 630A65 65 0 0 0 272 695M338 630H272M338 630A66 65 0 0 1 272 695',
    stairs: [
      { box: [2, 413, 146, 470], up: 'right' },
      { box: [27, 470, 185, 529], up: 'left' },
      { box: [346, 410, 467, 469], up: 'right' },
      { box: [342, 469, 500, 529], up: 'left' },
    ],
  },
];

/** As typed, in centimetres. Outer walls only have a length. */
export interface Entry {
  width: string;
  length: string;
}
export type Entries = Record<string, Entry>;

const KEY = 'house-dimensions';

export function load(): Entries {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}').entries ?? {};
  } catch {
    return {};
  }
}
/** False if the browser refuses to store anything. */
export function save(entries: string) {
  try {
    localStorage.setItem(KEY, `{"entries":${entries}}`);
    return true;
  } catch {
    return false;
  }
}

/** Centimetres, or undefined if the text is not a length. */
export function centimetres(text = '') {
  const value = Number(text.trim() || NaN);
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

/** Anything shorter was probably typed in metres. */
export const SHORTEST = 20;

/** Floor area in ping, once both sides are known. */
export function ping(entry?: Entry) {
  const [width, length] = [centimetres(entry?.width) ?? 0, centimetres(entry?.length) ?? 0];
  const area = width * length;
  return Math.min(width, length) >= SHORTEST ? `${(area / 33057.85).toFixed(1)} 坪` : '';
}

/** Where a space is, for names that occur more than once. */
function side({ id, box: [left, , right] }: Space) {
  if (right - left > 400) return '';
  const row = id.includes('-back-') ? '後' : id.includes('-front-') ? '前' : '側';
  return ((left + right) / 2 < 262 ? '左' : '右') + row;
}

/** Plain text of all spaces. */
export function report(entries: Entries) {
  return PLANS.flatMap(({ title, spaces, edges }) => [
    `${title}（公分，寬＝左右，長＝前後）`,
    ...spaces.map((each) => `- ${side(each)}${each.name}：寬 ${entries[each.id]?.width.trim() || '未量'} × 長 ${entries[each.id]?.length.trim() || '未量'}`),
    ...edges.map(({ id, name }) => `- 外圍・${name}：${entries[id]?.length.trim() || '未量'}`),
    '',
  ]).join('\n');
}
