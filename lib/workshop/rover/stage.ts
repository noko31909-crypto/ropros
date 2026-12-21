/**
 * The rover's live scene. Everything in a build step is a function of the step and its time (data.ts), so pausing,
 * scrubbing and replaying need no extra state. The last step hands the finished rover to the simulation (sim.ts).
 */
import type { V3 } from "../../ftc/sim/render3d.ts";
import { ease, identity, lerp, lerp3, mul, rotX, rotY, rotZ, transformPoint, translate, type M4 } from "../../ftc/sim/gl/math.ts";
import type { Color } from "../../ftc/sim/gl/mesh.ts";
import { UNIT, WorkshopGL, viewProjection, type Item, type Kit, type Rgba, type Sprite, type View } from "../gl.ts";
import { M, Shape } from "../shapes.ts";
import { atlas, floor, mat, screen } from "./art.ts";
import { KIT, LOOSE, PART, PARTS, PIN, SENSOR_AT, TIMELINES, UNO_AT, DRV_AT, UPPER_Z, WIRES, progressOf, stepIndex, taskAt, type Inst, type KitId, type MeshId, type Pose, type StepId, type Wire } from "./data.ts";
import { BOX_LIFT, DRV_LED, UNO_LED, buildMesh } from "./meshes.ts";
import { LAYOUTS, NOSE, Runner, TUNE, moveRover, sketch, startRover, type Obstacle, type Rover, type Tune } from "./sim.ts";

export type DriveMode = "sketch" | "manual" | "stop";
export type RoverState = {
  step: StepId; playing: boolean; speed: number; explode: number;
  /** Rows the maker points at: a group of parts, or wires by index. */
  kit: KitId | null; wires: readonly number[] | null;
  drive: DriveMode; stick: { x: number; y: number }; pwm: number; top: boolean; tune: Tune;
};
export const START: RoverState = { step: "parts", playing: true, speed: 1, explode: 0, kit: null, wires: null, drive: "stop", stick: { x: 0, y: 0 }, pwm: 200, top: false, tune: TUNE };
export type RoverEvents = { frame?: () => void; end?: () => void; lost?: () => void; kit?: (id: KitId | null) => void; /** A part or a plug has just reached its place. */ land?: (what: "part" | "wire") => void; print?: (line: string) => void };

const KITCHEN: Kit = { build: (id) => buildMesh(id as MeshId), ground: ["bench", "arena"], atlas, mat, floor, screen: { w: 1024, h: 640, draw: screen } };
const RGB: Record<Wire["color"], [number, number, number]> = { red: [224, 40, 48], black: [34, 34, 40], cyan: [18, 186, 212], pink: [240, 98, 170], purple: [148, 84, 222], blue: [48, 112, 240], orange: [246, 136, 32], gray: [142, 146, 160], yellow: [246, 200, 36], green: [48, 178, 88] };
const VIOLET: V3 = [0.42, 0.24, 0.95], TEAL: V3 = [0.05, 0.62, 0.52];
const u = (p: V3): V3 => [p[0] * UNIT, p[1] * UNIT, p[2] * UNIT];
const T = (p: V3) => translate(p[0] * UNIT, p[1] * UNIT, p[2] * UNIT);
const poseM = (q: Pose): M4 => mul(T(q.p), mul(rotZ(q.r[2]), mul(rotY(q.r[1]), rotX(q.r[0]))));
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
const bez = (a: V3, b: V3, c: V3, d: V3, t: number): V3 => { const q = 1 - t; return [0, 1, 2].map((i) => q * q * q * a[i]! + 3 * q * q * t * b[i]! + 3 * q * t * t * c[i]! + t * t * t * d[i]!) as V3; };
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** Smooth curve through points, resampled to `n` evenly spaced ones. */
export function rope(p: V3[], n: number): V3[] {
  const fine: V3[] = [];
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, d = p[Math.min(p.length - 1, i + 2)]!;
    // Centripetal spacing keeps tight bends from overshooting.
    const g = (x: V3, y: V3) => Math.max(1e-3, Math.sqrt(Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]))), t1 = g(a, b), t2 = t1 + g(b, c), t3 = t2 + g(c, d);
    for (let k = 0; k < 10; k++) {
      const t = t1 + ((t2 - t1) * k) / 10, L = (x: V3, y: V3, s: number, e: number): V3 => lerp3(x, y, (t - s) / (e - s));
      const A1 = L(a, b, 0, t1), A2 = L(b, c, t1, t2), A3 = L(c, d, t2, t3), B1 = L(A1, A2, 0, t2), B2 = L(A2, A3, t1, t3);
      fine.push(L(B1, B2, t1, t2));
    }
  }
  fine.push(p[p.length - 1]!);
  const len = [0]; for (let i = 1; i < fine.length; i++) len.push(len[i - 1]! + Math.hypot(...([0, 1, 2].map((j) => fine[i]![j]! - fine[i - 1]![j]!) as V3)));
  const all = len[len.length - 1]!, out: V3[] = [];
  for (let i = 0, k = 0; i < n; i++) { const d = (all * i) / (n - 1); while (k < len.length - 2 && len[k + 1]! < d) k++; const s = len[k + 1]! - len[k]!; out.push(lerp3(fine[k]!, fine[k + 1]!, s > 1e-9 ? clamp((d - len[k]!) / s) : 0)); }
  return out;
}

