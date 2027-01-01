import { ToolButton } from './ToolButton';

/** Moves the Swift out to the driveway and back, with the Tiguan in the garage. */
export function ParkingToggle(props: { outside: boolean; onToggle: () => void }) {
  return (
    <div class="panel pointer-events-auto p-1">
      <ToolButton class="min-h-9 px-3 text-[15px] font-bold max-wide:px-2.5 max-wide:text-[13px]" onClick={() => props.onToggle()}>
        {props.outside ? '兩台停車庫' : 'Swift 停車道'}
      </ToolButton>
    </div>
  );
}
