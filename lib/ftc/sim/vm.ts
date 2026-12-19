/** Runs a checked program against the idealised robot, in simulated time. */
import { CONSTS, SimError, type Expr, type SimErr, type Stmt } from "./lang.ts";
import { Robot, clip, type Pose, type RobotConfig, type RunMode } from "./robot.ts";

/** A game world around the robot (the 3D field): it moves the balls, the intake and the launcher. */
export interface WorldHook {
  step(sim: Simulation, dt: number): void;
  fire(sim: Simulation): void;
}
export type SimOptions = { start?: Pose; world?: WorldHook };

export const LOOP_MS = 10;          // one pass of a while/for loop takes this much robot time
export const PHYS_DT_MS = 5;
export const STEP_LIMIT = 300_000;  // statements per run

export type Gamepad = Record<string, number | boolean>;
export const EMPTY_GAMEPAD: Gamepad = {};
export type Status = "ready" | "running" | "done" | "timeup" | "error";
type Val = number | boolean | string;
type Flow = "normal" | "break" | "continue";
type Slot = { v: Val; int: boolean };

export class Simulation {
  readonly robot: Robot;
  readonly timeLimitMs: number;
  status: Status = "ready";
  error?: SimErr;
  timeMs = 0;
  steps = 0;
  telemetry: string[] = [];
  trail: [number, number][] = [];
  gamepad: Gamepad = EMPTY_GAMEPAD;
  intakePower = 0;
  launcherPower = 0.7;
  readonly world?: WorldHook;
  private pending: string[] = [];
  private runtimeZero = 0;
  private wait = 0;
  private gen: Generator<number, unknown, void>;
  private scopes: Map<string, Slot>[] = [];

  constructor(cfg: RobotConfig, program: Stmt[], timeLimitS = 30, opts: SimOptions = {}) {
    this.robot = new Robot(cfg, opts.start);
    this.world = opts.world;
    this.timeLimitMs = timeLimitS * 1000;
    const base = new Map<string, Slot>(Object.keys(this.robot.motors).map((d) => [d, { v: d, int: false }]));
    for (const d of ["imu", "intake", "launcher"]) base.set(d, { v: d, int: false });
    this.scopes = [base, new Map()];
    this.gen = this.block(program);
    this.trail.push([this.robot.pose.x, this.robot.pose.y]);
  }

  /** Advances the simulation by up to `ms` of robot time. */
  advance(ms: number): void {
    if (this.status === "ready") this.status = "running";
    let left = ms;
    let pumps = 0;
    while (left > 0 && this.status === "running") {
      if (this.wait <= 0) {
        if (++pumps > 10_000) { this.fail({ line: 0, code: "stepLimit", args: [STEP_LIMIT] }); break; }
        let r: IteratorResult<number, unknown>;
        try { r = this.gen.next(); }
        catch (e) { if (e instanceof SimError) { this.fail(e.err); break; } throw e; }
        if (r.done) { this.finish("done"); break; }
        this.wait += r.value;
        continue;
      }
      pumps = 0;
      const dt = Math.min(PHYS_DT_MS, this.wait, left);
      this.robot.step(dt / 1000);
      this.world?.step(this, dt / 1000);
      this.timeMs += dt; this.wait -= dt; left -= dt;
      this.mark();
      if (this.timeMs >= this.timeLimitMs) this.finish("timeup");
    }
  }

  /** After the program stops, the wheels coast to a stop, as on a real robot. */
  get moving(): boolean { return Object.values(this.robot.motors).some((m) => Math.abs(m.speed) > 1e-3); }
  coast(ms: number): void {
    for (let t = 0; t < ms; t += PHYS_DT_MS) {
      const moving = this.moving;
      if (!moving && !this.world) break;
      if (moving) { this.robot.step(PHYS_DT_MS / 1000); this.mark(); }
      this.world?.step(this, PHYS_DT_MS / 1000);
    }
  }

  /** Runs until the program ends, fails or runs out of time, then lets the robot coast (tests and quick checks). */
  runToEnd(): Status {
    while (this.status === "ready" || this.status === "running") this.advance(1000);
    this.coast(2000);
    return this.status;
  }

  private mark() {
    const last = this.trail[this.trail.length - 1]!;
    const { x, y } = this.robot.pose;
    if (Math.hypot(x - last[0], y - last[1]) > 0.01) this.trail.push([x, y]);
  }