/** Plug housings stand on the pin, so the wire starts above it. */
const PLUG = 14, plugged = (id: string) => /^(board|us)\./.test(id) || /^drv\.(EN|IN)/.test(id);
const N = 44;
/** The path of a finished wire in the car's frame; motor leads run from the motor to the driver. `move` shifts pins in the exploded view. */
export function wirePath(w: Wire, move: (owner: string) => V3 = () => [0, 0, 0]): V3[] {
  const a = PIN[w.from]!, b = PIN[w.to]!, oa = move(a.owner), ob = move(b.owner), end = (p: typeof a, o: V3): [V3, V3] => { const s = add(add(p.p, o), p.d, plugged(p.id) ? PLUG - 1 : 0); return [s, add(s, p.d, w.kind === "thick" ? 6 : 5)]; };
  const [a0, a1] = end(a, oa), [b0, b1] = end(b, ob), m = w.via.length + 1;
  const pts = rope([a0, a1, ...w.via.map((v, i) => add(add(v, oa, 1 - (i + 1) / m), ob, (i + 1) / m)), b1, b0], N);
  return w.kind === "lead" ? pts.reverse() : pts;
}
/** A freshly soldered lead: a loose curl in the motor's own frame. */
const curl = (side: number, neg: boolean): V3[] => rope([[55.5, side * 12.4, neg ? -4 : 4], [58, side * 16, neg ? -3 : 5], [57, side * 23, neg ? 2 : 9], [49, side * 27, neg ? 9 : 15], [38, side * 25, neg ? 15 : 21], [30, side * 20, neg ? 21 : 25]], N);
/** The same lead pulled up through the centre hole of the upper deck, end in the air. */
const loose = (w: Wire): V3[] => { const p = PIN[w.to]!.p, v = [...w.via].reverse(), c = v[1]!, s = Math.sign(p[1]) || 1; return rope([p, add(p, PIN[w.to]!.d, 5), v[0]!, c, [c[0], c[1], 62], [c[0] + (p[0] > 0 ? 5 : -5), c[1] + s * 6, 78], [c[0] + (p[0] > 0 ? 12 : -12), c[1] + s * 17, 84]], N); };

/* ---------- where things wait ---------- */

/** Radius a part needs on the mat before it is fitted; parts not listed come in from above. */
const ROOMY: Partial<Record<MeshId, number>> = { motorA: 19, motorB: 19, wheel: 36, sensor: 28, sensorBracket: 26, battery: 60, strap: 26, driver: 28, uno: 40, switch: 16 };
const TRAYS: Partial<Record<StepId, Map<string, Pose>>> = {};
/** Parts of a step wait in a row in front of the car. */
export function trayOf(step: StepId): Map<string, Pose> {
  return (TRAYS[step] ??= (() => {
    const row = PARTS.filter((p) => p.step === step && p.lay && ROOMY[p.mesh]), all = row.reduce((s, p) => s + ROOMY[p.mesh]! * 2 + 8, -8), m = new Map<string, Pose>();
    let x = -all / 2;
    for (const p of row) { const r = ROOMY[p.mesh]!; m.set(p.id, { p: [x + r, step === "wheels" ? -152 : -138, p.lay!.p[2]], r: p.lay!.r }); x += r * 2 + 8; }
    return m;
  })());
}
/** Screws, bolts and nuts in neat rows for the parts layout. */
const PILE: Map<string, Pose> = (() => {
  const m = new Map<string, Pose>(), n: Record<string, number> = {};
  for (const p of PARTS) if (p.kit === "screws") { const k = p.mesh === "screwUp" ? "screw" : p.mesh, i = n[k] = (n[k] ?? -1) + 1; m.set(p.id, k === "bolt30" ? { p: [-32 + i * 8.5, -168, 2.8], r: [Math.PI / 2, 0, 0] } : k === "nut" ? { p: [46 + i * 8.5, -128, 0], r: [0, 0, 0] } : { p: [46 + (i % 11) * 7.6, -146 - Math.floor(i / 11) * 9, 2], r: p.mesh === "screwUp" ? [0, 0, 0] : [Math.PI, 0, 0] }); }
  return m;
})();
const layOf = (p: Inst): Pose | null => p.lay ?? PILE.get(p.id) ?? null;
/** Where each group's label goes in the parts layout. */
export const LABEL_AT: Record<KitId, V3> = (() => {
  const g = Object.fromEntries(KIT.map((k) => [k, [] as V3[]])) as Record<KitId, V3[]>;
  for (const p of PARTS) { const l = layOf(p); if (p.kit && l) g[p.kit].push(l.p); }
  for (const l of LOOSE) g[l.kit].push(l.lay.p);
  return Object.fromEntries(KIT.map((k) => { const v = g[k], n = Math.max(1, v.length); return [k, [v.reduce((s, p) => s + p[0], 0) / n, Math.min(...v.map((p) => p[1]), 1e3) - (k === "switch" ? 18 : 0), 0]]; })) as unknown as Record<KitId, V3>;
})();

/* ---------- cameras ---------- */

