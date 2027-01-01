import { For, Show } from 'solid-js';
import { CAR_NAMES, PARKINGS, type CarName, type Fleet, type Parking } from '../viewer/cars';
import { Chevron } from './Chevron';
import { ToolButton } from './ToolButton';

export type CarMenu = 'cars' | 'parking';

const TITLES: [CarMenu, string][] = [['cars', '車種'], ['parking', '停車']];
const ITEM = 'min-h-10 w-full px-3 text-left text-[14px]';

/** Buttons that open the menus below. */
export function CarMenuButtons(props: { open?: CarMenu; onToggle: (menu: CarMenu) => void }) {
  return (
    <For each={TITLES}>
      {([menu, title]) => (
        <div class="panel pointer-events-auto p-1">
          <ToolButton class="flex min-h-9 items-center gap-1.5 px-3 text-[15px] font-bold max-wide:px-2.5 max-wide:text-[13px]" expanded={props.open === menu} controls={`${menu}-menu`} onClick={() => props.onToggle(menu)}>
            {title}
            <Chevron up={props.open === menu} />
          </ToolButton>
        </div>
      )}
    </For>
  );
}

/** Which car stands where, and how the two are parked. */
export function CarMenuPanels(props: { open?: CarMenu; fleet: Fleet; onChange: (change: Partial<Fleet>) => void }) {
  return (
    <>
      <Show when={props.open === 'cars'}>
        <div id="cars-menu" class="panel pointer-events-auto grid grid-cols-2 gap-1.5 p-1.5">
          <For each={['left', 'right'] as const}>
            {(side) => (
              <div role="group" aria-label={`${PARKINGS[props.fleet.parking][side]}車`} class="min-w-[132px]">
                <h2 class="px-3 py-1 text-xs tracking-[1px] text-muted">{PARKINGS[props.fleet.parking][side]}</h2>
                <For each={Object.entries(CAR_NAMES) as [CarName, string][]}>
                  {([name, title]) => (
                    <ToolButton class={ITEM} pressed={props.fleet[side] === name} onClick={() => props.onChange({ [side]: name })}>
                      {title}
                    </ToolButton>
                  )}
                </For>
              </div>
            )}
          </For>
        </div>
      </Show>
      <Show when={props.open === 'parking'}>
        <div id="parking-menu" role="group" aria-label="停車方式" class="panel pointer-events-auto min-w-[200px] p-1.5">
          <For each={Object.entries(PARKINGS) as [Parking, { title: string }][]}>
            {([parking, { title }]) => (
              <ToolButton class={ITEM} pressed={props.fleet.parking === parking} onClick={() => props.onChange({ parking })}>
                {title}
              </ToolButton>
            )}
          </For>
        </div>
      </Show>
    </>
  );
}
