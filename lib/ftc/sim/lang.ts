/** A small Java-like OpMode language: tokenizer, parser and type checker. No eval. */
import type { DriveKind } from "./robot.ts";
import { DEVICES } from "./robot.ts";

export type Ty = "int" | "double" | "boolean" | "String" | "void" | "DcMotor" | "IMU" | "Intake" | "Launcher" | "Class" | "mode" | "dir" | "unit";

export type ErrCode =
  | "unexpected" | "expected" | "unterminated" | "notStatement"
  | "unknownName" | "unknownDevice" | "redeclared" | "unknownMethod" | "argCount" | "argType"
  | "condition" | "lossy" | "assignType" | "operands" | "voidValue"
  | "divZero" | "stepLimit" | "breakOutside";
export type SimErr = { line: number; code: ErrCode; args: (string | number)[] };
export class SimError extends Error {
  readonly err: SimErr;
  constructor(err: SimErr) { super(err.code); this.err = err; }
}
const fail = (line: number, code: ErrCode, ...args: (string | number)[]): never => { throw new SimError({ line, code, args }); };

type Tok = { t: "num" | "str" | "id" | "op" | "eof"; v: string; line: number; int?: boolean };
const OPS = ["&&", "||", "==", "!=", "<=", ">=", "+=", "-=", "*=", "/=", "++", "--", "+", "-", "*", "/", "%", "(", ")", "{", "}", ";", ",", ".", "=", "<", ">", "!"];

export function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0, line = 1;
  while (i < src.length) {
    const c = src[i]!;
    if (c === "\n") { line++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (src.startsWith("//", i)) { while (i < src.length && src[i] !== "\n") i++; continue; }
    if (src.startsWith("/*", i)) {
      const end = src.indexOf("*/", i + 2);
      if (end < 0) fail(line, "unterminated", "/*");
      for (let j = i; j < end; j++) if (src[j] === "\n") line++;
      i = end + 2; continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] ?? ""))) {
      const m = /^(\d*\.?\d+(?:[eE][+-]?\d+)?|\d+\.)([dDfFlL]?)/.exec(src.slice(i))!;
      const isInt = !/[.eE]/.test(m[1]!) && !/[dDfF]/.test(m[2]!);
      out.push({ t: "num", v: m[1]!, line, int: isInt });
      i += m[0].length; continue;
    }
    if (c === '"') {
      let j = i + 1, s = "";
      while (j < src.length && src[j] !== '"') {
        if (src[j] === "\n") fail(line, "unterminated", '"');
        if (src[j] === "\\" && j + 1 < src.length) { const e = src[j + 1]!; s += e === "n" ? "\n" : e === "t" ? "\t" : e; j += 2; continue; }
        s += src[j]; j++;
      }
      if (j >= src.length) fail(line, "unterminated", '"');
      out.push({ t: "str", v: s, line }); i = j + 1; continue;
    }
    if (/[A-Za-z_$]/.test(c)) {
      const m = /^[A-Za-z_$][\w$]*/.exec(src.slice(i))!;
      out.push({ t: "id", v: m[0], line }); i += m[0].length; continue;
    }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (!op) fail(line, "unexpected", c);
    out.push({ t: "op", v: op!, line }); i += op!.length;
  }
  out.push({ t: "eof", v: "end of program", line });
  return out;
}

export type Expr = { line: number; ty?: Ty } & (
  | { k: "num"; v: number; int: boolean }
  | { k: "str"; v: string }
  | { k: "bool"; v: boolean }
  | { k: "path"; parts: string[] }
  | { k: "call"; path: string; args: Expr[] }
  | { k: "unary"; op: string; e: Expr }
  | { k: "cast"; to: "int" | "double"; e: Expr }
  | { k: "bin"; op: string; a: Expr; b: Expr }
);
export type Stmt = { line: number } & (
  | { k: "decl"; ty: Ty; name: string; init?: Expr }
  | { k: "assign"; name: string; op: string; value: Expr }
  | { k: "incdec"; name: string; op: "++" | "--" }
  | { k: "expr"; e: Expr }
  | { k: "if"; cond: Expr; then: Stmt[]; els?: Stmt[] }
  | { k: "while"; cond: Expr; body: Stmt[] }
  | { k: "for"; init?: Stmt; cond?: Expr; update?: Stmt; body: Stmt[] }
  | { k: "block"; body: Stmt[] }
  | { k: "break" } | { k: "continue" }
);