type Shot = { yaw: number; pitch: number; c: V3; h: V3; pad?: number };
const FRONT = -Math.PI / 2;
const SHOTS: Record<StepId, Shot> = {
  parts: { yaw: FRONT, pitch: 1.12, c: [0, 0, 0], h: [272, 186, 6], pad: 0.98 }, motors: { yaw: FRONT + 0.32, pitch: 0.66, c: [0, -52, 24], h: [118, 128, 20] },
  wheels: { yaw: FRONT + 0.42, pitch: 0.5, c: [0, -54, 30], h: [118, 136, 26] }, lower: { yaw: FRONT + 0.72, pitch: 0.62, c: [0, -44, 28], h: [118, 122, 24] },
  upper: { yaw: FRONT + 0.45, pitch: 0.5, c: [0, 0, 44], h: [124, 88, 34] }, boards: { yaw: FRONT - 0.3, pitch: 0.72, c: [-4, -18, 56], h: [116, 96, 30] },
  motorWires: { yaw: -FRONT + 0.75, pitch: 0.72, c: [6, 0, 66], h: [70, 52, 24] }, signals: { yaw: -FRONT + 0.62, pitch: 0.7, c: [4, 0, 74], h: [112, 60, 30] },
  power: { yaw: -FRONT + 0.7, pitch: 0.78, c: [-26, 10, 66], h: [84, 66, 26] }, code: { yaw: FRONT + 0.38, pitch: 0.42, c: [-34, 96, 92], h: [170, 130, 96] }, drive: { yaw: 0, pitch: 0.5, c: [0, 0, 0], h: [0, 0, 0] },
};
const CLOSE: Partial<Record<StepId, Record<number, Shot>>> = {
  motors: { 0: { yaw: FRONT + 0.1, pitch: 0.72, c: [0, -138, 22], h: [92, 36, 20] }, 3: { yaw: FRONT + 0.5, pitch: 0.34, c: [0, -8, 32], h: [92, 74, 14] } },
  lower: { 0: { yaw: 0.62, pitch: 0.55, c: [96, 0, 34], h: [40, 44, 22] }, 1: { yaw: 0.6, pitch: 0.45, c: [98, -12, 36], h: [48, 54, 24] } },
  motorWires: { 1: { yaw: FRONT - 0.75, pitch: 0.72, c: [6, 0, 66], h: [70, 52, 24] }, 2: { yaw: FRONT - 0.5, pitch: 0.95, c: [24, 0, 72], h: [40, 34, 14] } },
  signals: { 0: { yaw: -FRONT + 1.1, pitch: 0.75, c: [8, -8, 72], h: [34, 26, 14] }, 3: { yaw: 0.55, pitch: 0.62, c: [28, 0, 60], h: [110, 60, 30] } },
};

type Cam = { target: V3; yaw: number; pitch: number; dist: number };

export class RoverStage {
  state: RoverState = START; events: RoverEvents = {}; reduced = false;
  /** Seconds into the step, and where playback stops (the end of a replayed task). */
  time = 0; until: number | null = null;
  /** Pixels at the top and bottom of the canvas that controls cover; the subject is framed between them. */
  inset: [number, number] = [0, 0];
  rover: Rover = startRover(); obstacles: Obstacle[] = LAYOUTS[0]!.map((o) => ({ ...o }));
  private runner = new Runner(); private mode: DriveMode = "stop";
  private cv: HTMLCanvasElement; private gl: WorkshopGL; private lowPower: boolean;
  private raf: number | null = null; private last = 0; private t = 0; private step: StepId = "parts"; private ended = false;
  private cam: Cam | null = null; private user = { yaw: 0, pitch: 0, zoom: 1 }; private shot = "";
  private view: View = { eye: [0, -6, 5], target: [0, 0, 0], fov: 0.5 }; private vp: M4 | null = null;
  private explode = 0; private spin = 0; private quality = 1; private ema = 16; private settle = 0; private size = [0, 0];
  private tubes = new Map<string, { key: string; data: Float32Array }>(); private wireKey = ""; private wireMesh: Float32Array | null = null;

  static create(cv: HTMLCanvasElement, opts: { lowPower?: boolean; reduced?: boolean } = {}): RoverStage | null {
    const gl = WorkshopGL.create(cv, KITCHEN, opts);
    return gl ? new RoverStage(cv, gl, !!opts.lowPower, !!opts.reduced) : null;
  }
  private constructor(cv: HTMLCanvasElement, gl: WorkshopGL, lowPower: boolean, reduced: boolean) {
    this.cv = cv; this.gl = gl; this.lowPower = lowPower; this.reduced = reduced; this.quality = lowPower ? 0.8 : 1;
    void document.fonts?.ready.then(() => this.gl.refreshText());
  }
  start() { if (this.raf === null && !document.hidden) { this.last = performance.now(); this.raf = requestAnimationFrame(this.tick); } }
  stop() { if (this.raf !== null) cancelAnimationFrame(this.raf); this.raf = null; }
  dispose() { this.stop(); this.gl.dispose(); }

  /* ---------- playback ---------- */

  get total() { return TIMELINES[this.state.step].total; }
  get task() { return taskAt(this.state.step, this.time); }
  seek(t: number) { this.time = clamp(t, 0, this.total); this.until = null; this.ended = false; }
  /** Plays one task and stops at its end. */
  replay(k: number) { const x = TIMELINES[this.state.step].tasks[k]; if (!x) return; this.time = Math.max(0, x.t0 - 0.25); this.until = x.t0 + x.dur + 0.1; this.ended = false; }
  resetCamera() { this.user = { yaw: 0, pitch: 0, zoom: 1 }; }
  orbit(dx: number, dy: number) { const q = this.user; q.yaw -= dx * 0.008; q.pitch = clamp(q.pitch + dy * 0.006, -1.2, 1.2); if (this.cam && !this.reduced) this.cam.yaw -= dx * 0.004; }
  zoomBy(k: number) { this.user.zoom = clamp(this.user.zoom * k, 0.5, 4); }

  /* ---------- driving ---------- */

  resetRover(layout?: number) { if (layout !== undefined) this.obstacles = LAYOUTS[layout % LAYOUTS.length]!.map((o) => ({ ...o })); this.rover = startRover(); this.mode = "stop"; this.runner.stop(); }

  /* ---------- frames ---------- */

