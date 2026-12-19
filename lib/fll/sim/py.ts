/**
 * Tokenizer and parser for a safe subset of Python (enough for SPIKE App 3 programs).
 * Builds an AST that `run.ts` interprets step by step. Nothing here evaluates text as code.
 */

export type PyErrCode =
  | "unexpected" | "expected" | "unterminated" | "indent" | "dedent" | "expectedIndent" | "badTarget" | "unsupported"
  | "unknownName" | "unknownModule" | "unknownAttr" | "notCallable" | "argCount" | "argType" | "kwarg"
  | "noMotor" | "noSensor" | "notPaired" | "pairPorts" | "divZero" | "stepLimit" | "recursion" | "awaitOutside"
  | "notAwaitable" | "missingAwait" | "returnOutside" | "loopOutside" | "operands" | "index" | "unpack" | "notIterable";
export type PyErr = { line: number; code: PyErrCode; args: (string | number)[]; file?: number };
/** Lines of file k are numbered k * LINE_STRIDE + n, so one AST can span a project; `splitLine` turns them back. */
export const LINE_STRIDE = 100_000;
export const splitErr = (e: PyErr): PyErr => (e.line >= LINE_STRIDE ? { ...e, file: Math.floor(e.line / LINE_STRIDE), line: e.line % LINE_STRIDE } : e);
export class PyError extends Error {
  readonly err: PyErr;
  constructor(err: PyErr) { super(err.code); this.err = err; }
}
export const pyFail = (line: number, code: PyErrCode, ...args: (string | number)[]): never => { throw new PyError({ line, code, args }); };

type TokKind = "name" | "num" | "str" | "fstr" | "op" | "nl" | "indent" | "dedent" | "eof";
export type Tok = { k: TokKind; v: string; line: number };

const OPS = ["**=", "//=", "...", "**", "//", "==", "!=", "<=", ">=", "+=", "-=", "*=", "/=", "%=", "->", "(", ")", "[", "]", "{", "}", ",", ":", ".", "=", "<", ">", "+", "-", "*", "/", "%", ";", "@"];
export const KEYWORDS = new Set(["False", "None", "True", "and", "as", "async", "await", "break", "class", "continue", "def", "del", "elif", "else", "except", "finally", "for", "from", "global", "if", "import", "in", "is", "lambda", "nonlocal", "not", "or", "pass", "raise", "return", "try", "while", "with", "yield"]);