const TYPE_WORDS: Record<string, Ty> = { int: "int", long: "int", short: "int", byte: "int", double: "double", float: "double", boolean: "boolean", String: "String", DcMotor: "DcMotor", DcMotorEx: "DcMotor", IMU: "IMU" };

export function parse(src: string): Stmt[] {
  const toks = tokenize(src);
  let p = 0;
  const peek = (o = 0) => toks[Math.min(p + o, toks.length - 1)]!;
  const next = () => toks[p++]!;
  const is = (v: string, o = 0) => { const t = peek(o); return (t.t === "op" || t.t === "id") && t.v === v; };
  const eat = (v: string) => { if (is(v)) { p++; return true; } return false; };
  const expect = (v: string) => { const t = peek(); if (!eat(v)) fail(t.line, "expected", v, t.v); };
  const ident = () => { const t = next(); if (t.t !== "id") fail(t.line, "expected", "name", t.v); return t.v; };
  const isType = (o = 0) => { const t = peek(o); return t.t === "id" && t.v in TYPE_WORDS && peek(o + 1).t === "id"; };

  function block(): Stmt[] {
    if (is("{")) { next(); const body: Stmt[] = []; while (!is("}")) { if (peek().t === "eof") fail(peek().line, "expected", "}", "end of program"); body.push(statement()); } next(); return body; }
    return [statement()];
  }

  function simple(needSemi: boolean): Stmt {
    const t = peek();
    if (t.t === "id" && t.v === "final") next();
    if (isType()) {
      const ty = TYPE_WORDS[next().v]!;
      const name = ident();
      const init = eat("=") ? expr() : undefined;
      if (needSemi) expect(";");
      return { line: t.line, k: "decl", ty, name, init };
    }
    if (is("++") || is("--")) { const op = next().v as "++" | "--"; const name = ident(); if (needSemi) expect(";"); return { line: t.line, k: "incdec", name, op }; }
    const e = expr();
    const nt = peek();
    if (nt.t === "op" && ["=", "+=", "-=", "*=", "/="].includes(nt.v)) {
      if (e.k !== "path" || e.parts.length !== 1) fail(nt.line, "notStatement");
      next();
      const value = expr();
      if (needSemi) expect(";");
      return { line: t.line, k: "assign", name: (e as { parts: string[] }).parts[0]!, op: nt.v, value };
    }
    if (nt.t === "op" && (nt.v === "++" || nt.v === "--")) {
      if (e.k !== "path" || e.parts.length !== 1) fail(nt.line, "notStatement");
      next(); if (needSemi) expect(";");
      return { line: t.line, k: "incdec", name: (e as { parts: string[] }).parts[0]!, op: nt.v as "++" | "--" };
    }
    if (e.k !== "call") fail(t.line, "notStatement");
    if (needSemi) expect(";");
    return { line: t.line, k: "expr", e };
  }

  function statement(): Stmt {
    const t = peek();
    if (is("{")) return { line: t.line, k: "block", body: block() };
    if (is(";")) { next(); return { line: t.line, k: "block", body: [] }; }
    if (t.t === "id" && t.v === "if") {
      next(); expect("("); const cond = expr(); expect(")");
      const then = block();
      const els = eat("else") ? block() : undefined;
      return { line: t.line, k: "if", cond, then, els };
    }
    if (t.t === "id" && t.v === "while") { next(); expect("("); const cond = expr(); expect(")"); return { line: t.line, k: "while", cond, body: block() }; }
    if (t.t === "id" && t.v === "for") {
      next(); expect("(");
      const init = is(";") ? undefined : simple(false); expect(";");
      const cond = is(";") ? undefined : expr(); expect(";");
      const update = is(")") ? undefined : simple(false); expect(")");
      return { line: t.line, k: "for", init, cond, update, body: block() };
    }
    if (t.t === "id" && (t.v === "break" || t.v === "continue")) { next(); expect(";"); return { line: t.line, k: t.v }; }
    return simple(true);
  }

  const BIN: string[][] = [["||"], ["&&"], ["==", "!="], ["<", "<=", ">", ">="], ["+", "-"], ["*", "/", "%"]];
  function expr(level = 0): Expr {
    if (level === BIN.length) return unary();
    let a = expr(level + 1);
    while (peek().t === "op" && BIN[level]!.includes(peek().v)) {
      const t = next();
      a = { line: t.line, k: "bin", op: t.v, a, b: expr(level + 1) };
    }
    return a;
  }
  function unary(): Expr {
    const t = peek();
    if (t.t === "op" && (t.v === "!" || t.v === "-" || t.v === "+")) { next(); return { line: t.line, k: "unary", op: t.v, e: unary() }; }
    if (is("(") && peek(1).t === "id" && ["int", "double", "long", "float"].includes(peek(1).v) && is(")", 2)) {
      next(); const w = next().v; next();
      return { line: t.line, k: "cast", to: w === "int" || w === "long" ? "int" : "double", e: unary() };
    }
    return primary();
  }
  function primary(): Expr {
    const t = next();
    if (t.t === "num") return { line: t.line, k: "num", v: Number(t.v), int: !!t.int };
    if (t.t === "str") return { line: t.line, k: "str", v: t.v };
    if (t.t === "op" && t.v === "(") { const e = expr(); expect(")"); return e; }
    if (t.t === "id" && (t.v === "true" || t.v === "false")) return { line: t.line, k: "bool", v: t.v === "true" };
    if (t.t !== "id") fail(t.line, "unexpected", t.v);
    const parts = [t.v];
    while (is(".")) { next(); parts.push(ident()); }
    if (!is("(")) return { line: t.line, k: "path", parts };
    let path = parts.join(".");
    let args = callArgs();
    while (is(".")) {
      next(); const more = [ident()];
      while (is(".")) { next(); more.push(ident()); }
      path += "()." + more.join(".");
      if (!is("(")) fail(peek().line, "expected", "(", peek().v);
      args = callArgs();
    }
    return { line: t.line, k: "call", path, args };
  }
  function callArgs(): Expr[] {
    expect("(");
    const args: Expr[] = [];
    if (!is(")")) { do { args.push(expr()); } while (eat(",")); }
    expect(")");
    return args;
  }

  const prog: Stmt[] = [];
  while (peek().t !== "eof") prog.push(statement());
  return prog;
}

