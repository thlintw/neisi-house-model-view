import type { JSX } from '@solidjs/web';
import { For, Show } from 'solid-js';
import { VIEW_GROUPS } from '../viewer/views';
import { ToolButton } from './ToolButton';

const [, ROOMS] = VIEW_GROUPS;

interface Props {
  open: boolean;
  active: number;
  onToggle: () => void;
  onSelect: (index: number) => void;
  /** Shown next to the button. */
  children?: JSX.Element;
}

/** Room views: a button below the title that opens a grid. */
export function RoomMenu(props: Props) {
  return (
    <div class="pointer-events-none fixed top-[78px] left-[18px] flex w-[360px] max-w-[calc(100vw-16px)] flex-col items-start gap-1.5 max-wide:top-[58px] max-wide:left-2">
      <div class="flex w-max max-w-[calc(100vw-16px)] flex-wrap gap-1.5">
        <div class="panel pointer-events-auto p-1">
          <ToolButton class="flex min-h-9 items-center gap-1.5 px-3 text-[15px] font-bold max-wide:px-2.5 max-wide:text-[13px]" expanded={props.open} controls="room-menu" onClick={() => props.onToggle()}>
            看房間
            <svg viewBox="0 0 24 24" class={['size-3.5 transition-transform', props.open && 'rotate-180']} fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M5 9l7 7 7-7" />
            </svg>
          </ToolButton>
        </div>
        {props.children}
      </div>
      <Show when={props.open}>
        <div id="room-menu" role="group" aria-label={ROOMS.title} class="panel pointer-events-auto grid max-h-[calc(100dvh-180px)] w-full grid-cols-4 gap-1 overflow-auto p-1.5">
          <For each={ROOMS.views}>
            {(view, i) => (
              <ToolButton class="min-h-11 px-1 text-[14px] [@media(max-height:500px)]:min-h-10" pressed={props.active === ROOMS.first + i()} onClick={() => props.onSelect(ROOMS.first + i())}>
                {view.title}
              </ToolButton>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}
