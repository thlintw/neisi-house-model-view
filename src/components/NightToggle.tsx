import { ToolButton } from './ToolButton';

/** Switches between day and night. */
export function NightToggle(props: { night: boolean; onToggle: () => void }) {
  return (
    <div class="panel pointer-events-auto p-1">
      <ToolButton class="flex min-h-9 items-center gap-1.5 px-3 text-[15px] font-bold max-wide:px-2.5 max-wide:text-[13px]" pressed={props.night} onClick={() => props.onToggle()}>
        <svg viewBox="0 0 24 24" class="size-4" fill="currentColor" aria-hidden="true">
          <path d="M20.5 14.6A8.8 8.8 0 0 1 9.4 3.5a8.8 8.8 0 1 0 11.1 11.1z" />
        </svg>
        夜間
      </ToolButton>
    </div>
  );
}