  stop(): void { if (this.status === "running" || this.status === "ready") this.finish("done"); }

  private finish(s: Status) { this.status = s; this.robot.stopAll(); this.intakePower = 0; }
  private fail(err: SimErr) { this.error = err; this.finish("error"); }

  private tick(line: number) { if (++this.steps > STEP_LIMIT) throw new SimError({ line, code: "stepLimit", args: [STEP_LIMIT] }); }

  private *block(body: Stmt[]): Generator<number, Flow, void> {
    for (const s of body) {
      const f = yield* this.stmt(s);
      if (f !== "normal") return f;
    }
    return "normal";
  }

  private *scoped(body: Stmt[]): Generator<number, Flow, void> {
    this.scopes.push(new Map());
    try { return yield* this.block(body); } finally { this.scopes.pop(); }
  }

  private *stmt(s: Stmt): Generator<number, Flow, void> {
    this.tick(s.line);
    switch (s.k) {
      case "decl": {
        const v = s.init ? this.eval(s.init) : s.ty === "boolean" ? false : s.ty === "String" ? "" : 0;
        const int = s.ty === "int";
        this.scopes[this.scopes.length - 1]!.set(s.name, { v: int ? Math.trunc(v as number) : v, int });
        return "normal";
      }
      case "assign": {
        const slot = this.slot(s.name), v = this.eval(s.value);
        const out = s.op === "=" ? v : this.arith(s.op[0]!, slot.v, v, slot.int && s.value.ty === "int", s.line);
        slot.v = slot.int ? Math.trunc(out as number) : out;
        return "normal";
      }
      case "incdec": { const slot = this.slot(s.name); slot.v = (slot.v as number) + (s.op === "++" ? 1 : -1); return "normal"; }
      case "expr": {
        const e = s.e as Extract<Expr, { k: "call" }>;
        if (e.path === "sleep") { const ms = Math.max(0, this.eval(e.args[0]!) as number); if (ms > 0) yield ms; return "normal"; }
        if (e.path === "idle") { yield LOOP_MS; return "normal"; }
        this.eval(s.e);
        return "normal";
      }
      case "if":
        if (this.truthy(s.cond)) return yield* this.scoped(s.then);
        return s.els ? yield* this.scoped(s.els) : "normal";
      case "while":
        while (this.truthy(s.cond)) {
          const f = yield* this.scoped(s.body);
          yield LOOP_MS;
          if (f === "break") break;
        }
        return "normal";
      case "for": {
        this.scopes.push(new Map());
        try {
          if (s.init) yield* this.stmt(s.init);
          while (!s.cond || this.truthy(s.cond)) {
            const f = yield* this.scoped(s.body);
            yield LOOP_MS;
            if (f === "break") break;
            if (s.update) yield* this.stmt(s.update);
          }
        } finally { this.scopes.pop(); }
        return "normal";
      }
      case "block": return yield* this.scoped(s.body);
      case "break": return "break";
      case "continue": return "continue";
    }
  }

  private truthy(e: Expr) { return this.eval(e) === true; }
  private slot(name: string): Slot { for (let i = this.scopes.length - 1; i >= 0; i--) { const v = this.scopes[i]!.get(name); if (v) return v; } throw new Error(name); }
  private get(name: string): Val { return this.slot(name).v; }

  private arith(op: string, a: Val, b: Val, int: boolean, line: number): Val {
    if (op === "+" && (typeof a === "string" || typeof b === "string")) return fmt(a) + fmt(b);
    const x = a as number, y = b as number;
    switch (op) {
      case "+": return x + y;
      case "-": return x - y;
      case "*": return x * y;
      case "/": if (int) { if (y === 0) throw new SimError({ line, code: "divZero", args: [] }); return Math.trunc(x / y); } return x / y;
      default: if (int && y === 0) throw new SimError({ line, code: "divZero", args: [] }); return x % y;
    }
  }

  private motor(name: string) { return this.robot.motors[this.get(name) as string]!; }

