import * as T from 'three';
import { BACK, DAYLIGHT, KITCHEN_X } from './interior';
import { CEILING, SHAFT } from './rooftop';
import { surveyed } from './survey';
import { lampLight } from './lamps';
import type { Model } from './refine';
import { OUTDOOR_LAMPS } from './outdoor';
import { TERRAZZO, TERRAZZO_HEADER } from './terrazzo';
import { HEIGHTS, type WalkMap } from './walkMap';

const VERTEX = `#include <begin_vertex>
vIndoor = (modelMatrix * vec4(transformed, 1.)).xyz;
vGlow = glow;
vStone = stone;`;

// Outer limits of the rooms.
const SIDES = [-5.28, 5.28].map((x) => surveyed([x, 8, 1])[0]);
const recess = (x: number) => (surveyed([x, 1.03, 1])[1] - 1.03).toFixed(3);
// The wall of the living room is thinner than the one above it, so its inside starts a little earlier.
const [GARAGE_RECESS, LIVING_RECESS] = [recess(-3), '0.060'];
const [x, kitchen] = surveyed([KITCHEN_X, BACK.kitchen, 1]);
const BACKS = { x, kitchen, left: surveyed([-5, BACK.left, 1])[1], right: surveyed([3, BACK.right, 1])[1] };

const HEADER = `varying vec3 vIndoor;
varying float vGlow;
uniform sampler2D uHeights, uPools;
uniform float uLamps, uReady, uNight, uShut;

// The stairwell, which goes on up through the roof.
bool inShaft(vec3 p) {
  return p.x > ${(SHAFT.x[0] - 0.01).toFixed(2)} && p.x < ${(SHAFT.x[1] + 0.01).toFixed(2)} && p.y > ${(SHAFT.y[0] - 0.01).toFixed(2)} && p.y < ${(SHAFT.y[1] + 0.01).toFixed(2)};
}

float shaftTop(float x) {
  return ${CEILING.high.toFixed(3)} - ${CEILING.fall.toFixed(4)} * (x - ${CEILING.from.toFixed(3)});
}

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
  float ceiling = upstairs ? inShaft(p) ? shaftTop(p.x) : 6.63 : 3.16;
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

/** Lamplight that falls out of the windows at night. */
vec3 spill(vec3 p, vec3 n) {
  float sum = 0.;
  for (int i = 0; i < OPENINGS; i++) {
    vec4 o = uOpening[i], f = uFacing[i];
    if ((p.z > 3.25) != (o.z > 3.2)) continue;
    float share = (o.y - o.x) * (o.w - o.z) / 3.;
    for (int k = 0; k < 3; k++) {
      float u = mix(o.x, o.y, (float(k) + .5) / 3.), z = (o.z + o.w) * .5;
      vec3 to = (abs(f.y) > .5 ? vec3(f.x, u, z) : vec3(u, f.x, z)) - p;
      float d = length(to);
      to /= d;
      sum += share * max(0., .8 * dot(n, to) + .2) * max(0., dot(vec3(f.yz, 0.), to)) / (d * d + .7);
    }
  }
  return vec3(1., .76, .48) * 1.5 * sum;
}

#define OUTDOOR ${OUTDOOR_LAMPS.length}
uniform vec4 uOutdoor[OUTDOOR];

/** Light of the lamps in the yard and on the balcony. The balcony keeps it apart, except in front of the house. */
vec3 yardLight(vec3 p, vec3 n) {
  float sum = 0.;
  for (int i = 0; i < OUTDOOR; i++) {
    vec4 lamp = uOutdoor[i];
    if ((p.z > 3.18) != (lamp.z > 3.18) && lamp.y > -.5) continue;
    vec3 to = lamp.xyz - p;
    float d2 = dot(to, to);
    sum += lamp.w * max(0., .9 * dot(n, to) / sqrt(d2) + .1) / (d2 + .35);
  }
  return vec3(1., .77, .5) * 1.7 * sum;
}

/** Warm light around the lamps of a room, and a little of it everywhere. */
vec3 lamplight(vec3 p, vec3 n) {
  vec2 at = (p.xy + n.xy * .12 - vec2(${HEIGHTS.origin[0].toFixed(2)}, ${HEIGHTS.origin[1].toFixed(2)})) / vec2(${HEIGHTS.size[0].toFixed(2)}, ${HEIGHTS.size[1].toFixed(2)});
  vec2 both = textureLod(uPools, at, 1.5).rg;
  float pool = uReady > .5 ? (p.z > 3.25 ? both.g : both.r) : .4;
  return vec3(1., .81, .59) * (1. + 3. * pool) * (n.z < 0. ? 1. + .25 * n.z : 1.);
}

// The limits at the back lie behind the leaves of the yard doors, whose faces would flicker right on them.
bool isIndoors(vec3 p) {
  // The closed shutter stands a little further out than the walls.
  // The garage starts further back than the rooms beside and above it.
  float recess = p.x < .34 && p.z < 3.17 ? ${GARAGE_RECESS} : p.z < 3.17 ? ${LIVING_RECESS} : 0.;
  bool front = p.x > ${(SIDES[0] - 0.02).toFixed(3)} && p.x < ${(SIDES[1] + 0.02).toFixed(3)} && p.y - recess > (uShut > .5 && p.x < -.6 && p.z < 2.75 ? 1.01 : uNight > .5 && p.z < 3.1 ? 1.045 : 1.08) && p.y < (p.x < .34 ? ${(BACKS.left - 0.13).toFixed(2)} : ${(BACKS.right - 0.1).toFixed(2)});
  bool rear = p.x > ${(BACKS.x + 0.13).toFixed(2)} && p.x < .34 && p.y > 12. && p.y < ${(BACKS.kitchen - 0.1).toFixed(2)};
  return (front || rear) && p.z > .1 && p.z < 6.64 || inShaft(p) && p.z > 6. && p.z < shaftTop(p.x);
}
`;