/* ---------- type checking ---------- */

type Sig = { args: (Ty | "num" | "any")[]; ret: Ty | "same" };
const MOTOR: Record<string, Sig> = {
  setPower: { args: ["double"], ret: "void" }, getPower: { args: [], ret: "double" },
  setTargetPosition: { args: ["int"], ret: "void" }, getTargetPosition: { args: [], ret: "int" },
  setMode: { args: ["mode"], ret: "void" }, getCurrentPosition: { args: [], ret: "int" },
  isBusy: { args: [], ret: "boolean" }, setDirection: { args: ["dir"], ret: "void" },
};
const IMU_M: Record<string, Sig> = { resetYaw: { args: [], ret: "void" }, getYaw: { args: [], ret: "double" }, "getRobotYawPitchRollAngles().getYaw": { args: ["unit"], ret: "double" } };
const INTAKE_M: Record<string, Sig> = { setPower: { args: ["double"], ret: "void" }, getPower: { args: [], ret: "double" } };
const LAUNCHER_M: Record<string, Sig> = { setPower: { args: ["double"], ret: "void" }, getPower: { args: [], ret: "double" }, fire: { args: [], ret: "void" } };
const GLOBAL: Record<string, Sig> = {
  sleep: { args: ["int"], ret: "void" }, opModeIsActive: { args: [], ret: "boolean" }, waitForStart: { args: [], ret: "void" },
  getRuntime: { args: [], ret: "double" }, resetRuntime: { args: [], ret: "void" }, idle: { args: [], ret: "void" },
  "telemetry.addData": { args: ["String", "any"], ret: "void" }, "telemetry.addLine": { args: ["String"], ret: "void" }, "telemetry.update": { args: [], ret: "void" },
  "Math.abs": { args: ["num"], ret: "same" }, "Math.min": { args: ["num", "num"], ret: "same" }, "Math.max": { args: ["num", "num"], ret: "same" },
  "Math.signum": { args: ["double"], ret: "double" }, "Math.sqrt": { args: ["double"], ret: "double" }, "Math.round": { args: ["double"], ret: "int" },
  "Math.floor": { args: ["double"], ret: "double" }, "Math.ceil": { args: ["double"], ret: "double" }, "Math.hypot": { args: ["double", "double"], ret: "double" },
  "Math.sin": { args: ["double"], ret: "double" }, "Math.cos": { args: ["double"], ret: "double" }, "Math.atan2": { args: ["double", "double"], ret: "double" },
  "Math.toRadians": { args: ["double"], ret: "double" }, "Math.toDegrees": { args: ["double"], ret: "double" },
  "Range.clip": { args: ["double", "double", "double"], ret: "double" },
  "hardwareMap.get": { args: ["Class", "String"], ret: "void" },
};
export const CONSTS: Record<string, { ty: Ty; v: string | number }> = {
  "Math.PI": { ty: "double", v: Math.PI },
  "DcMotor.class": { ty: "Class", v: "DcMotor" }, "DcMotorEx.class": { ty: "Class", v: "DcMotor" }, "IMU.class": { ty: "Class", v: "IMU" },
  "AngleUnit.DEGREES": { ty: "unit", v: "DEGREES" }, "AngleUnit.RADIANS": { ty: "unit", v: "RADIANS" },
};
for (const m of ["RUN_WITHOUT_ENCODER", "RUN_USING_ENCODER", "RUN_TO_POSITION", "STOP_AND_RESET_ENCODER"]) { CONSTS[`DcMotor.RunMode.${m}`] = { ty: "mode", v: m }; }
for (const d of ["FORWARD", "REVERSE"]) { CONSTS[`DcMotor.Direction.${d}`] = { ty: "dir", v: d }; CONSTS[`DcMotorSimple.Direction.${d}`] = { ty: "dir", v: d }; }
export const GAMEPAD_AXES = ["left_stick_x", "left_stick_y", "right_stick_x", "right_stick_y", "left_trigger", "right_trigger"] as const;
export const GAMEPAD_BUTTONS = ["a", "b", "x", "y", "dpad_up", "dpad_down", "dpad_left", "dpad_right", "left_bumper", "right_bumper"] as const;

