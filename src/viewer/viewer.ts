import { createCamera } from './camera';
import type { createCanvasRenderer } from './canvasRenderer';
import { FLEET, withCars, type Fleet } from './cars';
import { attachControls } from './controls';
import { loadCars, loadModel } from './model';
import type { Model } from './refine';
import { PLATFORMS } from './tatami';
import type { createThreeRenderer } from './threeRenderer';
import { eyeOf, layersFor, VIEWS, type LayerKey, type Projection } from './views';
import { createWalker } from './walker';
import { createWalkMap, type WalkMap } from './walkMap';

interface Events {
  onReady: () => void;
  /** Share of the house that is downloaded, from 0 to 1. */
  onProgress: (share: number) => void;
  onCarsFailed: () => void;
  onError: (message: string) => void;
  onRenderer: (name: string) => void;
  onPointerDown: () => void;
}

/** Owns the camera, the two renderers and redraw scheduling. Independent of the UI framework. */
export function createViewer(canvas: HTMLCanvasElement, events: Events) {
  const camera = createCamera();
  camera.setView(0);
  let view = 0;
  /** The cars that are shown, and those asked for last. */
  let fleet = FLEET;
  let chosen = FLEET;
  /** Counts the requests for cars, so that only the last one counts. */
  let request = 0;
  let layers = layersFor(0);
  /** The house alone, and with the cars in it. */
  let house: Model | undefined;
  let model: Model | undefined;
  let drawCanvas: ReturnType<typeof createCanvasRenderer> | undefined;
  let createCanvas: (() => ReturnType<typeof createCanvasRenderer>) | undefined;
  let three: ReturnType<typeof createThreeRenderer> | undefined;
  let fallingBack = false;
  let fast = false;
  let night = false;
  /** Position of the garage shutter, from 0 for open to 1 for closed. */
  let shutter = 0;
  let shutterFrame = 0;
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
      const module = await import('./canvasRenderer');
      if (disposed) return;
      createCanvas = () => module.createCanvasRenderer(canvas, model!, camera);
      drawCanvas = createCanvas();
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
      drawCanvas(layers, fast, night, shutter);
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
      walkMap.setShutter(shutter > 0.3);
      // The soft light indoors takes its shadows from the same map.
      three?.setHeights(walkMap);
      requestDraw();
    }
    return walkMap;
  }

  async function start() {
    // Download the model and Three.js side by side.
    const threeModule = import('./threeRenderer').catch((error) => void console.warn(error));
    house = await loadModel(events.onProgress);
    model = house;
    // If Three.js got stuck on the way, the small software renderer takes over.
    const module = await Promise.race([threeModule, new Promise<undefined>((resolve) => setTimeout(resolve, 20000))]);
    if (disposed) return;
    // The house is there first; the cars follow, and the map after them.
    window.setTimeout(() => {
      setFleet(chosen).catch((error) => {
        console.warn(error);
        ground();
        events.onCarsFailed();
      });
    }, 100);
    try {
      if (!module) return void fallback();
      three = module.createThreeRenderer(model, camera);
      three.setNight(night);
      three.setShutter(shutter);
      three.canvas.addEventListener('webglcontextlost', () => void fallback());
      canvas.before(three.canvas);
      events.onRenderer('Three.js');
      requestDraw();
    } catch (error) {
      console.warn(error);
      void fallback();
    }
  }

  /** Rolls the garage shutter down or up. */
  function moveShutter(closed: boolean) {
    cancelAnimationFrame(shutterFrame);
    const [from, to] = [shutter, closed ? 1 : 0];
    // The software renderer is too slow to show the movement.
    const length = drawCanvas || matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 2200 * Math.abs(to - from);
    const start = performance.now();
    const step = (now: number) => {
      const done = length ? Math.min(1, Math.max(0, now - start) / length) : 1;
      shutter = from + (to - from) * done;
      three?.setShutter(shutter);
      walkMap?.setShutter(shutter > 0.3);
      requestDraw();
      if (done < 1) shutterFrame = requestAnimationFrame(step);
    };
    step(start);
  }

  /** Changes the cars or the way they are parked. Nobody is left standing inside one, and who has not walked yet goes to the better spot. */
  async function setFleet(next: Fleet) {
    const turn = ++request;
    chosen = next;
    const { cars, plates } = await loadCars(next);
    // Before the house is there, `start` asks again.
    if (turn !== request || disposed || !house) return;
    const start = eyeOf(VIEWS[view], fleet.parking);
    const waiting = eyeOf(VIEWS[view], next.parking) !== start && camera.feet.x === start[0] && camera.feet.y === start[1];
    fleet = next;
    if (waiting) camera.setView(view, next.parking);
    model = withCars(house, cars, plates);
    three?.setCars(cars, plates);
    if (createCanvas) drawCanvas = createCanvas();
    requestDraw();
    // The map takes a moment, so the cars move first.
    walkMap = undefined;
    clearTimeout(mapTimer);
    mapTimer = window.setTimeout(() => {
      const { x, y, z } = camera.feet;
      if (!ground()?.stand(x, y, z) && camera.walking) camera.setView(view, fleet.parking);
      requestDraw();
    }, 60);
  }

  const walker = createWalker(camera, ground, requestDraw);
  const controls = attachControls(canvas, { camera, onChange: requestDraw, onPointerDown: events.onPointerDown, onWalk: walker.nudge });
  window.addEventListener('resize', requestDraw);

  start().catch((error: Error) => events.onError(error.message));

  return {
    setView(index: number) {
      walker.stop();
      view = index;
      camera.setView(index, fleet.parking);
      layers = layersFor(index);
      requestDraw();
    },
    /** Without one, each view has its own. */
    setProjection(projection?: Projection) {
      camera.setProjection(projection);
      requestDraw();
    },
    setLayer(key: LayerKey, on: boolean) {
      layers = { ...layers, [key]: on };
      requestDraw();
    },
    setNight(on: boolean) {
      night = on;
      three?.setNight(on);
      requestDraw();
    },
    moveShutter,
    setFleet,
    walk: walker.hold,
    zoom: controls.zoom,
    setPanMode: controls.setPanMode,
    dispose() {
      disposed = true;
      cancelAnimationFrame(shutterFrame);
      clearTimeout(settleTimer);
      clearTimeout(mapTimer);
      walker.dispose();
      window.removeEventListener('resize', requestDraw);
      releaseThree();
    },
  };
}

export type Viewer = ReturnType<typeof createViewer>;
