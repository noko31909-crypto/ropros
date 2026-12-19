/**
 * Runs a parsed SPIKE-style Python program against the practice robot, in simulated time.
 * The interpreter is a set of generators: each yields how many milliseconds of robot time to wait.
 * Every statement counts towards a step limit, and every loop pass costs robot time, so no program can hang the page.
 */
import { COLOR } from "./field.ts";
import { sensorAt } from "./missions.ts";
import { LINE_STRIDE, PyError, parse, pyFail, splitErr, type Expr, type Param, type PyErr, type Stmt, type Target } from "./py.ts";
import { MOTOR_PORTS, PORTS, SENSOR_PORT, SpikeRobot, clip, type Pose } from "./robot.ts";
import { FllWorld } from "./world.ts";

export const LOOP_MS = 2;
export const POLL_MS = 5;
export const PHYS_DT_MS = 5;
export const STEP_LIMIT = 300_000;
export const MATCH_S = 150;
const MAX_DEPTH = 60;
const MAX_CONSOLE = 300;
const DEFAULT_DPS = 360;

export class PyFloat { readonly v: number; constructor(v: number) { this.v = v; } }
type Tuple = { k: "tuple"; items: Val[] };
type Range = { k: "range"; start: number; stop: number; step: number };
type Module = { k: "module"; name: string; attrs: Map<string, Val> };
type Builtin = { k: "builtin"; name: string; call: (args: Val[], kw: Map<string, Val>, line: number) => Val };
type UserFn = { k: "fn"; name: string; params: Param[]; defaults: (Val | undefined)[]; body: Stmt[] | Expr; async: boolean; globals: Map<string, Val>; outer: Map<string, Val>[] };
type Coro = { k: "coro"; fn: UserFn; args: Val[] };
type Aw = { k: "aw"; name: string } & ({ kind: "sleep"; ms: number } | { kind: "motion"; done: () => boolean } | { kind: "until"; fn: Val; timeout: number });
type Tasks = { k: "tasks"; coros: Coro[] };
export type Val = number | PyFloat | string | boolean | null | Val[] | Tuple | Range | Module | Builtin | UserFn | Coro | Aw | Tasks;
type Flow = "normal" | "break" | "continue" | "return";
type Frame = { locals: Map<string, Val>; outer: Map<string, Val>[]; globals: Map<string, Val>; globalNames: Set<string>; module: boolean; ret: Val };
export type Status = "ready" | "running" | "done" | "timeup" | "error";

const isNum = (v: Val): v is number | PyFloat | boolean => typeof v === "number" || typeof v === "boolean" || v instanceof PyFloat;
const numOf = (v: Val): number => (v instanceof PyFloat ? v.v : typeof v === "boolean" ? (v ? 1 : 0) : (v as number));
const isFloat = (v: Val) => v instanceof PyFloat;
const mk = (n: number, float: boolean): Val => (float ? new PyFloat(n) : n);
const tuple = (items: Val[]): Tuple => ({ k: "tuple", items });
const obj = (v: Val): v is Exclude<Val, number | string | boolean | null | PyFloat | Val[]> => typeof v === "object" && v !== null && !(v instanceof PyFloat) && !Array.isArray(v);

export function typeName(v: Val): string {
  if (v === null) return "None";
  if (typeof v === "boolean") return "bool";
  if (typeof v === "number") return "int";
  if (typeof v === "string") return "str";
  if (v instanceof PyFloat) return "float";
  if (Array.isArray(v)) return "list";
  switch (v.k) {
    case "tuple": return "tuple"; case "range": return "range"; case "module": return "module";
    case "builtin": case "fn": return "function"; case "coro": return "coroutine"; case "aw": return "awaitable"; default: return "object";
  }
}

export function repr(v: Val, inner = false): string {
  if (v === null) return "None";
  if (typeof v === "boolean") return v ? "True" : "False";
  if (typeof v === "number") return String(v);
  if (v instanceof PyFloat) {
    if (!Number.isFinite(v.v)) return Number.isNaN(v.v) ? "nan" : v.v > 0 ? "inf" : "-inf";
    return Number.isInteger(v.v) && Math.abs(v.v) < 1e16 ? `${v.v}.0` : String(v.v);
  }
  if (typeof v === "string") return inner ? `'${v}'` : v;
  if (Array.isArray(v)) return `[${v.map((x) => repr(x, true)).join(", ")}]`;
  switch (v.k) {
    case "tuple": return v.items.length === 1 ? `(${repr(v.items[0]!, true)},)` : `(${v.items.map((x) => repr(x, true)).join(", ")})`;
    case "range": return `range(${v.start}, ${v.stop}${v.step !== 1 ? `, ${v.step}` : ""})`;
    case "module": return `<module '${v.name}'>`;
    case "builtin": case "fn": return `<function ${v.name}>`;
    case "coro": return `<coroutine ${v.fn.name}>`;
    default: return "<object>";
  }
}

function truthy(v: Val): boolean {
  if (v === null || v === false) return false;
  if (isNum(v)) return numOf(v) !== 0;
  if (typeof v === "string") return v.length > 0;
  if (Array.isArray(v)) return v.length > 0;
  if (obj(v) && v.k === "tuple") return v.items.length > 0;
  return true;
}

function equal(a: Val, b: Val): boolean {
  if (isNum(a) && isNum(b)) return numOf(a) === numOf(b);
  if (typeof a === "string" || typeof b === "string") return a === b;
  if (a === null || b === null) return a === b;
  const la = Array.isArray(a) ? a : obj(a) && a.k === "tuple" ? a.items : null;
  const lb = Array.isArray(b) ? b : obj(b) && b.k === "tuple" ? b.items : null;
  if (la && lb && Array.isArray(a) === Array.isArray(b)) return la.length === lb.length && la.every((x, i) => equal(x, lb[i]!));
  return a === b;
}

