import type { Parking } from './cars.ts';
import type { Vec3 } from './math.ts';
import { furnished, surveyed } from './survey.ts';

export const LAYER_NAMES = {
  beam: '鐵捲門與橫梁',
  roof: '屋頂、梯間與拱面',
  upper: '二樓與樓板',
  front: '正門與前窗',
  canopy: '前庭遮陽板',
  cars: '車輛',
  living: '家具與衛浴',
  kitchen: '右側廚房',
  plants: '庭院植栽',
  fence: '右側圍牆與花台',
  neighbors: '左右鄰屋',
  opposite: '對街建築',
  road: '巷道',
};

export type LayerKey = keyof typeof LAYER_NAMES;
export type Layers = Record<LayerKey, boolean>;
export const LAYER_KEYS = Object.keys(LAYER_NAMES) as LayerKey[];

export type Projection = 'perspective' | 'orthographic';

export interface View {
  title: string;
  eye: Vec3;
  target: Vec3;
  /** Model width, in metres, that should fit the viewport. */
  span: number;
  hidden: LayerKey[];
  /** A plan, without perspective unless that is asked for. */
  ortho?: boolean;
  /** Seen by a person: dragging turns the head, the arrows walk, and the eyes stay 1.6 m above the floor. */
  walk?: boolean;
  /** Where to stand instead, in measured coordinates, when the cars are parked in a way that they would be in front. */
  instead?: Partial<Record<Parking, Vec3>>;
}

/** Views of the whole house, by the first row of buttons. */
const OVERALL: View[] = [
  { title: '正面', eye: [0.3, -15, 4.1], target: [0.3, -1.2, 3.18], span: 16, hidden: ['opposite'] },
  { title: '巷道', eye: [4.8, -6.6, 1.69], target: [-3, -2.25, 2.35], span: 17, hidden: [] },
  { title: '庭院', eye: [-1.6, -3.7, 1.7], target: [3.7, -2.1, 1.15], span: 7, hidden: ['opposite'], instead: { driveway: [-0.6, -3.9, 1.7], yard: [-0.6, -3.9, 1.7] } },
  { title: '一樓', eye: [0.3, 7.55, 24], target: [0.3, 7.56, 0], span: 21.5, hidden: ['roof', 'upper', 'canopy', 'neighbors', 'opposite', 'beam'], ortho: true },
  { title: '二樓', eye: [0.3, 7.55, 24], target: [0.3, 7.56, 3.34], span: 21.5, hidden: ['roof', 'neighbors', 'opposite', 'canopy'], ortho: true },
  { title: '鳥瞰', eye: [10, -17, 23], target: [0.3, 4.6, 1.7], span: 26, hidden: ['opposite'] },
];