const numeric = (t: Ty | undefined) => t === "int" || t === "double";
const fits = (want: Ty | "num" | "any", got: Ty) =>
  want === "any" ? got !== "void" : want === "num" ? numeric(got) : want === got || (want === "double" && got === "int");

export type Checked = { program: Stmt[]; devices: readonly string[] };

/** Resolves names, checks types and annotates every expression with its type. */
export function check(program: Stmt[], drive: DriveKind): Checked {
  const devices = DEVICES[drive];
  const scopes: Map<string, Ty>[] = [new Map<string, Ty>([...devices.map((d) => [d, "DcMotor"] as [string, Ty]), ["imu", "IMU"], ["intake", "Intake"], ["launcher", "Launcher"]]), new Map()];
  const lookup = (n: string) => { for (let i = scopes.length - 1; i >= 0; i--) { const t = scopes[i]!.get(n); if (t) return t; } return undefined; };
  let loops = 0;

  function sigFor(e: Extract<Expr, { k: "call" }>): Sig {
    const g = GLOBAL[e.path];
    if (g) return g;
    const dot = e.path.indexOf(".");
    if (dot > 0) {
      const obj = e.path.slice(0, dot), m = e.path.slice(dot + 1), t = lookup(obj);
      if (t === "DcMotor" && MOTOR[m]) return MOTOR[m];
      if (t === "IMU" && IMU_M[m]) return IMU_M[m];
      if (t === "Intake" && INTAKE_M[m]) return INTAKE_M[m];
      if (t === "Launcher" && LAUNCHER_M[m]) return LAUNCHER_M[m];
      if (!t && !["telemetry", "Math", "Range", "hardwareMap"].includes(obj)) fail(e.line, "unknownName", obj);
    }
    return fail(e.line, "unknownMethod", e.path);
  }

  function ex(e: Expr): Ty {
    const ty = exInner(e);
    e.ty = ty;
    return ty;
  }
  function exInner(e: Expr): Ty {
    switch (e.k) {
      case "num": return e.int ? "int" : "double";
      case "str": return "String";
      case "bool": return "boolean";
      case "path": {
        const key = e.parts.join(".");
        if (CONSTS[key]) return CONSTS[key].ty;
        if (e.parts.length === 2 && (e.parts[0] === "gamepad1" || e.parts[0] === "gamepad2")) {
          if ((GAMEPAD_AXES as readonly string[]).includes(e.parts[1]!)) return "double";
          if ((GAMEPAD_BUTTONS as readonly string[]).includes(e.parts[1]!)) return "boolean";
        }
        if (e.parts.length === 1) { const t = lookup(e.parts[0]!); if (t) return t; }
        return fail(e.line, "unknownName", key);
      }
      case "call": {
        const sig = sigFor(e);
        if (e.args.length !== sig.args.length) fail(e.line, "argCount", e.path, sig.args.length, e.args.length);
        const tys = e.args.map(ex);
        sig.args.forEach((want, i) => {
          const got = tys[i]!;
          if (want === "int" && got === "double") fail(e.line, "lossy", "double", "int");
          if (!fits(want, got)) fail(e.line, "argType", e.path, i + 1, want === "num" ? "int/double" : want, got);
        });
        if (e.path === "hardwareMap.get" && e.args[1]!.k !== "str") fail(e.line, "argType", e.path, 2, "\"name\"", tys[1]!);
        if (sig.ret === "same") return tys.includes("double") ? "double" : "int";
        return sig.ret;
      }
      case "unary": {
        const t = ex(e.e);
        if (e.op === "!") { if (t !== "boolean") fail(e.line, "operands", "!", t, ""); return "boolean"; }
        if (!numeric(t)) fail(e.line, "operands", e.op, t, "");
        return t;
      }
      case "cast": { const t = ex(e.e); if (!numeric(t)) fail(e.line, "operands", `(${e.to})`, t, ""); return e.to; }
      case "bin": {
        const a = ex(e.a), b = ex(e.b);
        if (a === "void" || b === "void") fail(e.line, "voidValue");
        if (e.op === "+" && (a === "String" || b === "String")) return "String";
        if (["+", "-", "*", "/", "%"].includes(e.op)) { if (!numeric(a) || !numeric(b)) fail(e.line, "operands", e.op, a, b); return a === "int" && b === "int" ? "int" : "double"; }
        if (["<", "<=", ">", ">="].includes(e.op)) { if (!numeric(a) || !numeric(b)) fail(e.line, "operands", e.op, a, b); return "boolean"; }
        if (e.op === "&&" || e.op === "||") { if (a !== "boolean" || b !== "boolean") fail(e.line, "operands", e.op, a, b); return "boolean"; }
        if (!(numeric(a) && numeric(b)) && a !== b) fail(e.line, "operands", e.op, a, b);
        return "boolean";
      }
    }
  }

  function assignable(line: number, to: Ty, got: Ty) {
    if (got === "void") fail(line, "voidValue");
    if (to === "int" && got === "double") fail(line, "lossy", "double", "int");
    if (!(to === got || (to === "double" && got === "int"))) fail(line, "assignType", got, to);
  }

  function st(s: Stmt) {
    switch (s.k) {
      case "decl": {
        const top = scopes[scopes.length - 1]!;
        if (scopes.slice(1).some((m) => m.has(s.name))) fail(s.line, "redeclared", s.name);
        if (s.init) {
          if (s.init.k === "call" && s.init.path === "hardwareMap.get") {
            ex(s.init);
            const cls = s.init.args[0]!.k === "path" ? CONSTS[s.init.args[0]!.parts.join(".")]?.v : undefined;
            const name = (s.init.args[1] as { v: string }).v;
            if ((cls === "DcMotor") !== (s.ty === "DcMotor") || (cls === "IMU") !== (s.ty === "IMU")) fail(s.line, "assignType", String(cls), s.ty);
            if (s.ty === "DcMotor" && !devices.includes(name)) fail(s.line, "unknownDevice", name, devices.join(", "));
            if (s.ty === "IMU" && name !== "imu") fail(s.line, "unknownDevice", name, "imu");
          } else assignable(s.line, s.ty, ex(s.init));
        } else if (s.ty === "DcMotor" || s.ty === "IMU") fail(s.line, "expected", "= hardwareMap.get(...)", ";");
        top.set(s.name, s.ty);
        return;
      }
      case "assign": {
        const t = lookup(s.name);
        if (!t) fail(s.line, "unknownName", s.name);
        if (t === "DcMotor" || t === "IMU" || t === "Intake" || t === "Launcher") fail(s.line, "assignType", "value", t!);
        const v = ex(s.value);
        if (s.op === "=") assignable(s.line, t!, v);
        else if (t === "String" && s.op === "+=") { /* string append */ }
        else { if (!numeric(t) || !numeric(v)) fail(s.line, "operands", s.op, t!, v); }
        return;
      }
      case "incdec": { const t = lookup(s.name); if (!t) fail(s.line, "unknownName", s.name); if (!numeric(t)) fail(s.line, "operands", s.op, t!, ""); return; }
      case "expr": ex(s.e); return;
      case "if": cond(s.cond); scoped(s.then); if (s.els) scoped(s.els); return;
      case "while": cond(s.cond); loops++; scoped(s.body); loops--; return;
      case "for": {
        scopes.push(new Map());
        if (s.init) st(s.init);
        if (s.cond) cond(s.cond);
        if (s.update) st(s.update);
        loops++; scoped(s.body); loops--;
        scopes.pop(); return;
      }
      case "block": scoped(s.body); return;
      case "break": case "continue": if (!loops) fail(s.line, "breakOutside", s.k); return;
    }
  }
  function cond(e: Expr) { const t = ex(e); if (t !== "boolean") fail(e.line, "condition", t); }
  function scoped(body: Stmt[]) { scopes.push(new Map()); body.forEach(st); scopes.pop(); }

  program.forEach(st);
  return { program, devices };
}

/** Parses and checks a program; the error, if any, carries a line number. */
export function compile(src: string, drive: DriveKind): { ok: true; program: Stmt[] } | { ok: false; error: SimErr } {
  try { return { ok: true, program: check(parse(src), drive).program }; }
  catch (e) { if (e instanceof SimError) return { ok: false, error: e.err }; throw e; }
}
