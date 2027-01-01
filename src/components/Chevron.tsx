/** Arrow of a button that opens a panel. */
export function Chevron(props: { up: boolean }) {
  return (
    <svg viewBox="0 0 24 24" class={['size-3.5 transition-transform', props.up && 'rotate-180']} fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M5 9l7 7 7-7" />
    </svg>
  );
}
