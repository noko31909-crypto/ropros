/** Small column-major 4×4 matrix helpers for the WebGL arena (no dependencies, pure, tested). */
import type { V3 } from "../render3d.ts";

export type M4 = Float32Array;
export type Plane = [number, number, number, number];

export const identity = (): M4 => { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; };

/** a × b (apply b first, then a). */
export function mul(a: M4, b: M4): M4 {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + r]! * b[c * 4 + k]!;
    o[c * 4 + r] = s;
  }
  return o;
}

export function perspective(fovy: number, aspect: number, near: number, far: number): M4 {
  const f = 1 / Math.tan(fovy / 2), m = new Float32Array(16);
  m[0] = f / aspect; m[5] = f; m[10] = (far + near) / (near - far); m[11] = -1; m[14] = (2 * far * near) / (near - far);
  return m;
}

export function ortho(l: number, r: number, b: number, t: number, n: number, f: number): M4 {
  const m = identity();
  m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[10] = -2 / (f - n);
  m[12] = -(r + l) / (r - l); m[13] = -(t + b) / (t - b); m[14] = -(f + n) / (f - n);
  return m;
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** A view matrix looking from `eye` at `target`; `up` is swapped when it is parallel to the view. */
export function lookAt(eye: V3, target: V3, up: V3 = [0, 0, 1]): M4 {
  const f = norm(sub(target, eye));
  let u = up;
  if (Math.abs(dot(f, norm(u))) > 0.995) u = Math.abs(f[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  const s = norm(cross(f, u)), v = cross(s, f);
  const m = identity();
  m[0] = s[0]; m[4] = s[1]; m[8] = s[2];
  m[1] = v[0]; m[5] = v[1]; m[9] = v[2];
  m[2] = -f[0]; m[6] = -f[1]; m[10] = -f[2];
  m[12] = -dot(s, eye); m[13] = -dot(v, eye); m[14] = dot(f, eye);
  return m;
}

export const translate = (x: number, y: number, z: number): M4 => { const m = identity(); m[12] = x; m[13] = y; m[14] = z; return m; };
export const rotZ = (a: number): M4 => { const m = identity(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[1] = s; m[4] = -s; m[5] = c; return m; };
export const rotY = (a: number): M4 => { const m = identity(), c = Math.cos(a), s = Math.sin(a); m[0] = c; m[2] = -s; m[8] = s; m[10] = c; return m; };
export const rotX = (a: number): M4 => { const m = identity(), c = Math.cos(a), s = Math.sin(a); m[5] = c; m[6] = s; m[9] = -s; m[10] = c; return m; };
export const scale = (x: number, y: number, z: number): M4 => { const m = identity(); m[0] = x; m[5] = y; m[10] = z; return m; };

/** Point × matrix with the perspective divide. */
export function transformPoint(m: M4, p: V3): V3 {
  const x = m[0]! * p[0] + m[4]! * p[1] + m[8]! * p[2] + m[12]!;
  const y = m[1]! * p[0] + m[5]! * p[1] + m[9]! * p[2] + m[13]!;
  const z = m[2]! * p[0] + m[6]! * p[1] + m[10]! * p[2] + m[14]!;
  const w = m[3]! * p[0] + m[7]! * p[1] + m[11]! * p[2] + m[15]!;
  return w === 1 || w === 0 ? [x, y, z] : [x / w, y / w, z / w];
}
/** Direction × matrix (no translation). */
export const transformDir = (m: M4, d: V3): V3 => [
  m[0]! * d[0] + m[4]! * d[1] + m[8]! * d[2], m[1]! * d[0] + m[5]! * d[1] + m[9]! * d[2], m[2]! * d[0] + m[6]! * d[1] + m[10]! * d[2],
];

/** The six clip planes (left, right, bottom, top, near, far) of a view-projection matrix, normalised, pointing inwards. */
export function frustumPlanes(vp: M4): Plane[] {
  const row = (r: number): [number, number, number, number] => [vp[r]!, vp[4 + r]!, vp[8 + r]!, vp[12 + r]!];
  const r0 = row(0), r1 = row(1), r2 = row(2), r3 = row(3);
  const planes: Plane[] = [];
  for (const [a, s] of [[r0, 1], [r0, -1], [r1, 1], [r1, -1], [r2, 1], [r2, -1]] as const) {
    const p: Plane = [r3[0] + s * a[0], r3[1] + s * a[1], r3[2] + s * a[2], r3[3] + s * a[3]];
    const l = Math.hypot(p[0], p[1], p[2]) || 1;
    planes.push([p[0] / l, p[1] / l, p[2] / l, p[3] / l]);
  }
  return planes;
}

/** True when a bounding sphere is at least partly inside the frustum. */
export const sphereVisible = (planes: Plane[], c: V3, r: number) => planes.every((p) => p[0] * c[0] + p[1] * c[1] + p[2] * c[2] + p[3] >= -r);

/**
 * An orthographic light camera that just contains `pts`, seen along `toLight` (the direction towards the light).
 * Returns the view-projection matrix that maps every point into the [-1, 1] cube, plus the depth span in metres.
 */
export function fitShadowCamera(toLight: V3, pts: V3[], pad = 0.05): { vp: M4; depth: number; texelWorld: (size: number) => number } {
  const L = norm(toLight);
  let cx = 0, cy = 0, cz = 0;
  for (const p of pts) { cx += p[0]; cy += p[1]; cz += p[2]; }
  const c: V3 = [cx / pts.length, cy / pts.length, cz / pts.length];
  const view = lookAt([c[0] + L[0] * 10, c[1] + L[1] * 10, c[2] + L[2] * 10], c, Math.abs(L[2]) > 0.95 ? [0, 1, 0] : [0, 0, 1]);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const p of pts) {
    const q = transformPoint(view, p);
    x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); z0 = Math.min(z0, q[2]); z1 = Math.max(z1, q[2]);
  }
  const proj = ortho(x0 - pad, x1 + pad, y0 - pad, y1 + pad, -z1 - pad, -z0 + pad);
  const w = Math.max(x1 - x0, y1 - y0) + 2 * pad;
  return { vp: mul(proj, view), depth: z1 - z0 + 2 * pad, texelWorld: (size) => w / size };
}

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
/** Smooth ease in and out on 0…1. */
export const ease = (k: number) => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
