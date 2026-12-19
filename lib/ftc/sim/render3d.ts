/** A small software 3D renderer for <canvas> 2D: flat-shaded polygons, painter's algorithm, near-plane clipping. */
export type V3 = [number, number, number];
export type RGB = [number, number, number];
/** layer 0 = floor, 1 = markings on the floor, 2 = everything else (depth sorted). */
export type Face = { pts: V3[]; color: RGB; alpha?: number; layer?: 0 | 1 | 2; twoSided?: boolean; flat?: boolean; edge?: boolean };
export type Sprite = { p: V3; r: number; color: RGB };
export type Camera = { eye: V3; target: V3; fov: number; up?: V3 };

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const LIGHT = norm([0.35, -0.55, 0.85]);
const NEAR = 0.05;

export type View = { eye: V3; r: V3; u: V3; f: V3; focal: number; w: number; h: number };

export function makeView(cam: Camera, w: number, h: number, zoom = 1): View {
  const f = norm(sub(cam.target, cam.eye));
  let up: V3 = cam.up ?? [0, 0, 1];
  if (Math.abs(dot(f, up)) > 0.995) up = [0, 1, 0];
  const r = norm(cross(f, up));
  const u = cross(r, f);
  return { eye: cam.eye, r, u, f, focal: (h / 2 / Math.tan(cam.fov / 2)) * zoom, w, h };
}

/** Camera-space coordinates: [right, up, depth]. */
export function toCam(v: View, p: V3): V3 { const d = sub(p, v.eye); return [dot(d, v.r), dot(d, v.u), dot(d, v.f)]; }
export function project(v: View, c: V3): [number, number] { return [v.w / 2 + (c[0] / c[2]) * v.focal, v.h / 2 - (c[1] / c[2]) * v.focal]; }

function clipNear(poly: V3[]): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i]!, b = poly[(i + 1) % poly.length]!;
    const ain = a[2] >= NEAR, bin = b[2] >= NEAR;
    if (ain) out.push(a);
    if (ain !== bin) {
      const t = (NEAR - a[2]) / (b[2] - a[2]);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, NEAR]);
    }
  }
  return out;
}

