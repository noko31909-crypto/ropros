/**
 * CAD robot import: STL (binary and ASCII), OBJ and GLB (glTF 2.0 binary) → a Mesh for prepareRobotModel.
 * Pure and synchronous parsing; decimation is async and yields to the page between chunks so the UI keeps responding.
 * Errors are MeshImportError with a code the UI translates. STEP is not supported: it needs a CAD kernel.
 */
import type { Mesh, RGB } from "./render3d.ts";
import type { ModelUnits } from "./robot-model.ts";

export type MeshFormat = "stl" | "obj" | "glb";
export type ImportErrorCode = "tooBig" | "tooManyTriangles" | "empty" | "malformed" | "unsupported" | "step" | "compressed" | "timeout";
export class MeshImportError extends Error {
  readonly code: ImportErrorCode;
  constructor(code: ImportErrorCode, detail = "") { super(detail ? `${code}: ${detail}` : code); this.code = code; this.name = "MeshImportError"; }
}

export const MAX_FILE_BYTES = 25 * 1024 * 1024;
export const MAX_TRIANGLES = 2_000_000;
/** Triangles kept after import. The renderer fits its own budget from these. */
export const IMPORT_TRIANGLES = 20_000;
export const PARSE_TIMEOUT_MS = 20_000;
const DEFAULT_COLOR: RGB = [176, 180, 196];

type Opts = { deadline?: number };
const clock = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
function guard(o: Opts, i: number) {
  if ((i & 0xffff) === 0 && o.deadline !== undefined && clock() > o.deadline) throw new MeshImportError("timeout");
}

