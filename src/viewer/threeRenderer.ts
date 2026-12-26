import type * as Three from 'three';
import type { Camera } from './camera';
import type { Model } from './refine';
import { isPartVisible, type Layers } from './views';

function oakTexture(T: typeof Three) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  const image = ctx.createImageData(512, 1024);
  for (let y = 0; y < 1024; y++)
    for (let x = 0; x < 512; x++) {
      const u = x + 3 * Math.sin(y * 0.009 + x * 0.09) + 2 * Math.sin(y * 0.015 + x * 0.04);
      const v = 234 + 7 * Math.sin(u * 0.61) + 5 * Math.sin(u * 2.27) + 4 * Math.sin(u * 0.13) + 4 * Math.random();
      image.data.set([v, v, v, 255], 4 * (512 * y + x));
    }
  ctx.putImageData(image, 0, 0);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

/** WebGL renderer with soft shadows. Three.js is loaded on demand. */
export async function createThreeRenderer({ points, faces, parts }: Model, camera: Camera) {
  const T = await import('three');
  const canvas = document.createElement('canvas');
  canvas.style.pointerEvents = 'none';
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = renderer.extensions.has('EXT_color_buffer_float') ? T.VSMShadowMap : T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new T.Scene();
  const meshes: Record<string, Three.Mesh> = {};
  const perspective = new T.PerspectiveCamera(50, 1, 0.025, 220);
  const orthographic = new T.OrthographicCamera(-1, 1, 1, -1, 0.025, 220);
  scene.fog = new T.FogExp2(0xd9e4ea, 0.011);
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.86 });

  for (const [name, [start, end]] of Object.entries(parts)) {
    if (name === 'glass' || start === end) continue;
    const xyz = new Float32Array(((end - start) * 9) / 4);
    const rgb = new Float32Array(xyz.length);
    const colour = new T.Color();
    for (let i = start, j = 0; i < end; i += 4) {
      const c = faces[i + 3];
      colour.setRGB((c & 255) / 255, ((c >> 8) & 255) / 255, ((c >> 16) & 255) / 255, T.SRGBColorSpace);
      for (let k = 0; k < 3; k++) {
        const p = faces[i + k];
        xyz[j] = points[p];
        xyz[j + 1] = points[p + 1];
        xyz[j + 2] = points[p + 2];
        colour.toArray(rgb, j);
        j += 3;
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(xyz, 3));
    geometry.setAttribute('color', new T.BufferAttribute(rgb, 3));
    geometry.computeVertexNormals();

    let partMaterial: Three.Material = material;
    if (name === 'oak') {
      const uv = new Float32Array((xyz.length / 3) * 2);
      for (let i = 0, j = 0; i < xyz.length; i += 3) {
        uv[j++] = (xyz[i] - 0.455) / 1.31;
        uv[j++] = (xyz[i + 2] - 0.19) / 2.48;
      }
      geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
      const oak = material.clone();
      oak.map = oakTexture(T);
      partMaterial = oak;
    }
    if (name === 'crystal') {
      const glass = new T.MeshPhysicalMaterial({ transparent: true, opacity: 0.34, vertexColors: true, side: T.FrontSide, depthWrite: false, roughness: 0.18, clearcoat: 1, ior: 1.51 });
      glass.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
if(diffuseColor.r<0.65)diffuseColor.a=.73;
else {
float ripple=sin(vViewPosition.x*185.+sin(vViewPosition.y*65.));
diffuseColor.a=.23+.07*ripple;
}`,
        );
      };
      partMaterial = glass;
    }
    const mesh = (meshes[name] = new T.Mesh(geometry, partMaterial));
    mesh.castShadow = name !== 'crystal';
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  const sky = new T.HemisphereLight(0xe6f1ff, 0xffe3ca, 1.36);
  sky.position.set(0, 0, 1);
  const sun = new T.DirectionalLight(0xffefd6, 2.15);
  sun.position.set(-10, -11, 21);
  sun.target.position.set(0, 3, 0);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 0.5, far: 60 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 6;
  sun.shadow.blurSamples = 12;
  sun.shadow.bias = -0.00032;
  sun.shadow.normalBias = 0.025;
  scene.add(sky, sun, sun.target, new T.AmbientLight(0xfffaf4, 0.68));

  let shadowKey = '';
  function render(show: Layers) {
    const { eye, U } = camera.basis();
    const view = camera.ortho ? orthographic : perspective;
    const ratio = innerWidth / innerHeight;
    const height = camera.size(ratio);
    const density = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(2900000 / (innerWidth * innerHeight)));
    const w = Math.round(innerWidth * density);
    const h = Math.round(innerHeight * density);
    if (canvas.width !== w || canvas.height !== h) renderer.setSize(w, h, false);
    if (camera.ortho) {
      Object.assign(orthographic, { left: (-height * ratio) / 2, right: (height * ratio) / 2, top: height / 2, bottom: -height / 2 });
    } else {
      perspective.aspect = ratio;
      perspective.fov = (360 / Math.PI) * Math.atan(height / (2 * camera.distance));
    }
    view.position.fromArray(eye);
    view.up.fromArray(U);
    view.lookAt(...camera.target);
    view.updateProjectionMatrix();
    const key = JSON.stringify(show);
    if (shadowKey !== key) {
      for (const name in meshes) meshes[name].visible = isPartVisible(show, name);
      renderer.shadowMap.needsUpdate = true;
      shadowKey = key;
    }
    renderer.render(scene, view);
  }

  return { canvas, render, dispose: () => renderer.dispose() };
}