const LIGHT = `#include <lights_fragment_begin>
{
  vec3 facing = inverseTransformDirection(normal, viewMatrix);
  vec3 spot = vIndoor + facing * .03;
  if (isIndoors(spot)) {
    float open = 1. - .72 * uReady * indoorOcclusion(vIndoor, facing, spot.z > 3.25);
    if (uNight > .5) {
      irradiance = lamplight(spot, facing) * mix(open, sqrt(open), .25);
      reflectedLight.directDiffuse *= .2;
    } else {
      // Large, warm light from above that the walls and the floor pass on.
      vec3 soft = vec3(1., .968, .915) * (facing.z < 0. ? 3.45 - .8 * facing.z : 3.45 + .1 * facing.z);
      float share = mix(open, sqrt(open), .25);
      vec3 total = soft * share + daylight(spot, facing) * sqrt(share);
      // Rolls off towards white instead of cutting off.
      total /= pow(1. + pow(total / 4.6, vec3(4.)), vec3(.25));
      irradiance = mix(irradiance * share, total, uLamps);
      reflectedLight.directDiffuse *= mix(1., .6, uLamps);
    }
  } else if (uNight > .5) irradiance += spill(spot, facing) + yardLight(spot, facing);
}`;

/** Bulbs and lamp shades shine at night. */
const GLOW = `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .84, .6) * 1.1 * uNight * vGlow;`;

/** Soft light inside the house: an even warm glow with gentle shadows in corners and around furniture. */
export function createIndoorLight(model: Model) {
  const uniforms = {
    uHeights: { value: null as T.Texture | null },
    uPools: { value: null as T.Texture | null },
    uLamps: { value: 1 },
    uNight: { value: 0 },
    uShut: { value: 0 },
    uOutdoor: { value: OUTDOOR_LAMPS.map(({ at, strength }) => new T.Vector4(...at, strength)) },
    uReady: { value: 0 },
    uOpening: { value: DAYLIGHT.map(({ at, z }) => new T.Vector4(...at, ...z)) },
    uFacing: { value: DAYLIGHT.map(({ wall, inwards, lights }) => new T.Vector4(wall, ...inwards, lights)) },
    uRoom: { value: DAYLIGHT.map(({ room }) => new T.Vector4(...room.x, ...room.y)) },
    uSunny: { value: DAYLIGHT.map(({ sunny }) => Number(sunny)) },
  };
  let heights: Uint8Array<ArrayBuffer> | undefined;

  function mapTexture(data: Uint8Array<ArrayBuffer>) {
    const texture = new T.DataTexture(data, HEIGHTS.columns, HEIGHTS.rows, T.RGFormat);
    texture.minFilter = T.LinearMipmapLinearFilter;
    texture.magFilter = T.LinearFilter;
    texture.generateMipmaps = true;
    texture.unpackAlignment = 1;
    texture.needsUpdate = true;
    return texture;
  }

  /** Works out the light of the lamps when it is first needed for these heights. */
  function lightLamps() {
    if (uniforms.uNight.value && heights) uniforms.uPools.value ??= mapTexture(lampLight(model, heights));
  }

  return {
    /** Adds the light to a lit material, after any shader change of its own. */
    apply(material: T.Material) {
      const own = material.onBeforeCompile;
      material.onBeforeCompile = (shader, renderer) => {
        own.call(material, shader, renderer);
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = `attribute float glow, stone;\nvarying vec3 vIndoor;\nvarying float vGlow, vStone;\n${shader.vertexShader.replace('#include <begin_vertex>', VERTEX)}`;
        shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${HEADER}${TERRAZZO_HEADER}`).replace('#include <normal_fragment_maps>', TERRAZZO).replace('#include <lights_fragment_begin>', LIGHT).replace('#include <emissivemap_fragment>', GLOW);
      };
    },
    setLamps(on: boolean) {
      uniforms.uLamps.value = on ? 1 : 0;
    },
    setHeights(map: WalkMap) {
      heights = map.heights();
      uniforms.uHeights.value?.dispose();
      uniforms.uPools.value?.dispose();
      uniforms.uPools.value = null;
      uniforms.uHeights.value = mapTexture(heights);
      uniforms.uReady.value = 1;
      lightLamps();
    },
    setNight(on: boolean) {
      uniforms.uNight.value = on ? 1 : 0;
      lightLamps();
    },
    /** Daylight and lamplight pass below the shutter: 0 is open and 1 closed. */
    setShutter(closed: number) {
      uniforms.uShut.value = closed;
      // The garage is the first of the openings.
      const [low, high] = DAYLIGHT[0].z;
      uniforms.uOpening.value[0].setZ(low).setW(high - (high - low) * closed);
    },
    dispose() {
      uniforms.uHeights.value?.dispose();
      uniforms.uPools.value?.dispose();
    },
  };
}