type Spec = { name: string; params: string[]; required: number };
/** Binds positional and keyword arguments to a builtin's parameter list. */
function bind(spec: Spec, args: Val[], kw: Map<string, Val>, line: number): (Val | undefined)[] {
  if (args.length > spec.params.length) pyFail(line, "argCount", spec.name, spec.params.length, args.length);
  const out: (Val | undefined)[] = spec.params.map((_, i) => args[i]);
  for (const [k, v] of kw) {
    const i = spec.params.indexOf(k);
    if (i < 0) pyFail(line, "kwarg", spec.name, k);
    out[i] = v;
  }
  for (let i = 0; i < spec.required; i++) if (out[i] === undefined) pyFail(line, "argCount", spec.name, spec.required, args.length + kw.size);
  return out;
}

export class FllSim {
  readonly robot: SpikeRobot;
  readonly world = new FllWorld();
  readonly timeLimitMs: number;
  status: Status = "ready";
  error?: PyErr;
  timeMs = 0;
  steps = 0;
  console: string[] = [];
  trail: [number, number][] = [];
  private gen: Generator<number, unknown, void>;
  private wait = 0;
  private globals = new Map<string, Val>();
  private builtins = new Map<string, Val>();
  private modules = new Map<string, Module>();
  private pairs = new Map<number, [number, number]>();
  private depth = 0;
  private userFiles: Map<string, Stmt[]>;
  private loading = new Set<string>();

  /** `files` are the project's other .py files (name without .py), importable from main and from each other. */
  constructor(program: Stmt[], opts: { timeLimitS?: number; start?: Pose; files?: Map<string, Stmt[]> } = {}) {
    this.userFiles = opts.files ?? new Map();
    this.robot = new SpikeRobot(opts.start);
    this.timeLimitMs = (opts.timeLimitS ?? MATCH_S) * 1000;
    this.setup();
    this.gen = this.block(program, { locals: this.globals, outer: [], globals: this.globals, globalNames: new Set(), module: true, ret: null }) as Generator<number, unknown, void>;
    this.trail.push([this.robot.pose.x, this.robot.pose.y]);
  }

  get points() { return this.world.points; }

  advance(ms: number): void {
    if (this.status === "ready") this.status = "running";
    let left = ms, pumps = 0;
    while (left > 0 && this.status === "running") {
      if (this.wait <= 0) {
        if (++pumps > 20_000) { this.fail({ line: 0, code: "stepLimit", args: [STEP_LIMIT] }); break; }
        let r: IteratorResult<number, unknown>;
        try { r = this.gen.next(); }
        catch (e) { if (e instanceof PyError) { this.fail(e.err); break; } throw e; }
        if (r.done) { this.end("done"); break; }
        this.wait += r.value;
        continue;
      }
      pumps = 0;
      const dt = Math.min(PHYS_DT_MS, this.wait, left);
      this.physics(dt);
      this.wait -= dt; left -= dt;
      if (this.timeMs >= this.timeLimitMs) this.end("timeup");
    }
  }

  /** After the program ends the wheels stop; mission animations finish. */
  coast(ms: number) {
    let left = ms;
    while (left > 0) { const dt = Math.min(PHYS_DT_MS, left); this.robot.step(dt / 1000); this.world.step(this.robot, dt / 1000); left -= dt; }
  }
  get moving() { return this.robot.moving || this.world.active; }

  private physics(dt: number) {
    this.robot.step(dt / 1000);
    this.world.step(this.robot, dt / 1000);
    this.timeMs += dt;
    const last = this.trail[this.trail.length - 1]!;
    if (Math.hypot(this.robot.pose.x - last[0], this.robot.pose.y - last[1]) > 0.01) this.trail.push([this.robot.pose.x, this.robot.pose.y]);
  }

  private end(s: Status) {
    this.status = s;
    for (const p of MOTOR_PORTS) this.robot.stop(p);
    this.world.finish();
  }
  private fail(err: PyErr) { this.error = splitErr(err); this.end("error"); }

  private print(s: string) {
    this.console.push(s);
    if (this.console.length > MAX_CONSOLE) this.console.splice(0, this.console.length - MAX_CONSOLE);
  }

  /* ---------- the SPIKE modules ---------- */

  private fn(name: string, params: string[], required: number, call: (a: (Val | undefined)[], line: number) => Val): Builtin {
    const spec = { name, params, required };
    return { k: "builtin", name, call: (args, kw, line) => call(bind(spec, args, kw, line), line) };
  }
  private num(v: Val | undefined, fname: string, i: number, line: number, dflt?: number): number {
    if (v === undefined && dflt !== undefined) return dflt;
    if (v === undefined || !isNum(v)) return pyFail(line, "argType", fname, i, "number", v === undefined ? "None" : typeName(v));
    return numOf(v);
  }
  private motorPort(v: Val | undefined, fname: string, line: number): number {
    const p = this.num(v, fname, 1, line);
    if (!Number.isInteger(p) || p < 0 || p > 5) pyFail(line, "argType", fname, 1, "port", repr(v!, true));
    if (!MOTOR_PORTS.includes(p)) pyFail(line, "noMotor", PORTS[p]!);
    return p;
  }
  private pairOf(v: Val | undefined, fname: string, line: number): [number, number] {
    const n = this.num(v, fname, 1, line);
    const pr = this.pairs.get(n);
    if (!pr) pyFail(line, "notPaired", fname);
    return pr!;
  }
  private motion(name: string, ports: number[]): Aw {
    return { k: "aw", name, kind: "motion", done: () => ports.every((p) => !this.robot.busy(p)) };
  }
  /** Runs both paired motors for a number of degrees (the faster motor turns `deg`). */
  private pairDegrees(pr: [number, number], deg: number, l: number, r: number) {
    const m = Math.max(Math.abs(l), Math.abs(r));
    if (m === 0 || deg === 0) { this.robot.stop(pr[0]); this.robot.stop(pr[1]); return; }
    [[pr[0], l], [pr[1], r]].forEach(([p, v]) => {
      if (v === 0) this.robot.stop(p!);
      else this.robot.runDegrees(p!, Math.sign(deg) * Math.abs(deg) * Math.abs(v!) / m, v!);
    });
  }

