import { For } from 'solid-js';
import { LAYER_KEYS, LAYER_NAMES, type LayerKey, type Layers } from '../viewer/views';

interface Props {
  open: boolean;
  layers: Layers;
  onToggle: (key: LayerKey, on: boolean) => void;
}

export function LayerPanel(props: Props) {
  return (
    <aside class={{ show: props.open }}>
      <small>顯示項目</small>
      <div>
        <For each={LAYER_KEYS}>
          {(key) => (
            <label>
              {LAYER_NAMES[key]}
              <input
                type="checkbox"
                checked={props.layers[key]}
                onChange={(e) => props.onToggle(key, e.currentTarget.checked)}
              />
            </label>
          )}
        </For>
      </div>
      <small>二樓與後段為簡化量體，尺寸以現場為準。</small>
    </aside>
  );
}
