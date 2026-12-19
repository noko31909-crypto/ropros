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
export function PythonEditor({ id, value, onChange, onRun, errorLine, describedBy }: {
  id: string; value: string; onChange: (v: string) => void; onRun: () => void; errorLine?: number; describedBy?: string;
}) {
  const pre = useRef<HTMLPreElement | null>(null);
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

  const sync = (el: HTMLTextAreaElement) => { if (pre.current) { pre.current.scrollTop = el.scrollTop; pre.current.scrollLeft = el.scrollLeft; } };
  const rows = Math.max(18, lines.length + 1);
  const text = "px-3 py-3 font-mono text-xs leading-6 whitespace-pre";

  return (
    <div className="mt-2 flex overflow-hidden rounded-[20px] border border-line bg-ink-950 focus-within:border-accent">
      <div aria-hidden className="select-none border-r border-line px-2 py-3 text-right font-mono text-xs leading-6 text-fg-subtle">
        {lines.map((_, i) => <div key={i} className={errorLine === i + 1 ? "text-accent" : undefined}>{i + 1}</div>)}
      </div>
      <div className="relative min-w-0 flex-1">
        <pre ref={pre} aria-hidden className={`pointer-events-none absolute inset-0 m-0 overflow-hidden text-fg ${text}`}>
          {lines.map((l, i) => <span key={i}>{highlight(l)}{i < lines.length - 1 ? "\n" : " "}</span>)}
        </pre>
        <textarea id={id} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={onKey} onScroll={(e) => sync(e.currentTarget)}
          spellCheck={false} autoCapitalize="off" autoCorrect="off" autoComplete="off" rows={rows} wrap="off"
          aria-describedby={describedBy} aria-invalid={errorLine ? true : undefined}
          className={`relative block w-full resize-y bg-transparent text-transparent caret-fg outline-none selection:bg-accent/30 ${text}`} />
      </div>
    </div>
  );
}