  private get tall() { return this.cv.clientHeight > this.cv.clientWidth * 0.95; }
  private get driving() { return this.state.step === "drive"; }
  private prog(p: { step: StepId; off?: { step: StepId } }, id: string) { return progressOf(p, TIMELINES[this.state.step].clips.get(id), this.state.step, this.time); }
  private out(id: string): V3 { const p = PART[id]; return p ? [p.out[0] * this.explode, p.out[1] * this.explode, p.out[2] * this.explode] : [0, 0, 0]; }
  private lift() { const k = ease(this.prog(PART.box!, "box")); return this.driving ? 0 : k * BOX_LIFT; }
  /** Car frame to world units. */
  private carM(): M4 {
    const w = this.rover;
    return this.driving ? mul(T([w.x, w.y, 0]), rotZ(w.yaw)) : T([0, 0, this.lift()]);
  }
  /** Where a part is right now: matrix, how far along it is, and whether to draw it. */
  private placeOf(p: Inst): { m: M4; k: number; fade: number } | null {
    const step = this.state.step, car = this.carM();
    if (step === "parts") { const l = layOf(p); return l ? { m: poseM(l), k: 1, fade: 1 } : null; }
    const k = this.driving ? (p.off ? 0 : stepIndex(p.step) <= stepIndex("power") ? 1 : 0) : this.prog(p, p.id);
    const home: Pose = { p: add(p.at.p, this.out(p.id)), r: p.at.r }, world = p.mesh === "stand" || p.mesh === "box" || p.mesh === "laptop";
    const base = world ? identity() : car;
    if (k >= 1) return { m: mul(base, poseM(home)), k: 1, fade: 1 };
    const wait = trayOf(step).get(p.id), clip = TIMELINES[step].clips.get(p.id);
    if (k <= 0) return clip && !clip.off && wait && !this.driving ? { m: poseM(wait), k: 0, fade: 1 } : null;
    if (this.reduced) return { m: mul(base, poseM(home)), k, fade: k };
    if (p.via === "screw") {
      const d = (1 - ease(Math.min(1, k * 2.2))) * 34 + (1 - clamp((k - 0.45) / 0.55)) * 6.5;
      return { m: mul(base, mul(T(add(home.p, p.from, d)), mul(poseM({ p: [0, 0, 0], r: home.r }), rotZ((1 - k) * -26)))), k, fade: clamp(k * 6) };
    }
    const e = ease(k);
    if (wait) {
      const up = p.via === "slide" ? add(home.p, p.from, 60) : add(home.p, [0, 0, 1], 70);
      const q = bez(wait.p, add(wait.p, [0, 0, 1], 90), up, home.p, e);
      return { m: mul(base, poseM({ p: q, r: [turn(wait.r[0], home.r[0], ease(k * 1.4)), turn(wait.r[1], home.r[1], ease(k * 1.4)), turn(wait.r[2], home.r[2], ease(k * 1.4))] })), k, fade: 1 };
    }
    const far = p.via === "slide" ? (p.mesh === "box" ? 190 : 90) : 80;
    return { m: mul(base, poseM({ p: add(home.p, p.via === "slide" ? p.from : [0, 0, 1], (1 - e) * far), r: home.r })), k, fade: clamp(k * 3) };
  }

  private tick = (now: number) => {
    this.raf = null;
    if (document.hidden) return;
    if (this.gl.contextLost) { this.events.lost?.(); return; }
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    this.advance(dt); this.draw(dt);
    this.events.frame?.();
    this.raf = requestAnimationFrame(this.tick);
  };

  advance(dt: number) {
    const s = this.state; this.t += dt * 1000;
    if (s.step !== this.step) { this.step = s.step; this.time = this.reduced ? this.total : 0; this.until = null; this.ended = false; this.spin = 0; if (s.step === "drive") this.cam = null; else this.runner.stop(); }
    if (!this.driving && s.playing) {
      const was = this.time;
      this.time = Math.min(this.total, this.time + dt * s.speed);
      const line = TIMELINES[s.step], hit = (c: { t0: number; dur: number }) => c.t0 + c.dur > was && c.t0 + c.dur <= this.time;
      if ([...line.wires.values()].some(hit)) this.events.land?.("wire"); else if ([...line.clips.values()].some(hit)) this.events.land?.("part");
      const stop = this.until ?? this.total;
      if (this.time >= stop && !this.ended) { this.ended = true; this.events.end?.(); }
    }
    this.explode = this.reduced ? s.explode : lerp(this.explode, s.explode, 1 - Math.exp(-dt * 7));
    if (Math.abs(this.explode - s.explode) < 0.002) this.explode = s.explode;
    if (this.driving) this.run(dt);
    else {
      const spinning = (s.step === "wheels" && this.task === 1) || (s.step === "code" && this.task === 2);
      if (spinning && !this.reduced) this.spin += dt * 7 * s.speed;
    }
    this.moveCamera(dt);
  }
  private run(dt: number) {
    const s = this.state, w = this.rover;
    if (s.drive !== this.mode) {
      this.mode = s.drive; this.runner.stop(); w.left = w.right = 0; w.brake = s.drive === "stop";
      if (s.drive === "sketch") this.runner.start(sketch(w, () => this.obstacles, () => this.state.tune, (l) => this.events.print?.(l)));
    }
    const n = Math.max(1, Math.ceil(dt / 0.008));
    for (let i = 0; i < n; i++) {
      if (s.drive === "sketch") this.runner.advance(dt / n);
      else if (s.drive === "manual") { const { x, y } = s.stick; w.left = clamp(y + x, -1, 1) * s.pwm; w.right = clamp(y - x, -1, 1) * s.pwm; w.brake = !x && !y; if (Math.abs(y) < 0.2 && x) { w.left = Math.sign(x) * Math.max(s.pwm, 200); w.right = -w.left; } }
      moveRover(w, this.obstacles, dt / n);
    }
  }

