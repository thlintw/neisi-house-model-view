/** Off-white of the V16 front walls in its baked shades, and of the rebuilt wall behind the balcony. */
const WALL = new Set([0xf5f0e3, 0xd4cfc4, 0xcdc9be, 0xb5b1a8, 0x9e9b92, 0xc6bfb2]);
/** Turns that off-white into plain white paint. */
const PAINT = [1.11, 1.135, 1.185];
const PARTS = ['main', 'beam', 'upper', 'roof', 'front'];

/**
 * Paints the front of the house white: the ground floor, the balcony, the wall behind it and the parapet. Returns
 * a 1 for each triangle that shows the stone chips under the paint.
 */
export function paintFront(points: Float32Array, faces: Uint32Array, parts: Record<string, [number, number]>): Uint8Array {
  const stone = new Uint8Array(faces.length / 4);
  for (const name of PARTS)
    for (let i = parts[name][0]; i < parts[name][1]; i += 4) {
      const c = faces[i + 3];
      const rgb = [c & 255, (c >> 8) & 255, (c >> 16) & 255];
      if (!WALL.has((rgb[0] << 16) | (rgb[1] << 8) | rgb[2])) continue;
      // Only what starts at the outside: the room side of the ground floor wall lies at 1.03. The beam is the deepest part.
      const y = [0, 1, 2].map((k) => points[faces[i + k] + 1]);
      // The side of the step with the front door faces the porch as well.
      const porch = [0, 1, 2].every((k) => points[faces[i + k]] < 0.34 && points[faces[i + k]] > 0.25) && (name === 'front' || name === 'upper');
      if ((Math.min(...y) > 1.02 && !porch) || Math.min(...y) < -0.6 || Math.max(...y) > 2.51) continue;
      const [r, g, b] = rgb.map((value, k) => Math.min(255, Math.round(value * PAINT[k])));
      faces[i + 3] = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;
      stone[i / 4] = 1;
    }
  return stone;
}

export const TERRAZZO_HEADER = `
varying float vStone;

vec2 chipHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}

float chipNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(chipHash(i).x, chipHash(i + vec2(1., 0.)).x, f.x), mix(chipHash(i + vec2(0., 1.)).x, chipHash(i + 1.).x, f.x), f.y);
}

/** Stone chips below the paint: xy is the slope of the surface, z the tone of the chip and w whether there is one. */
vec4 chips(vec2 p) {
  vec2 cell = floor(p), f = fract(p), near = vec2(0.), next = vec2(0.), id = vec2(0.);
  float a = 9., b = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y), h = chipHash(cell + o), to = o + .1 + .8 * h - f;
    float d = dot(to, to);
    if (d < a) { b = a; next = near; a = d; near = to; id = cell + o; }
    else if (d < b) { b = d; next = to; }
  }
  vec2 across = normalize(next - near + 1e-5);
  vec2 h = chipHash(id + 7.3);
  // A chip is a rounded piece of its cell, large or small, with the plain ground around it.
  float inside = min(dot(.5 * (near + next), across) - .05, .22 + .36 * h.x - sqrt(a));
  float body = smoothstep(-.03, .07, inside);
  float rim = body * (1. - smoothstep(.05, .2, inside));
  return vec4(-normalize(near + 1e-5) * rim, h.y, body);
}
`;

/** Slightly uneven white paint over stone chips. The chips fade out where they get smaller than a pixel. */
export const TERRAZZO = `#include <normal_fragment_maps>
if (vStone > .5) {
  vec3 side = inverseTransformDirection(normal, viewMatrix), flatness = abs(side);
  vec3 u = flatness.x > max(flatness.y, flatness.z) ? vec3(0., 1., 0.) : vec3(1., 0., 0.);
  vec3 v = flatness.z > max(flatness.x, flatness.y) ? vec3(0., 1., 0.) : vec3(0., 0., 1.);
  vec2 at = vec2(dot(vIndoor, u), dot(vIndoor, v));
  float pixel = max(length(dFdx(at)), length(dFdy(at)));
  vec2 slope = vec2(0.);
  float tone = 1. + .05 * (chipNoise(at * 2.3) - .5) + .05 * (chipNoise(at * 9.) - .5);
  // Chips of up to 2.5 cm, and fine ones of 1 cm between them.
  for (int i = 0; i < 2; i++) {
    float size = i == 0 ? .026 : .011;
    float seen = 1. - smoothstep(.3 * size, 1.1 * size, pixel);
    if (seen <= 0.) continue;
    vec4 chip = chips(at / size + float(i) * 17.);
    slope += chip.xy * seen * (i == 0 ? .22 : .14);
    tone += seen * chip.w * (chip.z < .3 ? .02 : chip.z < .85 ? -.05 : -.13);
  }
  diffuseColor.rgb *= tone;
  normal = normalize(normal + (viewMatrix * vec4(u * slope.x + v * slope.y, 0.)).xyz);
}`;
