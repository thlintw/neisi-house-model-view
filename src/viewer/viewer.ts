import { createCamera } from './camera';
import type { createCanvasRenderer } from './canvasRenderer';
import { attachControls } from './controls';
import { loadModel } from './model';
import type { Model } from './refine';
import { PLATFORMS } from './tatami';
import type { createThreeRenderer } from './threeRenderer';
import { layersFor, type LayerKey } from './views';
import { createWalker } from './walker';
import { createWalkMap, type WalkMap } from './walkMap';

interface Events {
  onReady: () => void;
  onError: (message: string) => void;
  onRenderer: (name: string) => void;
  onPointerDown: () => void;
}

/** Owns the camera, the two renderers and redraw scheduling. Independent of the UI framework. */
export function createViewer(canvas: HTMLCanvasElement, events: Events) {
  const camera = createCamera();
  camera.setView(0);
  let layers = layersFor(0);
  let model: Model | undefined;
  let drawCanvas: ReturnType<typeof createCanvasRenderer> | undefined;
  let three: ReturnType<typeof createThreeRenderer> | undefined;
  let fallingBack = false;
  let fast = false;
  let queued = false;
  let disposed = false;
  let settleTimer: number | undefined;
  let walkMap: WalkMap | undefined;
  let mapTimer: number | undefined;

  function releaseThree() {
    three?.canvas.remove();
    three?.dispose();
    three = undefined;
  }

  /** Replaces WebGL with the software renderer, which is only downloaded when needed. */
  async function fallback() {
    if (fallingBack || disposed || !model) return;
    fallingBack = true;
    releaseThree();
    try {
      const { createCanvasRenderer } = await import('./canvasRenderer');
      if (disposed) return;
      drawCanvas = createCanvasRenderer(canvas, model, camera);
      events.onRenderer('Canvas 柔光');
      requestDraw();
    } catch (error) {
      events.onError((error as Error).message);
    }
  }

  function draw() {
    if (disposed) return;
    if (three) {
      try {
        three.render(layers);
        events.onReady();
      } catch (error) {
        console.warn(error);
        void fallback();
      }
    } else if (drawCanvas) {
      drawCanvas(layers, fast);
      events.onReady();
    }
  }

  function requestDraw() {
    if (!three && !drawCanvas) return;
    // The software renderer draws a quick frame now and a refined one once interaction stops.
    if (drawCanvas) {
      fast = true;
      clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        fast = false;
        draw();
      }, 160);
    }
    if (!queued) {
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        draw();
      });
    }
  }

  /** Built once, shortly after the first picture or when somebody already walks. */
  function ground() {
    if (!walkMap && model) {
      walkMap = createWalkMap(model, PLATFORMS);
      // The soft light indoors takes its shadows from the same map.
      three?.setHeights(walkMap);
      requestDraw();
    }
    return walkMap;
  }

  async function start() {
    // Download the model and Three.js side by side.
    const threeModule = import('./threeRenderer').catch((error) => void console.warn(error));
    model = await loadModel();
    const module = await threeModule;
    if (disposed) return;
    mapTimer = window.setTimeout(ground, 300);
    try {
      if (!module) return void fallback();
      three = module.createThreeRenderer(model, camera);
      three.canvas.addEventListener('webglcontextlost', () => void fallback());
      canvas.before(three.canvas);
      events.onRenderer('Three.js');
      requestDraw();
    } catch (error) {
      console.warn(error);
      void fallback();
    }
  }

  const walker = createWalker(camera, ground, requestDraw);
  const controls = attachControls(canvas, { camera, onChange: requestDraw, onPointerDown: events.onPointerDown, onWalk: walker.nudge });
  window.addEventListener('resize', requestDraw);

  start().catch((error: Error) => events.onError(error.message));

  return {
    setView(index: number) {
      walker.stop();
      camera.setView(index);
      layers = layersFor(index);
      requestDraw();
    },
    setLayer(key: LayerKey, on: boolean) {
      layers = { ...layers, [key]: on };
      requestDraw();
    },
    walk: walker.hold,
    zoom: controls.zoom,
    setPanMode: controls.setPanMode,
    dispose() {
      disposed = true;
      clearTimeout(settleTimer);
      clearTimeout(mapTimer);
      walker.dispose();
      window.removeEventListener('resize', requestDraw);
      releaseThree();
    },
  };
}

export type Viewer = ReturnType<typeof createViewer>;
