import { For } from 'solid-js';
import { VIEWS } from '../viewer/views';
import { ToolButton } from './ToolButton';

export function ViewNav(props: { active: number; onSelect: (index: number) => void }) {
  return (
    <nav aria-label="視角" class="panel pointer-events-auto flex max-w-[96vw] gap-[5px] overflow-auto p-1.5 max-wide:grid max-wide:grid-cols-5 max-wide:gap-0.5">
      <For each={VIEWS}>
        {(view, i) => (
          <ToolButton class="px-[13px] py-2.5 max-wide:px-2.5 max-wide:py-2 max-wide:text-[13px]" pressed={props.active === i()} onClick={() => props.onSelect(i())}>
            {view.title}
          </ToolButton>
        )}
      </For>
    </nav>
  );
}
