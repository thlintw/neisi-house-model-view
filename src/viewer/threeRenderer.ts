import * as T from 'three';
import type { Camera } from './camera';
import { carColour, placePlates, type CarPart, type Parking } from './cars';
import { createIndoorLight } from './indoorLight';
import { isGlowing } from './lamps';
import { drawPlate } from './plates';
import type { Model } from './refine';
import { SHUTTER_RISE, SHUTTER_TOP } from './shutter';
import { isPartVisible, type Layers } from './views';
import type { WalkMap } from './walkMap';

function oakTexture() {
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

/** Blurred sky and ground for reflections on the cars and windows. */
function carReflections(renderer: T.WebGLRenderer) {
  const sphere = new T.SphereGeometry(10, 32, 24);
  const colours = new Float32Array(sphere.attributes.position.count * 3);
  const colour = new T.Color();
  for (let i = 0; i < sphere.attributes.position.count; i++) {
    const height = sphere.attributes.position.getY(i) / 10;
    if (height > 0) colour.set(0xf4f1ea).lerp(new T.Color(0x9fc0d6), height);
    else colour.set(0x8d8b85).lerp(new T.Color(0x55534f), -height);
    colour.toArray(colours, i * 3);
  }
  sphere.setAttribute('color', new T.BufferAttribute(colours, 3));
  sphere.rotateX(Math.PI / 2); // The model is Z up.
  const material = new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide });
  const generator = new T.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(new T.Scene().add(new T.Mesh(sphere, material)), 0.02);
  generator.dispose();
  sphere.dispose();
  material.dispose();
  return texture;
}

function carMaterial(part: CarPart, envMap: T.Texture) {
  const color = carColour(part);
  const common = { color, envMap, side: T.DoubleSide };
  if (/paint|^material$/i.test(part.material)) {
    // The scene lights add up to more than full white, so darken the paint to keep its hue.
    const paint = new T.Color(color).multiplyScalar(0.5);
    return new T.MeshPhysicalMaterial({ ...common, color: paint, roughness: 0.5, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.55 });
  }
  if (part.material === 'Headlight') return new T.MeshStandardMaterial({ ...common, roughness: 0.1, metalness: 0.4, envMapIntensity: 0.9 });
  if (part.glass) return new T.MeshStandardMaterial({ ...common, roughness: 0.08, envMapIntensity: 0.6 });
  return new T.MeshStandardMaterial({ ...common, roughness: Math.max(0.3, part.roughness), metalness: Math.min(0.5, part.metalness), envMapIntensity: 0.5 });
}