  private setup() {
    const r = this.robot;
    const mod = (name: string, attrs: [string, Val][]): Module => { const m: Module = { k: "module", name, attrs: new Map(attrs) }; this.modules.set(name, m); return m; };
    const steer = (s: number, v: number): [number, number] => { s = clip(s, -100, 100); return s >= 0 ? [v, v * (1 - s / 50)] : [v * (1 + s / 50), v]; };

    const port = mod("hub.port", PORTS.map((p, i) => [p, i] as [string, Val]));
    const motion_sensor = mod("hub.motion_sensor", [
      ["tilt_angles", this.fn("tilt_angles", [], 0, () => tuple([r.yawDeci(), 0, 0]))],
      ["reset_yaw", this.fn("reset_yaw", ["angle"], 1, (a, line) => { r.resetYaw(this.num(a[0], "reset_yaw", 1, line)); return null; })],
      ["stable", this.fn("stable", [], 0, () => !r.moving)],
    ]);
    const light_matrix = mod("hub.light_matrix", [
      ["write", this.fn("write", ["text", "intensity", "time_per_character"], 1, (a) => { this.print(`[light matrix] ${repr(a[0]!)}`); return null; })],
      ["clear", this.fn("clear", [], 0, () => null)],
    ]);
    const sound = mod("hub.sound", [
      ["beep", this.fn("beep", ["freq", "duration", "volume"], 0, (a, line) => ({ k: "aw", name: "beep", kind: "sleep", ms: this.num(a[1], "beep", 2, line, 500) }))],
    ]);
    mod("hub", [["port", port], ["motion_sensor", motion_sensor], ["light_matrix", light_matrix], ["sound", sound]]);

    mod("motor_pair", [
      ["PAIR_1", 0], ["PAIR_2", 1], ["PAIR_3", 2],
      ["pair", this.fn("pair", ["pair", "left_motor", "right_motor"], 3, (a, line) => {
        const n = this.num(a[0], "pair", 1, line), lp = this.num(a[1], "pair", 2, line), rp = this.num(a[2], "pair", 3, line);
        if (!MOTOR_PORTS.slice(0, 2).includes(lp) || !MOTOR_PORTS.slice(0, 2).includes(rp) || lp === rp) pyFail(line, "pairPorts", PORTS[lp] ?? "?", PORTS[rp] ?? "?");
        this.pairs.set(n, [lp, rp]); return null;
      })],
      ["unpair", this.fn("unpair", ["pair"], 1, (a, line) => { this.pairs.delete(this.num(a[0], "unpair", 1, line)); return null; })],
      ["move", this.fn("move", ["pair", "steering", "velocity", "acceleration"], 2, (a, line) => {
        const pr = this.pairOf(a[0], "move", line);
        const [l, rr] = steer(this.num(a[1], "move", 2, line), this.num(a[2], "move", 3, line, DEFAULT_DPS));
        r.run(pr[0], l); r.run(pr[1], rr); return null;
      })],
      ["move_for_degrees", this.fn("move_for_degrees", ["pair", "degrees", "steering", "velocity", "stop", "acceleration", "deceleration"], 3, (a, line) => {
        const pr = this.pairOf(a[0], "move_for_degrees", line);
        const [l, rr] = steer(this.num(a[2], "move_for_degrees", 3, line), this.num(a[3], "move_for_degrees", 4, line, DEFAULT_DPS));
        this.pairDegrees(pr, this.num(a[1], "move_for_degrees", 2, line), l, rr);
        return this.motion("move_for_degrees", pr);
      })],
      ["move_for_time", this.fn("move_for_time", ["pair", "duration", "steering", "velocity", "stop", "acceleration", "deceleration"], 3, (a, line) => {
        const pr = this.pairOf(a[0], "move_for_time", line);
        const ms = this.num(a[1], "move_for_time", 2, line);
        const [l, rr] = steer(this.num(a[2], "move_for_time", 3, line), this.num(a[3], "move_for_time", 4, line, DEFAULT_DPS));
        r.runTime(pr[0], ms, l); r.runTime(pr[1], ms, rr);
        return this.motion("move_for_time", pr);
      })],
      ["move_tank", this.fn("move_tank", ["pair", "left_velocity", "right_velocity", "acceleration"], 3, (a, line) => {
        const pr = this.pairOf(a[0], "move_tank", line);
        r.run(pr[0], this.num(a[1], "move_tank", 2, line)); r.run(pr[1], this.num(a[2], "move_tank", 3, line)); return null;
      })],
      ["move_tank_for_degrees", this.fn("move_tank_for_degrees", ["pair", "degrees", "left_velocity", "right_velocity", "stop", "acceleration", "deceleration"], 4, (a, line) => {
        const pr = this.pairOf(a[0], "move_tank_for_degrees", line);
        this.pairDegrees(pr, this.num(a[1], "move_tank_for_degrees", 2, line), this.num(a[2], "move_tank_for_degrees", 3, line), this.num(a[3], "move_tank_for_degrees", 4, line));
        return this.motion("move_tank_for_degrees", pr);
      })],
      ["move_tank_for_time", this.fn("move_tank_for_time", ["pair", "left_velocity", "right_velocity", "duration", "stop", "acceleration", "deceleration"], 4, (a, line) => {
        const pr = this.pairOf(a[0], "move_tank_for_time", line);
        const ms = this.num(a[3], "move_tank_for_time", 4, line);
        r.runTime(pr[0], ms, this.num(a[1], "move_tank_for_time", 2, line)); r.runTime(pr[1], ms, this.num(a[2], "move_tank_for_time", 3, line));
        return this.motion("move_tank_for_time", pr);
      })],
      ["stop", this.fn("stop", ["pair", "stop"], 1, (a, line) => { const pr = this.pairOf(a[0], "stop", line); r.stop(pr[0]); r.stop(pr[1]); return null; })],
    ]);

    mod("motor", [
      ["BRAKE", 1], ["COAST", 0], ["HOLD", 2], ["CONTINUE", 3], ["SMART_COAST", 4], ["SMART_BRAKE", 5],
      ["CLOCKWISE", 0], ["COUNTERCLOCKWISE", 1], ["SHORTEST_PATH", 2], ["LONGEST_PATH", 3],
      ["run", this.fn("run", ["port", "velocity", "acceleration"], 2, (a, line) => { r.run(this.motorPort(a[0], "run", line), this.num(a[1], "run", 2, line)); return null; })],
      ["stop", this.fn("stop", ["port", "stop"], 1, (a, line) => { r.stop(this.motorPort(a[0], "stop", line)); return null; })],
      ["run_for_degrees", this.fn("run_for_degrees", ["port", "degrees", "velocity", "stop", "acceleration", "deceleration"], 3, (a, line) => {
        const p = this.motorPort(a[0], "run_for_degrees", line);
        r.runDegrees(p, this.num(a[1], "run_for_degrees", 2, line), this.num(a[2], "run_for_degrees", 3, line));
        return this.motion("run_for_degrees", [p]);
      })],
      ["run_for_time", this.fn("run_for_time", ["port", "duration", "velocity", "stop", "acceleration", "deceleration"], 3, (a, line) => {
        const p = this.motorPort(a[0], "run_for_time", line);
        r.runTime(p, this.num(a[1], "run_for_time", 2, line), this.num(a[2], "run_for_time", 3, line));
        return this.motion("run_for_time", [p]);
      })],
      ["run_to_relative_position", this.fn("run_to_relative_position", ["port", "position", "velocity", "stop", "acceleration", "deceleration"], 3, (a, line) => {
        const p = this.motorPort(a[0], "run_to_relative_position", line);
        r.runTo(p, this.num(a[1], "run_to_relative_position", 2, line) + r.relZero[p]!, this.num(a[2], "run_to_relative_position", 3, line));
        return this.motion("run_to_relative_position", [p]);
      })],
      ["run_to_absolute_position", this.fn("run_to_absolute_position", ["port", "position", "velocity", "direction", "stop", "acceleration", "deceleration"], 3, (a, line) => {
        const p = this.motorPort(a[0], "run_to_absolute_position", line);
        const want = this.num(a[1], "run_to_absolute_position", 2, line);
        let d = ((want - r.absolute(p)) % 360 + 540) % 360 - 180;
        if (Math.abs(d) < 0.5) d = 0;
        r.runDegrees(p, d, Math.abs(this.num(a[2], "run_to_absolute_position", 3, line)));
        return this.motion("run_to_absolute_position", [p]);
      })],
      ["relative_position", this.fn("relative_position", ["port"], 1, (a, line) => r.relative(this.motorPort(a[0], "relative_position", line)))],
      ["reset_relative_position", this.fn("reset_relative_position", ["port", "position"], 2, (a, line) => {
        r.resetRelative(this.motorPort(a[0], "reset_relative_position", line), this.num(a[1], "reset_relative_position", 2, line)); return null;
      })],
      ["absolute_position", this.fn("absolute_position", ["port"], 1, (a, line) => r.absolute(this.motorPort(a[0], "absolute_position", line)))],
      ["velocity", this.fn("velocity", ["port"], 1, (a, line) => Math.round(r.motors[this.motorPort(a[0], "velocity", line)]!.speed))],
    ]);

    const sensor = (fname: string, v: Val | undefined, line: number) => {
      const p = this.num(v, fname, 1, line);
      if (p !== SENSOR_PORT) pyFail(line, "noSensor", PORTS[p] ?? String(p));
      const [x, y] = r.sensorXY();
      return sensorAt(x, y);
    };
    mod("color_sensor", [
      ["color", this.fn("color", ["port"], 1, (a, line) => sensor("color", a[0], line).color)],
      ["reflection", this.fn("reflection", ["port"], 1, (a, line) => sensor("reflection", a[0], line).reflection)],
      ["rgbi", this.fn("rgbi", ["port"], 1, (a, line) => { const s = sensor("rgbi", a[0], line); return tuple([...s.rgb.map((c) => Math.round(c * 4)), Math.round(s.reflection * 10.24)]); })],
    ]);
    mod("color", Object.entries(COLOR).map(([k, v]) => [k, v] as [string, Val]));
    mod("runloop", [
      ["run", { k: "builtin", name: "run", call: (args, kw, line) => {
        if (kw.size) pyFail(line, "kwarg", "run", [...kw.keys()][0]!);
        args.forEach((c, i) => { if (!(obj(c) && c.k === "coro")) pyFail(line, "argType", "run", i + 1, "coroutine", typeName(c)); });
        return { k: "tasks", coros: args as Coro[] };
      } }],
      ["sleep_ms", this.fn("sleep_ms", ["duration"], 1, (a, line) => ({ k: "aw", name: "sleep_ms", kind: "sleep", ms: Math.max(0, this.num(a[0], "sleep_ms", 1, line)) }))],
      ["until", this.fn("until", ["function", "timeout"], 1, (a, line) => ({ k: "aw", name: "until", kind: "until", fn: a[0]!, timeout: this.num(a[1], "until", 2, line, 0) }))],
    ]);
    mod("math", [
      ["pi", new PyFloat(Math.PI)],
      ...(["sin", "cos", "tan", "atan", "sqrt", "radians", "degrees", "floor", "ceil"] as const).map((n) => [n, this.fn(n, ["x"], 1, (a, line) => {
        const x = this.num(a[0], n, 1, line);
        switch (n) {
          case "radians": return new PyFloat((x * Math.PI) / 180);
          case "degrees": return new PyFloat((x * 180) / Math.PI);
          case "floor": return Math.floor(x);
          case "ceil": return Math.ceil(x);
          default: return new PyFloat(Math[n](x));
        }
      })] as [string, Val]),
      ["atan2", this.fn("atan2", ["y", "x"], 2, (a, line) => new PyFloat(Math.atan2(this.num(a[0], "atan2", 1, line), this.num(a[1], "atan2", 2, line))))],
    ]);

    const b = (name: string, f: Builtin["call"]) => this.builtins.set(name, { k: "builtin", name, call: f });
    b("print", (args) => { this.print(args.map((x) => repr(x)).join(" ")); return null; });
    b("abs", (args, kw, line) => { const [x] = bind({ name: "abs", params: ["x"], required: 1 }, args, kw, line); return mk(Math.abs(this.num(x, "abs", 1, line)), isFloat(x!)); });
    b("round", (args, kw, line) => {
      const [x, nd] = bind({ name: "round", params: ["number", "ndigits"], required: 1 }, args, kw, line);
      const v = this.num(x, "round", 1, line);
      if (nd === undefined || nd === null) return Math.round(v);
      const k = 10 ** this.num(nd, "round", 2, line);
      return new PyFloat(Math.round(v * k) / k);
    });
    b("int", (args, kw, line) => {
      const [x] = bind({ name: "int", params: ["x"], required: 0 }, args, kw, line);
      if (x === undefined) return 0;
      if (typeof x === "string") { const n = Number(x.trim()); if (!Number.isInteger(n)) pyFail(line, "argType", "int", 1, "number", "str"); return n; }
      return Math.trunc(this.num(x, "int", 1, line));
    });
    b("float", (args, kw, line) => {
      const [x] = bind({ name: "float", params: ["x"], required: 0 }, args, kw, line);
      if (x === undefined) return new PyFloat(0);
      if (typeof x === "string") { const n = Number(x.trim()); if (Number.isNaN(n)) pyFail(line, "argType", "float", 1, "number", "str"); return new PyFloat(n); }
      return new PyFloat(this.num(x, "float", 1, line));
    });
    b("str", (args, kw, line) => { const [x] = bind({ name: "str", params: ["x"], required: 0 }, args, kw, line); return x === undefined ? "" : repr(x); });
    b("bool", (args, kw, line) => { const [x] = bind({ name: "bool", params: ["x"], required: 0 }, args, kw, line); return x === undefined ? false : truthy(x); });
    b("len", (args, kw, line) => {
      const [x] = bind({ name: "len", params: ["x"], required: 1 }, args, kw, line);
      if (typeof x === "string" || Array.isArray(x)) return x.length;
      if (obj(x!) && (x as Tuple).k === "tuple") return (x as Tuple).items.length;
      if (obj(x!) && (x as Range).k === "range") return rangeLen(x as Range);
      return pyFail(line, "argType", "len", 1, "list", typeName(x!));
    });
    const minmax = (name: "min" | "max") => b(name, (args, kw, line) => {
      if (kw.size) pyFail(line, "kwarg", name, [...kw.keys()][0]!);
      let items = args;
      if (args.length === 1) items = this.iterItems(args[0]!, line);
      if (!items.length) pyFail(line, "argCount", name, 1, 0);
      let best = items[0] as Val;
      for (const x of items.slice(1)) {
        const c = this.compare(x, best, line);
        if (name === "min" ? c < 0 : c > 0) best = x;
      }
      return best;
    });
    minmax("min"); minmax("max");
    b("range", (args, kw, line) => {
      if (kw.size) pyFail(line, "kwarg", "range", [...kw.keys()][0]!);
      if (args.length < 1 || args.length > 3) pyFail(line, "argCount", "range", "1–3", args.length);
      const n = args.map((x, i) => { const v = this.num(x, "range", i + 1, line); if (!Number.isInteger(v) || isFloat(x)) pyFail(line, "argType", "range", i + 1, "int", typeName(x)); return v; });
      const [start, stop, step] = n.length === 1 ? [0, n[0]!, 1] : [n[0]!, n[1]!, n[2] ?? 1];
      if (step === 0) pyFail(line, "argType", "range", 3, "≠ 0", 0);
      return { k: "range", start, stop, step };
    });
  }

