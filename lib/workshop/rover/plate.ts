/** Flat plates with holes (laser-cut decks and brackets): outline helpers and an ear-clipping triangulator. Pure. */
import type { V3 } from "../../ftc/sim/render3d.ts";
import type { Color, Mat } from "../../ftc/sim/gl/mesh.ts";
import type { Shape } from "../shapes.ts";

export type P2 = [number, number];
const cross = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
export const areaOf = (p: P2[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]!; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

/** Rounds every corner of a polygon with radius `r` (less where the sides are short). */
export function fillet(p: P2[], r: number, seg = 5): P2[] {
  const out: P2[] = [], n = p.length;
  for (let i = 0; i < n; i++) {
    const a = p[(i + n - 1) % n]!, b = p[i]!, c = p[(i + 1) % n]!;
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, la * 0.45, lc * 0.45);
    const s: P2 = [b[0] + ((a[0] - b[0]) / la) * k, b[1] + ((a[1] - b[1]) / la) * k], e: P2 = [b[0] + ((c[0] - b[0]) / lc) * k, b[1] + ((c[1] - b[1]) / lc) * k];
    for (let j = 0; j <= seg; j++) { const t = j / seg, u = 1 - t; out.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]); }
  }
  return out;
}

const inside = (p: P2, a: P2, b: P2, c: P2) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
const same = (a: P2, b: P2) => a[0] === b[0] && a[1] === b[1];
const hits = (a: P2, b: P2, c: P2, d: P2) => cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;

/** Triangles covering a counter-clockwise outline minus its holes (any winding). */
export function triangulate(outer: P2[], holes: P2[][]): [P2, P2, P2][] {
  let poly = [...outer];
  const rest = holes.map((h) => (areaOf(h) > 0 ? [...h].reverse() : [...h])).sort((a, b) => Math.max(...b.map((p) => p[0])) - Math.max(...a.map((p) => p[0])));
  while (rest.length) {
    const hole = rest.shift()!, m = hole.reduce((k, p, i) => (p[0] > hole[k]![0] ? i : k), 0), from = hole[m]!;
    // The nearest corner that sees the hole's rightmost point.
    const order = poly.map((p, i) => [Math.hypot(p[0] - from[0], p[1] - from[1]), i] as const).sort((a, b) => a[0] - b[0]);
    const walls = [poly, hole, ...rest];
    const at = order.find(([, i]) => walls.every((w) => w.every((p, k) => !hits(from, poly[i]!, p, w[(k + 1) % w.length]!))) && (() => {
      const a = poly[(i + poly.length - 1) % poly.length]!, b = poly[i]!, c = poly[(i + 1) % poly.length]!;
      return cross(a, b, c) >= 0 ? cross(a, b, from) >= 0 && cross(b, c, from) >= 0 : cross(a, b, from) >= 0 || cross(b, c, from) >= 0;
    })())?.[1] ?? order[0]![1];
    poly = [...poly.slice(0, at + 1), ...hole.slice(m), ...hole.slice(0, m + 1), ...poly.slice(at)];
  }
  const out: [P2, P2, P2][] = [];
  let i = 0, miss = 0;
  while (poly.length > 3 && miss <= poly.length) {
    const n = poly.length, a = poly[(i + n - 1) % n]!, b = poly[i % n]!, c = poly[(i + 1) % n]!;
    const ear = cross(a, b, c) > 1e-9 && poly.every((p) => same(p, a) || same(p, b) || same(p, c) || !inside(p, a, b, c));
    if (ear || Math.abs(cross(a, b, c)) <= 1e-9) { if (ear) out.push([a, b, c]); poly.splice(i % n, 1); miss = 0; i = i % n; } else { i = (i + 1) % n; miss++; }
  }
  if (poly.length === 3) out.push([poly[0]!, poly[1]!, poly[2]!]);
  return out;
}

/** A plate from z0 to z1 with cut-outs; the edges take their own colour (cut acrylic catches the light there). */
export function plate(s: Shape, outer: P2[], holes: P2[][], z0: number, z1: number, face: Color, edge: Color, m: Mat) {
  for (const [a, b, c] of triangulate(outer, holes)) {
    const at = (p: P2, z: number): V3 => [p[0], p[1], z];
    for (const p of [a, b, c]) s.vertex(at(p, z1), [0, 0, 1], face, [0, 0], m);
    for (const p of [a, c, b]) s.vertex(at(p, z0), [0, 0, -1], face, [0, 0], m);
  }
  const wall = (o: P2[]) => {
    const n = o.length, nr = o.map((_, i): P2 => { const a = o[(i + n - 1) % n]!, b = o[(i + 1) % n]!, x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = o[i]!, b = o[j]!, na: V3 = [nr[i]![0], nr[i]![1], 0], nb: V3 = [nr[j]![0], nr[j]![1], 0];
      const v = (p: P2, z: number, q: V3) => s.vertex([p[0], p[1], z], q, edge, [0, 0], m);
      v(a, z0, na); v(b, z0, nb); v(b, z1, nb); v(a, z0, na); v(b, z1, nb); v(a, z1, na);
      // A thin bright rim on both faces, where the light leaves the sheet.
      const w = 0.9, ai: P2 = [a[0] - nr[i]![0] * w, a[1] - nr[i]![1] * w], bi: P2 = [b[0] - nr[j]![0] * w, b[1] - nr[j]![1] * w];
      const f = (p: P2, z: number, k: number) => s.vertex([p[0], p[1], z], [0, 0, k], edge, [0, 0], m);
      f(a, z1 + 0.02, 1); f(b, z1 + 0.02, 1); f(bi, z1 + 0.02, 1); f(a, z1 + 0.02, 1); f(bi, z1 + 0.02, 1); f(ai, z1 + 0.02, 1);
    }
  };
  wall(outer);
  for (const h of holes) wall(areaOf(h) > 0 ? [...h].reverse() : h);
}
