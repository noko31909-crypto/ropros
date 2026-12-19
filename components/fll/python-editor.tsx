"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";

const KW = new Set(["False", "None", "True", "and", "as", "async", "await", "break", "continue", "def", "elif", "else", "for", "from", "global", "if", "import", "in", "is", "lambda", "not", "or", "pass", "return", "while"]);
const LIB = new Set(["hub", "port", "motor", "motor_pair", "color_sensor", "color", "runloop", "motion_sensor", "light_matrix", "sound", "math"]);
const BUILTIN = new Set(["print", "range", "abs", "min", "max", "round", "int", "float", "str", "len", "bool"]);
const TOKEN = /(#.*$)|([fF]?"(?:[^"\\]|\\.)*"?|[fF]?'(?:[^'\\]|\\.)*'?)|(\b\d+(?:\.\d*)?(?:[eE][+-]?\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)/g;

/** Splits one line of Python into coloured spans (plain React text, no HTML injection). */
export function highlight(line: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0, i = 0;
  for (const m of line.matchAll(TOKEN)) {
    const at = m.index ?? 0;
    if (at > last) out.push(line.slice(last, at));
    const [text, comment, str, num, name] = m;
    let cls = "";
    if (comment) cls = "text-fg-subtle italic";
    else if (str) cls = "text-[#f6c177]";
    else if (num) cls = "text-[#9ccfd8]";
    else if (name && KW.has(name)) cls = "text-accent";
    else if (name && LIB.has(name)) cls = "text-[#c4a7e7]";
    else if (name && BUILTIN.has(name)) cls = "text-[#7fd4c1]";
    else if (name && line[at + name.length] === "(") cls = "text-[#ebbcba]";
    out.push(cls ? <span key={i++} className={cls}>{text}</span> : text);
    last = at + text.length;
  }
  if (last < line.length) out.push(line.slice(last));
  return out;
}

/** A plain textarea over a highlighted copy of the same text; the textarea keeps native editing, selection and IME. */
const KEYS = [":", "(", ")", "_", ".", "=", "\"", "#", ","];

export function PythonEditor({ id, value, onChange, onRun, errorLine, describedBy, keys }: {
  id: string; value: string; onChange: (v: string) => void; onRun: () => void; errorLine?: number; describedBy?: string;
  keys: { label: string; indent: string; outdent: string };
}) {
  const pre = useRef<HTMLPreElement | null>(null);
  const area = useRef<HTMLTextAreaElement | null>(null);
  const tabEscape = useRef(false);
  const lines = value.split("\n");

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); onRun(); return; }
    if (e.key === "Escape") { tabEscape.current = true; return; }
    const el = e.currentTarget, a = el.selectionStart, b = el.selectionEnd;
    if (e.key === "Tab" && !e.shiftKey && !tabEscape.current) {
      e.preventDefault();
      onChange(value.slice(0, a) + "    " + value.slice(b));
      requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = a + 4; });
      return;
    }
    if (e.key === "Enter" && !e.shiftKey && a === b) {
      const start = value.lastIndexOf("\n", a - 1) + 1;
      const cur = value.slice(start, a);
      let indent = /^ */.exec(cur)![0];
      if (/:\s*(#.*)?$/.test(cur)) indent += "    ";
      e.preventDefault();
      onChange(value.slice(0, a) + "\n" + indent + value.slice(b));
      requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = a + 1 + indent.length; });
      return;
    }
    tabEscape.current = false;
  };

  // Touch keyboards have no Tab: the key row edits at the caret and keeps the keyboard open.
  const edit = (next: string, caret: number) => {
    const el = area.current;
    onChange(next);
    requestAnimationFrame(() => { if (el) { el.focus(); el.selectionStart = el.selectionEnd = caret; } });
  };
  const insert = (str: string) => {
    const el = area.current;
    if (!el) return;
    const a = el.selectionStart, b = el.selectionEnd;
    edit(value.slice(0, a) + str + value.slice(b), a + str.length);
  };
  const outdent = () => {
    const el = area.current;
    if (!el) return;
    const a = el.selectionStart, start = value.lastIndexOf("\n", a - 1) + 1;
    const n = Math.min(4, /^ */.exec(value.slice(start))![0].length);
    if (n > 0) edit(value.slice(0, start) + value.slice(start + n), Math.max(start, a - n));
  };
  const keyBtn = "flex h-11 min-w-11 shrink-0 touch-manipulation items-center justify-center rounded-xl border border-line bg-ink-900 px-3 font-mono text-base text-fg active:bg-ink-800";

  const sync = (el: HTMLTextAreaElement) => { if (pre.current) { pre.current.scrollTop = el.scrollTop; pre.current.scrollLeft = el.scrollLeft; } };
  const rows = Math.max(12, lines.length + 1);
  // 16px under sm: phones force fields to 16px (no zoom on focus), so the highlighted copy must match or the caret drifts.
  const size = "text-base leading-6 sm:text-xs";
  const text = `px-3 py-3 font-mono whitespace-pre ${size}`;

  return (
    <>
    <div role="toolbar" aria-label={keys.label} aria-controls={id}
      className="sticky top-[4.5rem] z-10 mt-2 hidden gap-1.5 overflow-x-auto rounded-2xl border border-line bg-ink-950/95 p-1.5 backdrop-blur pointer-coarse:flex">
      <button type="button" className={keyBtn} aria-label={keys.indent} onPointerDown={(e) => e.preventDefault()} onClick={() => insert("    ")}>⇥</button>
      <button type="button" className={keyBtn} aria-label={keys.outdent} onPointerDown={(e) => e.preventDefault()} onClick={outdent}>⇤</button>
      {KEYS.map((k) => <button key={k} type="button" className={keyBtn} onPointerDown={(e) => e.preventDefault()} onClick={() => insert(k)}>{k}</button>)}
    </div>
    <div className="mt-2 flex overflow-hidden rounded-[20px] border border-line bg-ink-950 focus-within:border-accent">
      <div aria-hidden className={`select-none border-r border-line px-2 py-3 text-right font-mono text-fg-subtle ${size}`}>
        {lines.map((_, i) => <div key={i} className={errorLine === i + 1 ? "text-accent" : undefined}>{i + 1}</div>)}
      </div>
      <div className="relative min-w-0 flex-1">
        <pre ref={pre} aria-hidden className={`pointer-events-none absolute inset-0 m-0 overflow-hidden text-fg ${text}`}>
          {lines.map((l, i) => <span key={i}>{highlight(l)}{i < lines.length - 1 ? "\n" : " "}</span>)}
        </pre>
        <textarea ref={area} id={id} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKey} onScroll={(e) => sync(e.currentTarget)}
          spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" rows={rows} wrap="off"
          aria-describedby={describedBy} aria-invalid={errorLine ? true : undefined}
          className={`relative block w-full resize-y bg-transparent text-transparent caret-fg outline-none selection:bg-accent/30 ${text}`} />
      </div>
    </div>
    </>
  );
}