  /* ---------- interpreter ---------- */

  private lookup(name: string, f: Frame, line: number): Val {
    if (!f.module && f.locals.has(name)) return f.locals.get(name)!;
    for (const o of f.outer) if (o.has(name)) return o.get(name)!;
    if (f.globals.has(name)) return f.globals.get(name)!;
    if (this.builtins.has(name)) return this.builtins.get(name)!;
    if (["motor_pair", "motor", "color_sensor", "color", "runloop", "port", "motion_sensor", "hub", "math", "light_matrix", "sound"].includes(name)) return pyFail(line, "unknownName", name, "import");
    return pyFail(line, "unknownName", name, "");
  }
  private assign(name: string, v: Val, f: Frame) {
    if (f.module || f.globalNames.has(name)) f.globals.set(name, v); else f.locals.set(name, v);
  }
  private assignTarget(t: Target, v: Val, f: Frame, line: number) {
    if (t.t === "name") { this.assign(t.name, v, f); return; }
    const items = this.iterItems(v, line);
    if (items.length !== t.names.length) pyFail(line, "unpack", t.names.length, items.length);
    t.names.forEach((n, i) => this.assign(n, items[i]!, f));
  }
  private iterItems(v: Val, line: number): Val[] {
    if (Array.isArray(v)) return v;
    if (typeof v === "string") return [...v];
    if (obj(v) && v.k === "tuple") return v.items;
    if (obj(v) && v.k === "range") {
      if (rangeLen(v) > 100_000) pyFail(line, "stepLimit", STEP_LIMIT);
      const out: number[] = [];
      for (let i = v.start; v.step > 0 ? i < v.stop : i > v.stop; i += v.step) out.push(i);
      return out;
    }
    return pyFail(line, "notIterable", typeName(v));
  }