export function tokenize(src: string, base = 0): Tok[] {
  const out: Tok[] = [];
  const indents = [0];
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  let depth = 0;
  const opened: number[] = [];
  for (let li = 0; li < lines.length; li++) {
    const raw = lines[li]!.replace(/\t/g, "    ");
    const line = base + li + 1;
    let i = 0;
    if (depth === 0) {
      while (i < raw.length && raw[i] === " ") i++;
      if (i >= raw.length || raw[i] === "#") continue;
      const col = i;
      const top = indents[indents.length - 1]!;
      if (col > top) { indents.push(col); out.push({ k: "indent", v: "", line }); }
      else if (col < top) {
        while (indents.length > 1 && col < indents[indents.length - 1]!) { indents.pop(); out.push({ k: "dedent", v: "", line }); }
        if (col !== indents[indents.length - 1]) pyFail(line, "dedent");
      }
    }
    while (i < raw.length) {
      const c = raw[i]!;
      if (c === " ") { i++; continue; }
      if (c === "#") break;
      if (c === "\\" && i === raw.length - 1) { i++; continue; }
      if (/[A-Za-z_]/.test(c)) {
        let j = i + 1;
        while (j < raw.length && /[A-Za-z0-9_]/.test(raw[j]!)) j++;
        const word = raw.slice(i, j);
        if ((word === "f" || word === "F") && (raw[j] === '"' || raw[j] === "'")) {
          const end = readString(raw, j, line);
          out.push({ k: "fstr", v: raw.slice(j + 1, end - 1), line });
          i = end; continue;
        }
        out.push({ k: "name", v: word, line }); i = j; continue;
      }
      if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(raw[i + 1] ?? ""))) {
        const m = /^(?:0[xX][0-9a-fA-F_]+|(?:[0-9][0-9_]*)?\.?[0-9_]*(?:[eE][+-]?[0-9]+)?)/.exec(raw.slice(i))!;
        out.push({ k: "num", v: m[0].replace(/_/g, ""), line }); i += m[0].length; continue;
      }
      if (c === '"' || c === "'") {
        const end = readString(raw, i, line);
        out.push({ k: "str", v: unescape(raw.slice(i + 1, end - 1)), line }); i = end; continue;
      }
      const op = OPS.find((o) => raw.startsWith(o, i));
      if (!op) pyFail(line, "unexpected", c);
      if (op === "(" || op === "[" || op === "{") { depth++; opened.push(line); }
      if (op === ")" || op === "]" || op === "}") { depth = Math.max(0, depth - 1); opened.pop(); }
      out.push({ k: "op", v: op!, line }); i += op!.length;
    }
    const joined = raw.trimEnd().endsWith("\\");
    if (depth === 0 && !joined && out.length && out[out.length - 1]!.k !== "nl" && out[out.length - 1]!.k !== "indent" && out[out.length - 1]!.k !== "dedent") out.push({ k: "nl", v: "", line });
  }
  if (depth > 0) pyFail(opened[opened.length - 1] ?? lines.length, "unterminated", "(");
  const last = lines.length;
  if (out.length && out[out.length - 1]!.k !== "nl") out.push({ k: "nl", v: "", line: last });
  while (indents.length > 1) { indents.pop(); out.push({ k: "dedent", v: "", line: last }); }
  out.push({ k: "eof", v: "", line: last });
  return out;
}

function readString(raw: string, i: number, line: number): number {
  const q = raw[i]!;
  if (raw.startsWith(q.repeat(3), i)) pyFail(line, "unsupported", '"""');
  let j = i + 1;
  while (j < raw.length && raw[j] !== q) j += raw[j] === "\\" ? 2 : 1;
  if (j >= raw.length) pyFail(line, "unterminated", "string");
  return j + 1;
}
const unescape = (s: string) => s.replace(/\\(.)/g, (_, ch: string) => ({ n: "\n", t: "\t", "\\": "\\", "'": "'", '"': '"' } as Record<string, string>)[ch] ?? `\\${ch}`);

/* ---------- AST ---------- */

export type Expr = { line: number } & (
  | { t: "num"; v: number; float: boolean }
  | { t: "str"; v: string }
  | { t: "fstr"; parts: (string | Expr)[] }
  | { t: "const"; v: boolean | null }
  | { t: "name"; name: string }
  | { t: "attr"; obj: Expr; name: string }
  | { t: "index"; obj: Expr; idx: Expr }
  | { t: "call"; fn: Expr; args: Expr[]; kw: [string, Expr][] }
  | { t: "unary"; op: "-" | "+" | "not"; e: Expr }
  | { t: "bin"; op: string; a: Expr; b: Expr }
  | { t: "cmp"; ops: string[]; items: Expr[] }
  | { t: "bool"; op: "and" | "or"; a: Expr; b: Expr }
  | { t: "await"; e: Expr }
  | { t: "tuple"; items: Expr[] }
  | { t: "list"; items: Expr[] }
  | { t: "lambda"; params: Param[]; body: Expr }
  | { t: "cond"; c: Expr; a: Expr; b: Expr }
);
export type Param = { name: string; def?: Expr };
export type Target = { t: "name"; name: string } | { t: "tuple"; names: string[] };
export type Stmt = { line: number } & (
  | { s: "expr"; e: Expr }
  | { s: "assign"; target: Target; e: Expr }
  | { s: "aug"; name: string; op: string; e: Expr }
  | { s: "if"; branches: [Expr, Stmt[]][]; orelse: Stmt[] }
  | { s: "while"; c: Expr; body: Stmt[] }
  | { s: "for"; target: Target; iter: Expr; body: Stmt[] }
  | { s: "def"; name: string; params: Param[]; body: Stmt[]; async: boolean }
  | { s: "return"; e?: Expr }
  | { s: "break" } | { s: "continue" } | { s: "pass" }
  | { s: "import"; module: string; names: [string, string][] | null; alias: string }
  | { s: "global"; names: string[] }
);

