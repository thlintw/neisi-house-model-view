import { createSignal, createStore, onSettled } from 'solid-js';
import { LayerPanel } from './components/LayerPanel';
import { Toolbar } from './components/Toolbar';
import { ViewNav } from './components/ViewNav';
import { createViewer, type Viewer } from './viewer/viewer';
import { layersFor, type LayerKey } from './viewer/views';

export function App() {
  let canvas!: HTMLCanvasElement;
  let viewer: Viewer | undefined;
  const [status, setStatus] = createSignal('讀取模型資料…');
  const [renderer, setRenderer] = createSignal('Canvas 柔光');
  const [active, setActive] = createSignal(0);
  const [panning, setPanning] = createSignal(false);
  const [panelOpen, setPanelOpen] = createSignal(false);
  const [layers, setLayers] = createStore(layersFor(0));

  function selectView(index: number) {
    setActive(index);
    setLayers(() => layersFor(index));
    viewer?.setView(index);
  }
  function toggleLayer(key: LayerKey, on: boolean) {
    setLayers((draft) => {
      draft[key] = on;
    });
    viewer?.setLayer(key, on);
  }
  function setPanMode(on: boolean) {
    setPanning(on);
    viewer?.setPanMode(on);
  }
  function reset() {
    setPanMode(false);
    selectView(0);
  }

  onSettled(() => {
    const fail = (message: string) => setStatus(`無法開啟模型：${message}`);
    const onError = (e: ErrorEvent) => fail(e.message);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPanelOpen(false);
      if (e.key === 'Home') selectView(0);
    };
    window.addEventListener('error', onError);
    window.addEventListener('keydown', onKey);
    viewer = createViewer(canvas, {
      onReady: () => setStatus(''),
      onError: fail,
      onRenderer: setRenderer,
      onPointerDown: () => setPanelOpen(false),
    });
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('keydown', onKey);
      viewer?.dispose();
    };
  });

  return (
    <>
      <canvas ref={(el) => (canvas = el)} />
      <header>
        <strong>住宅模型</strong>
        <small>V18 ／ {renderer()}</small>
      </header>
      <Toolbar
        panning={panning()}
        onZoom={(ratio) => viewer?.zoom(ratio)}
        onPan={() => setPanMode(!panning())}
        onLayers={() => setPanelOpen((open) => !open)}
        onReset={reset}
      />
      <div id="hint">
        <span id="mouse">{'左鍵旋轉　右鍵平移　滾輪縮放　雙擊聚焦'}</span>
        <span id="touch">{'單指旋轉　雙指平移與縮放'}</span>
      </div>
      <ViewNav active={active()} onSelect={selectView} />
      <LayerPanel open={panelOpen()} layers={layers} onToggle={toggleLayer} />
      <div id="status">{status()}</div>
    </>
  );
}
