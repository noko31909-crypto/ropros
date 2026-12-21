/**
 * The workshop's live scene: what lies on the bench, how parts fly to the car, the camera, picking and driving.
 * Framework-free: the React view sets `state`, listens to `events` and places its labels with `project`.
 */
import type { V3 } from "../ftc/sim/render3d.ts";
import { ease, lerp, lerp3, mul, rotX, rotY, rotZ, transformPoint, translate, type M4 } from "../ftc/sim/gl/math.ts";
import { PARTS, PART_IDS, PIN, PINS, RIDE_H, STAND_H, type PartId, type Pose, type Wire, type WireColor } from "./car.ts";
import { mix, solve, type Solution } from "./circuit.ts";
import { COURSE, startWorld, stepWorld, type World } from "./drive.ts";
import { UNIT, WorkshopGL, type Kit, viewProjection, type Item, type Rgba, type Sprite, type View } from "./gl.ts";
import { LED_AT, METER_AT, SCREW_AT, buildMesh, type MeshId } from "./meshes.ts";
import { M, Shape, bezier } from "./shapes.ts";
import { atlasCanvas, drawScreen, floorCanvas, matCanvas } from "./textures.ts";

const KIT: Kit = { build: (id) => buildMesh(id as MeshId), ground: ["bench", "arena"], atlas: atlasCanvas, mat: matCanvas, floor: floorCanvas, screen: { w: 256, h: 128, draw: (c, text) => drawScreen(c, text, "V") } };

export type Mode = "parts" | "buck" | "wires" | "repair" | "drive";
export type StageState = {
  mode: Mode;
  placed: ReadonlySet<PartId>;
  /** The part to suggest, and the one the maker picked. */
  next: PartId | null;
  wires: readonly Wire[]; buck: number; on: boolean;
  /** Pins to show: the wire to make now, the pin already tapped, the probes. */
  pair: readonly [string, string] | null; picked: string | null; probes: readonly [string | null, string | null];
  wire: number | null;
  /** The camera frames `pair` when true, the whole car when false. */
  close: boolean;
  burnt: PartId | null; explode: number; screen: string; stick: { x: number; y: number };
};
export const IDLE: StageState = { mode: "parts", placed: new Set(), next: "deck", wires: [], buck: 12, on: false, pair: null, picked: null, probes: [null, null], wire: null, close: false, burnt: null, explode: 0, screen: "", stick: { x: 0, y: 0 } };
export type StageEvents = {
  part?: (id: PartId, how: "tap" | "drop") => void;
  pin?: (id: string) => void; join?: (a: string, b: string) => void; wire?: (i: number | null) => void;
  drive?: (what: "gate" | "finish", w: World) => void;
  frame?: () => void; lost?: () => void;
};

const WIRE_RGB: Record<WireColor, [number, number, number]> = { red: [222, 44, 52], black: [52, 52, 62], orange: [246, 140, 40], yellow: [246, 206, 50], green: [56, 186, 96], blue: [62, 128, 246], white: [236, 236, 242] };
const VIOLET: [number, number, number] = [0.6, 0.45, 1], TEAL: [number, number, number] = [0.12, 0.9, 0.74];
const u = (p: V3): V3 => [p[0] * UNIT, p[1] * UNIT, p[2] * UNIT];
const T = (p: V3) => translate(p[0] * UNIT, p[1] * UNIT, p[2] * UNIT);
const poseM = (q: Pose): M4 => mul(T(q.p), mul(rotZ(q.yaw), rotX(q.tilt)));
const FLY_MS = 720, WIRE_MS = 520;
type Cam = { target: V3; yaw: number; pitch: number; dist: number };