class Parser {
  private i = 0;
  private fnDepth = 0;
  private asyncDepth: boolean[] = [];
  private loopDepth = 0;
  private toks: Tok[];
  constructor(toks: Tok[]) { this.toks = toks; }

  private get p(): Tok { return this.toks[this.i]!; }
  private kind(): TokKind { return this.toks[this.i]!.k; }
  private next(): Tok { return this.toks[this.i++]!; }
  private is(v: string, k: TokKind = "op"): boolean { const t = this.p; return t.k === k && t.v === v; }
  private isKw(v: string): boolean { return this.is(v, "name"); }
  private eat(v: string, k: TokKind = "op"): boolean { if (this.is(v, k)) { this.i++; return true; } return false; }
  private expect(v: string, k: TokKind = "op"): Tok {
    if (!this.is(v, k)) pyFail(this.p.line, "expected", v, show(this.p));
    return this.next();
  }
  private name(): string {
    const t = this.p;
    if (t.k !== "name" || KEYWORDS.has(t.v)) pyFail(t.line, "expected", "name", show(t));
    this.i++;
    return t.v;
  }

  program(): Stmt[] {
    const out: Stmt[] = [];
    while (this.kind() !== "eof") {
      if (this.kind() === "indent") pyFail(this.p.line, "indent");
      if (this.kind() === "nl") { this.i++; continue; }
      out.push(...this.statement());
    }
    return out;
  }

  private block(): Stmt[] {
    this.expect(":");
    if (this.kind() !== "nl") { const s = this.simpleLine(); return s; }
    this.next();
    if (this.kind() !== "indent") pyFail(this.p.line, "expectedIndent");
    this.next();
    const out: Stmt[] = [];
    while (this.kind() !== "dedent" && this.kind() !== "eof") {
      if (this.kind() === "nl") { this.i++; continue; }
      if (this.kind() === "indent") pyFail(this.p.line, "indent");
      out.push(...this.statement());
    }
    this.eat("", "dedent");
    return out;
  }

  private statement(): Stmt[] {
    const t = this.p, line = t.line;
    if (t.k === "name") {
      switch (t.v) {
        case "if": {
          this.next();
          const branches: [Expr, Stmt[]][] = [[this.expr(), this.block()]];
          let orelse: Stmt[] = [];
          while (this.isKw("elif")) { this.next(); branches.push([this.expr(), this.block()]); }
          if (this.isKw("else")) { this.next(); orelse = this.block(); }
          return [{ line, s: "if", branches, orelse }];
        }
        case "while": {
          this.next();
          const c = this.expr();
          this.loopDepth++; const body = this.block(); this.loopDepth--;
          if (this.isKw("else")) pyFail(this.p.line, "unsupported", "while … else");
          return [{ line, s: "while", c, body }];
        }
        case "for": {
          this.next();
          const target = this.target();
          this.expect("in", "name");
          const iter = this.expr();
          this.loopDepth++; const body = this.block(); this.loopDepth--;
          return [{ line, s: "for", target, iter, body }];
        }
        case "async": {
          this.next();
          if (!this.isKw("def")) pyFail(this.p.line, "unsupported", `async ${this.p.v}`);
          return [this.def(true)];
        }
        case "def": return [this.def(false)];
        case "class": case "try": case "with": case "raise": case "del": case "yield": case "nonlocal": case "except": case "finally":
          pyFail(line, "unsupported", t.v);
      }
    }
    return this.simpleLine();
  }

