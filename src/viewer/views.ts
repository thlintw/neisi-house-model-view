import type { Vec3 } from './math';

export const LAYER_NAMES = {
  beam: '捲門橫梁',
  roof: '屋頂與拱面',
  upper: '二樓與樓板',
  front: '白門與落地窗',
  canopy: '車庫雨棚',
  cars: 'Tiguan 與 Solterra',
  living: '客廳家具',
  plants: '庭院植栽與碎石',
  hedge: '碎石地綠籬',
  rear: '後段量體',
  neighbors: '左右鄰屋',
  opposite: '對街建築',
  road: '巷道',
};

export type LayerKey = keyof typeof LAYER_NAMES;
export type Layers = Record<LayerKey, boolean>;
export const LAYER_KEYS = Object.keys(LAYER_NAMES) as LayerKey[];

export interface View {
  title: string;
  eye: Vec3;
  target: Vec3;
  /** Model width, in metres, that should fit the viewport. */
  span: number;
  hidden: LayerKey[];
  ortho?: boolean;
  /** Orbit around the eye instead of the target. */
  walk?: boolean;
}

export const VIEWS: View[] = [
  { title: '正面', eye: [0, -15, 4.1], target: [0, -1.2, 3.18], span: 16, hidden: ['opposite'] },
  { title: '巷道', eye: [4.8, -6.6, 1.69], target: [-3, -2.25, 2.35], span: 17, hidden: [] },
  { title: '庭院', eye: [-1.6, -3.7, 1.7], target: [3.7, -2.1, 1.15], span: 7, hidden: ['opposite'] },
  { title: '車庫', eye: [-2.7, -3.25, 1.66], target: [-2.66, 5, 1.21], span: 8, hidden: ['opposite'] },
  { title: '客廳', eye: [1.19, 1.47, 1.56], target: [3.11, 4.74, 1.12], span: 6.2, hidden: ['opposite'], walk: true },
  { title: '一樓', eye: [0, 4.9, 19], target: [0, 4.91, 0], span: 13, hidden: ['roof', 'upper', 'canopy', 'rear', 'neighbors', 'opposite', 'beam'], ortho: true },
  { title: '二樓', eye: [0, 6.9, 21], target: [0, 6.91, 3.34], span: 16.8, hidden: ['roof', 'rear', 'neighbors', 'opposite', 'canopy'], ortho: true },
  { title: '鳥瞰', eye: [10, -17, 23], target: [0, 4.8, 1.7], span: 26, hidden: ['opposite'] },
];

export function layersFor(index: number): Layers {
  const { hidden } = VIEWS[index];
  return Object.fromEntries(LAYER_KEYS.map((key) => [key, !hidden.includes(key)])) as Layers;
}

/** Mesh parts without their own checkbox follow a parent layer. */
export function isPartVisible(layers: Layers, part: string) {
  const key = part === 'crystal' ? 'upper' : part === 'oak' ? 'front' : part;
  return layers[key as LayerKey] !== false;
}