  eval(e: Expr): Val {
    switch (e.k) {
      case "num": return e.v;
      case "str": return e.v;
      case "bool": return e.v;
      case "path": {
        const key = e.parts.join(".");
        const c = CONSTS[key];
        if (c) return c.v;
        if (e.parts[0] === "gamepad1" || e.parts[0] === "gamepad2") {
          const v = e.parts[0] === "gamepad1" ? this.gamepad[e.parts[1]!] : undefined;
          return e.ty === "boolean" ? v === true : typeof v === "number" ? v : 0;
        }
        return this.get(key);
      }
      case "unary": { const v = this.eval(e.e); return e.op === "!" ? !v : e.op === "-" ? -(v as number) : v; }
      case "cast": { const v = this.eval(e.e) as number; return e.to === "int" ? Math.trunc(v) : v; }
      case "bin": {
        if (e.op === "&&") return this.eval(e.a) === true && this.eval(e.b) === true;
        if (e.op === "||") return this.eval(e.a) === true || this.eval(e.b) === true;
        const a = this.eval(e.a), b = this.eval(e.b);
        switch (e.op) {
          case "==": return a === b;
          case "!=": return a !== b;
          case "<": return (a as number) < (b as number);
          case "<=": return (a as number) <= (b as number);
          case ">": return (a as number) > (b as number);
          case ">=": return (a as number) >= (b as number);
          default: return this.arith(e.op, a, b, e.ty === "int", e.line);
        }
      }
      case "call": return this.call(e);
    }
  }

  private call(e: Extract<Expr, { k: "call" }>): Val {
    const a = e.args.map((x) => this.eval(x));
    const n = (i: number) => a[i] as number;
    switch (e.path) {
      case "opModeIsActive": return this.status === "running" && this.timeMs < this.timeLimitMs;
      case "waitForStart": case "idle": return 0;
      case "getRuntime": return (this.timeMs - this.runtimeZero) / 1000;
      case "resetRuntime": this.runtimeZero = this.timeMs; return 0;
      case "telemetry.addData": this.pending.push(`${fmt(a[0]!)}: ${fmt(a[1]!)}`); return 0;
      case "telemetry.addLine": this.pending.push(fmt(a[0]!)); return 0;
      case "telemetry.update": this.telemetry = this.pending; this.pending = []; return 0;
      case "Math.abs": return Math.abs(n(0));
      case "Math.min": return Math.min(n(0), n(1));
      case "Math.max": return Math.max(n(0), n(1));
      case "Math.signum": return Math.sign(n(0));
      case "Math.sqrt": return Math.sqrt(n(0));
      case "Math.round": return Math.round(n(0));
      case "Math.floor": return Math.floor(n(0));
      case "Math.ceil": return Math.ceil(n(0));
      case "Math.hypot": return Math.hypot(n(0), n(1));
      case "Math.sin": return Math.sin(n(0));
      case "Math.cos": return Math.cos(n(0));
      case "Math.atan2": return Math.atan2(n(0), n(1));
      case "Math.toRadians": return (n(0) * Math.PI) / 180;
      case "Math.toDegrees": return (n(0) * 180) / Math.PI;
      case "Range.clip": return clip(n(0), n(1), n(2));
      case "hardwareMap.get": return a[1]!;
    }
    const dot = e.path.indexOf(".");
    const obj = e.path.slice(0, dot), method = e.path.slice(dot + 1);
    const dev = this.get(obj);
    if (dev === "intake") {
      if (method === "setPower") { this.intakePower = clip(n(0), -1, 1); return 0; }
      return this.intakePower;
    }
    if (dev === "launcher") {
      if (method === "setPower") { this.launcherPower = clip(n(0), 0, 1); return 0; }
      if (method === "fire") { this.world?.fire(this); return 0; }
      return this.launcherPower;
    }
    if (dev === "imu") {
      if (method === "resetYaw") { this.robot.resetYaw(); return 0; }
      const deg = this.robot.yawDeg();
      return method === "getYaw" || a[0] === "DEGREES" ? deg : (deg * Math.PI) / 180;
    }
    const m = this.motor(obj);
    switch (method) {
      case "setPower": m.power = clip(n(0), -1, 1); return 0;
      case "getPower": return m.power;
      case "setTargetPosition": m.target = n(0); return 0;
      case "getTargetPosition": return m.target;
      case "setMode": m.mode = a[0] as RunMode; if (m.mode === "STOP_AND_RESET_ENCODER") { m.ticks = 0; m.speed = 0; } return 0;
      case "getCurrentPosition": return Math.round(m.ticks);
      case "isBusy": return this.robot.isBusy(m);
      case "setDirection": m.reversed = a[0] === "REVERSE"; return 0;
    }
    return 0;
  }
}

export function fmt(v: Val): string {
  if (typeof v === "number") return Number.isInteger(v) ? String(v) : String(Math.round(v * 1000) / 1000);
  return String(v);
}