/** The path of a wire in the car's frame, in millimetres. Motor leads go round the edge of the deck. */
export function wirePath(a: V3, b: V3, aPart: PartId, bPart: PartId, k: number): V3[] {
  const motor = aPart === "motorL" || aPart === "motorR" ? a : bPart === "motorL" || bPart === "motorR" ? b : null;
  if (motor) {
    const other = motor === a ? b : a, s = Math.sign(motor[1]) || 1, d = (motor[2] > -11 ? 1 : -1) * 2;
    const way: V3[] = [motor, [motor[0] + 6, motor[1] + s * 3, motor[2]], [motor[0] + 10 + d, s * 60, -4], [motor[0] + 6 + d, s * 57, 14], [lerp(motor[0], other[0], 0.7) + d, s * 34, 27 + d], [other[0], other[1] + s * 5, other[2] + 17], [other[0], other[1], other[2] + 1]];
    const out = smooth(way, 6);
    return motor === a ? out : out.reverse();
  }
  const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), h = 12 + d * 0.34 + k * 1.3;
  return bezier(a, [a[0], a[1], a[2] + h], [b[0], b[1], b[2] + h], b, 22);
}
/** Catmull–Rom through points. */
function smooth(p: V3[], n: number): V3[] {
  const out: V3[] = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b, c, d] = [p[Math.max(0, i - 1)]!, p[i]!, p[i + 1]!, p[Math.min(p.length - 1, i + 2)]!];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map((j) => 0.5 * (2 * b[j]! + (c[j]! - a[j]!) * t + (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]!) * t2 + (3 * b[j]! - a[j]! - 3 * c[j]! + d[j]!) * t3)) as V3);
    }
  }
  out.push(p[p.length - 1]!);
  return out;
}

export class Stage {
  state: StageState = IDLE;
  events: StageEvents = {};
  world: World = startWorld();
  reduced = false;
  private cv: HTMLCanvasElement; private gl: WorkshopGL; private lowPower: boolean;
  private raf: number | null = null; private last = 0; private t = 0;
  private cam: Cam | null = null; private user = { yaw: 0, pitch: 0, zoom: 1, panned: false };
  private view: View = { eye: [0, -6, 5], target: [0, 0, 0], fov: 0.6 }; private vp: M4 | null = null;
  private fly = new Map<PartId, { from: Pose; t0: number }>(); private was: ReadonlySet<PartId> = new Set();
  private flash: { p: V3; t0: number }[] = [];
  private drag: { id: PartId; at: V3; moved: boolean } | null = null; private rubber: { from: string; to: V3 } | null = null;
  private wireKey = ""; private wireMesh: Float32Array | null = null; private newWire: { key: string; t0: number } | null = null; private seen = new Set<string>();
  private explode = 0; private spin = { l: 0, r: 0, vl: 0, vr: 0 }; private burntAt = 0; private wasBurnt: PartId | null = null; private knob = 1; private screwA = 0;
  private quality = 1; private ema = 16; private settle = 0; private size = [0, 0];
  private solved: { key: string; s: Solution } | null = null; private focusKey = "";

  static create(cv: HTMLCanvasElement, opts: { lowPower?: boolean; reduced?: boolean } = {}): Stage | null {
    const gl = WorkshopGL.create(cv, KIT, opts);
    return gl ? new Stage(cv, gl, !!opts.lowPower, !!opts.reduced) : null;
  }
  private constructor(cv: HTMLCanvasElement, gl: WorkshopGL, lowPower: boolean, reduced: boolean) {
    this.cv = cv; this.gl = gl; this.lowPower = lowPower; this.reduced = reduced; this.quality = lowPower ? 0.8 : 1;
    void document.fonts?.ready.then(() => this.gl.refreshText());
  }

