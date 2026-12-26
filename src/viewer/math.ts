export type Vec3 = [number, number, number];

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a: Vec3, t: number): Vec3 => [a[0] * t, a[1] * t, a[2] * t];
export const sub = (a: Vec3, b: Vec3): Vec3 => add(a, mul(b, -1));
export const len = (a: number[]) => Math.hypot(...a);
export const cross = ([x, y, z]: Vec3, [u, v, w]: Vec3): Vec3 => [y * w - z * v, z * u - x * w, x * v - y * u];
export const clamp = (v: number, low: number, high: number) => Math.max(low, Math.min(high, v));