  private tick(line: number) {
    if (++this.steps > STEP_LIMIT) pyFail(line, "stepLimit", STEP_LIMIT);
  }

  private *block(stmts: Stmt[], f: Frame): Generator<number, Flow, void> {
    for (const s of stmts) {
      const flow = yield* this.stmt(s, f);
      if (flow !== "normal") return flow;
    }
    return "normal";
  }

  private *stmt(s: Stmt, f: Frame): Generator<number, Flow, void> {
    this.tick(s.line);
    switch (s.s) {
      case "pass": return "normal";
      case "break": return "break";
      case "continue": return "continue";
      case "expr": {
        const v = yield* this.evaluate(s.e, f);
        if (obj(v) && (v.k === "coro" || (v.k === "aw" && v.kind !== "motion"))) pyFail(s.line, "missingAwait", v.k === "coro" ? v.fn.name : v.name);
        return "normal";
      }
      case "assign": this.assignTarget(s.target, yield* this.evaluate(s.e, f), f, s.line); return "normal";
      case "aug": {
        const cur = this.lookup(s.name, f, s.line);
        this.assign(s.name, this.binop(s.op, cur, yield* this.evaluate(s.e, f), s.line), f);
        return "normal";
      }
      case "if": {
        for (const [c, body] of s.branches) if (truthy(yield* this.evaluate(c, f))) return yield* this.block(body, f);
        return yield* this.block(s.orelse, f);
      }
      case "while": {
        while (truthy(yield* this.evaluate(s.c, f))) {
          const flow = yield* this.block(s.body, f);
          if (flow === "break") break;
          if (flow === "return") return flow;
          yield LOOP_MS;
          this.tick(s.line);
        }
        return "normal";
      }
      case "for": {
        const it = yield* this.evaluate(s.iter, f);
        if (obj(it) && it.k === "range") {
          for (let i = it.start; it.step > 0 ? i < it.stop : i > it.stop; i += it.step) {
            this.assignTarget(s.target, i, f, s.line);
            const flow = yield* this.block(s.body, f);
            if (flow === "break") break;
            if (flow === "return") return flow;
            yield LOOP_MS;
            this.tick(s.line);
          }
          return "normal";
        }
        for (const v of this.iterItems(it, s.line)) {
          this.assignTarget(s.target, v, f, s.line);
          const flow = yield* this.block(s.body, f);
          if (flow === "break") break;
          if (flow === "return") return flow;
          yield LOOP_MS;
          this.tick(s.line);
        }
        return "normal";
      }
      case "def": {
        const defaults: (Val | undefined)[] = [];
        for (const p of s.params) defaults.push(p.def ? yield* this.evaluate(p.def, f) : undefined);
        this.assign(s.name, { k: "fn", name: s.name, params: s.params, defaults, body: s.body, async: s.async, globals: f.globals, outer: f.module ? [] : [f.locals, ...f.outer] }, f);
        return "normal";
      }
      case "return": f.ret = s.e ? yield* this.evaluate(s.e, f) : null; return "return";
      case "global": s.names.forEach((n) => f.globalNames.add(n)); return "normal";
      case "import": {
        const m = this.modules.get(s.module) ?? (yield* this.userModule(s.module, s.line));
        if (!m) pyFail(s.line, "unknownModule", s.module);
        if (s.names === null) { this.assign(s.alias, m!, f); return "normal"; }
        for (const [n, as] of s.names) {
          const v = m!.attrs.get(n) ?? this.modules.get(`${s.module}.${n}`);
          if (v === undefined) pyFail(s.line, "unknownAttr", s.module, n);
          this.assign(as, v!, f);
        }
        return "normal";
      }
    }
  }