  start() { if (this.raf === null && !document.hidden) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); } }
  stop() { if (this.raf !== null) cancelAnimationFrame(this.raf); this.raf = null; }
  dispose() { this.stop(); this.gl.dispose(); }
  resetCamera() { this.user = { yaw: 0, pitch: 0, zoom: 1, panned: false }; }
  resetWorld() { this.world = startWorld(); this.cam = null; }

  private get tall() { return this.cv.clientHeight > this.cv.clientWidth * 0.95; }
  private tray(id: PartId): Pose { return PARTS[id].tray[this.tall ? "tall" : "wide"]; }
  private get driving() { return this.state.mode === "drive"; }

  /** Car frame to world units. */
  private carM(): M4 {
    if (!this.driving) return T([0, 0, STAND_H]);
    const w = this.world;
    return mul(T([w.x, w.y, RIDE_H]), mul(rotZ(w.yaw), T([45, 0, 0])));
  }
  private slotPose(id: PartId): Pose { const s = PARTS[id], e = this.explode; return { ...s.slot, p: [s.slot.p[0] + s.out[0] * e, s.slot.p[1] + s.out[1] * e, s.slot.p[2] + s.out[2] * e] }; }
  /** A pin in the car's frame, in millimetres. */
  private pinAt(id: string): V3 {
    const p = PIN[id]!, q = this.slotPose(p.part);
    return [q.p[0] + p.p[0], q.p[1] + p.p[1], q.p[2] + p.p[2]];
  }
  private pinWorld(id: string): V3 { return transformPoint(this.carM(), u(this.pinAt(id))); }

  /** World units to CSS pixels in the canvas; null behind the camera. */
  private toScreen(p: V3): [number, number] | null {
    const m = this.vp;
    if (!m || m[3]! * p[0] + m[7]! * p[1] + m[11]! * p[2] + m[15]! <= 0.05) return null;
    const q = transformPoint(m, p);
    return [(q[0] * 0.5 + 0.5) * this.cv.clientWidth, (0.5 - q[1] * 0.5) * this.cv.clientHeight];
  }
  /** Where a label for a part or a pin goes, in CSS pixels. */
  labelAt(kind: "part" | "pin", id: string): [number, number] | null {
    if (kind === "pin") return this.toScreen(this.pinWorld(id));
    const part = PARTS[id as PartId];
    if (!part) return null;
    if (this.fly.has(part.id) || this.drag?.id === part.id) return null;
    const onCar = this.state.placed.has(part.id), q = onCar ? this.slotPose(part.id) : this.tray(part.id);
    const top: V3 = [q.p[0], q.p[1] - (onCar ? 0 : Math.min(part.r, 40) * 0.9), onCar ? q.p[2] + 16 : 0];
    return this.toScreen(onCar ? transformPoint(this.carM(), u(top)) : u(top));
  }

  /* ---------- camera ---------- */

  private fit(pts: V3[], yaw: number, pitch: number, fov: number, pad: number): { target: V3; dist: number } {
    const aspect = this.cv.clientWidth / Math.max(1, this.cv.clientHeight);
    const f: V3 = [-Math.cos(pitch) * Math.cos(yaw), -Math.cos(pitch) * Math.sin(yaw), -Math.sin(pitch)];
    const r: V3 = [Math.sin(yaw) * -1, Math.cos(yaw), 0], up: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
    const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const span = (ax: V3) => { const v = pts.map((p) => dot(p, ax)); return [Math.min(...v), Math.max(...v)] as const; };
    const [x0, x1] = span(r), [y0, y1] = span(up), [z0, z1] = span(f);
    const mid = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] as const;
    let target: V3 = [0, 1, 2].map((i) => r[i]! * mid[0] + up[i]! * mid[1] + f[i]! * mid[2]) as V3, dist = 0;
    const ty = Math.tan(fov / 2), tx = ty * aspect;
    // Near things look bigger, so centre what is seen, not what is there.
    for (let k = 0; k < 4; k++) {
      dist = 0;
      const q = pts.map((p): V3 => { const d: V3 = [p[0] - target[0], p[1] - target[1], p[2] - target[2]]; return [dot(d, r), dot(d, up), dot(d, f)]; });
      for (const [x, y, z] of q) dist = Math.max(dist, Math.abs(x) / tx - z, Math.abs(y) / ty - z);
      const xs = q.map(([x, , z]) => x / (dist + z)), ys = q.map(([, y, z]) => y / (dist + z));
      const ox = ((Math.min(...xs) + Math.max(...xs)) / 2) * dist, oy = ((Math.min(...ys) + Math.max(...ys)) / 2) * dist;
      if (k < 3) target = [0, 1, 2].map((i) => target[i]! + r[i]! * ox + up[i]! * oy) as V3;
    }
    return { target, dist: dist * pad };
  }
  private want(): Cam {
    const s = this.state, q = this.user, box = (c: V3, h: V3) => { const o: V3[] = []; for (const i of [-1, 1]) for (const j of [-1, 1]) for (const k of [-1, 1]) o.push(u([c[0] + h[0] * i, c[1] + h[1] * j, c[2] + h[2] * k])); return o; };
    if (s.mode === "drive") {
      const w = this.world, far = this.tall ? 7.2 : 5.6;
      return { target: [w.x * UNIT + Math.cos(w.yaw) * 1.6, w.y * UNIT + Math.sin(w.yaw) * 1.6, 0.35], yaw: w.yaw + Math.PI + q.yaw, pitch: Math.max(0.15, Math.min(1.4, 0.5 + q.pitch)), dist: far / q.zoom };
    }
    const car = box([0, 0, STAND_H + 4], [118, 84, 50 + this.explode * 40]);
    let pts = car, yaw = -1.98, pitch = 0.74, pad = 1.04;
    if (s.mode === "parts") {
      const loose = PART_IDS.filter((id) => !s.placed.has(id));
      const all = loose.flatMap((id) => { const t = this.tray(id), r = id === "deck" ? 0 : PARTS[id].r; return id === "deck" ? box(t.p, [112, 58, 2]) : box([t.p[0], t.p[1], 8], [r, r, 8]); });
      pts = loose.length ? [...car, ...all] : car; yaw = -Math.PI / 2 - (this.tall ? 0.1 : 0.22); pitch = this.tall ? 1.02 : 0.86;
    } else if (s.mode === "buck") { pts = [...box([-56, -38, STAND_H + 10], [34, 22, 12]), ...box([METER_AT[0], METER_AT[1], 10], [32, 54, 10])]; yaw = -Math.PI / 2 - 0.12; pitch = 0.98; }
    else if (s.close && s.pair) {
      const ends = s.pair.map((id) => this.pinWorld(id));
      pts = ends.flatMap((p) => [-1, 1].flatMap((i) => [-1, 1].flatMap((j) => [[p[0] + i * 0.24, p[1] + j * 0.24, p[2] - 0.1] as V3, [p[0] + i * 0.2, p[1] + j * 0.2, p[2] + 0.3] as V3])));
      const motor = s.pair.find((id) => id.startsWith("m_"));
      yaw = motor ? (motor.startsWith("m_left") ? 1.15 : -1.15) : -Math.PI / 2; pitch = motor ? 0.5 : 1.12; pad = 1.15;
    } else if (s.mode === "repair" || s.screen) { pts = [...car, ...box([METER_AT[0], METER_AT[1] + 10, 10], [32, 44, 10])]; yaw = -Math.PI / 2 - 0.35; pitch = 0.92; }
    pitch = Math.max(0.12, Math.min(1.5, pitch + q.pitch)); yaw += q.yaw;
    const f = this.fit(pts, yaw, pitch, 0.6, pad);
    return { target: f.target, yaw, pitch, dist: f.dist / q.zoom };
  }
  private moveCamera(dt: number) {
    const w = this.want(), s = this.state, key = `${s.mode}|${s.close && s.pair ? s.pair.join() : ""}|${this.tall}`;
    if (key !== this.focusKey) { if (this.focusKey) this.user = { yaw: 0, pitch: 0, zoom: 1, panned: false }; this.focusKey = key; }
    if (!this.cam || this.reduced) this.cam = w;
    else {
      const c = this.cam, k = 1 - Math.exp(-dt * (this.driving ? 5 : 4.2)), turn = Math.atan2(Math.sin(w.yaw - c.yaw), Math.cos(w.yaw - c.yaw));
      this.cam = { target: lerp3(c.target, w.target, k), yaw: c.yaw + turn * k, pitch: lerp(c.pitch, w.pitch, k), dist: lerp(c.dist, w.dist, k) };
    }
    const c = this.cam;
    this.view = { target: c.target, fov: this.driving ? 0.8 : 0.6, eye: [c.target[0] + Math.cos(c.yaw) * Math.cos(c.pitch) * c.dist, c.target[1] + Math.sin(c.yaw) * Math.cos(c.pitch) * c.dist, Math.max(0.12, c.target[2] + Math.sin(c.pitch) * c.dist)] };
  }
  orbit(dx: number, dy: number) { const q = this.user; q.yaw -= dx * 0.008; q.pitch = Math.max(-1.2, Math.min(1.2, q.pitch + dy * 0.006)); q.panned = true; if (this.cam && !this.reduced) { this.cam.yaw -= dx * 0.004; } }
  zoomBy(k: number) { this.user.zoom = Math.max(0.5, Math.min(4, this.user.zoom * k)); }

  /* ---------- pointer ---------- */

  /** Pointer position on a horizontal plane at `z` world units. */
  private onPlane(x: number, y: number, z: number): V3 | null {
    const { eye, target, fov } = this.view, w = this.cv.clientWidth, h = this.cv.clientHeight;
    const f = [target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]], l = Math.hypot(...(f as V3));
    const d: V3 = [f[0]! / l, f[1]! / l, f[2]! / l], rl = Math.hypot(d[0], d[1]) || 1, r: V3 = [d[1] / rl, -d[0] / rl, 0];
    const up: V3 = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]];
    const th = Math.tan(fov / 2), a = ((x / w) * 2 - 1) * th * (w / h), b = (1 - (y / h) * 2) * th;
    const v: V3 = [d[0] + r[0] * a + up[0] * b, d[1] + r[1] * a + up[1] * b, d[2] + r[2] * a + up[2] * b];
    const t = (z - eye[2]) / v[2];
    return t > 0 && Number.isFinite(t) ? [eye[0] + v[0] * t, eye[1] + v[1] * t, z] : null;
  }
  pickPart(x: number, y: number): PartId | null {
    let best: PartId | null = null, bd = 1.15;
    for (const id of PART_IDS) {
      if (this.state.placed.has(id) || this.fly.has(id)) continue;
      const t = this.tray(id), c = this.toScreen(u([t.p[0], t.p[1], 6])), e = this.toScreen(u([t.p[0] + PARTS[id].r, t.p[1], 6]));
      if (!c || !e) continue;
      const d = Math.hypot(x - c[0], y - c[1]) / Math.max(20, Math.hypot(e[0] - c[0], e[1] - c[1]));
      if (d < bd) { bd = d; best = id; }
    }
    return best;
  }
  pickPin(x: number, y: number, reach: number): string | null {
    let best: string | null = null, bd = reach;
    for (const p of PINS) {
      if (!this.state.placed.has(p.part)) continue;
      const c = this.toScreen(this.pinWorld(p.id));
      if (!c) continue;
      // The two pins of the current wire win ties, so a finger does not have to be exact.
      const d = Math.hypot(x - c[0], y - c[1]) - (this.state.pair?.includes(p.id) ? reach * 0.35 : 0);
      if (d < bd) { bd = d; best = p.id; }
    }
    return best;
  }
  pickWire(x: number, y: number, reach: number): number | null {
    let best: number | null = null, bd = reach;
    const m = this.carM();
    this.state.wires.forEach((w, i) => {
      const pts = this.pathOf(w, i);
      for (let k = 2; k < pts.length - 2; k++) { const c = this.toScreen(transformPoint(m, u(pts[k]!))); if (!c) continue; const d = Math.hypot(x - c[0], y - c[1]); if (d < bd) { bd = d; best = i; } }
    });
    return best;
  }

  /** Pointer handling: returns true when the press grabbed something, so the view does not orbit. */
  down(x: number, y: number, touch: boolean): boolean {
    const s = this.state;
    if (s.mode === "parts") {
      const id = this.pickPart(x, y);
      if (id) { this.drag = { id, at: [...this.tray(id).p], moved: false }; return true; }
      return false;
    }
    if (s.mode === "wires" || s.mode === "repair") {
      const pin = this.pickPin(x, y, touch ? 26 : 16);
      if (pin) { this.rubber = { from: pin, to: this.pinWorld(pin) }; return true; }
    }
    return false;
  }
  move(x: number, y: number) {
    if (this.drag) { const p = this.onPlane(x, y, (STAND_H + 14) * UNIT); if (p) { this.drag.at = [p[0] / UNIT, p[1] / UNIT, STAND_H + 14]; this.drag.moved = true; } }
    else if (this.rubber) { const p = this.onPlane(x, y, this.pinWorld(this.rubber.from)[2]); if (p) this.rubber.to = p; }
  }
  up(x: number, y: number, tapped: boolean, touch: boolean) {
    const s = this.state;
    if (this.drag) {
      const d = this.drag; this.drag = null;
      const far = Math.hypot(d.at[0] - PARTS[d.id].slot.p[0], d.at[1] - PARTS[d.id].slot.p[1]);
      if (tapped || !d.moved) this.events.part?.(d.id, "tap");
      else if (far < 95) { this.fly.set(d.id, { from: { ...this.tray(d.id), p: d.at, tilt: PARTS[d.id].slot.tilt }, t0: this.t }); this.events.part?.(d.id, "drop"); }
      return;
    }
    const reach = touch ? 26 : 16;
    if (this.rubber) {
      const from = this.rubber.from; this.rubber = null;
      const to = this.pickPin(x, y, reach);
      if (!tapped && to && to !== from) this.events.join?.(from, to);
      else if (tapped) this.events.pin?.(from);
      return;
    }
    if (tapped && (s.mode === "wires" || s.mode === "repair")) this.events.wire?.(this.pickWire(x, y, reach * 0.7));
  }
  cancel() { this.drag = null; this.rubber = null; }

  /* ---------- wires ---------- */

  private pathOf(w: Pick<Wire, "from" | "to">, i: number): V3[] {
    const a = this.pinAt(w.from), b = this.pinAt(w.to), up = (id: string, p: V3): V3 => (/^(drv|board)\./.test(id) ? [p[0], p[1], p[2] + 3] : p);
    return wirePath(up(w.from, a), up(w.to, b), PIN[w.from]!.part, PIN[w.to]!.part, i % 5);
  }
  private wiresMesh(): Float32Array | null {
    const s = this.state;
    for (const w of s.wires) { const k = `${w.from}>${w.to}`; if (!this.seen.has(k)) { if (this.seen.size || s.wires.length === 1) this.newWire = { key: k, t0: this.t }; } }
    this.seen = new Set(s.wires.map((w) => `${w.from}>${w.to}`));
    const grow = this.newWire ? Math.min(1, (this.t - this.newWire.t0) / WIRE_MS) : 1;
    const fresh = this.newWire?.key;
    if (grow >= 1) this.newWire = null;
    const rubber = this.rubber && this.dragging ? this.rubber : null;
    const key = `${s.wires.map((w) => `${w.from}>${w.to}`).join()}|${s.wire}|${this.explode.toFixed(3)}|${grow < 1 ? grow.toFixed(3) : 1}|${rubber ? rubber.to.map((v) => v.toFixed(3)).join() : ""}`;
    if (key === this.wireKey) return this.wireMesh;
    this.wireKey = key;
    if (!s.wires.length && !rubber) return (this.wireMesh = null);
    const mb = new Shape(), seg = this.lowPower ? 6 : 8;
    const cap = (id: string, k: number) => { if (/^(drv|board)\./.test(id) && k > 0.05) { const p = this.pinAt(id); mb.block(p[0], p[1], p[2] - 4, 2.3, 2.3, 8, [30, 30, 36], M.plastic, 0.2, 0.3); } };
    s.wires.forEach((w, i) => {
      const k = `${w.from}>${w.to}` === fresh ? ease(grow) : 1, pts = this.pathOf(w, i), n = Math.max(2, Math.ceil(pts.length * k));
      const c = WIRE_RGB[w.color], hot = s.wire === i;
      mb.tube(pts.slice(0, n), hot ? 1.35 : 0.95, seg, hot ? [Math.min(255, c[0] + 60), Math.min(255, c[1] + 50), Math.min(255, c[2] + 90)] : c, hot ? M.glow : M.cable);
      cap(w.from, 1); cap(w.to, k > 0.95 ? 1 : 0);
    });
    if (rubber) { const a = this.pinAt(rubber.from), o = this.carM(), b: V3 = [rubber.to[0] / UNIT - o[12]! / UNIT, rubber.to[1] / UNIT - o[13]! / UNIT, rubber.to[2] / UNIT - o[14]! / UNIT]; mb.tube(bezier(a, [a[0], a[1], a[2] + 14], [b[0], b[1], b[2] + 14], b, 16), 0.95, seg, [167, 139, 250], M.glow); }
    return (this.wireMesh = mb.toArray());
  }
  /** A press became a drag (set by the view after a few pixels). */
  dragging = false;

  /* ---------- frame ---------- */

  /** What the circuit does right now. */
  solution(): Solution {
    const s = this.state, cmd = mix(s.stick.x, s.stick.y), key = `${s.wires.map((w) => w.from + w.to).join()}|${s.buck}|${s.on}|${cmd.left.toFixed(2)}|${cmd.right.toFixed(2)}`;
    if (this.solved?.key !== key) this.solved = { key, s: solve({ wires: s.wires, buck: s.buck, on: s.on }, cmd) };
    return this.solved.s;
  }

  private tick = (now: number) => {
    this.raf = null;
    if (document.hidden) return;
    if (this.gl.contextLost) { this.events.lost?.(); return; }
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now; this.t += dt * 1000;
    this.advance(dt);
    this.draw(dt);
    this.events.frame?.();
    this.raf = requestAnimationFrame(this.tick);
  };

  private advance(dt: number) {
    const s = this.state;
    for (const id of s.placed) if (!this.was.has(id) && !this.fly.has(id) && this.was.size + 1 >= s.placed.size) this.fly.set(id, { from: this.tray(id), t0: this.t });
    this.was = s.placed;
    for (const [id, f] of this.fly) {
      if (!s.placed.has(id)) { this.fly.delete(id); continue; }
      if (this.t - f.t0 >= (this.reduced ? 1 : FLY_MS)) { this.fly.delete(id); const p = transformPoint(this.carM(), u(PARTS[id].slot.p)); this.flash.push({ p: [p[0], p[1], p[2] + 0.1], t0: this.t }); }
    }
    this.flash = this.flash.filter((f) => this.t - f.t0 < 600);
    this.explode = this.reduced ? s.explode : lerp(this.explode, s.explode, 1 - Math.exp(-dt * 9));
    if (Math.abs(this.explode - s.explode) < 0.001) this.explode = s.explode;
    if (s.burnt !== this.wasBurnt) { this.wasBurnt = s.burnt; this.burntAt = this.t; }
    this.knob = lerp(this.knob, s.on ? -1 : 1, 1 - Math.exp(-dt * 22));
    this.screwA = lerp(this.screwA, s.buck * 5, 1 - Math.exp(-dt * 12));
    const sol = this.solution();
    if (this.driving) {
      const n = Math.max(1, Math.ceil(dt / 0.012));
      for (let i = 0; i < n; i++) { const e = stepWorld(this.world, sol.left, sol.right, dt / n); if (e) this.events.drive?.(e, this.world); }
    } else {
      const k = 1 - Math.exp(-dt / 0.12);
      this.spin.vl = lerp(this.spin.vl, sol.left * 17, k); this.spin.vr = lerp(this.spin.vr, sol.right * 17, k);
      this.spin.l += this.spin.vl * dt; this.spin.r += this.spin.vr * dt;
    }
    this.moveCamera(dt);
  }

  private draw(dt: number) {
    const cw = this.cv.clientWidth, ch = this.cv.clientHeight;
    if (!cw || !ch) return;
    this.ema = this.ema * 0.92 + dt * 1000 * 0.08;
    if (this.t > this.settle) {
      if (this.ema > 24 && this.quality > 0.5) { this.quality = Math.max(0.5, this.quality * 0.85); this.settle = this.t + 1200; }
      else if (this.ema < 17.5 && this.quality < 1) { this.quality = Math.min(1, this.quality * 1.08); this.settle = this.t + 4000; }
    }
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.max(1, Math.round(cw * dpr * this.quality)), H = Math.max(1, Math.round(ch * dpr * this.quality));
    if (W !== this.size[0] || H !== this.size[1]) { this.cv.width = W; this.cv.height = H; this.size = [W, H]; }
    this.vp = viewProjection(this.view, W / H);

    const s = this.state, car = this.carM(), items: Item<MeshId>[] = [], sprites: Sprite[] = [], sol = this.solution();
    const pulse = this.reduced ? 0.6 : 0.5 + 0.5 * Math.sin(this.t / 260), w = this.world;
    items.push({ mesh: this.driving ? "arena" : "bench", m: translate(0, 0, 0) });
    if (this.driving) {
      for (const c of w.cones) items.push({ mesh: "cone", m: T([c.x, c.y, 0]) });
      COURSE.gates.forEach((g, i) => items.push({ mesh: i === w.gate ? "gateOn" : "gate", m: mul(T([g.x, g.y, 0]), rotZ(g.yaw)) }));
    } else items.push({ mesh: "stand", m: translate(0, 0, 0) });

    for (const id of PART_IDS) {
      const f = this.fly.get(id), placed = s.placed.has(id);
      let m: M4, tint: Rgba | undefined;
      if (this.drag?.id === id && this.drag.moved) { m = poseM({ ...PARTS[id].slot, p: this.drag.at }); tint = [...VIOLET, 0.25]; }
      else if (f && placed) {
        const k = ease((this.t - f.t0) / FLY_MS), to = this.slotPose(id), end: V3 = [to.p[0], to.p[1], to.p[2] + STAND_H];
        const p = lerp3(f.from.p, end, k); p[2] += Math.sin(Math.PI * k) * 70;
        const under = PARTS[id].slot.p[2] < 0; // parts that go below the deck swing out first
        if (under) p[1] += Math.sin(Math.PI * k) * (Math.sign(end[1]) || 0) * 40;
        m = poseM({ p, yaw: lerp(f.from.yaw, to.yaw, k), tilt: lerp(f.from.tilt, to.tilt, k) }); tint = [...VIOLET, 0.25 * (1 - k)];
      } else if (placed) m = mul(car, poseM(this.slotPose(id)));
      else { m = poseM(this.tray(id)); if (s.next === id) tint = [...VIOLET, 0.12 + 0.3 * pulse]; }
      if (s.burnt === id) tint = [1, 0.25, 0.1, Math.max(0, 0.7 - (this.t - this.burntAt) / 4000)];
      if (id === "wheelL" || id === "wheelR") m = mul(m, rotY(id === "wheelL" ? (this.driving ? w.spinL : this.spin.l) : (this.driving ? w.spinR : this.spin.r)));
      items.push({ mesh: id, m, tint });
      if (id === "switch") items.push({ mesh: "knob", m: mul(m, T([0, this.knob * 3.4, 0])), tint });
      if (id === "buck") items.push({ mesh: "screw", m: mul(m, mul(T(SCREW_AT), rotZ(this.screwA))), tint });
    }
    const ghost = this.drag?.moved ? this.drag.id : s.mode === "parts" ? s.next : null;
    if (ghost && !s.placed.has(ghost) && (ghost === "deck" || s.placed.has("deck"))) items.push({ mesh: ghost, m: mul(car, poseM(this.slotPose(ghost))), ghost: true, tint: [...VIOLET, 0.35 + 0.45 * pulse] });

    if (s.screen) {
      items.push({ mesh: "meter", m: T(METER_AT) });
      (["probeRed", "probeBlack"] as const).forEach((mesh, i) => {
        const pin = s.probes[i], lean = i ? 0.42 : -0.42;
        if (pin) items.push({ mesh, m: mul(translate(...this.pinWorld(pin)), mul(rotY(lean), rotX(0.35))) });
        else items.push({ mesh, m: mul(T([METER_AT[0] + (i ? -44 : 44), METER_AT[1] - 34, 3]), mul(rotZ(i ? 0.1 : -0.1), rotX(-Math.PI / 2))) });
      });
    }

    // Lights: power LEDs, the pins to use now, sparks and smoke.
    const lit = (part: PartId, at: V3) => transformPoint(car, u([this.slotPose(part).p[0] + at[0], this.slotPose(part).p[1] + at[1], this.slotPose(part).p[2] + at[2]]));
    if (s.placed.has("board") && sol.board !== "off") {
      const on = sol.board === "on" || Math.sin(this.t / 90) > 0.1;
      if (on) { sprites.push({ p: lit("board", LED_AT), r: 0.16, col: [1, 0.22, 0.2, 0.95], add: true }); if (sol.board === "on" && (this.reduced || this.t % 1000 < 520)) sprites.push({ p: lit("board", [12.5, -6.4, 9.2]), r: 0.15, col: [0.3, 0.5, 1, 0.95], add: true }); }
    }
    if (s.placed.has("buck") && (sol.volts["buck.OUT+"] ?? 0) > 1) sprites.push({ p: lit("buck", [14, -8, 7]), r: 0.13, col: [1, 0.25, 0.2, 0.9], add: true });
    const spot = (id: string, col: [number, number, number], r: number, a: number) => { const p = this.pinWorld(id); sprites.push({ p: [p[0], p[1], p[2] + 0.02], r, col: [...col, a], add: true, ring: true }); };
    if (s.pair) for (const id of s.pair) spot(id, VIOLET, 0.09 + 0.035 * pulse, 1);
    if (s.picked) spot(s.picked, TEAL, 0.11, 1);
    for (const f of this.flash) { const k = (this.t - f.t0) / 600; sprites.push({ p: f.p, r: 0.3 + k * 0.9, col: [...VIOLET, 0.5 * (1 - k)], add: true }); }
    if (s.burnt) {
      const age = (this.t - this.burntAt) / 1000, c = lit(s.burnt, [0, 0, 12]), n = this.reduced ? 6 : 22;
      if (age < 0.35) for (let i = 0; i < 5; i++) sprites.push({ p: [c[0] + Math.sin(i * 9.1) * 0.12, c[1] + Math.cos(i * 5.3) * 0.12, c[2] + 0.05 * i], r: 0.12, col: [1, 0.75, 0.3, 1 - age * 2.6], add: true });
      for (let i = 0; i < n; i++) { const life = ((age * 0.42 + i / n) % 1), born = age - life / 0.42; if (born < 0 && age < 4 && !this.reduced) continue; const k = life; sprites.push({ p: [c[0] + Math.sin(i * 2.4 + k * 3) * 0.12 * (1 + k * 3), c[1] + Math.cos(i * 1.7 + k * 2) * 0.12 * (1 + k * 3), c[2] + k * 1.9], r: 0.1 + k * 0.42, col: [0.66, 0.64, 0.7, 0.62 * (1 - k) * Math.min(1, k * 8)], add: false }); }
    }
    this.gl.render({ view: this.view, items, wires: this.wiresMesh(), wiresM: car, sprites, screen: s.screen || "----", scene: this.driving ? "arena" : "bench", focus: this.driving ? [w.x * UNIT, w.y * UNIT, 0] : [0, 0, 0] }, W, H);
  }
}
