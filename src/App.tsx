import { createSignal, createStore, onSettled, Show } from 'solid-js';
import { Hint } from './components/Hint';
import { LayerPanel } from './components/LayerPanel';
import { MenuBar, type MenuName } from './components/MenuBar';
import { Toolbar } from './components/Toolbar';
import { ViewNav } from './components/ViewNav';
import { WalkPad } from './components/WalkPad';
import { FLEET, type Fleet } from './viewer/cars';
import { createViewer, type Viewer } from './viewer/viewer';
import { layersFor, projectionOf, VIEWS, type LayerKey, type Projection } from './viewer/views';

export function App() {
  let canvas!: HTMLCanvasElement;
  let viewer: Viewer | undefined;
  const [status, setStatus] = createSignal('下載模型…');
  const [renderer, setRenderer] = createSignal('');
  const [active, setActive] = createSignal(0);
  const [panning, setPanning] = createSignal(false);
  const [panelOpen, setPanelOpen] = createSignal(false);
  const [menu, setMenu] = createSignal<MenuName>();
  /** Chosen by hand; otherwise each view has its own. */
  const [projection, setProjection] = createSignal<Projection>();
  const [night, setNight] = createSignal(false);
  const [shut, setShut] = createSignal(false);
  const [fleet, setFleet] = createSignal<Fleet>(FLEET);
  const walking = () => !!VIEWS[active()].walk;
  const [layers, setLayers] = createStore(layersFor(0));

  function closePanels() {
    setMenu(undefined);
    setPanelOpen(false);
  }
  function selectView(index: number) {
    setMenu(undefined);
    // Rooms are entered in perspective.
    if (VIEWS[index].walk && !walking()) changeProjection(undefined);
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
  function changeProjection(next?: Projection) {
    setProjection(next);
    viewer?.setProjection(next);
  }
  function changeNight(on: boolean) {
    setNight(on);
    // The sky is the background of the page.
    document.documentElement.dataset.sky = on ? 'night' : 'day';
    viewer?.setNight(on);
  }
  function changeShutter(closed: boolean) {
    setShut(closed);
    viewer?.moveShutter(closed);
  }
  function openMenu(next?: MenuName) {
    setPanelOpen(false);
    setMenu(next);
  }
  function changeFleet(change: Partial<Fleet>) {
    const before = fleet();
    const next = { ...before, ...change };
    setFleet(next);
    viewer?.setFleet(next).then(
      () => setStatus(''),
      () => {
        // Unless another choice was made meanwhile.
        if (fleet() === next) setFleet(before);
        setStatus('車輛下載失敗，請再試一次。');
      },
    );
  }
  function setPanMode(on: boolean) {
    setPanning(on);
    viewer?.setPanMode(on);
  }
  function reset() {
    setPanMode(false);
    changeProjection(undefined);
    selectView(0);
  }

  onSettled(() => {
    const fail = (message: string) => setStatus(`無法開啟模型：${message}`);
    const onError = (e: ErrorEvent) => fail(e.message);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePanels();
      if (e.key === 'Home') selectView(0);
    };
    window.addEventListener('error', onError);
    window.addEventListener('keydown', onKey);
    viewer = createViewer(canvas, {
      onReady: () => setStatus(''),
      onProgress: (share) => setStatus(share < 1 ? `下載模型 ${Math.round(share * 100)}%` : '準備畫面…'),
      onCarsFailed: () => setStatus('車輛下載失敗，可從「車種」選單再選一次。'),
      onError: fail,
      onRenderer: setRenderer,
      onPointerDown: closePanels,
    });
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('keydown', onKey);
      viewer?.dispose();
    };
  });

  return (
    <main>
      <canvas ref={(el) => (canvas = el)} aria-label="住宅 3D 模型" class="fixed inset-0 h-full w-full cursor-grab touch-none active:cursor-grabbing" />
      <Toolbar
        panning={panning()}
        layersOpen={panelOpen()}
        renderer={renderer()}
        onZoom={(ratio) => viewer?.zoom(ratio)}
        onPan={() => setPanMode(!panning())}
        onLayers={() => {
          setMenu(undefined);
          setPanelOpen((open) => !open);
        }}
        onReset={reset}
      />
      <div class="pointer-events-none fixed inset-x-0 bottom-[calc(24px+env(safe-area-inset-bottom))] flex flex-col items-center gap-3 max-wide:bottom-[calc(10px+env(safe-area-inset-bottom))]">
        <Show when={walking()}>
          <WalkPad onHold={(step, on) => viewer?.walk(step, on)} />
        </Show>
        <Hint walking={walking()} />
        <ViewNav active={active()} onSelect={selectView} />
      </div>
      <MenuBar
        open={menu()}
        onOpen={openMenu}
        active={active()}
        onView={selectView}
        projection={projection() ?? projectionOf(active())}
        onProjection={changeProjection}
        night={night()}
        onNight={changeNight}
        shut={shut()}
        onShut={changeShutter}
        fleet={fleet()}
        onFleet={changeFleet}
      />
      <LayerPanel open={panelOpen()} layers={layers} onToggle={toggleLayer} />
      <div role="status" class="panel fixed top-1/2 left-1/2 max-w-[90vw] -translate-x-1/2 -translate-y-1/2 p-4 empty:hidden">
        {status()}
      </div>
    </main>
  );
}
