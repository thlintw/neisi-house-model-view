import { For } from 'solid-js';
import { VIEWS } from '../viewer/views';

export function ViewNav(props: { active: number; onSelect: (index: number) => void }) {
  return (
    <nav>
      <For each={VIEWS}>
        {(view, i) => (
          <button class={{ on: props.active === i() }} onClick={() => props.onSelect(i())}>
            {view.title}
          </button>
        )}
      </For>
    </nav>
  );
}
