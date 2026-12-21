/** Mesh helpers for the workshop: bevelled slabs, turned parts and smooth cables on top of the shared MeshBuilder. */
import type { V3 } from "../ftc/sim/render3d.ts";
import { MeshBuilder, type Color, type Mat } from "../ftc/sim/gl/mesh.ts";

/** Material: metalness, roughness, glow, texture (0 none, 1 decal atlas, 2 meter screen, 3 bench mat, 4 floor, 5 soft disc, 6 ring). */
export const M = {
  matte: [0, 0.85, 0, 0], plastic: [0, 0.42, 0, 0], gloss: [0, 0.16, 0, 0], cable: [0, 0.55, 0, 0], rubber: [0, 0.9, 0, 0], pcb: [0, 0.34, 0, 0],
  steel: [1, 0.28, 0, 0], brushed: [1, 0.45, 0, 0], gold: [1, 0.24, 0, 0], acrylic: [0, 0.1, 0, 0],
  glow: [0, 1, 1, 0], decal: [0, 0.45, 0, 1], screen: [0, 0.2, 0.9, 2], mat: [0, 0.8, 0, 3], floor: [0, 0.6, 0, 4], sprite: [0, 1, 1, 5],
} as const satisfies Record<string, Mat>;

type P2 = [number, number];
/** A rounded rectangle, counter-clockwise, centred on (cx, cy). */
export function rounded(w: number, h: number, r: number, cx = 0, cy = 0, seg = 5): P2[] {
  const pts: P2[] = [], a = w / 2 - r, b = h / 2 - r;
  for (const [sx, sy, t0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const) {
    for (let i = 0; i <= seg; i++) { const t = (t0 + i / seg) * Math.PI / 2; pts.push([cx + sx * a + Math.cos(t) * r, cy + sy * b + Math.sin(t) * r]); }
  }
  return pts;
}
export function circle(r: number, cx = 0, cy = 0, seg = 20): P2[] {
  return Array.from({ length: seg }, (_, i) => { const t = (i / seg) * Math.PI * 2; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r] as P2; });
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class Shape extends MeshBuilder {
  /** A convex outline pushed up from z0 to z1 with a bevelled top edge (and bottom cap). Side normals are smooth. */
  slab(o: P2[], z0: number, z1: number, col: Color, m: Mat, bevel = 0.4, top?: Color, topM?: Mat) {
    const n = o.length;
    let cx = 0, cy = 0;
    for (const p of o) { cx += p[0] / n; cy += p[1] / n; }
    const nr = o.map((p, i): P2 => {
      const a = o[(i + n - 1) % n]!, b = o[(i + 1) % n]!;
      const x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1;
      return [x / l, y / l];
    });
    const b = Math.min(bevel, (z1 - z0) * 0.49);
    const inner = o.map((p, i): P2 => [p[0] - nr[i]![0] * b, p[1] - nr[i]![1] * b]);
    const s = Math.SQRT1_2;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, A = o[i]!, B = o[j]!, a = inner[i]!, c = inner[j]!, na = nr[i]!, nb = nr[j]!;
      const N1: V3 = [na[0], na[1], 0], N2: V3 = [nb[0], nb[1], 0];
      const p0: V3 = [A[0], A[1], z0], p1: V3 = [B[0], B[1], z0], p2: V3 = [B[0], B[1], z1 - b], p3: V3 = [A[0], A[1], z1 - b];
      const q2: V3 = [c[0], c[1], z1], q3: V3 = [a[0], a[1], z1];
      const v = (p: V3, nn: V3, k: Color = col) => this.vertex(p, nn, k, [0, 0], m);
      v(p0, N1); v(p1, N2); v(p2, N2); v(p0, N1); v(p2, N2); v(p3, N1);
      if (b > 0) {
        const S1: V3 = [na[0] * s, na[1] * s, s], S2: V3 = [nb[0] * s, nb[1] * s, s];
        v(p3, S1); v(p2, S2); v(q2, S2); v(p3, S1); v(q2, S2); v(q3, S1);
      }
      const t = top ?? col, tm = topM ?? m;
      this.vertex([cx, cy, z1], [0, 0, 1], t, [0, 0], tm); this.vertex(q3, [0, 0, 1], t, [0, 0], tm); this.vertex(q2, [0, 0, 1], t, [0, 0], tm);
      this.vertex([cx, cy, z0], [0, 0, -1], col, [0, 0], m); this.vertex(p1, [0, 0, -1], col, [0, 0], m); this.vertex(p0, [0, 0, -1], col, [0, 0], m);
    }
  }

  /** A bevelled block from its centre and size. */
  block(cx: number, cy: number, z0: number, w: number, h: number, t: number, col: Color, m: Mat, r = 0.8, bevel = 0.4, top?: Color, topM?: Mat) {
    this.slab(rounded(w, h, Math.min(r, w / 2 - 0.01, h / 2 - 0.01), cx, cy, r > 2 ? 6 : 3), z0, z0 + t, col, m, bevel, top, topM);
  }

  /** A turned part around the local z axis at (cx, cy): profile points are [radius, height] from bottom to top. */
  turn(cx: number, cy: number, profile: P2[], seg: number, col: Color, m: Mat, smooth = false) {
    const at = (r: number, t: number, z: number): V3 => [cx + r * Math.cos(t), cy + r * Math.sin(t), z];
    const nrm = (k: number): P2 => { const [a, b] = [profile[k]!, profile[k + 1]!]; const x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    for (let k = 0; k + 1 < profile.length; k++) {
      const [r0, z0] = profile[k]!, [r1, z1] = profile[k + 1]!;
      const n = nrm(k), nPrev = smooth && k > 0 ? nrm(k - 1) : n, nNext = smooth && k + 2 < profile.length ? nrm(k + 1) : n;
      const n0: P2 = [n[0] + nPrev[0], n[1] + nPrev[1]], n1: P2 = [n[0] + nNext[0], n[1] + nNext[1]];
      for (let i = 0; i < seg; i++) {
        const t0 = (i / seg) * Math.PI * 2, t1 = ((i + 1) / seg) * Math.PI * 2;
        const N = (q: P2, t: number): V3 => unit([q[0] * Math.cos(t), q[0] * Math.sin(t), q[1]]);
        const a = at(r0, t0, z0), b = at(r0, t1, z0), c = at(r1, t1, z1), d = at(r1, t0, z1);
        const v = (p: V3, nn: V3) => this.vertex(p, nn, col, [0, 0], m);
        if (r0 > 1e-6) { v(a, N(n0, t0)); v(b, N(n0, t1)); v(c, N(n1, t1)); }
        if (r1 > 1e-6) { v(a, N(n0, t0)); v(c, N(n1, t1)); v(d, N(n1, t0)); }
      }
    }
  }

  /** A smooth cable through points. */
  tube(pts: V3[], r: number, seg: number, col: Color, m: Mat) {
    const n = pts.length;
    if (n < 2) return;
    let s1: V3 | null = null;
    const rings: { p: V3; d: V3[] }[] = [];
    for (let i = 0; i < n; i++) {
      const ax = unit(sub(pts[Math.min(n - 1, i + 1)]!, pts[Math.max(0, i - 1)]!));
      const prev: V3 = s1 ?? (Math.abs(ax[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]);
      const s2 = unit(cross(ax, prev));
      s1 = unit(cross(s2, ax));
      const u = s1;
      rings.push({ p: pts[i]!, d: Array.from({ length: seg }, (_, k): V3 => { const t = (k / seg) * Math.PI * 2; return add([u[0] * Math.cos(t), u[1] * Math.cos(t), u[2] * Math.cos(t)], s2, Math.sin(t)); }) });
    }
    for (let i = 0; i + 1 < n; i++) for (let k = 0; k < seg; k++) {
      const A = rings[i]!, B = rings[i + 1]!, j = (k + 1) % seg;
      const v = (R: { p: V3; d: V3[] }, q: number) => this.vertex(add(R.p, R.d[q]!, r), R.d[q]!, col, [0, 0], m);
      v(A, k); v(B, k); v(B, j); v(A, k); v(B, j); v(A, j);
    }
  }

  /** A flat printed decal: a horizontal rectangle showing an atlas region [u0, v0, u1, v1]. */
  decal(cx: number, cy: number, z: number, w: number, h: number, under: Color, uv: readonly [number, number, number, number], m: Mat = M.decal) {
    this.quad([cx - w / 2, cy - h / 2, z], [cx + w / 2, cy - h / 2, z], [cx + w / 2, cy + h / 2, z], [cx - w / 2, cy + h / 2, z], under, m, [uv[0], uv[1], uv[2], uv[3]]);
  }
}

/** Points on a cubic Bézier. */
export function bezier(a: V3, b: V3, c: V3, d: V3, n: number): V3[] {
  return Array.from({ length: n + 1 }, (_, i): V3 => {
    const t = i / n, u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t] as const;
    return [0, 1, 2].map((j) => a[j]! * k[0] + b[j]! * k[1] + c[j]! * k[2] + d[j]! * k[3]) as V3;
  });
}
