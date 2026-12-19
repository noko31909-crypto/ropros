/** Interleaved vertex data for the WebGL arena: position, normal, colour, uv and material, built on the CPU. */
import type { Face, RGB, V3 } from "../render3d.ts";
import { transformDir, transformPoint, type M4 } from "./math.ts";

/** Floats per vertex: pos 3, normal 3, colour 4 (sRGB 0…1), uv 2, material 4 (specular, gloss, emissive, texture). */
export const STRIDE = 16;

/** Texture slots a material can read. `foam` is procedural (world-space tiles), the others are canvas textures. */
export const TEX = { none: 0, atlas: 1, board: 2, banner: 3, bumper: 4, foam: 5, tape: 6 } as const;

export type Mat = readonly [spec: number, gloss: number, emit: number, tex: number];
export const MAT = {
  matte: [0.06, 0.15, 0, 0],
  plastic: [0.35, 0.55, 0, 0],
  painted: [0.25, 0.45, 0, 0],
  metal: [0.85, 0.72, 0, 0],
  brushed: [0.6, 0.5, 0, 0],
  rubber: [0.08, 0.2, 0, 0],
  glossy: [1, 0.92, 0, 0],
  poly: [1, 0.95, 0, 0],
  foam: [0.04, 0.12, 0, TEX.foam],
  tape: [0.3, 0.42, 0, TEX.tape],
  glow: [0, 0, 1, 0],
  tag: [0.1, 0.3, 0, TEX.atlas],
  board: [0.2, 0.8, 0.92, TEX.board],
  banner: [0.12, 0.3, 0.18, TEX.banner],
  bumper: [0.12, 0.25, 0, TEX.bumper],
} as const satisfies Record<string, Mat>;