/** The format from the file name, or from the content when the name says nothing. */
export function detectFormat(name: string, bytes: ArrayBuffer): MeshFormat | "step" | null {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  if (ext === "step" || ext === "stp") return "step";
  if (ext === "stl" || ext === "obj" || ext === "glb") return ext;
  const head = new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 256));
  const text = new TextDecoder().decode(head);
  if (bytes.byteLength >= 12 && new DataView(bytes).getUint32(0, true) === 0x46546c67) return "glb";
  if (text.startsWith("ISO-10303")) return "step";
  if (/^\s*solid[\s\S]*facet/.test(text) || isBinaryStl(bytes)) return "stl";
  if (/^\s*(#|v |o |g |mtllib)/m.test(text)) return "obj";
  return null;
}

const isBinaryStl = (b: ArrayBuffer) => b.byteLength >= 84 && 84 + new DataView(b).getUint32(80, true) * 50 === b.byteLength;

/** Parses a file into a mesh in its own units. Throws MeshImportError. */
export function parseMesh(bytes: ArrayBuffer, format: MeshFormat, o: Opts = { deadline: clock() + PARSE_TIMEOUT_MS }): Mesh {
  if (bytes.byteLength > MAX_FILE_BYTES) throw new MeshImportError("tooBig");
  if (bytes.byteLength === 0) throw new MeshImportError("empty");
  const mesh = format === "stl" ? parseStl(bytes, o) : format === "obj" ? parseObj(bytes, o) : parseGlb(bytes, o);
  return finish(mesh);
}

/** Drops triangles with a non-finite corner and checks the result is not empty. */
function finish(m: { positions: Float32Array; indices: Uint32Array; colors?: RGB[] }): Mesh {
  const p = m.positions, idx = m.indices;
  const keep: number[] = [];
  const ok = (v: number) => Number.isFinite(p[v * 3]!) && Number.isFinite(p[v * 3 + 1]!) && Number.isFinite(p[v * 3 + 2]!);
  for (let t = 0; t * 3 + 2 < idx.length; t++) {
    const a = idx[t * 3]!, b = idx[t * 3 + 1]!, c = idx[t * 3 + 2]!;
    if (a * 3 + 2 < p.length && b * 3 + 2 < p.length && c * 3 + 2 < p.length && ok(a) && ok(b) && ok(c)) keep.push(t);
  }
  if (keep.length === 0) throw new MeshImportError("empty");
  if (keep.length === idx.length / 3) return { positions: p, indices: idx, colors: m.colors, color: DEFAULT_COLOR };
  const out = new Uint32Array(keep.length * 3);
  keep.forEach((t, i) => { out[i * 3] = idx[t * 3]!; out[i * 3 + 1] = idx[t * 3 + 1]!; out[i * 3 + 2] = idx[t * 3 + 2]!; });
  return { positions: p, indices: out, colors: m.colors ? keep.map((t) => m.colors![t] ?? DEFAULT_COLOR) : undefined, color: DEFAULT_COLOR };
}

const sequential = (n: number) => { const a = new Uint32Array(n); for (let i = 0; i < n; i++) a[i] = i; return a; };

/* ---------- STL ---------- */
export function parseStl(bytes: ArrayBuffer, o: Opts = {}) {
  if (isBinaryStl(bytes)) {
    const dv = new DataView(bytes);
    const n = dv.getUint32(80, true);
    if (n > MAX_TRIANGLES) throw new MeshImportError("tooManyTriangles");
    const pos = new Float32Array(n * 9);
    for (let t = 0; t < n; t++) {
      guard(o, t);
      const base = 84 + t * 50 + 12;
      for (let k = 0; k < 9; k++) pos[t * 9 + k] = dv.getFloat32(base + k * 4, true);
    }
    return { positions: pos, indices: sequential(n * 3) };
  }
  const text = new TextDecoder().decode(bytes);
  if (!/^\s*solid/.test(text)) throw new MeshImportError("malformed", "not an STL file");
  const nums: number[] = [];
  const re = /vertex\s+(\S+)\s+(\S+)\s+(\S+)/g;
  let m: RegExpExecArray | null, i = 0;
  while ((m = re.exec(text))) {
    guard(o, i++);
    nums.push(Number(m[1]), Number(m[2]), Number(m[3]));
    if (nums.length > MAX_TRIANGLES * 9) throw new MeshImportError("tooManyTriangles");
  }
  const tris = Math.floor(nums.length / 9);
  if (tris === 0) throw new MeshImportError("empty");
  return { positions: Float32Array.from(nums.slice(0, tris * 9)), indices: sequential(tris * 3) };
}

/* ---------- OBJ ---------- */
export function parseObj(bytes: ArrayBuffer, o: Opts = {}) {
  const text = new TextDecoder().decode(bytes);
  const pos: number[] = [], idx: number[] = [];
  let line = 0;
  for (const raw of text.split(/\r?\n/)) {
    guard(o, line++);
    const s = raw.trim();
    if (s.startsWith("v ")) {
      const p = s.split(/\s+/);
      if (p.length < 4) throw new MeshImportError("malformed", `line ${line}`);
      pos.push(Number(p[1]), Number(p[2]), Number(p[3]));
    } else if (s.startsWith("f ")) {
      const nv = pos.length / 3;
      const vs = s.split(/\s+/).slice(1).map((tok) => {
        const v = parseInt(tok.split("/")[0]!, 10);
        const r = v < 0 ? nv + v : v - 1;
        if (!Number.isInteger(r) || r < 0 || r >= nv) throw new MeshImportError("malformed", `line ${line}`);
        return r;
      });
      for (let k = 1; k + 1 < vs.length; k++) idx.push(vs[0]!, vs[k]!, vs[k + 1]!);
      if (idx.length > MAX_TRIANGLES * 3) throw new MeshImportError("tooManyTriangles");
    }
  }
  if (idx.length === 0) throw new MeshImportError("empty");
  return { positions: Float32Array.from(pos), indices: Uint32Array.from(idx) };
}

/* ---------- GLB (glTF 2.0 binary) ---------- */
type GltfNode = { mesh?: number; children?: number[]; matrix?: number[]; translation?: number[]; rotation?: number[]; scale?: number[] };
type GltfAccessor = { bufferView?: number; byteOffset?: number; componentType: number; count: number; type: string; sparse?: unknown };
type Gltf = {
  scene?: number; scenes?: { nodes?: number[] }[]; nodes?: GltfNode[];
  meshes?: { primitives: { attributes: Record<string, number>; indices?: number; mode?: number; material?: number; extensions?: Record<string, unknown> }[] }[];
  accessors?: GltfAccessor[]; bufferViews?: { buffer: number; byteOffset?: number; byteLength: number; byteStride?: number }[];
  buffers?: { uri?: string; byteLength: number }[];
  materials?: { pbrMetallicRoughness?: { baseColorFactor?: number[] } }[];
  extensionsUsed?: string[]; extensionsRequired?: string[];
};
const COMPRESSED = ["KHR_draco_mesh_compression", "EXT_meshopt_compression", "KHR_meshopt_compression"];
type M4 = number[];
const IDENTITY: M4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const mul = (a: M4, b: M4): M4 => {
  const r = new Array<number>(16).fill(0);
  for (let c = 0; c < 4; c++) for (let row = 0; row < 4; row++) for (let k = 0; k < 4; k++) r[c * 4 + row]! += a[k * 4 + row]! * b[c * 4 + k]!;
  return r;
};
function trs(n: GltfNode): M4 {
  if (n.matrix?.length === 16) return n.matrix;
  const [tx, ty, tz] = n.translation ?? [0, 0, 0];
  const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1];
  const [sx, sy, sz] = n.scale ?? [1, 1, 1];
  return [
    (1 - 2 * (y! * y! + z! * z!)) * sx!, 2 * (x! * y! + z! * w!) * sx!, 2 * (x! * z! - y! * w!) * sx!, 0,
    2 * (x! * y! - z! * w!) * sy!, (1 - 2 * (x! * x! + z! * z!)) * sy!, 2 * (y! * z! + x! * w!) * sy!, 0,
    2 * (x! * z! + y! * w!) * sz!, 2 * (y! * z! - x! * w!) * sz!, (1 - 2 * (x! * x! + y! * y!)) * sz!, 0,
    tx!, ty!, tz!, 1,
  ];
}
const toSrgb = (c: number) => Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055));

