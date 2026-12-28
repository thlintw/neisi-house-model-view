import * as T from 'three';
import { BACK, DAYLIGHT, KITCHEN_X } from './interior';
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

// Openings that let daylight in: [from, to, bottom, top], [wall, inwards x, inwards y, panes across] and the room.
#define OPENINGS ${DAYLIGHT.length}
uniform vec4 uOpening[OPENINGS], uFacing[OPENINGS], uRoom[OPENINGS];
uniform float uSunny[OPENINGS];
// The way of the light through the sunny windows. Lower than outdoors, so that it gets below the balcony roof.
const vec3 RAY = vec3(.34, .75, -.57);

/** Light of the sky from the windows of the room a point is in, and of the sun as a soft patch on what it meets. */
vec3 daylight(vec3 p, vec3 n) {
  vec3 sum = vec3(0.);
  bool upstairs = p.z > 3.25;
  for (int i = 0; i < OPENINGS; i++) {
    vec4 room = uRoom[i], o = uOpening[i], f = uFacing[i];
    if (p.x < room.x || p.x > room.y || p.y < room.z || p.y > room.w || upstairs != (o.z > 3.2)) continue;
    vec3 way = vec3(f.yz, 0.);
    float share = (o.y - o.x) * (o.w - o.z) / 3.;
    for (int k = 0; k < 3; k++) {
      float u = mix(o.x, o.y, (float(k) + .5) / 3.), z = (o.z + o.w) * .5;
      vec3 to = (abs(f.y) > .5 ? vec3(f.x, u, z) : vec3(u, f.x, z)) - p;
      float d = length(to);
      to /= d;
      sum += vec3(.94, .98, 1.) * 1.5 * share * max(0., .8 * dot(n, to) + .2) * max(0., -dot(way, to)) / (d * d + .7);
    }
    float slant = -dot(n, RAY);
    if (uSunny[i] < .5 || slant <= 0.) continue;
    float back = (p.y - f.x) / RAY.y;
    vec3 q = p - RAY * back;
    vec2 size = o.yw - o.xz, at = (q.xz - o.xz) / size;
    vec2 blur = vec2(.02 + .012 * back) / size;
    vec2 inside = smoothstep(-blur, blur, at) * smoothstep(-blur, blur, 1. - at);
    float pane = abs(fract(at.x * f.w + .5) - .5) * size.x / f.w;
    float bars = f.w < 1.5 ? 1. : mix(1., smoothstep(.01, .05 + .01 * back, pane), .8);
    float lit = inside.x * inside.y * bars;
    // Furniture between the point and the window.
    if (uReady > .5 && lit > 0.) for (int k = 1; k <= 14; k++) {
      vec3 s = mix(p, q, float(k) / 15.);
      vec2 both = textureLod(uHeights, (s.xy - vec2(${HEIGHTS.origin[0].toFixed(2)}, ${HEIGHTS.origin[1].toFixed(2)})) / vec2(${HEIGHTS.size[0].toFixed(2)}, ${HEIGHTS.size[1].toFixed(2)}), .8).rg;
      float top = upstairs ? ${HEIGHTS.floors[1].toFixed(2)} + both.g * ${HEIGHTS.reach.toFixed(2)} : ${HEIGHTS.floors[0].toFixed(2)} + both.r * ${HEIGHTS.reach.toFixed(2)};
      if (s.y > f.x + .15) lit *= 1. - smoothstep(.02, .14, top - s.z);
    }
    sum += vec3(1., .93, .8) * 2.3 * lit * slant;
  }
  return sum;
}

// The limits at the back lie behind the leaves of the yard doors, whose faces would flicker right on them.
bool isIndoors(vec3 p) {
  bool front = abs(p.x) < 5.3 && p.y > 1.08 && p.y < (p.x < .34 ? ${(BACK.left - 0.13).toFixed(2)} : ${(BACK.right - 0.1).toFixed(2)});
  bool rear = p.x > ${(KITCHEN_X + 0.13).toFixed(2)} && p.x < .34 && p.y > 12. && p.y < ${(BACK.kitchen - 0.1).toFixed(2)};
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
    vec3 soft = vec3(1., .968, .915) * (facing.z < 0. ? 3.45 - .8 * facing.z : 3.45 + .1 * facing.z);
    float share = mix(open, sqrt(open), .25);
    vec3 total = soft * share + daylight(spot, facing) * sqrt(share);
    // Rolls off towards white instead of cutting off.
    total /= pow(1. + pow(total / 4.6, vec3(4.)), vec3(.25));
    irradiance = mix(irradiance * share, total, uLamps);
    reflectedLight.directDiffuse *= mix(1., .6, uLamps);
  }
}`;

/** Soft light inside the house: an even warm glow with gentle shadows in corners and around furniture. */
export function createIndoorLight() {
  const uniforms = {
    uHeights: { value: null as T.Texture | null },
    uLamps: { value: 1 },
    uReady: { value: 0 },
    uOpening: { value: DAYLIGHT.map(({ at, z }) => new T.Vector4(...at, ...z)) },
    uFacing: { value: DAYLIGHT.map(({ wall, inwards, lights }) => new T.Vector4(wall, ...inwards, lights)) },
    uRoom: { value: DAYLIGHT.map(({ room }) => new T.Vector4(...room.x, ...room.y)) },
    uSunny: { value: DAYLIGHT.map(({ sunny }) => Number(sunny)) },
  };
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
