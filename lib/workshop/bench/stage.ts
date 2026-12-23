/**
 * The live scene of a generated build. As in the rover workshop, a step is a pure function of its time, so pausing,
 * scrubbing and replaying need no extra state. The last step moves the outputs as an illustration; it does not run the sketch.
 */
import type { V3 } from "../../ftc/sim/render3d.ts";
import { ease, identity, lerp, lerp3, mul, rotY, scale, rotZ, transformPoint, translate, type M4 } from "../../ftc/sim/gl/math.ts";
import type { Color } from "../../ftc/sim/gl/mesh.ts";
import { fitPoints } from "../camera.ts";
import { UNIT, WorkshopGL, viewProjection, type Item as Draw, type Rgba, type Sprite, type View } from "../gl.ts";
import { rope } from "../rover/stage.ts";
import { UNO_LED } from "../rover/meshes.ts";
import { M, Shape } from "../shapes.ts";
import { benchKit } from "./art.ts";
import { BOARD_H, UNO_DROP } from "./geo.ts";
import { HORN, LED_RGB, SCREENS, baseOf } from "./meshes.ts";
import { CODE_CABLE, CODE_UPLOAD, timelineOf, type End, type Item, type Plan, type Timeline, type Wire, type WireColor } from "./plan.ts";

export type BenchState = { step: number; playing: boolean; speed: number; /** A group of parts the maker points at in the first step. */ group: string | null; wires: readonly number[] | null };
export type BenchEvents = { frame?: () => void; end?: () => void; lost?: () => void; group?: (id: string | null) => void; land?: (what: "part" | "wire") => void };
/** What the laptop shows: the file, its first lines, the serial output and whether it is a Raspberry Pi running Python. */
export type Program = { file: string; code: string[]; lines: string[]; baud: number; board: string; pi: boolean };

const RGB: Record<WireColor, [number, number, number]> = { red: [224, 40, 48], black: [34, 34, 40], cyan: [18, 186, 212], pink: [240, 98, 170], purple: [148, 84, 222], blue: [48, 112, 240], orange: [246, 136, 32], gray: [142, 146, 160], yellow: [246, 200, 36], green: [48, 178, 88], white: [238, 238, 244], brown: [136, 84, 48] };
/** The laptop is drawn smaller than life, so the build stays the subject. */
const LAP = 0.6;
const VIOLET: V3 = [0.42, 0.24, 0.95], N = 40, FRONT = -Math.PI / 2;
const u = (p: V3): V3 => [p[0] * UNIT, p[1] * UNIT, p[2] * UNIT], T = (p: V3) => translate(p[0] * UNIT, p[1] * UNIT, p[2] * UNIT);
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

/** How far above its pin the wire itself starts: the length of the plug. */
const plug = (e: End, flat: boolean) => (e.joint === "pin" ? 13 : e.joint === "socket" ? 12 : e.joint === "hole" ? (flat ? 2.6 : 9) : 1.6);
/** The path of a finished wire in millimetres. */
export function pathOf(plan: Plan, w: Wire, i: number): V3[] {
  const a0 = add(w.a.p, w.a.d, plug(w.a, w.flat)), b0 = add(w.b.p, w.b.d, plug(w.b, w.flat)), dx = b0[0] - a0[0], dy = b0[1] - a0[1], d = Math.hypot(dx, dy);
  const side = ((i * 7) % 5) - 2, nx = d > 1 ? -dy / d : 0, ny = d > 1 ? dx / d : 0;
  let top = w.flat ? Math.max(a0[2], b0[2]) + 1.2 + d * 0.07 + (i % 3) * 0.8 : Math.max(a0[2], b0[2]) + 6 + d * 0.13 + (i % 4) * 2.6;
  // Over tall parts, not through them.
  for (const it of plan.items) if (!it.on && it.tall > 9 && it.id !== w.a.owner && it.id !== w.b.owner) for (let k = 1; k < 8; k++) { const x = a0[0] + (dx * k) / 8, y = a0[1] + (dy * k) / 8; if (Math.abs(x - it.p[0]) < it.w / 2 + 3 && Math.abs(y - it.p[1]) < it.h / 2 + 3) { top = Math.max(top, it.tall + 7); break; } }
  const k = w.flat ? 0.6 : 2.6, m = (f: number): V3 => [a0[0] + dx * f + nx * side * k, a0[1] + dy * f + ny * side * k, top], out = w.flat ? 1.2 : 4;
  return rope(d < 12 && !w.flat ? [a0, add(a0, w.a.d, out), [a0[0] + dx / 2, a0[1] + dy / 2, top], add(b0, w.b.d, out), b0] : [a0, add(a0, w.a.d, out), m(0.28), m(0.72), add(b0, w.b.d, out), b0], N);
}