export type Color = RGB | [number, number, number, number];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class MeshBuilder {
  data: number[] = [];
  /** Model transform for everything added next (null = world space). */
  xf: M4 | null = null;

  get count() { return this.data.length / STRIDE; }

  vertex(p: V3, n: V3, c: Color, uv: [number, number], m: Mat) {
    const P = this.xf ? transformPoint(this.xf, p) : p;
    const N = this.xf ? norm(transformDir(this.xf, n)) : n;
    this.data.push(P[0], P[1], P[2], N[0], N[1], N[2], c[0] / 255, c[1] / 255, c[2] / 255, c.length > 3 ? (c as number[])[3]! : 1, uv[0], uv[1], m[0], m[1], m[2], m[3]);
  }

  tri(a: V3, b: V3, c: V3, col: Color, m: Mat, uv: [number, number][] = [[0, 0], [1, 0], [1, 1]]) {
    const n = norm(cross(sub(b, a), sub(c, a)));
    this.vertex(a, n, col, uv[0]!, m); this.vertex(b, n, col, uv[1]!, m); this.vertex(c, n, col, uv[2]!, m);
  }

  /** A quad a-b-c-d (counter-clockwise seen from the front); uv rect [u0, v0, u1, v1] maps a→(u0,v1), b→(u1,v1), c→(u1,v0), d→(u0,v0). */
  quad(a: V3, b: V3, c: V3, d: V3, col: Color, m: Mat, uv: [number, number, number, number] = [0, 0, 1, 1]) {
    const [u0, v0, u1, v1] = uv;
    this.tri(a, b, c, col, m, [[u0, v1], [u1, v1], [u1, v0]]);
    this.tri(a, c, d, col, m, [[u0, v1], [u1, v0], [u0, v0]]);
  }

  /** A convex polygon as a fan. */
  poly(pts: V3[], col: Color, m: Mat) { for (let i = 1; i + 1 < pts.length; i++) this.tri(pts[0]!, pts[i]!, pts[i + 1]!, col, m); }

  /** An axis-aligned box (in the current transform) from its centre and half sizes. `bottom` adds the underside. */
  box(c: V3, h: V3, col: Color, m: Mat, bottom = false) {
    const p = (x: number, y: number, z: number): V3 => [c[0] + x * h[0], c[1] + y * h[1], c[2] + z * h[2]];
    this.quad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), col, m);
    this.quad(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), col, m);
    this.quad(p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), p(1, -1, 1), col, m);
    this.quad(p(1, 1, -1), p(-1, 1, -1), p(-1, 1, 1), p(1, 1, 1), col, m);
    this.quad(p(-1, 1, -1), p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), col, m);
    if (bottom) this.quad(p(-1, 1, -1), p(1, 1, -1), p(1, -1, -1), p(-1, -1, -1), col, m);
  }

  /** A square beam between two points. */
  beam(a: V3, b: V3, t: number, col: Color, m: Mat) {
    const ax = norm(sub(b, a));
    const ref: V3 = Math.abs(ax[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const s1 = norm(cross(ax, ref)), s2 = cross(ax, s1);
    const o = (p: V3, i: number, j: number): V3 => [p[0] + (s1[0] * i + s2[0] * j) * t / 2, p[1] + (s1[1] * i + s2[1] * j) * t / 2, p[2] + (s1[2] * i + s2[2] * j) * t / 2];
    const k: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (let i = 0; i < 4; i++) {
      const [a1, b1] = k[i]!, [a2, b2] = k[(i + 1) % 4]!;
      this.quad(o(a, a2, b2), o(b, a2, b2), o(b, a1, b1), o(a, a1, b1), col, m);
    }
  }

  /** A cylinder between two points with smooth sides; `phase` turns it about its axis (for spinning parts). */
  cylinder(a: V3, b: V3, r: number, seg: number, col: Color, m: Mat, caps = true, phase = 0, capCol?: Color) {
    const ax = norm(sub(b, a));
    const ref: V3 = Math.abs(ax[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const s1 = norm(cross(ax, ref)), s2 = cross(ax, s1);
    const ring = (i: number): V3 => { const t = phase + (i / seg) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); return [s1[0] * c + s2[0] * s, s1[1] * c + s2[1] * s, s1[2] * c + s2[2] * s]; };
    const at = (p: V3, d: V3, k: number): V3 => [p[0] + d[0] * k, p[1] + d[1] * k, p[2] + d[2] * k];
    for (let i = 0; i < seg; i++) {
      const d0 = ring(i), d1 = ring(i + 1);
      const p0 = at(a, d0, r), p1 = at(a, d1, r), p2 = at(b, d1, r), p3 = at(b, d0, r);
      this.vertex(p0, d0, col, [0, 0], m); this.vertex(p2, d1, col, [1, 1], m); this.vertex(p3, d0, col, [0, 1], m);
      this.vertex(p0, d0, col, [0, 0], m); this.vertex(p1, d1, col, [1, 0], m); this.vertex(p2, d1, col, [1, 1], m);
      if (caps) {
        const cc = capCol ?? col;
        this.tri(b, p3, p2, cc, m);
        this.tri(a, p1, p0, cc, m);
      }
    }
  }

  /** A UV sphere with smooth normals. */
  sphere(c: V3, r: number, seg: number, col: Color, m: Mat) {
    const rings = Math.max(3, Math.round(seg / 2));
    const P = (i: number, j: number): V3 => {
      const th = (j / rings) * Math.PI, ph = (i / seg) * Math.PI * 2;
      return [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)];
    };
    const v = (d: V3) => this.vertex([c[0] + d[0] * r, c[1] + d[1] * r, c[2] + d[2] * r], d, col, [0, 0], m);
    for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
      const a = P(i, j), b = P(i + 1, j), d = P(i + 1, j + 1), e = P(i, j + 1);
      v(a); v(e); v(d); v(a); v(d); v(b);
    }
  }

  /** Faces from the shared scene builders (software renderer format). */
  faces(faces: Face[], m: Mat) {
    for (const f of faces) {
      const col: Color = [f.color[0], f.color[1], f.color[2], f.alpha ?? 1];
      this.poly(f.pts, col, m);
    }
  }

  toArray() { return new Float32Array(this.data); }
}

/** Splits a builder's triangles for back-to-front sorting: each with its centroid. */
export function splitTriangles(data: ArrayLike<number>): { c: V3; at: number }[] {
  const out: { c: V3; at: number }[] = [];
  for (let at = 0; at + STRIDE * 3 <= data.length; at += STRIDE * 3) {
    const c: V3 = [0, 0, 0];
    for (let k = 0; k < 3; k++) { c[0] += data[at + k * STRIDE]! / 3; c[1] += data[at + k * STRIDE + 1]! / 3; c[2] += data[at + k * STRIDE + 2]! / 3; }
    out.push({ c, at });
  }
  return out;
}

/** Bounding sphere of a vertex range. */
export function boundsOf(data: ArrayLike<number>, first = 0, count = data.length / STRIDE): { c: V3; r: number } {
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = first; i < first + count; i++) {
    const x = data[i * STRIDE]!, y = data[i * STRIDE + 1]!, z = data[i * STRIDE + 2]!;
    if (x < x0) x0 = x; if (y < y0) y0 = y; if (z < z0) z0 = z; if (x > x1) x1 = x; if (y > y1) y1 = y; if (z > z1) z1 = z;
  }
  return { c: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], r: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2 };
}
