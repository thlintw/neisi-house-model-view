import { For } from 'solid-js';
import { LAYER_KEYS, LAYER_NAMES, type LayerKey, type Layers } from '../viewer/views';

const CAR_CREDITS = [
  {
    title: '2021 Volkswagen Tiguan',
    author: 'BloxBloger',
    source: 'https://sketchfab.com/3d-models/2021-volkswagen-tiguan-1a027a22e1ca474ca156376dc92b098b',
    licence: 'CC BY-NC 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-nc/4.0/',
  },
  {
    title: '2022 Suzuki Swift',
    author: 'tonielpro520',
    source: 'https://sketchfab.com/3d-models/none-ee9bcbc912e6455cbe10a63ff89edd0a',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
  {
    title: 'Subaru Solterra',
    author: "Nieve5677",
    source: 'https://sketchfab.com/3d-models/subaru-solterra-c4ed11fadbc0448082a95dabea5894bf',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
  {
    title: '2025 BMW M5 Touring (G99)',
    author: "007",
    source: 'https://sketchfab.com/3d-models/2025-bmw-m5-g99-touring-8ec29db93e764b3dbd39aef896547d91',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
  {
    title: 'Toyota bZ4X Touring (2026)',
    author: "BMW'S Lost Proxy",
    source: 'https://sketchfab.com/3d-models/none-6cb01379a1674e0ab08a4cc45fb75b04',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
];

interface Props {
  open: boolean;
  layers: Layers;
  onToggle: (key: LayerKey, on: boolean) => void;
}

export function LayerPanel(props: Props) {
  return (
    <aside
      aria-label="圖層"
      class={[
        'panel fixed top-20 right-[18px] max-h-[calc(100dvh-100px)] w-[190px] overflow-auto px-4 py-3 max-wide:top-[60px] max-wide:right-2 max-wide:max-h-[65dvh]',
        { hidden: !props.open },
      ]}
    >
      <h2 class="text-xs tracking-[1px] text-muted">顯示項目</h2>
      <For each={LAYER_KEYS}>
        {(key) => (
          <label class="flex cursor-pointer items-center justify-between py-[7px]">
            {LAYER_NAMES[key]}
            <input
              type="checkbox"
              class="size-[17px] cursor-pointer accent-accent"
              checked={props.layers[key]}
              onChange={(e) => props.onToggle(key, e.currentTarget.checked)}
            />
          </label>
        )}
      </For>
      <p class="text-xs tracking-[1px] text-muted">室內隔間依平面圖推估，尺寸以現場為準。</p>
      <p class="mt-2 text-[11px] text-muted">
        車輛模型（經簡化）：
        <For each={CAR_CREDITS}>
          {(car) => (
            <span class="block">
              <a class="underline" href={car.source} target="_blank" rel="noreferrer">{car.title}</a>
              {` © ${car.author}，`}
              <a class="underline" href={car.licenceUrl} target="_blank" rel="noreferrer">{car.licence}</a>
            </span>
          )}
        </For>
      </p>
    </aside>
  );
}