/** Views of one room, by the second row: from the eyes of a person who can walk on, 1.6 m above the floor. */
const ROOMS = ([
  { title: '車庫', eye: [-2.7, -3.25, 1.72], target: [-2.66, 5, 1.21], span: 8, hidden: [], walk: true, instead: { driveway: [-0.55, -3.4, 1.73], yard: [-0.55, -3.4, 1.73] } },
  { title: '車庫收納', eye: [-2.62, 6.75, 1.73], target: [-3.35, 8.4, 1.2], span: 4.6, hidden: [], walk: true, instead: { garage: [-2.2, 7.43, 1.73], driveway: [-0.75, 6.9, 1.73] } },
  { title: '客廳', eye: [2.95, 1.35, 1.75], target: [2.75, 4.6, 0.95], span: 5.8, hidden: [], walk: true },
  { title: '廚房', eye: [0.95, 13.8, 1.75], target: [3.6, 15.2, 1.05], span: 6.2, hidden: [], walk: true },
  { title: '餐廳', eye: [0.8, 9.45, 1.75], target: [4.1, 10.95, 0.95], span: 6.6, hidden: [], walk: true },
  { title: '吧台窗', eye: [1.5, 9.5, 1.75], target: [3.35, 12.7, 1.3], span: 5, hidden: [], walk: true },
  { title: '孝親房', eye: [-1.95, 9.95, 1.75], target: [-3.75, 11.9, 1], span: 5, hidden: [], walk: true },
  { title: '洗衣間', eye: [-0.8, 14.15, 1.75], target: [-0.72, 17.2, 0.95], span: 5, hidden: [], walk: true },
  { title: '儲藏貨架', eye: [-1, 14.95, 1.75], target: [-1.45, 12.9, 1.05], span: 4.4, hidden: [], walk: true },
  { title: '更衣間', eye: [-1.62, 9.9, 1.75], target: [0.2, 9.6, 1.15], span: 2.7, hidden: [], walk: true },
  { title: '浴廁', eye: [-0.78, 10.62, 1.75], target: [-0.76, 12.2, 1.25], span: 3.1, hidden: [], walk: true },
  { title: '拱門', eye: [2.35, 10.95, 4.96], target: [0.3, 9.55, 4.7], span: 4.6, hidden: [], walk: true },
  { title: '音樂閱讀', eye: [-0.55, 11.35, 4.96], target: [-3.3, 7.6, 4.1], span: 7.2, hidden: [], walk: true },
  { title: '多功能區', eye: [1.1, 12.25, 4.96], target: [3.35, 9.75, 4.05], span: 6.4, hidden: [], walk: true },
  { title: '左半書房', eye: [-2.05, 1.65, 4.96], target: [-4.05, 3.8, 4.3], span: 5.6, hidden: [], walk: true },
  { title: '右半書房', eye: [-2.3, 1.95, 4.96], target: [-0.1, 2.5, 4.2], span: 4.8, hidden: [], walk: true },
  { title: '左後房', eye: [-0.55, 13.15, 4.96], target: [-1.75, 16.2, 4.15], span: 5.6, hidden: [], walk: true },
  { title: '右後房', eye: [1.25, 13.4, 4.96], target: [3.7, 14.8, 4.2], span: 4.9, hidden: [], walk: true },
  { title: '主臥', eye: [0.73, 1.5, 4.96], target: [3.75, 2.9, 3.9], span: 5.8, hidden: [], walk: true },
  { title: '頂樓樓梯', eye: [0.95, 6.75, 4.96], target: [3.4, 6.85, 5.3], span: 5, hidden: [], walk: true },
  { title: '頂樓', eye: [-0.6, 1.6, 8.44], target: [2.4, 7, 7.75], span: 7, hidden: [], walk: true },
] as View[]).map((view): View => ({ ...view, eye: surveyed(view.eye), target: furnished(view.target) }));

export const VIEWS = [...OVERALL, ...ROOMS];

export const projectionOf = (index: number): Projection => (VIEWS[index].ortho ? 'orthographic' : 'perspective');

export const eyeOf = ({ eye, instead }: View, parking: Parking) => instead?.[parking] ?? eye;

/** Button rows; `first` is the index in VIEWS of the first view. */
export const VIEW_GROUPS = [
  { title: '整體視角', views: OVERALL, first: 0 },
  { title: '各空間視角', views: ROOMS, first: OVERALL.length },
];

export function layersFor(index: number): Layers {
  const { hidden } = VIEWS[index];
  return Object.fromEntries(LAYER_KEYS.map((key) => [key, !hidden.includes(key)])) as Layers;
}

/** Mesh parts without their own checkbox follow a parent layer. */
export function isPartVisible(layers: Layers, part: string) {
  // Wall units go with the ceiling, so that the first floor plan shows the worktop.
  if (part === 'kitchenHung') return layers.kitchen && layers.upper;
  if (part === 'livingUpper') return layers.living && layers.upper;
  if (part === 'shutter') return layers.beam;
  if (part === 'kitchenSteel') return layers.kitchen;
  if (part === 'panesRoof') return layers.roof;
  const key = part === 'crystal' || part === 'panes' ? 'upper' : part === 'oak' ? 'front' : part;
  return layers[key as LayerKey] !== false;
}
