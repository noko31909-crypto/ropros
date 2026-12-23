/** Camera helpers shared by the workshop scenes. */
import type { V3 } from "../ftc/sim/render3d.ts";

/** Distance and target that frame a set of points between controls covering `over` and `under` pixels of the canvas. */
export function fitPoints(pts: V3[], yaw: number, pitch: number, fov: number, pad: number, w: number, height: number, inset: readonly [number, number]): { target: V3; dist: number } {
  const h = Math.max(1, height), aspect = w / h, [over, under] = inset, free = Math.max(0.4, Math.min(1, (h - over - under) / h));
  const f: V3 = [-Math.cos(pitch) * Math.cos(yaw), -Math.cos(pitch) * Math.sin(yaw), -Math.sin(pitch)], r: V3 = [-Math.sin(yaw), Math.cos(yaw), 0];
  const up: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], ty = Math.tan(fov / 2), tx = ty * aspect;
  let target: V3 = pts.reduce<V3>((s, p) => add(s, p, 1 / pts.length), [0, 0, 0]), dist = 0;
  for (let k = 0; k < 5; k++) {
    dist = 0;
    const q = pts.map((p): V3 => { const d = add(p, target, -1); return [dot(d, r), dot(d, up), dot(d, f)]; });
    for (const [x, y, z] of q) dist = Math.max(dist, Math.abs(x) / tx - z, Math.abs(y) / (ty * free) - z);
    const xs = q.map(([x, , z]) => x / (dist + z)), ys = q.map(([, y, z]) => y / (dist + z));
    if (k < 4) target = add(add(target, r, ((Math.min(...xs) + Math.max(...xs)) / 2) * dist), up, ((Math.min(...ys) + Math.max(...ys)) / 2) * dist);
  }
  return { target: add(target, up, ((over - under) / h) * ty * dist * pad), dist: dist * pad };
}
