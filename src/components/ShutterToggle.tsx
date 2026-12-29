import { ToolButton } from './ToolButton';

/** Opens and closes the roller shutter of the garage. */
export function ShutterToggle(props: { closed: boolean; onToggle: () => void }) {
  return (
    <div class="panel pointer-events-auto p-1">
      <ToolButton class="min-h-9 px-3 text-[15px] font-bold max-wide:px-2.5 max-wide:text-[13px]" onClick={() => props.onToggle()}>
        {props.closed ? '開鐵捲門' : '關鐵捲門'}
      </ToolButton>
    </div>
  );
}
