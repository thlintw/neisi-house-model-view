import kitchen from '../assets/model/kitchen.json';
import kitchenUrl from '../assets/model/kitchen.bin?url';
import meshUrl from '../assets/model/mesh.bin?url';
import xyzUrl from '../assets/model/xyz.bin?url';
import { park, type Car, type Fleet } from './cars';
import { refine, type Model } from './refine';

async function fetchBuffer(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw Error(`模型資料下載失敗 (${response.status})`);
  return response.arrayBuffer();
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

export async function loadModel(): Promise<Model> {
  const [xyz, mesh, kitchenData] = await Promise.all([xyzUrl, meshUrl, kitchenUrl].map(fetchBuffer));
  if (xyz.byteLength !== 843270 || mesh.byteLength !== 3234752) throw Error('模型資料不完整');
  return refine(Float32Array.from(new Int16Array(xyz), (x) => x / 400), new Uint32Array(mesh), kitchen, kitchenData);
}
