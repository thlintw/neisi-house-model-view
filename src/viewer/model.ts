import meshUrl from '../assets/model/mesh.bin?url';
import xyzUrl from '../assets/model/xyz.bin?url';
import { refine, type Model } from './refine';

async function fetchBuffer(url: string) {
  const response = await fetch(url);
  if (!response.ok) throw Error(`模型資料下載失敗 (${response.status})`);
  return response.arrayBuffer();
}

export async function loadModel(): Promise<Model> {
  const [xyz, mesh] = await Promise.all([fetchBuffer(xyzUrl), fetchBuffer(meshUrl)]);
  if (xyz.byteLength !== 843270 || mesh.byteLength !== 3234752) throw Error('模型資料不完整');
  return refine(Float32Array.from(new Int16Array(xyz), (x) => x / 400), new Uint32Array(mesh));
}