/** Where a board's USB socket is and which way the cable leaves, in the board's own frame. */
const USB: Record<string, [V3, V3]> = { "arduino-uno": [[-38, 11.6, 9.4], [-1, 0, 0]], "arduino-nano": [[-24, 0, 5], [-1, 0, 0]], "esp32-devkit": [[0, -29, 4.6], [0, -1, 0]], "esp8266-nodemcu": [[0, -31, 4.6], [0, -1, 0]], "raspberry-pi-pico": [[0, 28, 4.4], [0, 1, 0]] };

type Cam = { target: V3; yaw: number; pitch: number; dist: number };
export class BenchStage {
  state: BenchState = { step: 0, playing: true, speed: 1, group: null, wires: null }; events: BenchEvents = {}; reduced = false;
  /** Seconds into the step, and where playback stops (the end of a replayed task). */
  time = 0; until: number | null = null;
  inset: [number, number] = [0, 0];
  readonly plan: Plan; private cv: HTMLCanvasElement; private gl: WorkshopGL; private program: Program; private lowPower: boolean;
  private raf: number | null = null; private last = 0; private t = 0; private step = -1; private ended = false;
  private cam: Cam | null = null; private user = { yaw: 0, pitch: 0, zoom: 1 }; private shot = -1;
  private view: View = { eye: [0, -6, 5], target: [0, 0, 0], fov: 0.5 }; private vp: M4 | null = null;
  private quality: number; private ema = 16; private settle = 0; private size = [0, 0];
  private tubes = new Map<string, { key: string; data: Float32Array }>(); private wireKey = ""; private wireMesh: Float32Array | null = null;
  private lines: Timeline[]; private paths: V3[][]; private trays = new Map<number, Map<string, V3>>(); private laptop: V3; private byId: Map<string, Item>;