  private def(isAsync: boolean): Stmt {
    const line = this.expect("def", "name").line;
    const name = this.name();
    this.expect("(");
    const params = this.params(")");
    this.expect(")");
    if (this.eat("->")) this.expr();
    const outerLoop = this.loopDepth;
    this.fnDepth++; this.asyncDepth.push(isAsync); this.loopDepth = 0;
    const body = this.block();
    this.fnDepth--; this.asyncDepth.pop(); this.loopDepth = outerLoop;
    return { line, s: "def", name, params, body, async: isAsync };
  }

  private params(end: string): Param[] {
    const out: Param[] = [];
    while (!this.is(end)) {
      if (this.is("*") || this.is("**")) pyFail(this.p.line, "unsupported", this.p.v);
      const name = this.name();
      if (end === ")" && this.eat(":")) this.or();
      const def = this.eat("=") ? this.expr() : undefined;
      if (!def && out.some((p) => p.def)) pyFail(this.p.line, "unexpected", name);
      out.push({ name, def });
      if (!this.eat(",")) break;
    }
    return out;
  }

  private simpleLine(): Stmt[] {
    const out = this.simple();
    while (this.eat(";")) { if (this.kind() === "nl") break; out.push(...this.simple()); }
    if (this.kind() !== "nl" && this.kind() !== "eof") pyFail(this.p.line, "unexpected", show(this.p));
    this.eat("", "nl");
    return out;
  }

  private target(): Target {
    const first = this.name();
    if (!this.is(",")) return { t: "name", name: first };
    const names = [first];
    while (this.eat(",")) { if (this.isKw("in") || this.is("=")) break; names.push(this.name()); }
    return { t: "tuple", names };
  }

  private simple(): Stmt[] {
    const t = this.p, line = t.line;
    if (t.k === "name" && t.v === "import") {
      this.next();
      const out: Stmt[] = [];
      do {
        const module = this.dotted();
        const alias = this.isKw("as") ? (this.next(), this.name()) : module;
        if (module.includes(".") && alias === module) pyFail(line, "unsupported", `import ${module}`);
        out.push({ line, s: "import", module, names: null, alias });
      } while (this.eat(","));
      return out;
    }
    return [this.simple1()];
  }

  private simple1(): Stmt {
    const t = this.p, line = t.line;
    if (t.k === "name") {
      switch (t.v) {
        case "pass": this.next(); return { line, s: "pass" };
        case "break": case "continue":
          this.next();
          if (this.loopDepth === 0) pyFail(line, "loopOutside", t.v);
          return { line, s: t.v };
        case "return": {
          this.next();
          if (this.fnDepth === 0) pyFail(line, "returnOutside");
          const e = this.kind() === "nl" || this.is(";") ? undefined : this.exprList();
          return { line, s: "return", e };
        }
        case "global": {
          this.next();
          const names = [this.name()];
          while (this.eat(",")) names.push(this.name());
          return { line, s: "global", names };
        }
        case "from": {
          this.next();
          const module = this.dotted();
          this.expect("import", "name");
          const paren = this.eat("(");
          const names: [string, string][] = [];
          if (this.is("*")) pyFail(this.p.line, "unsupported", "import *");
          do {
            if (paren && this.is(")")) break;
            const n = this.name();
            names.push([n, this.isKw("as") ? (this.next(), this.name()) : n]);
          } while (this.eat(","));
          if (paren) this.expect(")");
          return { line, s: "import", module, names, alias: module };
        }
      }
    }
    const e = this.exprList();
    if (this.is("=")) {
      this.next();
      const target = toTarget(e, line);
      const rhs = this.exprList();
      if (this.is("=")) pyFail(this.p.line, "unsupported", "a = b = c");
      return { line, s: "assign", target, e: rhs };
    }
    const aug = ["+=", "-=", "*=", "/=", "//=", "%=", "**="].find((o) => this.is(o));
    if (aug) {
      if (e.t !== "name") pyFail(line, "badTarget");
      this.next();
      return { line, s: "aug", name: (e as { name: string }).name, op: aug.slice(0, -1), e: this.expr() };
    }
    return { line, s: "expr", e };
  }

