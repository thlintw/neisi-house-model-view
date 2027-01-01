import type { JSX } from '@solidjs/web';
import { For, Show } from 'solid-js';
import { ToolButton } from './ToolButton';

interface Props {
  id: string;
  title: string;
  open: boolean;
  onToggle: () => void;
  /** Extra classes of the panel. */
  class?: string;
  children: JSX.Element;
}

/** One menu of the MenuBar. In the column of small screens every panel opens beside the top of it, in the row of large ones below its button. */
export function Menu(props: Props) {
  return (
    <div class="bar:relative">
      <div class="panel pointer-events-auto p-1">
        <ToolButton
          class="flex min-h-9 w-[84px] items-center justify-between px-2.5 text-[13px] font-bold bar:min-h-[46px] bar:w-[98px] bar:px-3 bar:text-[15px]"
          expanded={props.open}
          controls={`${props.id}-menu`}
          onClick={() => props.onToggle()}
        >
          {props.title}
          <svg viewBox="0 0 24 24" class={['size-3.5 -rotate-90 transition-transform bar:rotate-0', props.open && 'rotate-90 bar:rotate-180']} fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M5 9l7 7 7-7" />
          </svg>
        </ToolButton>
      </div>
      <Show when={props.open}>
        <div
          id={`${props.id}-menu`}
          role="group"
          aria-label={props.title}
          class={['panel pointer-events-auto absolute top-0 left-full ml-1.5 max-h-[calc(100dvh-150px)] max-w-[calc(100vw-114px)] overflow-auto p-1.5 bar:top-full bar:left-0 bar:mt-1.5 bar:ml-0 bar:max-w-none', props.class]}
        >
          {props.children}
        </div>
      </Show>
    </div>
  );
}

/** A column of choices, one of which is taken. */
export function Choices<T extends string>(props: { options: readonly (readonly [T, string])[]; value: T; onSelect: (value: T) => void }) {
  return (
    <For each={props.options}>
      {([value, title]) => (
        <ToolButton class="min-h-10 w-full px-3 text-left text-[14px]" pressed={props.value === value} onClick={() => props.onSelect(value)}>
          {title}
        </ToolButton>
      )}
    </For>
  );
}
