import kitchen from '../assets/model/kitchen.json';
import kitchenUrl from '../assets/model/kitchen.bin?url';
import meshUrl from '../assets/model/mesh.bin?url';
import xyzUrl from '../assets/model/xyz.bin?url';
import { park, type Car, type Fleet } from './cars';
import { refine, type Model } from './refine';

/** A download that stays silent for this long is given up and started again. */
const PATIENCE = 12000;
const ATTEMPTS = 4;

/** Tells how many bytes are there, counted from the start of the file. */
type OnBytes = (bytes: number) => void;

async function download(url: string, onBytes?: OnBytes) {
  const control = new AbortController();
  let timer = 0;
  const wait = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => control.abort(), PATIENCE);
  };
  wait();
  try {
    const response = await fetch(url, { signal: control.signal });
    if (!response.ok || !response.body) throw Error(`模型資料下載失敗 (${response.status})`);
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      wait();
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.length;
      onBytes?.(size);
    }
    const data = new Uint8Array(size);
    let at = 0;
    for (const chunk of chunks) {
      data.set(chunk, at);
      at += chunk.length;
    }
    return data.buffer;
  } finally {
    clearTimeout(timer);
  }
}

/** Phones lose their connection now and then, so a failed download is tried again. */
async function fetchBuffer(url: string, onBytes?: OnBytes) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await download(url, onBytes);
    } catch (error) {
      if (attempt === ATTEMPTS) throw (error as Error).name === 'AbortError' ? Error('網路沒有回應，請重新整理再試。') : error;
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
}

const carFiles = import.meta.glob<Car>('../assets/model/cars/*.json', { eager: true, import: 'default' });
const carUrls = import.meta.glob<string>('../assets/model/cars/*.bin', { eager: true, import: 'default', query: '?url' });
const downloads = new Map<string, Promise<ArrayBuffer>>();

/** Downloads the two cars of a fleet, unless they are here already, and parks them. */
export async function loadCars(fleet: Fleet) {
  const files = [fleet.left, fleet.right].map(async (name) => {
    const path = `../assets/model/cars/${name}`;
    if (!downloads.has(name)) downloads.set(name, fetchBuffer(carUrls[`${path}.bin`]));
    try {
      return { car: carFiles[`${path}.json`], data: await downloads.get(name)! };
    } catch (error) {
      downloads.delete(name);
      throw error;
    }
  });
  return park(fleet, await Promise.all(files));
}

/** The files of the house, with their sizes in bytes. */
const HOUSE: [string, number][] = [[xyzUrl, 843270], [meshUrl, 3234752], [kitchenUrl, 224756]];

/** Downloads the house and puts it together. `onProgress` gets the downloaded share, from 0 to 1. */
export async function loadModel(onProgress: (share: number) => void): Promise<Model> {
  const total = HOUSE.reduce((sum, [, size]) => sum + size, 0);
  const loaded = HOUSE.map(() => 0);
  const [xyz, mesh, kitchenData] = await Promise.all(
    HOUSE.map(([url], i) =>
      fetchBuffer(url, (bytes) => {
        loaded[i] = bytes;
        onProgress(Math.min(1, loaded.reduce((a, b) => a + b) / total));
      }),
    ),
  );
  if (xyz.byteLength !== HOUSE[0][1] || mesh.byteLength !== HOUSE[1][1]) throw Error('模型資料不完整');
  // Lets the page show that the download is over, before the work that blocks it.
  await new Promise((resolve) => setTimeout(resolve, 30));
  return refine(Float32Array.from(new Int16Array(xyz), (x) => x / 400), new Uint32Array(mesh), kitchen, kitchenData);
}