const rgb = (c: RGB, k: number, a = 1) => {
  const r = Math.round(Math.min(255, c[0] * k)), g = Math.round(Math.min(255, c[1] * k)), b = Math.round(Math.min(255, c[2] * k));
  return a >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${a})`;
};

type Item = { depth: number; layer: number; draw: () => void };

export type RenderOpts = { background: string; edges: boolean; lite: boolean };

/** Draws the faces and sprites; returns how many items were drawn (for tests and the perf budget). */
export function render(ctx: CanvasRenderingContext2D, v: View, faces: Face[], sprites: Sprite[], o: RenderOpts): number {
  ctx.fillStyle = o.background;
  ctx.fillRect(0, 0, v.w, v.h);
  const items: Item[] = [];
  for (const face of faces) {
    const p0 = face.pts[0]!, p1 = face.pts[1]!, p2 = face.pts[2]!;
    const n = norm(cross(sub(p1, p0), sub(p2, p0)));
    const toEye = sub(v.eye, p0);
    const facing = dot(n, toEye);
    if (!face.twoSided && facing < 0) continue;
    const cam = face.pts.map((p) => toCam(v, p));
    const clipped = cam.every((c) => c[2] >= NEAR) ? cam : clipNear(cam);
    if (clipped.length < 3) continue;
    const scr = clipped.map((c) => project(v, c));
    let minx = Infinity, maxx = -Infinity, miny = Infinity, maxy = -Infinity;
    for (const [x, y] of scr) { if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y; }
    if (maxx < 0 || minx > v.w || maxy < 0 || miny > v.h) continue;
    const lambert = Math.abs(dot(facing < 0 ? [-n[0], -n[1], -n[2]] : n, LIGHT));
    const k = face.flat ? 1 : 0.62 + 0.48 * lambert;
    const fill = rgb(face.color, k, face.alpha ?? 1);
    const stroke = o.edges && face.edge !== false ? rgb(face.color, k * 0.6, Math.min(1, (face.alpha ?? 1) + 0.2)) : null;
    let depth = 0;
    for (const c of clipped) depth += c[2];
    depth /= clipped.length;
    items.push({
      depth, layer: face.layer ?? 2,
      draw: () => {
        ctx.beginPath();
        ctx.moveTo(scr[0]![0], scr[0]![1]);
        for (let i = 1; i < scr.length; i++) ctx.lineTo(scr[i]![0], scr[i]![1]);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
      },
    });
  }
  for (const s of sprites) {
    const c = toCam(v, s.p);
    if (c[2] < NEAR + s.r) continue;
    const [x, y] = project(v, c);
    const rad = (s.r / c[2]) * v.focal;
    if (x + rad < 0 || x - rad > v.w || y + rad < 0 || y - rad > v.h || rad < 0.4) continue;
    items.push({
      depth: c[2] - s.r, layer: 2,
      draw: () => {
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fillStyle = rgb(s.color, 0.78);
        ctx.fill();
        if (rad > 2) {
          ctx.beginPath();
          ctx.arc(x - rad * 0.18, y - rad * 0.2, rad * 0.68, 0, Math.PI * 2);
          ctx.fillStyle = rgb(s.color, 1.05);
          ctx.fill();
          if (!o.lite) {
            ctx.beginPath();
            ctx.arc(x - rad * 0.38, y - rad * 0.4, rad * 0.22, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(255,255,255,0.55)";
            ctx.fill();
          }
        }
      },
    });
  }
  items.sort((a, b) => a.layer - b.layer || (a.layer < 2 ? 0 : b.depth - a.depth));
  for (const it of items) it.draw();
  return items.length;
}

/* ---------- mesh helpers ---------- */

/** A box from its centre, half sizes and a yaw (radians, about z). Bottom face left out. */
export function box(c: V3, half: V3, color: RGB, yaw = 0, extra: Partial<Face> = {}): Face[] {
  const cs = Math.cos(yaw), sn = Math.sin(yaw);
  const pt = (sx: number, sy: number, sz: number): V3 => {
    const x = sx * half[0], y = sy * half[1];
    return [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs, c[2] + sz * half[2]];
  };
  const q = (a: V3, b: V3, d: V3, e: V3): Face => ({ pts: [a, b, d, e], color, ...extra });
  const [a, b, cc, d] = [pt(-1, -1, -1), pt(1, -1, -1), pt(1, 1, -1), pt(-1, 1, -1)];
  const [e, f, g, h] = [pt(-1, -1, 1), pt(1, -1, 1), pt(1, 1, 1), pt(-1, 1, 1)];
  return [q(e, f, g, h), q(a, b, f, e), q(b, cc, g, f), q(cc, d, h, g), q(d, a, e, h)];
}

/** A square beam between two points, of thickness t. */
export function beam(p: V3, q: V3, t: number, color: RGB, extra: Partial<Face> = {}): Face[] {
  const ax = norm(sub(q, p));
  const ref: V3 = Math.abs(ax[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  const s1 = norm(cross(ax, ref)), s2 = cross(ax, s1);
  const o = (pt: V3, a: number, b: number): V3 => [pt[0] + (s1[0] * a + s2[0] * b) * t / 2, pt[1] + (s1[1] * a + s2[1] * b) * t / 2, pt[2] + (s1[2] * a + s2[2] * b) * t / 2];
  const corners: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  const faces: Face[] = [];
  for (let i = 0; i < 4; i++) {
    const [a1, b1] = corners[i]!, [a2, b2] = corners[(i + 1) % 4]!;
    faces.push({ pts: [o(p, a1, b1), o(q, a1, b1), o(q, a2, b2), o(p, a2, b2)], color, twoSided: true, ...extra });
  }
  return faces;
}

/** A flat ring (annulus) in a horizontal plane, as n quads. */
export function ring(c: V3, r0: number, r1: number, n: number, color: RGB, extra: Partial<Face> = {}): Face[] {
  const faces: Face[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2;
    const P = (r: number, t: number): V3 => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t), c[2]];
    faces.push({ pts: [P(r0, a), P(r1, a), P(r1, b), P(r0, b)], color, twoSided: true, ...extra });
  }
  return faces;
}

/** A filled horizontal polygon (disc) of n sides. */
export function disc(c: V3, r: number, n: number, color: RGB, extra: Partial<Face> = {}): Face {
  return { pts: Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos((i / n) * Math.PI * 2), c[1] + r * Math.sin((i / n) * Math.PI * 2), c[2]] as V3), color, ...extra };
}

/* ---------- triangle meshes (for robot bodies imported from CAD) ---------- */

/** A triangle mesh: xyz triples, three indices per triangle, and a colour per triangle or one for the whole mesh. */
export type Mesh = { positions: ArrayLike<number>; indices: ArrayLike<number>; colors?: RGB[]; color: RGB };
export const MESH_TRIANGLE_BUDGET = 1500;

export const triangleCount = (m: Mesh) => Math.floor(m.indices.length / 3);

/** Axis-aligned bounds of a mesh. */
export function bounds(m: Mesh): { min: V3; max: V3 } {
  const min: V3 = [Infinity, Infinity, Infinity], max: V3 = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i + 2 < m.positions.length; i += 3) {
    for (let k = 0; k < 3; k++) { const v = m.positions[i + k]!; if (v < min[k]!) min[k] = v; if (v > max[k]!) max[k] = v; }
  }
  return { min, max };
}

/** A decimation step: returns a mesh with at most `target` triangles. Swappable, so a better simplifier can replace it. */
export type Decimator = (m: Mesh, target: number) => Mesh;

/** Vertex clustering: snaps vertices to a grid, drops collapsed triangles, and coarsens the grid until the mesh fits. */
export const clusterDecimate: Decimator = (m, target) => {
  if (triangleCount(m) <= target) return m;
  const { min, max } = bounds(m);
  const size = Math.max(max[0] - min[0], max[1] - min[1], max[2] - min[2]) || 1;
  for (let cells = 64; cells >= 2; cells = Math.floor(cells * 0.75)) {
    const step = size / cells;
    const map = new Map<string, number>();
    const pos: number[] = [], sums: number[] = [], counts: number[] = [];
    const remap: number[] = [];
    for (let i = 0; i * 3 + 2 < m.positions.length; i++) {
      const x = m.positions[i * 3]!, y = m.positions[i * 3 + 1]!, z = m.positions[i * 3 + 2]!;
      const key = `${Math.floor((x - min[0]) / step)},${Math.floor((y - min[1]) / step)},${Math.floor((z - min[2]) / step)}`;
      let id = map.get(key);
      if (id === undefined) { id = counts.length; map.set(key, id); sums.push(0, 0, 0); counts.push(0); }
      sums[id * 3]! += x; sums[id * 3 + 1]! += y; sums[id * 3 + 2]! += z; counts[id]! += 1;
      remap.push(id);
    }
    for (let id = 0; id < counts.length; id++) pos.push(sums[id * 3]! / counts[id]!, sums[id * 3 + 1]! / counts[id]!, sums[id * 3 + 2]! / counts[id]!);
    const idx: number[] = [], cols: RGB[] = [], seen = new Set<string>();
    for (let t = 0; t < triangleCount(m); t++) {
      const a = remap[m.indices[t * 3]!]!, b = remap[m.indices[t * 3 + 1]!]!, c = remap[m.indices[t * 3 + 2]!]!;
      if (a === b || b === c || a === c) continue;
      const key = [a, b, c].sort((p, q) => p - q).join(",");
      if (seen.has(key)) continue;
      seen.add(key);
      idx.push(a, b, c);
      if (m.colors) cols.push(m.colors[t] ?? m.color);
    }
    if (idx.length / 3 <= target) return { positions: pos, indices: idx, colors: m.colors ? cols : undefined, color: m.color };
  }
  return { positions: [], indices: [], color: m.color };
};

/** Mesh triangles as faces, moved by `place` (model → world), within the triangle budget. */
export function meshFaces(m: Mesh, place: (p: V3) => V3, budget = MESH_TRIANGLE_BUDGET, decimate: Decimator = clusterDecimate, extra: Partial<Face> = {}): Face[] {
  const mesh = triangleCount(m) > budget ? decimate(m, budget) : m;
  const world: V3[] = [];
  for (let i = 0; i * 3 + 2 < mesh.positions.length; i++) world.push(place([mesh.positions[i * 3]!, mesh.positions[i * 3 + 1]!, mesh.positions[i * 3 + 2]!]));
  const faces: Face[] = [];
  for (let t = 0; t < triangleCount(mesh); t++) {
    const a = world[mesh.indices[t * 3]!], b = world[mesh.indices[t * 3 + 1]!], c = world[mesh.indices[t * 3 + 2]!];
    if (!a || !b || !c) continue;
    faces.push({ pts: [a, b, c], color: mesh.colors?.[t] ?? mesh.color, twoSided: true, edge: false, ...extra });
  }
  return faces;
}
