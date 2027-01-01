import { createSignal, createStore, onSettled, Show } from 'solid-js';
import { CarMenuButtons, CarMenuPanels, type CarMenu } from './components/CarMenus';
import { Header } from './components/Header';
import { Hint } from './components/Hint';
import { LayerPanel } from './components/LayerPanel';
import { NightToggle } from './components/NightToggle';
import { RoomMenu } from './components/RoomMenu';
import { ShutterToggle } from './components/ShutterToggle';
import { Toolbar } from './components/Toolbar';
import { ViewNav } from './components/ViewNav';
import { WalkPad } from './components/WalkPad';
import { FLEET, type Fleet } from './viewer/cars';
import { createViewer, type Viewer } from './viewer/viewer';
import { layersFor, VIEWS, type LayerKey } from './viewer/views';

export function App() {
  let canvas!: HTMLCanvasElement;
  let viewer: Viewer | undefined;
  const [status, setStatus] = createSignal('讀取模型資料…');
  const [renderer, setRenderer] = createSignal('');
  const [active, setActive] = createSignal(0);
  const [panning, setPanning] = createSignal(false);
  const [panelOpen, setPanelOpen] = createSignal(false);
  const [roomsOpen, setRoomsOpen] = createSignal(false);
  const [night, setNight] = createSignal(false);
  const [shut, setShut] = createSignal(false);
  const [carMenu, setCarMenu] = createSignal<CarMenu>();
  const [fleet, setFleet] = createSignal<Fleet>(FLEET);
  const walking = () => !!VIEWS[active()].walk;
  const [layers, setLayers] = createStore(layersFor(0));

  function closePanels() {
    setCarMenu(undefined);
    setPanelOpen(false);
    setRoomsOpen(false);
  }
  function selectView(index: number) {
    setRoomsOpen(false);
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
  function toggleNight() {
    const on = !night();
    setNight(on);
    // The sky is the background of the page.
    document.documentElement.dataset.sky = on ? 'night' : 'day';
    viewer?.setNight(on);
  }
  function toggleShutter() {
    const closed = !shut();
    setShut(closed);
    viewer?.moveShutter(closed);
  }
  function toggleCarMenu(menu: CarMenu) {
    const next = carMenu() === menu ? undefined : menu;
    closePanels();
    setCarMenu(next);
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
      <Header renderer={renderer()} />
      <Toolbar
        panning={panning()}
        layersOpen={panelOpen()}
        onZoom={(ratio) => viewer?.zoom(ratio)}
        onPan={() => setPanMode(!panning())}
        onLayers={() => {
          setRoomsOpen(false);
          setCarMenu(undefined);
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
      <RoomMenu
        open={roomsOpen()}
        active={active()}
        onToggle={() => {
          setPanelOpen(false);
          setCarMenu(undefined);
          setRoomsOpen((open) => !open);
        }}
        onSelect={selectView}
        panels={<CarMenuPanels open={carMenu()} fleet={fleet()} onChange={changeFleet} />}
      >
        <NightToggle night={night()} onToggle={toggleNight} />
        <ShutterToggle closed={shut()} onToggle={toggleShutter} />
        <CarMenuButtons open={carMenu()} onToggle={toggleCarMenu} />
      </RoomMenu>
      <LayerPanel open={panelOpen()} layers={layers} onToggle={toggleLayer} />
      <div role="status" class="panel fixed top-1/2 left-1/2 max-w-[90vw] -translate-x-1/2 -translate-y-1/2 p-4 empty:hidden">
        {status()}
      </div>
    </main>
  );
}