  /** Runs one of the project's own files the first time it is imported, in its own namespace (like Python). */
  private *userModule(name: string, line: number): Generator<number, Module | undefined, void> {
    const body = this.userFiles.get(name);
    if (!body) return undefined;
    if (this.loading.has(name)) pyFail(line, "unsupported", `circular import ${name}`);
    this.loading.add(name);
    const g = new Map<string, Val>();
    const m: Module = { k: "module", name, attrs: g };
    try { yield* this.block(body, { locals: g, outer: [], globals: g, globalNames: new Set(), module: true, ret: null }); }
    finally { this.loading.delete(name); }
    this.modules.set(name, m);
    return m;
  }

  private *evaluate(e: Expr, f: Frame): Generator<number, Val, void> {
    switch (e.t) {
      case "num": return mk(e.v, e.float);
      case "str": return e.v;
      case "fstr": {
        let out = "";
        for (const p of e.parts) out += typeof p === "string" ? p : repr(yield* this.evaluate(p, f));
        return out;
      }
      case "const": return e.v;
      case "name": return this.lookup(e.name, f, e.line);
      case "attr": {
        const o = yield* this.evaluate(e.obj, f);
        if (obj(o) && o.k === "module") {
          const v = o.attrs.get(e.name);
          if (v === undefined) pyFail(e.line, "unknownAttr", o.name, e.name);
          return v!;
        }
        return pyFail(e.line, "unknownAttr", typeName(o), e.name);
      }
      case "index": {
        const o = yield* this.evaluate(e.obj, f), i = yield* this.evaluate(e.idx, f);
        const items = typeof o === "string" ? [...o] : Array.isArray(o) ? o : obj(o) && o.k === "tuple" ? o.items : null;
        if (!items) return pyFail(e.line, "argType", "[ ]", 1, "list", typeName(o));
        if (typeof i !== "number" || !Number.isInteger(i)) return pyFail(e.line, "argType", "[ ]", 1, "int", typeName(i));
        const k = i < 0 ? items.length + i : i;
        if (k < 0 || k >= items.length) pyFail(e.line, "index", i, items.length);
        return items[k]!;
      }
      case "tuple": { const items: Val[] = []; for (const x of e.items) items.push(yield* this.evaluate(x, f)); return tuple(items); }
      case "list": { const items: Val[] = []; for (const x of e.items) items.push(yield* this.evaluate(x, f)); return items; }
      case "lambda": {
        const defaults: (Val | undefined)[] = [];
        for (const p of e.params) defaults.push(p.def ? yield* this.evaluate(p.def, f) : undefined);
        return { k: "fn", name: "<lambda>", params: e.params, defaults, body: e.body, async: false, globals: f.globals, outer: f.module ? [] : [f.locals, ...f.outer] };
      }
      case "cond": return truthy(yield* this.evaluate(e.c, f)) ? yield* this.evaluate(e.a, f) : yield* this.evaluate(e.b, f);
      case "unary": {
        const v = yield* this.evaluate(e.e, f);
        if (e.op === "not") return !truthy(v);
        if (!isNum(v)) return pyFail(e.line, "operands", e.op, typeName(v), "");
        return mk(e.op === "-" ? -numOf(v) : numOf(v), isFloat(v));
      }
      case "bool": {
        const a = yield* this.evaluate(e.a, f);
        if (e.op === "and" ? !truthy(a) : truthy(a)) return a;
        return yield* this.evaluate(e.b, f);
      }
      case "bin": return this.binop(e.op, yield* this.evaluate(e.a, f), yield* this.evaluate(e.b, f), e.line);
      case "cmp": {
        let left = yield* this.evaluate(e.items[0]!, f);
        for (let i = 0; i < e.ops.length; i++) {
          const right = yield* this.evaluate(e.items[i + 1]!, f);
          if (!this.cmpop(e.ops[i]!, left, right, e.line)) return false;
          left = right;
        }
        return true;
      }
      case "await": {
        const v = yield* this.evaluate(e.e, f);
        return yield* this.await(v, e.line);
      }
      case "call": {
        const fn = yield* this.evaluate(e.fn, f);
        const args: Val[] = [];
        for (const a of e.args) args.push(yield* this.evaluate(a, f));
        const kw = new Map<string, Val>();
        for (const [k, a] of e.kw) kw.set(k, yield* this.evaluate(a, f));
        return yield* this.call(fn, args, kw, e.line);
      }
    }
  }