  private dotted(): string {
    let n = this.name();
    while (this.eat(".")) n += `.${this.name()}`;
    return n;
  }

  /* expressions */

  private exprList(): Expr {
    const line = this.p.line;
    const first = this.expr();
    if (!this.is(",")) return first;
    const items = [first];
    while (this.eat(",")) { if (this.kind() === "nl" || this.is("=") || this.is(")")) break; items.push(this.expr()); }
    return { line, t: "tuple", items };
  }

  expr(): Expr {
    const line = this.p.line;
    if (this.isKw("lambda")) {
      this.next();
      const params = this.params(":");
      this.expect(":");
      return { line, t: "lambda", params, body: this.expr() };
    }
    const a = this.or();
    if (this.isKw("if")) {
      this.next();
      const c = this.or();
      this.expect("else", "name");
      return { line, t: "cond", c, a, b: this.expr() };
    }
    return a;
  }
  private or(): Expr {
    let a = this.and();
    while (this.isKw("or")) { const line = this.next().line; a = { line, t: "bool", op: "or", a, b: this.and() }; }
    return a;
  }
  private and(): Expr {
    let a = this.not();
    while (this.isKw("and")) { const line = this.next().line; a = { line, t: "bool", op: "and", a, b: this.not() }; }
    return a;
  }
  private not(): Expr {
    if (this.isKw("not")) { const line = this.next().line; return { line, t: "unary", op: "not", e: this.not() }; }
    return this.cmp();
  }
  private cmp(): Expr {
    const line = this.p.line;
    const first = this.sum();
    const ops: string[] = [], items = [first];
    for (;;) {
      let op: string | null = null;
      if (["==", "!=", "<", ">", "<=", ">="].some((o) => this.is(o))) op = this.next().v;
      else if (this.isKw("in")) { this.next(); op = "in"; }
      else if (this.isKw("not") && this.toks[this.i + 1]?.v === "in") { this.i += 2; op = "not in"; }
      else if (this.isKw("is")) { this.next(); op = this.isKw("not") ? (this.next(), "is not") : "is"; }
      if (!op) break;
      ops.push(op); items.push(this.sum());
    }
    return ops.length ? { line, t: "cmp", ops, items } : first;
  }
  private sum(): Expr {
    let a = this.term();
    while (this.is("+") || this.is("-")) { const t = this.next(); a = { line: t.line, t: "bin", op: t.v, a, b: this.term() }; }
    return a;
  }
  private term(): Expr {
    let a = this.factor();
    while (["*", "/", "//", "%"].some((o) => this.is(o))) { const t = this.next(); a = { line: t.line, t: "bin", op: t.v, a, b: this.factor() }; }
    return a;
  }
  private factor(): Expr {
    if (this.is("-") || this.is("+")) { const t = this.next(); return { line: t.line, t: "unary", op: t.v as "-" | "+", e: this.factor() }; }
    return this.power();
  }
  private power(): Expr {
    let a: Expr;
    if (this.isKw("await")) {
      const line = this.next().line;
      if (!this.asyncDepth[this.asyncDepth.length - 1]) pyFail(line, "awaitOutside");
      a = { line, t: "await", e: this.postfix() };
    } else a = this.postfix();
    if (this.is("**")) { const t = this.next(); return { line: t.line, t: "bin", op: "**", a, b: this.factor() }; }
    return a;
  }
  private postfix(): Expr {
    let e = this.atom();
    for (;;) {
      if (this.is(".")) { this.next(); const line = this.p.line; e = { line, t: "attr", obj: e, name: this.name() }; }
      else if (this.is("(")) {
        const line = this.next().line;
        const args: Expr[] = [], kw: [string, Expr][] = [];
        while (!this.is(")")) {
          if (this.kind() === "name" && this.toks[this.i + 1]?.v === "=" && this.toks[this.i + 1]?.k === "op") {
            const k = this.name(); this.next(); kw.push([k, this.expr()]);
          } else {
            if (kw.length) pyFail(this.p.line, "unexpected", show(this.p));
            if (this.is("*")) pyFail(this.p.line, "unsupported", "*args");
            args.push(this.expr());
          }
          if (!this.eat(",")) break;
        }
        this.expect(")");
        e = { line, t: "call", fn: e, args, kw };
      } else if (this.is("[")) {
        const line = this.next().line;
        if (this.is(":")) pyFail(line, "unsupported", "[:]");
        const idx = this.expr();
        if (this.is(":")) pyFail(line, "unsupported", "[:]");
        this.expect("]");
        e = { line, t: "index", obj: e, idx };
      } else return e;
    }
  }
  private atom(): Expr {
    const t = this.next(), line = t.line;
    switch (t.k) {
      case "num": {
        const float = /[.eE]/.test(t.v) && !/^0[xX]/.test(t.v);
        return { line, t: "num", v: Number(t.v), float };
      }
      case "str": {
        let v = t.v;
        while (this.kind() === "str") v += this.next().v;
        return { line, t: "str", v };
      }
      case "fstr": return { line, t: "fstr", parts: fparts(t.v, line) };
      case "name":
        if (t.v === "True" || t.v === "False") return { line, t: "const", v: t.v === "True" };
        if (t.v === "None") return { line, t: "const", v: null };
        if (KEYWORDS.has(t.v)) pyFail(line, "unexpected", t.v);
        return { line, t: "name", name: t.v };
      case "op":
        if (t.v === "(") {
          if (this.eat(")")) return { line, t: "tuple", items: [] };
          const e = this.expr();
          if (this.is(",")) {
            const items = [e];
            while (this.eat(",")) { if (this.is(")")) break; items.push(this.expr()); }
            this.expect(")");
            return { line, t: "tuple", items };
          }
          this.expect(")");
          return e;
        }
        if (t.v === "[") {
          const items: Expr[] = [];
          while (!this.is("]")) { items.push(this.expr()); if (!this.eat(",")) break; }
          this.expect("]");
          return { line, t: "list", items };
        }
        if (t.v === "{") pyFail(line, "unsupported", "{ }");
    }
    return pyFail(line, "unexpected", show(t));
  }
}