  /* ---------- camera ---------- */

  private fit(pts: V3[], yaw: number, pitch: number, fov: number, pad: number): { target: V3; dist: number } {
    const h = Math.max(1, this.cv.clientHeight), aspect = this.cv.clientWidth / h, [over, under] = this.inset, free = clamp((h - over - under) / h, 0.4, 1);
    const f: V3 = [-Math.cos(pitch) * Math.cos(yaw), -Math.cos(pitch) * Math.sin(yaw), -Math.sin(pitch)], r: V3 = [-Math.sin(yaw), Math.cos(yaw), 0];
    const up: V3 = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const ty = Math.tan(fov / 2), tx = ty * aspect;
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
  private want(): Cam {
    const s = this.state, q = this.user;
    if (this.driving) {
      const w = this.rover;
      if (s.top) { const f = this.fit([[-15.4, -11.4, 0], [15.4, -11.4, 0], [15.4, 11.4, 0], [-15.4, 11.4, 0]], FRONT, 1.45, 0.62, 1.02); return { target: f.target, yaw: FRONT + q.yaw, pitch: clamp(1.45 + q.pitch, 0.2, 1.5), dist: f.dist / q.zoom }; }
      return { target: [w.x * UNIT + Math.cos(w.yaw) * 3.1, w.y * UNIT + Math.sin(w.yaw) * 3.1, 0.3], yaw: w.yaw + Math.PI + q.yaw, pitch: clamp(0.56 + q.pitch, 0.12, 1.45), dist: (this.tall ? 13 : 10.2) / q.zoom };
    }
    const done = this.time >= this.total - 0.01 && this.until === null, k = this.task, shot = (!done && CLOSE[s.step]?.[k]) || SHOTS[s.step], e = this.explode;
    const whole: Shot = { yaw: shot.yaw, pitch: shot.pitch, c: [2, 0, 42 + e * 56], h: [116, 84 + e * 30, 36 + e * 66] };
    const v = s.step === "parts" ? shot : e > 0.01 || (done && stepIndex(s.step) >= stepIndex("boards") && s.step !== "code") || s.wires?.length ? whole : shot;
    const pts: V3[] = []; for (const i of [-1, 1]) for (const j of [-1, 1]) for (const n of [-1, 1]) pts.push(u([v.c[0] + v.h[0] * i, v.c[1] + v.h[1] * j, v.c[2] + v.h[2] * n + this.lift() * 0.6]));
    const yaw = v.yaw + q.yaw, pitch = clamp(v.pitch + q.pitch, 0.08, 1.5), f = this.fit(pts, yaw, pitch, 0.5, v.pad ?? 1.04);
    return { target: f.target, yaw, pitch, dist: f.dist / q.zoom };
  }
  private moveCamera(dt: number) {
    const s = this.state, key = `${s.step}|${s.top}`;
    if (key !== this.shot) { this.shot = key; this.user = { yaw: 0, pitch: 0, zoom: 1 }; }
    const w = this.want();
    if (!this.cam || this.reduced) this.cam = w;
    else { const c = this.cam, k = 1 - Math.exp(-dt * (this.driving ? 4 : 2.6)); this.cam = { target: lerp3(c.target, w.target, k), yaw: turn(c.yaw, w.yaw, k), pitch: lerp(c.pitch, w.pitch, k), dist: lerp(c.dist, w.dist, k) }; }
    const c = this.cam;
    this.view = { target: c.target, fov: this.driving ? 0.62 : 0.5, eye: [c.target[0] + Math.cos(c.yaw) * Math.cos(c.pitch) * c.dist, c.target[1] + Math.sin(c.yaw) * Math.cos(c.pitch) * c.dist, Math.max(0.12, c.target[2] + Math.sin(c.pitch) * c.dist)] };
  }
  private toScreen(p: V3): [number, number] | null {
    const m = this.vp;
    if (!m || m[3]! * p[0] + m[7]! * p[1] + m[11]! * p[2] + m[15]! <= 0.05) return null;
    const q = transformPoint(m, p);
    return [(q[0] * 0.5 + 0.5) * this.cv.clientWidth, (0.5 - q[1] * 0.5) * this.cv.clientHeight];
  }
  /** Where a label goes, in CSS pixels. */
  labelAt(kind: "kit" | "pin", id: string): [number, number] | null {
    if (kind === "kit") return this.state.step === "parts" ? this.toScreen(u(add(LABEL_AT[id as KitId], [0, -1, 0], 14))) : null;
    const p = PIN[id]; return p ? this.toScreen(transformPoint(this.carM(), u(add(add(p.p, this.out(p.owner)), p.d, plugged(id) ? 18 : 6)))) : null;
  }
  /** Tapping the mat in step 1 finds the part under the finger. */
  tap(x: number, y: number) {
    if (this.state.step !== "parts") return;
    let best: KitId | null = null, bd = 46;
    const see = (kit: KitId | null, p: V3) => { const c = kit && this.toScreen(u(p)); if (!c) return; const d = Math.hypot(c[0] - x, c[1] - y); if (d < bd) { bd = d; best = kit; } };
    for (const p of PARTS) { const l = layOf(p); if (l) see(p.kit, l.p); }
    for (const l of LOOSE) see(l.kit, l.lay.p);
    this.events.kit?.(best);
  }

  /* ---------- wires ---------- */

  private wires(): Float32Array | null {
    const s = this.state, step = s.step, line = TIMELINES[step], at = stepIndex(step), hot = s.wires, parts: string[] = [], list: Float32Array[] = [];
    if (step === "parts") return this.setWires("", []);
    const put = (id: string, key: string, make: (mb: Shape) => void) => {
      parts.push(`${id}:${key}`);
      let c = this.tubes.get(id);
      if (!c || c.key !== key) { const mb = new Shape(); make(mb); c = { key, data: mb.toArray() }; this.tubes.set(id, c); }
      list.push(c.data);
    };
    const seg = this.lowPower ? 6 : 9, ex = this.explode.toFixed(3);
    WIRES.forEach((w, i) => {
      const clip = line.wires.get(i), wi = stepIndex(w.step), k = this.driving || wi < at ? 1 : wi > at ? 0 : clip ? clamp((this.time - clip.t0) / clip.dur) : 1;
      const lit = hot ? (hot.includes(i) ? 1 : -1) : 0;
      let pts: V3[] | null = null, tag = "";
      if (w.kind === "lead") {
        const owner = PIN[w.to]!.owner, m = PART[owner]!, neg = w.to.endsWith("-"), li = WIRES.slice(0, 8).findIndex((x) => x.to === w.to);
        const solder = TIMELINES.motors.tasks[0]!, born = step !== "motors" ? 1 : clamp((this.time - solder.t0 - 0.35 - li * (solder.dur - 0.6) / 8) / 0.5);
        if (at < 1 || born <= 0) return;
        const side = m.mesh === "motorA" ? 1 : -1, pull = TIMELINES.upper.tasks[1]!, up = at > stepIndex("upper") ? 1 : step === "upper" ? ease((this.time - pull.t0 - 0.2) / (pull.dur - 0.2)) : 0;
        const place = this.placeOf(m);
        if (!place) return;
        const move = (id: string) => this.out(id);
        if (k >= 1) { pts = wirePath(w, move); tag = "on"; }
        else if (up >= 1) { const a = loose(w), b = wirePath(w, move), e = ease(k); pts = a.map((p, j) => { const q = lerp3(p, b[j]!, e); return [q[0], q[1], q[2] + Math.sin(Math.PI * e) * 14 * (j / N)]; }); tag = `c${k.toFixed(3)}`; }
        else {
          // While the motor still travels, its leads travel with it (back in the car's frame, which has no turn here).
          const lift = this.lift(), a = curl(side, neg).slice(0, Math.max(2, Math.ceil(N * born))).map((p): V3 => { const q = transformPoint(place.m, u(p)); return [q[0] / UNIT, q[1] / UNIT, q[2] / UNIT - lift]; });
          pts = up > 0 ? (() => { const b = loose(w); return a.map((p, j) => lerp3(p, b[j]!, up)); })() : a; tag = `l${up.toFixed(3)}${born.toFixed(2)}${place.k >= 1 ? 1 : place.k.toFixed(3)}`;
        }
      } else {
        if (k <= 0) return;
        const all = wirePath(w, (id) => this.out(id)); pts = all.slice(0, Math.max(2, Math.ceil(N * ease(k)))); tag = k >= 1 ? "on" : k.toFixed(3);
      }
      const P = pts, r = (w.kind === "thick" ? 1.55 : w.kind === "lead" ? 0.95 : 0.85) * (lit > 0 ? 1.5 : 1);
      put(`w${i}`, `${tag}|${ex}|${lit}`, (mb) => {
        const c = RGB[w.color], pale = (v: number) => Math.round(v * 0.28 + 196 * 0.72), col: Color = lit < 0 ? [pale(c[0]), pale(c[1]), pale(c[2])] : c;
        mb.tube(P, r, seg, col, lit > 0 ? [0, 0.5, 0.35, 0] : M.cable);
        const cap = (id: string, q: V3, d: V3) => {
          const n: V3 = d;
          if (plugged(id)) { mb.block(q[0], q[1], q[2] - PLUG + 1, 2.45, 2.45, PLUG, lit < 0 ? [150, 150, 158] : [28, 28, 34], M.plastic, 0.25, 0.3); if (id.startsWith("board")) mb.box([q[0], q[1], q[2] - PLUG - 1], [0.32, 0.32, 2.6], [232, 190, 96], M.gold); }
          else if (/^(drv|sw|bat)\./.test(id)) mb.cylinder(add(q, n, -2.4), add(q, n, 2.6), r * 1.2, 10, id.startsWith("drv") ? [206, 208, 216] : col, id.startsWith("drv") ? M.brushed : M.plastic);
        };
        if (w.kind === "lead") { if (tag === "on") cap(w.from, P[P.length - 1]!, PIN[w.from]!.d); else { const e = P[P.length - 1]!, f = P[P.length - 2]!; mb.cylinder(e, add(e, add(e, f, -1), 1.6), 0.6, 8, [206, 150, 90], M.gold); } }
        else { cap(w.from, P[0]!, PIN[w.from]!.d); if (tag === "on") cap(w.to, P[P.length - 1]!, PIN[w.to]!.d); }
      });
    });
    if (step === "code") {
      const k = this.prog(PART.usbPlug!, "usbPlug"), n = Math.max(2, Math.ceil(N * ease(k)));
      if (k > 0) put("usb", `${n}`, (mb) => mb.tube(rope([[-140, 11.6, 67], [-160, 14, 60], [-196, 60, 20], [-200, 130, 4 - BOX_LIFT + 0], [-240, 200, 3 - BOX_LIFT], [-278, 236, 8 - BOX_LIFT], [-262, 252, 8 - BOX_LIFT]], N).reverse().slice(0, n), 2.1, seg, [48, 48, 58], M.cable));
    }
    return this.setWires(parts.join(";"), list);
  }
  private setWires(key: string, list: Float32Array[]) {
    if (key === this.wireKey) return this.wireMesh;
    this.wireKey = key;
    if (!list.length) return (this.wireMesh = null);
    const all = new Float32Array(list.reduce((n, a) => n + a.length, 0)); let o = 0;
    for (const a of list) { all.set(a, o); o += a.length; }
    return (this.wireMesh = all);
  }

  /* ---------- tools that do the work ---------- */

  private tools(items: Item<MeshId>[], sprites: Sprite[]) {
    const s = this.state, line = TIMELINES[s.step], t = this.time, k = this.task;
    if (this.driving || this.reduced || s.step === "parts") return;
    if (s.step === "motors" && k === 0) {
      // The iron visits all eight tabs.
      const x = line.tasks[0]!, each = (x.dur - 0.6) / 8, f = (t - x.t0) / each, i = clamp(Math.floor(f), 0, 7), g = clamp(f - i);
      const tip = (n: number): V3 => { const w = WIRES[n]!, m = PART[PIN[w.to]!.owner]!, wait = trayOf("motors").get(m.id)!; return transformPoint(poseM(wait), u([55.5, (m.mesh === "motorA" ? 1 : -1) * 12.4, w.to.endsWith("-") ? -4 : 4])); };
      const order = tip(i), next = tip(Math.min(7, i + 1)), move = ease((g - 0.72) / 0.28), p = lerp3(order, next, move); p[2] += Math.sin(Math.PI * move) * 0.2 + (f < 0 ? 0.8 : 0) + (f > 7.72 ? (f - 7.72) * 1.5 : 0);
      items.push({ mesh: "iron", m: mul(translate(...p), mul(rotZ(-0.5), rotY(0.62))), alpha: f > 8 ? clamp(9 - f) : 1 });
      if (g < 0.8 && f > 0 && f < 8) for (let n = 0; n < 6; n++) { const a = (this.t / 900 + n / 6) % 1; sprites.push({ p: [order[0] + Math.sin(n * 2 + a * 4) * 0.05, order[1], order[2] + 0.05 + a * 0.8], r: 0.05 + a * 0.16, col: [0.62, 0.62, 0.68, 0.4 * (1 - a) * Math.min(1, a * 6)], add: false }); }
      return;
    }
    let tool: { p: V3; d: V3; turn: number } | null = null;
    const screws = [...line.clips.values()].filter((c) => !c.off && /^(screw|screwUp|bolt30)$/.test(PART[c.id]!.mesh) && t >= c.t0 && t <= c.t0 + c.dur + 0.3);
    if (screws.length) {
      const c = screws[0]!, n = screws[1], p = PART[c.id]!, m = this.placeOf(p), k1 = (t - c.t0) / c.dur;
      if (m && k1 > 0.4) {
        const a = add([m.m[12]! / UNIT, m.m[13]! / UNIT, m.m[14]! / UNIT], p.from, 1.8), hop = n ? ease((k1 - 0.95) / 0.3) : 0, q = n ? PART[n.id]! : p, mb = n ? this.placeOf(q) : null;
        const b = mb ? add([mb.m[12]! / UNIT, mb.m[13]! / UNIT, mb.m[14]! / UNIT], q.from, 1.8) : a;
        tool = { p: add(lerp3(a, b, hop), p.from, Math.sin(Math.PI * hop) * 12), d: hop > 0.5 ? q.from : p.from, turn: t * 14 };
      }
    }
    if (s.step === "motorWires" && k === 2 && t < line.tasks[2]!.t0 + line.tasks[2]!.dur) {
      const x = line.tasks[2]!, f = clamp((t - x.t0) / x.dur, 0, 0.999) * 4, i = Math.floor(f), g = f - i, at = (n: number): V3 => { const p = PIN[["drv.OUT1", "drv.OUT2", "drv.OUT3", "drv.OUT4"][Math.min(3, n)]!]!; return [p.p[0], p.p[1] - Math.sign(p.p[1]) * 5.5, UPPER_Z + 3 + 7.6 + 10.6]; };
      const hop = ease((g - 0.75) / 0.25), p = lerp3(at(i), at(i + 1), hop); tool = { p: [p[0], p[1], p[2] + Math.sin(Math.PI * hop) * 10], d: [0, 0, 1], turn: t * 9 };
    }
    if (tool) {
      const [, dy, dz] = tool.d, tilt = dz < 0 ? rotX(Math.PI) : Math.abs(dz) > 0.5 ? identity() : rotX(dy > 0 ? -Math.PI / 2 : Math.PI / 2); 
      items.push({ mesh: "driverTool", m: mul(T(tool.p), mul(tilt, rotZ(tool.turn))) });
    }
  }
  /** Power is on at the end of the power step, on the box and on the floor. */
  private powered() { const s = this.state.step, x = TIMELINES.power.tasks[4]!; return this.driving || s === "code" || (s === "power" && this.time > x.t0 + 0.5); }
  private laptopText(): string {
    const t = this.time, up = TIMELINES.code.tasks[1]!, run = TIMELINES.code.tasks[2]!;
    const code = ["// left side / right side", "const int ENA = 5, IN1 = 7, IN2 = 8;", "const int ENB = 6, IN3 = 9, IN4 = 10;", "const int TRIG = 11, ECHO = 12;", "", "void drive(int left, int right) {", "  side(ENA, IN1, IN2, left);", "  side(ENB, IN3, IN4, right);", "}"];
    if (t < up.t0 + 1.6) return ["rover_4wd.ino", "Arduino Uno", ...code].join("\n");
    if (t < run.t0) return ["rover_4wd.ino", `Uploading ${Math.min(100, Math.round(((t - up.t0 - 1.6) / (up.dur - 2)) * 100))}%`, ...code].join("\n");
    return ["Serial Monitor", "9600 baud", "#4WD rover ready", ...Array.from({ length: Math.min(9, Math.floor((t - run.t0) * 2)) }, (_, i) => `clear ${182 - (i % 3)} cm, pwm 200`)].join("\n");
  }

  draw(dt: number) {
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

    const s = this.state, car = this.carM(), items: Item<MeshId>[] = [], sprites: Sprite[] = [], pulse = this.reduced ? 0.6 : 0.5 + 0.5 * Math.sin(this.t / 240), w = this.rover;
    items.push({ mesh: this.driving ? "arena" : "bench", m: identity() });
    if (this.driving) for (const o of this.obstacles) items.push({ mesh: o.kind, m: mul(T([o.x, o.y, 0]), rotZ(o.yaw)) });
    for (const p of PARTS) {
      const q = this.placeOf(p);
      if (!q) continue;
      let tint: Rgba | undefined;
      if (s.kit && s.kit === p.kit) tint = [...VIOLET, 0.35 + 0.35 * pulse];
      else if (q.k > 0 && q.k < 1 && p.via !== "screw" && p.kit) tint = [...VIOLET, 0.08 * Math.sin(Math.PI * q.k)];
      let m = q.m;
      if (p.mesh === "wheel") m = mul(m, rotY(this.driving ? (p.at.p[1] > 0 ? w.spinL : -w.spinR) : (p.at.p[1] > 0 ? this.spin : -this.spin)));
      items.push({ mesh: p.mesh, m, tint, glass: p.glass, alpha: q.fade < 1 ? q.fade : undefined });
      if (p.id === "sw") { const x = TIMELINES.power.tasks[4]!, on = this.driving || stepIndex(s.step) > stepIndex("power") ? 1 : s.step === "power" ? ease((this.time - x.t0 - 0.2) / 0.3) : 0; items.push({ mesh: "knob", m: mul(q.m, T([0, 3.4 - 6.8 * on, 0])), tint }); }
      // The empty place shows while a part is on its way.
      if (q.k > 0 && q.k < 1 && p.via !== "screw" && trayOf(s.step).has(p.id) && !this.reduced) items.push({ mesh: p.mesh, m: mul(car, poseM(p.at)), ghost: true, tint: [...VIOLET, 0.15] });
    }
    if (s.step === "parts") for (const l of LOOSE) items.push({ mesh: l.mesh, m: poseM(l.lay), tint: s.kit === l.kit ? [...VIOLET, 0.35 + 0.35 * pulse] : undefined });
    this.tools(items, sprites);

    const spot = (p: V3, r: number, col: V3, a: number, ring = false) => sprites.push({ p: transformPoint(car, u(p)), r, col: [...col, a], add: true, ring });
    if (this.powered()) {
      spot(add(add(DRV_AT, this.out("drv")), DRV_LED), 0.11, [1, 0.16, 0.12], 0.9);
      const led = (k: keyof typeof UNO_LED, col: V3) => spot(add(add(UNO_AT, this.out("uno")), UNO_LED[k]), 0.1, col, 0.9);
      led("on", [0.1, 0.8, 0.25]);
      const x = TIMELINES.code.tasks[1]!; if (s.step === "code" && this.time > x.t0 + 1.6 && this.time < x.t0 + x.dur && Math.sin(this.t / 34) > -0.2) { led("tx", [1, 0.62, 0.05]); led("rx", [1, 0.62, 0.05]); }
    }
    const pins = this.pins();
    for (const id of pins) { const p = PIN[id]!; spot(add(p.p, this.out(p.owner)), 0.05 + 0.02 * pulse, VIOLET, 0.95, true); }
    if (this.driving && s.drive !== "stop" && w.cm > 0) {
      // The ultrasonic burst on its way out, and where it came back from.
      const reach = Math.min(w.cm, 340) * 10, far = w.cm < 999, close = w.cm <= s.tune.STOP_CM, col: V3 = close ? [0.9, 0.2, 0.15] : TEAL;
      if (!this.reduced) for (let i = 0; i < 5; i++) { const k = (this.t / 620 + i / 5) % 1, d = k * Math.min(reach, 900); sprites.push({ p: transformPoint(car, u([NOSE + 6 + d, 0, SENSOR_AT[2]])), r: 0.1 + d * 0.0016, col: [...col, 0.55 * (1 - d / 960)], add: true, ring: true }); }
      if (far) sprites.push({ p: transformPoint(car, u([NOSE + reach, 0, SENSOR_AT[2]])), r: 0.18, col: [...col, 0.85], add: true });
    }
    const text = s.step === "code" ? this.laptopText() : "rover_4wd.ino";
    this.gl.render({ view: this.view, items, wires: this.wires(), wiresM: car, sprites, screen: text, scene: this.driving ? "arena" : "bench", focus: this.driving ? [w.x * UNIT, w.y * UNIT, 0] : s.step === "code" ? [-0.4, 0.9, 0] : [0, -0.3, 0], reach: this.driving ? (s.top ? 15 : 5) : s.step === "parts" ? 3.1 : s.step === "code" ? 3.4 : 2.4 }, W, H);
  }
  /** Pins worth marking: the ends of the wire being plugged in, or of the wires the maker points at. */
  pins(): string[] {
    const s = this.state;
    if (s.wires) return [...new Set(s.wires.flatMap((i) => [WIRES[i]!.from, WIRES[i]!.to]))];
    const line = TIMELINES[s.step], now = [...line.wires.values()].filter((c) => this.time > c.t0 - 0.3 && this.time < c.t0 + c.dur + 0.25);
    return now.length ? [...new Set(now.flatMap((c) => [WIRES[Number(c.id)]!.from, WIRES[Number(c.id)]!.to]))] : [];
  }
}
