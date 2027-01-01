import { ToolButton } from './ToolButton';

interface Props {
  panning: boolean;
  layersOpen: boolean;
  /** Name of the renderer in use, as a tooltip of the version. */
  renderer: string;
  onZoom: (ratio: number) => void;
  onPan: () => void;
  onLayers: () => void;
  onReset: () => void;
}

const BUTTON = 'min-w-10 px-3 py-[9px] text-base max-wide:min-w-9 max-wide:p-2 max-wide:text-[13px]';

export function Toolbar(props: Props) {
  return (
    <div role="toolbar" aria-label="檢視工具" class="panel fixed top-[18px] right-[18px] flex gap-[5px] p-1.5 max-wide:top-2 max-wide:right-2 max-wide:gap-px max-wide:p-1">
      <ToolButton class={BUTTON} label="縮小" onClick={() => props.onZoom(1.28)}>−</ToolButton>
      <ToolButton class={BUTTON} label="放大" onClick={() => props.onZoom(0.78)}>＋</ToolButton>
      <ToolButton class={BUTTON} pressed={props.panning} onClick={() => props.onPan()}>平移</ToolButton>
      <ToolButton class={BUTTON} expanded={props.layersOpen} onClick={() => props.onLayers()}>圖層</ToolButton>
      <ToolButton class={BUTTON} onClick={() => props.onReset()}>重設</ToolButton>
      <span title={props.renderer} class="self-center pr-1.5 pl-0.5 text-[10px] text-muted">V52</span>
    </div>
  );
}
