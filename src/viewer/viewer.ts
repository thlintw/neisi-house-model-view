import { createCamera } from './camera';
import { createCanvasRenderer } from './canvasRenderer';
import { attachControls } from './controls';
import { loadModel } from './model';
import type { Model } from './refine';
import { createThreeRenderer } from './threeRenderer';
import { layersFor, type LayerKey } from './views';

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
  let drawCanvas: ReturnType<typeof createCanvasRenderer> | undefined;
  let three: Awaited<ReturnType<typeof createThreeRenderer>> | undefined;
  let fast = false;
  let queued = false;
  let disposed = false;
  let settleTimer: number | undefined;
  let upgradeTimer: number | undefined;

  function fallback() {
    three?.canvas.remove();
    three?.dispose();
    three = undefined;
    canvas.style.opacity = '1';
    events.onRenderer('Canvas 柔光');
    requestDraw();
  }

  function draw() {
    if (disposed) return;
    if (three) {
      try {
        three.render(layers);
        return;
      } catch {
        fallback();
      }
    }
    drawCanvas?.(layers, fast);
    events.onReady();
  }

  /** Draws a quick frame now and a refined one once interaction stops. */
  function requestDraw() {
    if (!drawCanvas) return;
    fast = true;
    clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      fast = false;
      draw();
    }, 160);
    if (!queued) {
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        draw();
      });
    }
  }

  async function enableThree(model: Model) {
    try {
      const renderer = await createThreeRenderer(model, camera);
      if (disposed) return renderer.dispose();
      three = renderer;
      renderer.canvas.addEventListener('webglcontextlost', fallback);
      renderer.render(layers);
      canvas.before(renderer.canvas);
      canvas.style.opacity = '0';
      events.onRenderer('Three.js');
    } catch (error) {
      console.warn(error);
      fallback();
    }
  }

  const controls = attachControls(canvas, { camera, onChange: requestDraw, onPointerDown: events.onPointerDown });
  window.addEventListener('resize', requestDraw);

  loadModel()
    .then((model) => {
      if (disposed) return;
      drawCanvas = createCanvasRenderer(canvas, model, camera);
      requestDraw();
      upgradeTimer = window.setTimeout(() => void enableThree(model), 250);
    })
    .catch((error: Error) => events.onError(error.message));

  return {
    setView(index: number) {
      camera.setView(index);
      layers = layersFor(index);
      requestDraw();
    },
    setLayer(key: LayerKey, on: boolean) {
      layers = { ...layers, [key]: on };
      requestDraw();
    },
    zoom: controls.zoom,
    setPanMode: controls.setPanMode,
    dispose() {
      disposed = true;
      clearTimeout(settleTimer);
      clearTimeout(upgradeTimer);
      window.removeEventListener('resize', requestDraw);
      three?.canvas.remove();
      three?.dispose();
    },
  };
}

export type Viewer = ReturnType<typeof createViewer>;
