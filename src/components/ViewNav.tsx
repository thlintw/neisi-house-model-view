import { For } from 'solid-js';
import { VIEW_GROUPS } from '../viewer/views';
import { ToolButton } from './ToolButton';

export function ViewNav(props: { active: number; onSelect: (index: number) => void }) {
  return (
    <nav aria-label="視角" class="flex max-w-[96vw] flex-col items-center gap-2 max-wide:w-[96vw] max-wide:gap-1.5">
      <For each={VIEW_GROUPS}>
        {(group) => (
          <div
            role="group"
            aria-label={group.title}
            class={['panel pointer-events-auto flex max-w-full flex-wrap justify-center gap-[5px] overflow-auto p-1.5 max-wide:grid max-wide:w-full max-wide:gap-0.5', group.first ? 'max-wide:grid-cols-5' : 'max-wide:grid-cols-6']}
          >
            <For each={group.views}>
              {(view, i) => (
                <ToolButton
                  class="px-[13px] py-2 max-wide:px-2 max-wide:text-[13px]"
                  pressed={props.active === group.first + i()}
                  onClick={() => props.onSelect(group.first + i())}
                >
                  {view.title}
                </ToolButton>
              )}
            </For>
          </div>
        )}
      </For>
    </nav>
  );
}
