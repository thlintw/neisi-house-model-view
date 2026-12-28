import * as T from 'three';
import { BACK, KITCHEN_X } from './interior';
import { HEIGHTS, type WalkMap } from './walkMap';

const VERTEX = `#include <begin_vertex>
vIndoor = (modelMatrix * vec4(transformed, 1.)).xyz;`;

const HEADER = `varying vec3 vIndoor;
uniform sampler2D uHeights;
uniform float uLamps, uReady;

// How much of the surroundings within 70 cm stands higher than a point, from a map of the furniture and walls.
float indoorOcclusion(vec3 p, vec3 n, bool upstairs) {
  float base = upstairs ? ${HEIGHTS.floors[1].toFixed(2)} : ${HEIGHTS.floors[0].toFixed(2)};
  vec3 s = p + n * .04;
  // Upright surfaces look at the half of the room in front of them.
  vec2 centre = s.xy + n.xy * .66;
  float sum = 0.;
  for (int i = 0; i < 36; i++) {
    float r = sqrt((float(i) + .5) / 36.) * .7;
    float a = float(i) * 2.39996;
    vec2 at = (centre + r * vec2(cos(a), sin(a)) - vec2(${HEIGHTS.origin[0].toFixed(2)}, ${HEIGHTS.origin[1].toFixed(2)})) / vec2(${HEIGHTS.size[0].toFixed(2)}, ${HEIGHTS.size[1].toFixed(2)});
    vec2 both = textureLod(uHeights, at, 2.2).rg;
    float h = upstairs ? both.g : both.r;
    float rise = base + h * ${HEIGHTS.reach.toFixed(2)} - s.z;
    // What reaches the top of the map goes on up to the ceiling.
    sum += max(smoothstep(.86, 1., h), clamp(rise / (r + .12), 0., 1.));
  }
  float ceiling = upstairs ? 6.63 : 3.16;
  float upright = 1. - abs(n.z);
  float edges = upright * (.3 * exp(-max(0., p.z - base) * 4.) + .3 * exp(-max(0., ceiling - p.z) * 3.));
  return clamp(sum / 36. + edges, 0., 1.);
}

bool isIndoors(vec3 p) {
  bool front = abs(p.x) < 5.3 && p.y > 1.08 && p.y < (p.x < .34 ? ${(BACK.left - 0.13).toFixed(2)} : ${(BACK.right - 0.13).toFixed(2)});
  bool rear = p.x > ${(KITCHEN_X + 0.13).toFixed(2)} && p.x < .34 && p.y > 12. && p.y < ${(BACK.kitchen - 0.13).toFixed(2)};
  return (front || rear) && p.z > .1 && p.z < 6.64;
}
`;

const LIGHT = `#include <lights_fragment_begin>
{
  vec3 facing = inverseTransformDirection(normal, viewMatrix);
  vec3 spot = vIndoor + facing * .03;
  if (isIndoors(spot)) {
    float open = 1. - .72 * uReady * indoorOcclusion(vIndoor, facing, spot.z > 3.25);
    // Large, warm light from above that the walls and the floor pass on.
    vec3 soft = vec3(1., .965, .905) * (facing.z < 0. ? 2.75 - .5 * facing.z : 2.75 + .15 * facing.z);
    irradiance = mix(irradiance, soft, uLamps) * mix(open, sqrt(open), .25);
    reflectedLight.directDiffuse *= mix(1., .6, uLamps);
  }
}`;

/** Soft light inside the house: an even warm glow with gentle shadows in corners and around furniture. */
export function createIndoorLight() {
  const uniforms = { uHeights: { value: null as T.Texture | null }, uLamps: { value: 1 }, uReady: { value: 0 } };
  return {
    /** Adds the light to a lit material, after any shader change of its own. */
    apply(material: T.Material) {
      const own = material.onBeforeCompile;
      material.onBeforeCompile = (shader, renderer) => {
        own.call(material, shader, renderer);
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = `varying vec3 vIndoor;\n${shader.vertexShader.replace('#include <begin_vertex>', VERTEX)}`;
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${HEADER}`).replace('#include <lights_fragment_begin>', LIGHT);
      };
    },
    setLamps(on: boolean) {
      uniforms.uLamps.value = on ? 1 : 0;
    },
    setHeights(map: WalkMap) {
      const texture = new T.DataTexture(map.heights(), HEIGHTS.columns, HEIGHTS.rows, T.RGFormat);
      texture.minFilter = T.LinearMipmapLinearFilter;
      texture.magFilter = T.LinearFilter;
      texture.generateMipmaps = true;
      texture.unpackAlignment = 1;
      texture.needsUpdate = true;
      uniforms.uHeights.value = texture;
      uniforms.uReady.value = 1;
    },
    dispose: () => uniforms.uHeights.value?.dispose(),
  };
}