  static create(cv: HTMLCanvasElement, plan: Plan, program: Program, opts: { lowPower?: boolean; reduced?: boolean } = {}): BenchStage | null {
    const labels = Object.fromEntries(plan.items.map((i) => [i.mesh, i.label ?? ""])), gl = WorkshopGL.create(cv, benchKit(plan, labels), opts);
    return gl ? new BenchStage(cv, gl, plan, program, !!opts.lowPower, !!opts.reduced) : null;
  }
  private constructor(cv: HTMLCanvasElement, gl: WorkshopGL, plan: Plan, program: Program, lowPower: boolean, reduced: boolean) {
    this.cv = cv; this.gl = gl; this.plan = plan; this.program = program; this.lowPower = lowPower;
    this.reduced = reduced; this.quality = lowPower ? 0.8 : 1;
    this.lines = plan.steps.map((_, i) => timelineOf(plan, i)); this.paths = plan.wires.map((w, i) => pathOf(plan, w, i)); this.byId = new Map(plan.items.map((i) => [i.id, i]));
    this.laptop = [this.byId.get("board")!.p[0] * 0.5 - 30, plan.bounds.max[1] + 78, 0];
    void document.fonts?.ready.then(() => this.gl.refreshText());
  }
  start() { if (this.raf === null && !document.hidden) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); } }
  stop() { if (this.raf !== null) cancelAnimationFrame(this.raf); this.raf = null; }
  dispose() { this.stop(); this.gl.dispose(); }

  /* ---------- playback ---------- */

  private get line() { return this.lines[this.state.step]!; }
  private get now() { return this.plan.steps[this.state.step]!; }
  get total() { return this.line.total; }
  get task() { let k = -1; this.line.tasks.forEach((x, i) => { if (this.time >= x.t0 - 0.2) k = i; }); return k; }
  seek(t: number) { this.time = clamp(t, 0, this.total); this.until = null; this.ended = false; }
  replay(k: number) { const x = this.line.tasks[k]; if (!x) return; this.time = Math.max(0, x.t0 - 0.25); this.until = x.t0 + x.dur + 0.1; this.ended = false; }
  resetCamera() { this.user = { yaw: 0, pitch: 0, zoom: 1 }; }
  orbit(dx: number, dy: number) { const q = this.user; q.yaw -= dx * 0.008; q.pitch = clamp(q.pitch + dy * 0.006, -1.2, 1.2); if (this.cam && !this.reduced) this.cam.yaw -= dx * 0.004; }
  zoomBy(k: number) { this.user.zoom = clamp(this.user.zoom * k, 0.5, 5); }

  private tick = (now: number) => {
    this.raf = null;
    if (document.hidden) return;
    if (this.gl.contextLost) { this.events.lost?.(); return; }
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    this.advance(dt); this.draw(dt); this.events.frame?.();
    this.raf = requestAnimationFrame(this.tick);
  };
  advance(dt: number) {
    const s = this.state; this.t += dt * 1000;
    if (s.step !== this.step) { this.step = s.step; this.time = this.reduced ? this.total : 0; this.until = null; this.ended = false; }
    if (s.playing && this.total > 0) {
      const was = this.time, line = this.line; this.time = Math.min(this.total, this.time + dt * s.speed);
      const hit = (c: { t0: number; dur: number }) => c.t0 + c.dur > was && c.t0 + c.dur <= this.time;
      if (Object.values(line.wires).some(hit)) this.events.land?.("wire"); else if (Object.values(line.items).some(hit)) this.events.land?.("part");
      if (this.time >= (this.until ?? this.total) && !this.ended) { this.ended = true; this.events.end?.(); }
    }
    this.moveCamera(dt);
  }

  /* ---------- where things are ---------- */

  /** Parts of a step wait beside the work before they fly in: small ones behind the breadboard, big ones in front. */
  private tray(step: number): Map<string, V3> {
    let m = this.trays.get(step);
    if (!m) {
      m = new Map(); this.trays.set(step, m);
      const row = this.plan.items.filter((i) => i.step === step), small = row[0]?.on, b = this.byId.get("bread");
      const w = row.map((i) => (small ? 13 : i.w + 14)), all = w.reduce((s, v) => s + v, 0), rows = small ? 1 : Math.ceil(all / 520), each = all / rows; let x = 0, r = 0, y = small ? b!.p[1] + BOARD_H / 2 + 16 : this.plan.bounds.min[1] - 14, deep = 0;
      row.forEach((i, k) => { if (x > each * 0.98 && r < rows - 1) { r++; x = 0; y -= deep + 12; deep = 0; } m!.set(i.id, [x - Math.min(all, each) / 2 + w[k]! / 2, small ? y : y - i.h / 2, small ? 1.6 : 0]); x += w[k]!; deep = Math.max(deep, i.h); });
    }
    return m;
  }
  private placeOf(i: Item): { p: V3; k: number } | null {
    const s = this.state.step;
    if (s === 0) return { p: [i.lay[0], i.lay[1], i.on ? 1.6 : 0], k: 1 };
    if (i.step < s) return { p: i.p, k: 1 }; if (i.step > s) return null;
    const c = this.line.items[i.id]!, k = clamp((this.time - c.t0) / c.dur), wait = this.tray(s).get(i.id)!;
    if (k >= 1) return { p: i.p, k: 1 }; if (k <= 0) return { p: wait, k: 0 };
    if (this.reduced) return { p: i.p, k };
    // Up and over, then straight down for the last part, the way a leg goes into its hole.
    const over: V3 = [i.p[0], i.p[1], i.p[2] + (i.on ? 26 : 44)], e = ease(clamp(k / 0.68)), q = lerp3(wait, over, e);
    return k < 0.68 ? { p: [q[0], q[1], q[2] + Math.sin(Math.PI * e) * 22], k } : { p: lerp3(over, i.p, ease((k - 0.68) / 0.32)), k };
  }

  /* ---------- camera ---------- */

  private fit(pts: V3[], yaw: number, pitch: number, pad: number) { return fitPoints(pts, yaw, pitch, 0.5, pad, this.cv.clientWidth, this.cv.clientHeight, this.inset); }
  private want(): Cam {
    const q = this.user, s = this.now, { min, max } = this.plan.bounds, done = this.time >= this.total - 0.01 && this.until === null, k = this.task, task = !done && k >= 0 ? s.tasks[k] : undefined;
    let yaw = FRONT + 0.16, pitch = 0.9, pad = 1.06, pts: V3[] = [];
    const box = (a: V3, b: V3) => { for (const x of [a[0], b[0]]) for (const y of [a[1], b[1]]) for (const z of [a[2], b[2]]) pts.push([x, y, z]); };
    const around = (p: V3, r: number) => box([p[0] - r, p[1] - r, 0], [p[0] + r, p[1] + r, 26]);
    const hot = this.state.wires;
    if (hot?.length) for (const w of hot) { around(this.plan.wires[w]!.a.p, 30); around(this.plan.wires[w]!.b.p, 30); }
    else if (s.kind === "parts") { yaw = FRONT; pitch = 1.14; for (const i of this.plan.items) box([i.lay[0] - i.w / 2, i.lay[1] - i.h / 2, 0], [i.lay[0] + i.w / 2, i.lay[1] + i.h / 2, i.on ? 12 : i.tall]); pad = 1.1; for (const g of this.plan.groups) pts.push([g.at[0], g.at[1] - 12, 0]); }
    else if (s.kind === "bread") { const b = this.byId.get("bread")!; yaw = FRONT + 0.1; pitch = 0.84; if (task) { const i = this.byId.get(task.items[0]!)!; around([i.p[0], b.p[1] + 6, 0], 34); } else box([b.p[0] - b.w / 2, b.p[1] - b.h / 2, 0], [b.p[0] + b.w / 2, b.p[1] + b.h / 2, 18]); }
    else if (s.kind === "power" || s.kind === "signals" || s.kind === "supply") { const ws = task?.wires ?? s.tasks.flatMap((x) => x.wires); for (const w of ws) { around(this.plan.wires[w]!.a.p, 24); around(this.plan.wires[w]!.b.p, 24); } }
    else if (s.kind === "code" || s.kind === "run") { yaw = FRONT + 0.2; pitch = 0.62; pad = 1; box([min[0], min[1], 0], [max[0], max[1], 20]); const l = this.laptop; box([l[0] - 92, l[1] - 60, 0], [l[0] + 92, l[1] + 100, 122]); }
    else { box([min[0], min[1], 0], [max[0], max[1], 24]); if (!done) for (const [id, p] of this.tray(this.state.step)) { const i = this.byId.get(id)!; pts.push([p[0] - i.w / 2, p[1] - i.h / 2, 0], [p[0] + i.w / 2, p[1] - i.h / 2, 0]); } }
    yaw += q.yaw; pitch = clamp(pitch + q.pitch, 0.08, 1.5);
    const f = this.fit(pts.map(u), yaw, pitch, pad); pts = [];
    return { target: f.target, yaw, pitch, dist: Math.max(1.5, f.dist) / q.zoom };
  }
  private moveCamera(dt: number) {
    if (this.shot !== this.state.step) { this.shot = this.state.step; this.resetCamera(); }
    const w = this.want(), c = this.cam, k = 1 - Math.exp(-dt * 2.4);
    this.cam = !c || this.reduced ? w : { target: lerp3(c.target, w.target, k), yaw: turn(c.yaw, w.yaw, k), pitch: lerp(c.pitch, w.pitch, k), dist: lerp(c.dist, w.dist, k) };
    const q = this.cam;
    this.view = { target: q.target, fov: 0.5, eye: [q.target[0] + Math.cos(q.yaw) * Math.cos(q.pitch) * q.dist, q.target[1] + Math.sin(q.yaw) * Math.cos(q.pitch) * q.dist, Math.max(0.12, q.target[2] + Math.sin(q.pitch) * q.dist)] };
  }
  private toScreen(p: V3): [number, number] | null {
    const m = this.vp;
    if (!m || m[3]! * p[0] + m[7]! * p[1] + m[11]! * p[2] + m[15]! <= 0.05) return null;
    const q = transformPoint(m, p); return [(q[0] * 0.5 + 0.5) * this.cv.clientWidth, (0.5 - q[1] * 0.5) * this.cv.clientHeight];
  }
  /** Where a label goes, in CSS pixels: a group of parts in the first step, or an end of a wire (`12a`, `12b`). */
  labelAt(kind: string, id: string): [number, number] | null {
    if (kind === "group") { const g = this.plan.groups.find((x) => x.id === id); return g && this.state.step === 0 ? this.toScreen(u(add(g.at, [0, -2, 0]))) : null; }
    const w = this.plan.wires[parseInt(id, 10)], e = w && (id.endsWith("a") ? w.a : w.b); return e ? this.toScreen(u(add(e.p, e.d, plug(e, w.flat) + 3))) : null;
  }
  tap(x: number, y: number) {
    if (this.state.step !== 0) return;
    let best: string | null = null, bd = 60;
    for (const g of this.plan.groups) for (const id of g.items) { const c = this.toScreen(u(this.byId.get(id)!.lay)); if (c) { const d = Math.hypot(c[0] - x, c[1] - y); if (d < bd) { bd = d; best = g.id; } } }
    this.events.group?.(best);
  }
  /** Wires being plugged in now, or the ones the maker points at. */
  active(): number[] { const s = this.state; if (s.wires) return [...s.wires]; return Object.entries(this.line.wires).filter(([, c]) => this.time > c.t0 - 0.2 && this.time < c.t0 + c.dur + 0.3).map(([k]) => Number(k)); }

  /* ---------- wires ---------- */

  private wires(): Float32Array | null {
    const s = this.state, hot = s.wires, keys: string[] = [], list: Float32Array[] = [], seg = this.lowPower ? 6 : 8;
    const put = (id: string, key: string, make: (mb: Shape) => void) => { keys.push(`${id}:${key}`); let c = this.tubes.get(id); if (!c || c.key !== key) { const mb = new Shape(); make(mb); c = { key, data: mb.toArray() }; this.tubes.set(id, c); } list.push(c.data); };
    if (s.step > 0) this.plan.wires.forEach((w, i) => {
      const c = this.line.wires[i], k = w.step < s.step ? 1 : w.step > s.step ? 0 : c ? clamp((this.time - c.t0) / c.dur) : 1, lit = hot ? (hot.includes(i) ? 1 : -1) : 0;
      if (k <= 0) return;
      put(`w${i}`, `${k >= 1 ? "on" : k.toFixed(3)}|${lit}`, (mb) => {
        const all = this.paths[i]!, pts = all.slice(0, Math.max(2, Math.ceil(N * ease(k)))), rgb = RGB[w.color], pale = (v: number) => Math.round(v * 0.28 + 196 * 0.72), col: Color = lit < 0 ? [pale(rgb[0]), pale(rgb[1]), pale(rgb[2])] : rgb, r = (w.flat ? 0.6 : 0.8) * (lit > 0 ? 1.4 : 1), dark: Color = lit < 0 ? [150, 150, 158] : [28, 28, 34];
        mb.tube(pts, r, seg, col, lit > 0 ? [0, 0.5, 0.35, 0] : M.cable);
        const cap = (e: End) => {
          const [x, y, z] = e.p;
          if (e.joint === "pin") mb.block(x, y, z + 0.1, 2.44, 2.44, 13, dark, M.plastic, 0.25, 0.3);
          else if (e.joint === "socket") { mb.block(x, y, z + 1, 2.44, 2.44, 11, dark, M.plastic, 0.25, 0.3); mb.box([x, y, z], [0.32, 0.32, 1.4], [232, 190, 96], M.gold); }
          else if (e.joint === "hole") { if (w.flat) mb.cylinder([x, y, z - 0.4], [x, y, z + 2.8], 0.85, 8, col, M.plastic); else { mb.block(x, y, z + 1, 2.3, 2.3, 8, dark, M.plastic, 0.25, 0.3); mb.box([x, y, z], [0.3, 0.3, 1.3], [232, 190, 96], M.gold); } }
          else if (e.joint === "term") mb.cylinder(add(e.p, e.d, -2.6), add(e.p, e.d, 2.4), r * 1.25, 10, [206, 208, 216], M.brushed);
          else mb.cylinder(add(e.p, e.d, -0.6), add(e.p, e.d, 5), 1.5, 9, lit < 0 ? dark : [150, 124, 232], M.plastic);
        };
        cap(w.a); if (k >= 1) cap(w.b);
      });
    });
    const usb = USB[this.plan.board], kind = this.now.kind;
    if (usb && (kind === "code" || kind === "run")) {
      const k = kind === "run" ? 1 : clamp((this.time - this.line.tasks[0]!.t0) / (CODE_CABLE - 0.3)), n = Math.max(2, Math.ceil(N * ease(k))), b = this.byId.get("board")!.p, a = add(b, usb[0]), l = this.laptop, x = this.plan.bounds.min[0] - 24;
      if (k > 0) put("usb", String(n), (mb) => {
        const pts = rope([[l[0] - 90, l[1] - 20, 5], [l[0] - 106, l[1] - 24, 4], [Math.min(x, l[0] - 112), l[1] - 66, 2.4], [x, (l[1] + a[1]) / 2 - 20, 2.4], add([a[0], a[1], 3], usb[1], usb[1][1] > 0 ? 24 : 40), add(a, usb[1], 24), add(a, usb[1], 18)], N);
        mb.tube(pts.slice(0, n), 1.9, seg, [48, 48, 58], M.cable);
        if (k >= 1) { const p = add(a, usb[1], 11); mb.block(p[0], p[1], a[2] - 3.4, usb[1][0] ? 17 : 10, usb[1][0] ? 10 : 17, 7, [48, 48, 58], M.plastic, 1.4, 0.8); const q = add(a, usb[1], 0.6); mb.block(q[0], q[1], a[2] - 1.6, usb[1][0] ? 5 : 7, usb[1][0] ? 7 : 5, 3.2, [206, 208, 216], M.brushed, 0.5, 0.3); }
      });
    }
    const key = keys.join(";");
    if (key === this.wireKey) return this.wireMesh;
    this.wireKey = key;
    if (!list.length) return (this.wireMesh = null);
    const all = new Float32Array(list.reduce((n, a) => n + a.length, 0)); let o = 0; for (const a of list) { all.set(a, o); o += a.length; }
    return (this.wireMesh = all);
  }

  private screenText(): string {
    const p = this.program, kind = this.now.kind, t0 = this.line.tasks[1]?.t0 ?? 0, up = this.time - t0;
    if (kind === "run") { const n = Math.floor(this.runT * 1.6) + 1, all = Array.from({ length: Math.min(n, 60) }, (_, i) => p.lines[i % p.lines.length]!); return [p.pi ? p.file : "Serial Monitor", p.pi ? "Python 3" : `${p.baud} baud`, ...all.slice(-12)].join("\n"); }
    return [p.file, up < 0 ? p.board : up < CODE_UPLOAD - 0.6 ? `${p.pi ? "Copying" : "Uploading"} ${Math.round(clamp(up / (CODE_UPLOAD - 0.6)) * 100)}%` : "Done", ...p.code].join("\n");
  }
  /** Seconds since the last step was opened. */
  private runT = 0;

  draw(dt: number) {
    const cw = this.cv.clientWidth, ch = this.cv.clientHeight;
    if (!cw || !ch) return;
    this.ema = this.ema * 0.92 + dt * 1000 * 0.08;
    if (this.t > this.settle) { if (this.ema > 24 && this.quality > 0.5) { this.quality = Math.max(0.5, this.quality * 0.85); this.settle = this.t + 1200; } else if (this.ema < 17.5 && this.quality < 1) { this.quality = Math.min(1, this.quality * 1.08); this.settle = this.t + 4000; } }
    const dpr = Math.min(2, window.devicePixelRatio || 1), W = Math.max(1, Math.round(cw * dpr * this.quality)), H = Math.max(1, Math.round(ch * dpr * this.quality));
    if (W !== this.size[0] || H !== this.size[1]) { this.cv.width = W; this.cv.height = H; this.size = [W, H]; }
    this.vp = viewProjection(this.view, W / H);

    const s = this.state, kind = this.now.kind, run = kind === "run", items: Draw[] = [{ mesh: "bench", m: identity() }], sprites: Sprite[] = [], pulse = this.reduced ? 0.6 : 0.5 + 0.5 * Math.sin(this.t / 240);
    this.runT = run ? (this.state.playing || this.reduced ? this.runT + (this.reduced ? 0 : dt * s.speed) : this.runT) : 0;
    const t = this.runT, group = s.group ? this.plan.groups.find((g) => g.id === s.group) : undefined;
    const glow = (p: V3, r: number, c: readonly number[], a: number, ring = false) => sprites.push({ p: u(p), r, col: [c[0]! / 255, c[1]! / 255, c[2]! / 255, a], add: true, ring });
    let n = 0;
    for (const i of this.plan.items) {
      const q = this.placeOf(i); if (!q) continue;
      const at = q.p, m = T(at), tint: Rgba | undefined = group?.items.includes(i.id) ? [...VIOLET, 0.35 + 0.35 * pulse] : q.k > 0 && q.k < 1 ? [...VIOLET, 0.08 * Math.sin(Math.PI * q.k)] : undefined, fade = this.reduced && q.k < 1 ? q.k : undefined;
      items.push({ mesh: i.mesh, m, tint, alpha: fade });
      if (q.k > 0 && q.k < 1 && !this.reduced && !i.on) items.push({ mesh: i.mesh, m: T(i.p), ghost: true, tint: [...VIOLET, 0.15] });
      if (!i.component) continue;
      const { id, kind: look } = baseOf(i.mesh), on = run && !this.reduced, k = n++;
      const part = (mesh: string, mm: M4) => items.push({ mesh, m: mul(m, mm), tint, alpha: fade });
      if (HORN[id]) { const [x, z] = HORN[id]!; part(`horn:${id}`, mul(T([x, 0, z]), rotZ(Math.PI / 2 + (on ? Math.sin(t * 1.3 + k) * 1.1 : 0)))); }
      else if (id === "dc-motor") { const spin = on ? t * 5 : 0; part("motor", mul(T([22, 10, 32.5]), rotZ(Math.PI))); part("wheel", mul(T([22, -16, 32.5]), rotY(spin))); }
      else if (id === "fan-5v") part("blades", mul(T([0, 0, 1.4]), rotZ(on ? t * 9 : 0)));
      else if (id === "stepper-nema17") part("pointer", mul(T([0, 0, 56]), rotZ(on ? t * 1.4 : 0))); else if (id === "stepper-28byj48") part("pointer", mul(T([0, 11, 25]), rotZ(on ? t * 1.1 : 0)));
      if (!run) continue;
      if (SCREENS[id]) part(`${i.mesh}#lit`, identity());
      if (id === "led") { const c = LED_RGB[look] ?? LED_RGB.red!, b = this.reduced ? 1 : clamp(Math.sin(t * 2.6 - k * 0.9) * 3 + 0.6); if (b > 0.02) { glow([at[0], at[1], at[2] + (i.mesh.endsWith("/loose") ? 11 : 8.6)], 0.1, c, 0.95 * b); glow([at[0], at[1], at[2] + 8.6], 0.34, c, 0.32 * b); } }
      else if (id === "rgb-led") { const c = [0, 2.1, 4.2].map((o) => 128 + 127 * Math.sin(t * 1.4 + o)); glow([at[0], at[1], at[2] + 10], 0.12, c, 0.95); glow([at[0], at[1], at[2] + 10], 0.36, c, 0.35); }
      else if (id === "ws2812b-strip" || id === "ws2812b-ring") { const strip = id === "ws2812b-strip", cnt = strip ? 9 : 16; for (let j = 0; j < cnt; j++) { const a = ((j + 0.5) / 16) * Math.PI * 2, p: V3 = strip ? [at[0] - 66 + j * 16.5, at[1], 3] : [at[0] + Math.cos(a) * 28.4, at[1] + Math.sin(a) * 28.4, 5], c = [0, 2.1, 4.2].map((o) => 128 + 127 * Math.sin(t * 2 + o + j * 0.5)); glow(p, 0.06, c, 0.95); glow(p, 0.15, c, 0.35); } }
      else if ((id === "buzzer-active" || id === "buzzer-passive" || id === "speaker-8ohm") && on) for (let j = 0; j < 3; j++) { const f = (t * 0.9 + j / 3) % 1; if (Math.sin(t * 2) > -0.2) glow([at[0], at[1], at[2] + 11 + f * 14], 0.06 + f * 0.22, [120, 84, 230], 0.55 * (1 - f), true); }
      else if (id === "hc-sr04" && on) for (let j = 0; j < 3; j++) { const f = (t * 1.1 + j / 3) % 1; glow([at[0], at[1], 16 + f * 50], 0.08 + f * 0.26, [13, 158, 132], 0.5 * (1 - f), true); }
      else if (id === "relay-module") glow([at[0] - 13, at[1] - 9, 4], 0.09, [80, 230, 110], Math.sin(t * 1.4 + k) > 0 ? 0.9 : 0.15);
    }
    if (kind === "code" || run) {
      const k = run ? 1 : ease(clamp(this.time / 0.5 + 0.3)), l = this.laptop; items.push({ mesh: "laptop", m: mul(T([l[0], l[1] + (1 - k) * 60, 0]), scale(LAP, LAP, LAP)) });
      if (this.plan.board === "arduino-uno") { const b = this.byId.get("board")!.p, led = (id: keyof typeof UNO_LED, c: number[]) => { const p = UNO_LED[id]; glow([b[0] + p[0], b[1] + p[1], p[2] - UNO_DROP], 0.08, c, 0.9); }, up = this.time - (this.line.tasks[1]?.t0 ?? 0); if (run || this.time > CODE_CABLE) led("on", [40, 220, 80]); if (!run && up > 0 && up < CODE_UPLOAD - 0.6 && Math.sin(this.t / 34) > -0.2) { led("tx", [255, 160, 20]); led("rx", [255, 160, 20]); } }
    }
    for (const i of this.active()) { const w = this.plan.wires[i]!; for (const e of [w.a, w.b]) glow([e.p[0], e.p[1], e.p[2] + 0.4], 0.045 + 0.02 * pulse, [107, 61, 242], 0.95, true); }
    const f = this.cam!.target, near = clamp(this.cam!.dist / 3.4, 1.1, 3.6);
    this.gl.render({ view: this.view, items, wires: this.wires(), wiresM: identity(), sprites, screen: kind === "code" || run ? this.screenText() : "", scene: "bench", focus: [f[0], f[1], 0], reach: near }, W, H);
  }
}
