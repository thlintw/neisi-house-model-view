import type { JSX } from '@solidjs/web';

interface Props {
  label?: string;
  /** Set for toggle buttons. */
  pressed?: boolean;
  /** Set for buttons that open a panel. */
  expanded?: boolean;
  /** Id of that panel. */
  controls?: string;
  class?: string;
  onClick: () => void;
  children: JSX.Element;
}

export function ToolButton(props: Props) {
  // ARIA states need the strings "true"/"false"; a boolean would only toggle the attribute.
  const aria = (value?: boolean) => (value === undefined ? undefined : value ? 'true' : 'false');
  return (
    <button
      type="button"
      title={props.label}
      aria-label={props.label}
      aria-pressed={aria(props.pressed)}
      aria-expanded={aria(props.expanded)}
      aria-controls={props.expanded ? props.controls : undefined}
      class={['rounded-[10px] transition-colors hover:bg-hover aria-pressed:bg-accent aria-pressed:text-white', props.class]}
      onClick={() => props.onClick()}
    >
      {props.children}
    </button>
  );
}
