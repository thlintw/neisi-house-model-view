import { For } from 'solid-js';
import { LAYER_KEYS, LAYER_NAMES, type LayerKey, type Layers } from '../viewer/views';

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
        'panel fixed top-20 right-[18px] max-h-[65dvh] w-[190px] overflow-auto px-4 py-3 max-wide:top-[60px] max-wide:right-2',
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
      <p class="text-xs tracking-[1px] text-muted">二樓與後段為簡化量體，尺寸以現場為準。</p>
    </aside>
  );
}