export function parseGlb(bytes: ArrayBuffer, o: Opts = {}) {
  const dv = new DataView(bytes);
  if (bytes.byteLength < 20 || dv.getUint32(0, true) !== 0x46546c67) throw new MeshImportError("malformed", "not a GLB file");
  if (dv.getUint32(4, true) !== 2) throw new MeshImportError("unsupported", "glTF version");
  let off = 12, json: Gltf | null = null, bin: DataView | null = null;
  while (off + 8 <= bytes.byteLength) {
    const len = dv.getUint32(off, true), type = dv.getUint32(off + 4, true);
    if (off + 8 + len > bytes.byteLength) throw new MeshImportError("malformed", "chunk length");
    if (type === 0x4e4f534a && !json) {
      try { json = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, off + 8, len))) as Gltf; } catch { throw new MeshImportError("malformed", "JSON"); }
    } else if (type === 0x004e4942 && !bin) bin = new DataView(bytes, off + 8, len);
    off += 8 + len + ((4 - (len % 4)) % 4);
  }
  if (!json || typeof json !== "object") throw new MeshImportError("malformed", "no JSON chunk");
  const exts = [...(json.extensionsRequired ?? []), ...(json.extensionsUsed ?? [])];
  if (exts.some((e) => COMPRESSED.includes(e))) throw new MeshImportError("compressed");
  const g = json;

  const read = (ai: number, want: "VEC3" | "SCALAR") => {
    const a = g.accessors?.[ai];
    if (!a || a.type !== want || a.sparse || a.bufferView === undefined) throw new MeshImportError("unsupported", "accessor");
    const bv = g.bufferViews?.[a.bufferView];
    if (!bv || bv.buffer !== 0 || g.buffers?.[0]?.uri !== undefined || !bin) throw new MeshImportError("unsupported", "external buffer");
    const size = a.componentType === 5126 || a.componentType === 5125 ? 4 : a.componentType === 5123 ? 2 : a.componentType === 5121 ? 1 : 0;
    if (!size) throw new MeshImportError("unsupported", "component type");
    const comps = want === "VEC3" ? 3 : 1;
    const stride = bv.byteStride || size * comps;
    const start = (bv.byteOffset ?? 0) + (a.byteOffset ?? 0);
    if (a.count < 0 || start + stride * (a.count - 1) + size * comps > Math.min(bin.byteLength, (bv.byteOffset ?? 0) + bv.byteLength)) throw new MeshImportError("malformed", "accessor range");
    return { a, get: (i: number, k: number) => {
      const p = start + i * stride + k * size;
      return size === 4 ? (a.componentType === 5126 ? bin!.getFloat32(p, true) : bin!.getUint32(p, true)) : size === 2 ? bin!.getUint16(p, true) : bin!.getUint8(p);
    } };
  };

  const pos: number[] = [], idx: number[] = [], colors: RGB[] = [];
  let anyColor = false, steps = 0;
  const visit = (ni: number, parent: M4, depth: number) => {
    const n = g.nodes?.[ni];
    if (!n || depth > 64) return;
    const m = mul(parent, trs(n));
    const mesh = n.mesh !== undefined ? g.meshes?.[n.mesh] : undefined;
    for (const prim of mesh?.primitives ?? []) {
      if (prim.extensions && Object.keys(prim.extensions).some((e) => COMPRESSED.includes(e))) throw new MeshImportError("compressed");
      if ((prim.mode ?? 4) !== 4 || prim.attributes.POSITION === undefined) continue;
      const P = read(prim.attributes.POSITION, "VEC3");
      if (P.a.componentType !== 5126) throw new MeshImportError("unsupported", "position type");
      const base = pos.length / 3;
      for (let i = 0; i < P.a.count; i++) {
        guard(o, steps++);
        const x = P.get(i, 0), y = P.get(i, 1), z = P.get(i, 2);
        pos.push(m[0]! * x + m[4]! * y + m[8]! * z + m[12]!, m[1]! * x + m[5]! * y + m[9]! * z + m[13]!, m[2]! * x + m[6]! * y + m[10]! * z + m[14]!);
      }
      const f = prim.material !== undefined ? g.materials?.[prim.material]?.pbrMetallicRoughness?.baseColorFactor : undefined;
      const color: RGB = f && f.length >= 3 ? [toSrgb(f[0]!), toSrgb(f[1]!), toSrgb(f[2]!)] : DEFAULT_COLOR;
      if (f) anyColor = true;
      const before = idx.length;
      if (prim.indices !== undefined) {
        const I = read(prim.indices, "SCALAR");
        if (I.a.componentType === 5126) throw new MeshImportError("unsupported", "index type");
        for (let i = 0; i + 2 < I.a.count; i += 3) {
          guard(o, steps++);
          idx.push(base + I.get(i, 0), base + I.get(i + 1, 0), base + I.get(i + 2, 0));
        }
      } else for (let i = 0; i + 2 < P.a.count; i += 3) idx.push(base + i, base + i + 1, base + i + 2);
      for (let t = before / 3; t < idx.length / 3; t++) colors.push(color);
      if (idx.length > MAX_TRIANGLES * 3) throw new MeshImportError("tooManyTriangles");
    }
    for (const c of n.children ?? []) visit(c, m, depth + 1);
  };
  const roots = g.scenes?.[g.scene ?? 0]?.nodes ?? (g.nodes ?? []).map((_, i) => i).filter((i) => !(g.nodes ?? []).some((n) => n.children?.includes(i)));
  for (const r of roots) visit(r, IDENTITY, 0);
  if (idx.length === 0) throw new MeshImportError("empty");
  return { positions: Float32Array.from(pos), indices: Uint32Array.from(idx), colors: anyColor ? colors : undefined };
}

