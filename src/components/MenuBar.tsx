import { For } from 'solid-js';
import { CAR_NAMES, PARKINGS, type CarName, type Fleet, type Parking } from '../viewer/cars';
import { VIEW_GROUPS, type Projection } from '../viewer/views';
import { Choices, Menu } from './Menu';
import { ToolButton } from './ToolButton';

const [, ROOMS] = VIEW_GROUPS;
const PROJECTIONS = [['perspective', '透視 Perspective'], ['orthographic', '正交 Orthographic']] as const;
const TIMES = [['day', '日間'], ['night', '夜間']] as const;
const SHUTTER = [['open', '打開'], ['closed', '關上']] as const;
const CARS = Object.entries(CAR_NAMES) as [CarName, string][];
const WAYS = Object.entries(PARKINGS).map(([parking, { title }]) => [parking as Parking, title] as const);

export type MenuName = 'rooms' | 'projection' | 'time' | 'shutter' | 'cars' | 'parking';

interface Props {
  open?: MenuName;
  onOpen: (menu?: MenuName) => void;
  active: number;
  onView: (index: number) => void;
  projection: Projection;
  onProjection: (projection: Projection) => void;
  night: boolean;
  onNight: (night: boolean) => void;
  shut: boolean;
  onShut: (shut: boolean) => void;
  fleet: Fleet;
  onFleet: (change: Partial<Fleet>) => void;
}

/** All menus, equally wide: a column on small screens and a row on large ones. */
export function MenuBar(props: Props) {
  const menu = (id: MenuName) => ({ id, onToggle: () => props.onOpen(props.open === id ? undefined : id) });
  /** Closes the menu after a choice. */
  const pick = <T,>(act: (value: T) => void) => (value: T) => {
    props.onOpen(undefined);
    act(value);
  };
  return (
    <div class="pointer-events-none fixed top-2 left-2 flex flex-col gap-1.5 max-[359px]:top-[58px] bar:top-[18px] bar:left-[18px] bar:flex-row">
      <Menu {...menu('rooms')} title="房間" open={props.open === 'rooms'} class="grid w-[360px] grid-cols-3 gap-1 bar:grid-cols-4">
        <For each={ROOMS.views}>
          {(view, i) => (
            <ToolButton class="min-h-11 px-1 text-[14px] [@media(max-height:500px)]:min-h-10" pressed={props.active === ROOMS.first + i()} onClick={() => pick(props.onView)(ROOMS.first + i())}>
              {view.title}
            </ToolButton>
          )}
        </For>
      </Menu>
      <Menu {...menu('projection')} title="視角" open={props.open === 'projection'} class="w-[176px]">
        <Choices options={PROJECTIONS} value={props.projection} onSelect={pick(props.onProjection)} />
      </Menu>
      <Menu {...menu('time')} title="日夜" open={props.open === 'time'} class="w-[106px]">
        <Choices options={TIMES} value={props.night ? 'night' : 'day'} onSelect={pick((time) => props.onNight(time === 'night'))} />
      </Menu>
      <Menu {...menu('shutter')} title="鐵捲門" open={props.open === 'shutter'} class="w-[106px]">
        <Choices options={SHUTTER} value={props.shut ? 'closed' : 'open'} onSelect={pick((state) => props.onShut(state === 'closed'))} />
      </Menu>
      <Menu {...menu('cars')} title="車種" open={props.open === 'cars'} class="grid w-[270px] grid-cols-2 gap-1.5">
        <For each={['left', 'right'] as const}>
          {(side) => (
            <div role="group" aria-label={`${PARKINGS[props.fleet.parking][side]}車`}>
              <h2 class="px-3 py-1 text-xs tracking-[1px] text-muted">{PARKINGS[props.fleet.parking][side]}</h2>
              <Choices options={CARS} value={props.fleet[side]} onSelect={(name) => props.onFleet({ [side]: name })} />
            </div>
          )}
        </For>
      </Menu>
      <Menu {...menu('parking')} title="停車" open={props.open === 'parking'} class="w-[190px]">
        <Choices options={WAYS} value={props.fleet.parking} onSelect={pick((parking) => props.onFleet({ parking }))} />
      </Menu>
    </div>
  );
}