  private *call(fn: Val, args: Val[], kw: Map<string, Val>, line: number): Generator<number, Val, void> {
    if (obj(fn) && fn.k === "builtin") {
      const v = fn.call(args, kw, line);
      if (obj(v) && v.k === "tasks") { yield* this.runTasks(v.coros, line); return null; }
      return v;
    }
    if (obj(fn) && fn.k === "fn") {
      const bound = this.bindUser(fn, args, kw, line);
      if (fn.async) return { k: "coro", fn, args: bound };
      return yield* this.invoke(fn, bound, line);
    }
    return pyFail(line, "notCallable", typeName(fn));
  }

  private bindUser(fn: UserFn, args: Val[], kw: Map<string, Val>, line: number): Val[] {
    const n = fn.params.length;
    if (args.length > n) pyFail(line, "argCount", fn.name, n, args.length);
    const out: (Val | undefined)[] = fn.params.map((_, i) => args[i]);
    for (const [k, v] of kw) {
      const i = fn.params.findIndex((p) => p.name === k);
      if (i < 0) pyFail(line, "kwarg", fn.name, k);
      out[i] = v;
    }
    return out.map((v, i) => {
      const val = v ?? fn.defaults[i];
      if (val === undefined) pyFail(line, "argCount", fn.name, fn.params.filter((p) => !p.def).length, args.length + kw.size);
      return val!;
    });
  }

  private *invoke(fn: UserFn, args: Val[], line: number): Generator<number, Val, void> {
    if (++this.depth > MAX_DEPTH) { this.depth--; pyFail(line, "recursion", MAX_DEPTH); }
    try {
      const frame: Frame = { locals: new Map(fn.params.map((p, i) => [p.name, args[i]!])), outer: fn.outer, globals: fn.globals, globalNames: new Set(), module: false, ret: null };
      if (!Array.isArray(fn.body)) return yield* this.evaluate(fn.body as Expr, frame);
      yield* this.block(fn.body, frame);
      return frame.ret;
    } finally { this.depth--; }
  }