/* ---------- units, size and decimation ---------- */

/** The largest extent of the mesh in its own units. */
export function largestExtent(m: Mesh): number {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i + 2 < m.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    const v = m.positions[i + k]!; if (v < lo[k]!) lo[k] = v; if (v > hi[k]!) hi[k] = v;
  }
  return Math.max(hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!);
}

/** A guess from the size, assuming a robot of roughly 0.1 to 2 m: a suggestion the user can change. */
export function suggestUnits(m: Mesh): ModelUnits {
  const e = largestExtent(m);
  return e >= 60 ? "mm" : e >= 2.5 ? "in" : "m";
}

const tick = () => new Promise<void>((r) => setTimeout(r, 0));

/**
 * Vertex clustering on numeric grid keys, coarsening until the mesh has at most `target` triangles. Each pass runs over
 * the previous result in chunks, yielding between them, and reports progress from 0 to 1.
 */
export async function decimateMesh(m: Mesh, target = IMPORT_TRIANGLES, onProgress?: (f: number) => void, chunk = 200_000): Promise<Mesh> {
  let cur = m;
  const tris = (x: Mesh) => Math.floor(x.indices.length / 3);
  if (tris(cur) <= target) return cur;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i + 2 < m.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    const v = m.positions[i + k]!; if (v < lo[k]!) lo[k] = v; if (v > hi[k]!) hi[k] = v;
  }
  const size = Math.max(hi[0]! - lo[0]!, hi[1]! - lo[1]!, hi[2]! - lo[2]!) || 1;
  let pass = 0;
  for (let cells = 200; cells >= 2; cells = Math.floor(cells * 0.8), pass++) {
    const step = size / cells, G = cells + 1;
    const ids = new Map<number, number>();
    const nv = Math.floor(cur.positions.length / 3);
    const remap = new Uint32Array(nv);
    const sums: number[] = [], counts: number[] = [];
    for (let i = 0; i < nv; i++) {
      if (i % chunk === chunk - 1) { onProgress?.(Math.min(0.95, pass / 12 + 0.04 * (i / nv))); await tick(); }
      const x = cur.positions[i * 3]!, y = cur.positions[i * 3 + 1]!, z = cur.positions[i * 3 + 2]!;
      const key = Math.min(cells, Math.floor((x - lo[0]!) / step)) + G * (Math.min(cells, Math.floor((y - lo[1]!) / step)) + G * Math.min(cells, Math.floor((z - lo[2]!) / step)));
      let id = ids.get(key);
      if (id === undefined) { id = counts.length; ids.set(key, id); sums.push(0, 0, 0); counts.push(0); }
      sums[id * 3]! += x; sums[id * 3 + 1]! += y; sums[id * 3 + 2]! += z; counts[id]! += 1;
      remap[i] = id;
    }
    const pos = new Float32Array(counts.length * 3);
    for (let id = 0; id < counts.length; id++) for (let k = 0; k < 3; k++) pos[id * 3 + k] = sums[id * 3 + k]! / counts[id]!;
    const idx: number[] = [], cols: RGB[] = [];
    const seen = new Set<string>();
    const nt = tris(cur);
    for (let t = 0; t < nt; t++) {
      if (t % chunk === chunk - 1) await tick();
      const a = remap[cur.indices[t * 3]!]!, b = remap[cur.indices[t * 3 + 1]!]!, c = remap[cur.indices[t * 3 + 2]!]!;
      if (a === b || b === c || a === c) continue;
      if (idx.length / 3 < target * 4) {
        const k = a < b ? (b < c ? `${a},${b},${c}` : a < c ? `${a},${c},${b}` : `${c},${a},${b}`) : (a < c ? `${b},${a},${c}` : b < c ? `${b},${c},${a}` : `${c},${b},${a}`);
        if (seen.has(k)) continue;
        seen.add(k);
      }
      idx.push(a, b, c);
      if (cur.colors) cols.push(cur.colors[t] ?? cur.color);
    }
    cur = { positions: pos, indices: Uint32Array.from(idx), colors: cur.colors ? cols : undefined, color: cur.color };
    onProgress?.(Math.min(0.95, (pass + 1) / 12));
    if (tris(cur) <= target) { onProgress?.(1); return cur; }
    await tick();
  }
  onProgress?.(1);
  return cur;
}

export type Imported = { mesh: Mesh; format: MeshFormat; sourceTriangles: number; units: ModelUnits };

/** Validates, parses and decimates a file. Throws MeshImportError. */
export async function importMeshFile(name: string, bytes: ArrayBuffer, onProgress?: (f: number) => void, format?: MeshFormat): Promise<Imported> {
  if (bytes.byteLength > MAX_FILE_BYTES) throw new MeshImportError("tooBig");
  const f = format ?? detectFormat(name, bytes);
  if (f === "step") throw new MeshImportError("step");
  if (!f) throw new MeshImportError("unsupported");
  const source = parseMesh(bytes, f);
  const sourceTriangles = Math.floor(source.indices.length / 3);
  const units = suggestUnits(source);
  const mesh = await decimateMesh(source, IMPORT_TRIANGLES, onProgress);
  return { mesh, format: f, sourceTriangles, units };
}
