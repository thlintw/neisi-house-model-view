import { For } from 'solid-js';
import { VIEW_GROUPS } from '../viewer/views';
import { ToolButton } from './ToolButton';

const [OVERALL] = VIEW_GROUPS;

/** Views of the whole house, in a row at the bottom. The rooms are in the RoomMenu. */
export function ViewNav(props: { active: number; onSelect: (index: number) => void }) {
  return (
    <nav aria-label={OVERALL.title} class="panel pointer-events-auto flex gap-[5px] p-1.5 max-wide:grid max-wide:w-[96vw] max-wide:grid-cols-6 max-wide:gap-0.5">
      <For each={OVERALL.views}>
        {(view, i) => (
          <ToolButton class="px-[13px] py-2 max-wide:px-2 max-wide:text-[13px]" pressed={props.active === OVERALL.first + i()} onClick={() => props.onSelect(OVERALL.first + i())}>
            {view.title}
          </ToolButton>
        )}
      </For>
    </nav>
  );
}