/** WebGL renderer with soft shadows. */
export function createThreeRenderer(model: Model, camera: Camera) {
  const { points, faces, parts, stone, cars } = model;
  const canvas = document.createElement('canvas');
  canvas.className = 'pointer-events-none fixed inset-0 h-full w-full';
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = renderer.extensions.has('EXT_color_buffer_float') ? T.VSMShadowMap : T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.localClippingEnabled = true;

  const scene = new T.Scene();
  const meshes: Record<string, T.Object3D> = {};
  const perspective = new T.PerspectiveCamera(50, 1, 0.025, 220);
  const orthographic = new T.OrthographicCamera(-1, 1, 1, -1, 0.025, 220);
  const fog = new T.FogExp2(0xd9e4ea, 0.011);
  scene.fog = fog;
  const material = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.86 });
  /** Window glass, which looks bright from inside. */
  const glazing: T.MeshStandardMaterial[] = [];

  const indoor = createIndoorLight(model);
  const reflections = carReflections(renderer);
  for (const [name, [start, end]] of Object.entries(parts)) {
    if (name === 'glass' || name === 'cars' || start === end) continue;
    const xyz = new Float32Array(((end - start) * 9) / 4);
    const rgb = new Float32Array(xyz.length);
    const glow = new Float32Array(xyz.length / 3);
    const chips = new Float32Array(glow.length);
    const colour = new T.Color();
    for (let i = start, j = 0; i < end; i += 4) {
      const c = faces[i + 3];
      if (isGlowing(c)) glow.fill(1, j / 3, j / 3 + 3);
      if (stone[i / 4]) chips.fill(1, j / 3, j / 3 + 3);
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
    geometry.setAttribute('glow', new T.BufferAttribute(glow, 1));
    geometry.setAttribute('stone', new T.BufferAttribute(chips, 1));
    geometry.computeVertexNormals();

    let partMaterial: T.Material = material;
    if (name === 'oak') {
      const uv = new Float32Array((xyz.length / 3) * 2);
      for (let i = 0, j = 0; i < xyz.length; i += 3) {
        uv[j++] = (xyz[i] - 0.455) / 1.31;
        uv[j++] = (xyz[i + 2] - 0.19) / 2.48;
      }
      geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
      const oak = material.clone();
      oak.map = oakTexture();
      partMaterial = oak;
    }
    if (name === 'crystal') {
      const glass = new T.MeshPhysicalMaterial({ transparent: true, opacity: 0.8, vertexColors: true, side: T.FrontSide, depthWrite: false, roughness: 0.3, clearcoat: 1, ior: 1.51 });
      glass.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
if(diffuseColor.r<0.65)diffuseColor.a=.94;
else {
float ripple=sin(vViewPosition.x*185.+sin(vViewPosition.y*65.));
diffuseColor.a=.76+.06*ripple;
}`,
        );
      };
      partMaterial = glass;
    }
    if (name === 'kitchenSteel')
      partMaterial = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.38, metalness: 0.45, envMap: reflections, envMapIntensity: 0.6 });
    if (name === 'panes')
      partMaterial = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.36, depthWrite: false, roughness: 0.05, envMap: reflections, envMapIntensity: 0.8 });
    if (name === 'patterned')
      partMaterial = new T.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.72, depthWrite: false, roughness: 0.35, envMap: reflections, envMapIntensity: 0.4 });
    // The raised part of the shutter is rolled up in its box.
    if (name === 'shutter') partMaterial = Object.assign(material.clone(), { clippingPlanes: [new T.Plane(new T.Vector3(0, 0, -1), SHUTTER_TOP)], clipShadows: true });
    if (name === 'panes' || name === 'patterned') glazing.push(partMaterial as T.MeshStandardMaterial);
    const mesh = new T.Mesh(geometry, partMaterial);
    meshes[name] = mesh;
    mesh.castShadow = !['crystal', 'panes', 'patterned'].includes(name);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  meshes.cars = new T.Group();
  for (const { part, positions, normals, indices } of cars) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new T.BufferAttribute(normals, 3));
    geometry.setIndex(new T.BufferAttribute(indices, 1));
    const mesh = new T.Mesh(geometry, carMaterial(part, reflections));
    mesh.castShadow = mesh.receiveShadow = true;
    meshes.cars.add(mesh);
  }
  const shells = [...meshes.cars.children] as T.Mesh[];
  const plates: T.Mesh[] = [];
  for (const { text, corners, normal } of placePlates('garage')) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(corners.flat(), 3));
    geometry.setAttribute('normal', new T.Float32BufferAttribute([...normal, ...normal, ...normal, ...normal], 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
    geometry.setIndex([0, 2, 1, 0, 3, 2]);
    const map = new T.CanvasTexture(drawPlate(text));
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ map, color: 0xd8d8d8, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.5 }));
    mesh.receiveShadow = true;
    meshes.cars.add(mesh);
    plates.push(mesh);
  }
  scene.add(meshes.cars);

  const lit = new Set<T.Material>();
  scene.traverse((object) => {
    if (object instanceof T.Mesh) lit.add(object.material);
  });
  for (const each of lit) indoor.apply(each);
  /** Materials that mirror the sky, with how much of it they show by day. */
  const mirrors = [...lit].filter((each) => each instanceof T.MeshStandardMaterial && !!each.envMap).map((each) => ({ each: each as T.MeshStandardMaterial, day: (each as T.MeshStandardMaterial).envMapIntensity }));

  const sky = new T.HemisphereLight(0xe6f1ff, 0xffe3ca, 1.36);
  sky.position.set(0, 0, 1);
  const sun = new T.DirectionalLight(0xffefd6, 2.15);
  sun.position.set(-10, -11, 21);
  sun.target.position.set(0, 3, 0);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 19, bottom: -15, near: 0.5, far: 60 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 6;
  sun.shadow.blurSamples = 12;
  sun.shadow.bias = -0.00032;
  sun.shadow.normalBias = 0.025;
  const ambient = new T.AmbientLight(0xfffaf4, 0.68);
  scene.add(sky, sun, sun.target, ambient);

  let night = false;
  /** Swaps the sun for the moon, which stands in the same place, and lights the lamps. */
  function setNight(on: boolean) {
    night = on;
    sky.color.set(on ? 0x6f8fc4 : 0xe6f1ff);
    sky.groundColor.set(on ? 0x2a2f3f : 0xffe3ca);
    sky.intensity = on ? 0.42 : 1.36;
    sun.color.set(on ? 0x9dbcff : 0xffefd6);
    sun.intensity = on ? 0.4 : 2.15;
    ambient.color.set(on ? 0x7f95c0 : 0xfffaf4);
    ambient.intensity = on ? 0.16 : 0.68;
    fog.color.set(on ? 0x1b2740 : 0xd9e4ea);
    for (const { each, day } of mirrors) each.envMapIntensity = on ? day * 0.12 : day;
    // Against the dark outside, the panes must not catch the lamplight like a wall.
    for (const each of glazing) each.color.set(on ? 0x4a5f8c : 0xffffff);
    indoor.setNight(on);
  }

  let shadowed = 0;
  /** Position of the garage shutter, from 0 for open to 1 for closed. */
  function setShutter(closed: number) {
    meshes.shutter.position.z = SHUTTER_RISE * (1 - closed);
    indoor.setShutter(closed);
    // Shadows are costly, so they follow in steps.
    if (closed === 0 || closed === 1 || Math.abs(closed - shadowed) > 0.08) {
      shadowed = closed;
      renderer.shadowMap.needsUpdate = true;
    }
  }
  setShutter(0);

  /** Shows the cars where `parkCars` has put them in the model. */
  function setParking(parking: Parking) {
    placePlates(parking).forEach(({ corners, normal }, i) => {
      const { position, normal: normals } = plates[i].geometry.attributes as Record<string, T.BufferAttribute>;
      position.set(corners.flat());
      normals.set([...normal, ...normal, ...normal, ...normal]);
    });
    for (const { geometry } of [...shells, ...plates]) {
      geometry.attributes.position.needsUpdate = geometry.attributes.normal.needsUpdate = true;
      geometry.computeBoundingSphere();
    }
    renderer.shadowMap.needsUpdate = true;
  }

  let shadowKey = '';
  function render(show: Layers) {
    const { eye, U } = camera.basis();
    const view = camera.ortho ? orthographic : perspective;
    // Plans are lit by daylight alone, because the sun shines in from above.
    indoor.setLamps(!camera.ortho);
    for (const each of glazing) each.emissive.setScalar(camera.walking && !night ? 0.32 : 0);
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

  return {
    canvas,
    render,
    setNight,
    setShutter,
    setParking,
    setHeights: (map: WalkMap) => indoor.setHeights(map),
    dispose() {
      indoor.dispose();
      renderer.dispose();
    },
  };
}