const show = (t: Tok) => (t.k === "nl" ? "end of line" : t.k === "eof" ? "end of program" : t.k === "indent" || t.k === "dedent" ? "indentation" : t.v);

function toTarget(e: Expr, line: number): Target {
  if (e.t === "name") return { t: "name", name: e.name };
  if (e.t === "tuple" && e.items.every((i) => i.t === "name")) return { t: "tuple", names: e.items.map((i) => (i as { name: string }).name) };
  return pyFail(line, "badTarget");
}

function fparts(src: string, line: number): (string | Expr)[] {
  const out: (string | Expr)[] = [];
  let i = 0, lit = "";
  while (i < src.length) {
    const c = src[i]!;
    if (c === "{" && src[i + 1] === "{") { lit += "{"; i += 2; continue; }
    if (c === "}" && src[i + 1] === "}") { lit += "}"; i += 2; continue; }
    if (c === "{") {
      const end = src.indexOf("}", i);
      if (end < 0) pyFail(line, "unterminated", "{");
      let inner = src.slice(i + 1, end);
      if (inner.includes(":") || inner.includes("!")) inner = inner.split(/[:!]/)[0]!;
      if (lit) { out.push(unescape(lit)); lit = ""; }
      const toks = tokenize(inner).map((t) => ({ ...t, line }));
      const p = new Parser(toks);
      out.push(p.expr());
      i = end + 1; continue;
    }
    lit += c; i++;
  }
  if (lit) out.push(unescape(lit));
  return out;
}

/** Parses a program. Throws PyError with a line number. */
export function parse(src: string, base = 0): Stmt[] {
  return new Parser(tokenize(src, base)).program();
}
