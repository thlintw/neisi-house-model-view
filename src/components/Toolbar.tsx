interface Props {
  panning: boolean;
  onZoom: (ratio: number) => void;
  onPan: () => void;
  onLayers: () => void;
  onReset: () => void;
}

export function Toolbar(props: Props) {
  return (
    <div id="tools">
      <button title="縮小" onClick={() => props.onZoom(1.28)}>−</button>
      <button title="放大" onClick={() => props.onZoom(0.78)}>＋</button>
      <button class={{ on: props.panning }} onClick={() => props.onPan()}>平移</button>
      <button onClick={() => props.onLayers()}>圖層</button>
      <button onClick={() => props.onReset()}>重設</button>
    </div>
  );
}