  private *await(v: Val, line: number): Generator<number, Val, void> {
    if (obj(v) && v.k === "coro") return yield* this.invoke(v.fn, v.args, line);
    if (obj(v) && v.k === "aw") {
      if (v.kind === "sleep") { if (v.ms > 0) yield v.ms; return null; }
      if (v.kind === "motion") { while (!v.done()) yield POLL_MS; return null; }
      const until = this.timeMs + (v.timeout > 0 ? v.timeout : Infinity);
      while (!truthy(yield* this.call(v.fn, [], new Map(), line))) {
        if (this.timeMs >= until) break;
        yield POLL_MS;
        this.tick(line);
      }
      return null;
    }
    return pyFail(line, "notAwaitable", typeName(v));
  }

  /** runloop.run: runs coroutines side by side until all of them finish. */
  private *runTasks(coros: Coro[], line: number): Generator<number, void, void> {
    const tasks = coros.map((c) => ({ g: this.invoke(c.fn, c.args, line), wake: this.timeMs, done: false }));
    while (tasks.some((t) => !t.done)) {
      for (const t of tasks) {
        while (!t.done && t.wake <= this.timeMs) {
          const r = t.g.next();
          if (r.done) t.done = true; else t.wake = this.timeMs + r.value;
        }
      }
      const next = Math.min(...tasks.filter((t) => !t.done).map((t) => t.wake));
      if (Number.isFinite(next) && next > this.timeMs) yield next - this.timeMs;
    }
  }

  private compare(a: Val, b: Val, line: number): number {
    if (isNum(a) && isNum(b)) return numOf(a) - numOf(b);
    if (typeof a === "string" && typeof b === "string") return a < b ? -1 : a > b ? 1 : 0;
    return pyFail(line, "operands", "<", typeName(a), typeName(b));
  }
  private cmpop(op: string, a: Val, b: Val, line: number): boolean {
    switch (op) {
      case "==": return equal(a, b);
      case "!=": return !equal(a, b);
      case "is": return a === b || (a === null && b === null);
      case "is not": return !(a === b || (a === null && b === null));
      case "in": case "not in": {
        const has = typeof b === "string" && typeof a === "string" ? b.includes(a) : this.iterItems(b, line).some((x) => equal(x, a));
        return op === "in" ? has : !has;
      }
      case "<": return this.compare(a, b, line) < 0;
      case ">": return this.compare(a, b, line) > 0;
      case "<=": return this.compare(a, b, line) <= 0;
      default: return this.compare(a, b, line) >= 0;
    }
  }
  private binop(op: string, a: Val, b: Val, line: number): Val {
    if (op === "+" && typeof a === "string" && typeof b === "string") return a + b;
    if (op === "+" && Array.isArray(a) && Array.isArray(b)) return [...a, ...b];
    if (op === "*" && typeof a === "string" && typeof b === "number") return a.repeat(Math.max(0, Math.min(b, 10_000)));
    if (!isNum(a) || !isNum(b)) return pyFail(line, "operands", op, typeName(a), typeName(b));
    const x = numOf(a), y = numOf(b), fl = isFloat(a) || isFloat(b);
    switch (op) {
      case "+": return mk(x + y, fl);
      case "-": return mk(x - y, fl);
      case "*": return mk(x * y, fl);
      case "/": if (y === 0) pyFail(line, "divZero"); return new PyFloat(x / y);
      case "//": if (y === 0) pyFail(line, "divZero"); return mk(Math.floor(x / y), fl);
      case "%": if (y === 0) pyFail(line, "divZero"); return mk(x - Math.floor(x / y) * y, fl);
      case "**": return mk(x ** y, fl || y < 0);
      default: return pyFail(line, "operands", op, typeName(a), typeName(b));
    }
  }
}

const rangeLen = (r: Range) => Math.max(0, Math.ceil((r.stop - r.start) / r.step));

/** Parses a program; returns the AST or the first error. */
export function compile(src: string): { ok: true; program: Stmt[] } | { ok: false; error: PyErr } {
  try { return { ok: true, program: parse(src) }; }
  catch (e) { if (e instanceof PyError) return { ok: false, error: e.err }; throw e; }
}

export type PyFile = { name: string; code: string };
export const MAX_FILES = 6;
/** Built-in module names a project file may not shadow. */
export const RESERVED = ["main", "hub", "motor", "motor_pair", "color_sensor", "color", "runloop", "math", "port", "motion_sensor", "light_matrix", "sound"];
/** A valid project file name: a Python identifier, lower case, without .py. */
export const validFileName = (n: string) => /^[a-z_][a-z0-9_]{0,23}$/.test(n) && !RESERVED.includes(n);

/** Parses a project: files[0] is main.py and runs first; the others are modules it can import. Error `file` is the index. */
export function compileProject(files: PyFile[]): { ok: true; program: Stmt[]; files: Map<string, Stmt[]> } | { ok: false; error: PyErr } {
  const mods = new Map<string, Stmt[]>();
  let program: Stmt[] = [];
  for (let i = 0; i < files.length && i < MAX_FILES; i++) {
    try {
      const body = parse(files[i]!.code, i * LINE_STRIDE);
      if (i === 0) program = body; else mods.set(files[i]!.name, body);
    } catch (e) { if (e instanceof PyError) return { ok: false, error: splitErr(e.err) }; throw e; }
  }
  return { ok: true, program, files: mods };
}
