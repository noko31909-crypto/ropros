"use client";

import { useId, useState, type ChangeEvent } from "react";
import { clsx } from "clsx";
import { useMessages } from "@/components/i18n/locale-provider";
import { labMessages } from "@/lib/i18n/messages/lab";
import type { LabWidget } from "@/content/lab/skills";

function Slider({ label, value, min, max, step, unit, onChange }: { label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (v: number) => void }) {
  const id = useId();
  return (
    <label htmlFor={id} className="block">
      <span className="flex justify-between text-sm text-fg-muted"><span>{label}</span><span className="font-mono text-fg">{value} {unit}</span></span>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full accent-[#a78bfa]" />
    </label>
  );
}

function Led({ level }: { level: number }) {
  const a = Math.max(0.08, Math.min(1, level));
  return (
    <span aria-hidden className="inline-block h-10 w-10 rounded-full border-2 border-[#a78bfa]/50"
      style={{ background: `rgba(167,139,250,${a})`, boxShadow: `0 0 ${Math.round(a * 40)}px rgba(167,139,250,${a})` }} />
  );
}

function Ohm() {
  const t = useMessages(labMessages);
  const [v, setV] = useState(5);
  const [r, setR] = useState(220);
  const ma = (v / r) * 1000;
  return (
    <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
      <div className="space-y-4">
        <Slider label={t.voltage} value={v} min={1} max={12} step={0.5} unit="V" onChange={setV} />
        <Slider label={t.resistance} value={r} min={100} max={10000} step={10} unit="Ω" onChange={setR} />
      </div>
      <div className="flex flex-col items-center gap-2 text-center">
        <Led level={ma / 20} />
        <span className="font-mono text-lg text-fg">{t.current}: {ma.toFixed(1)} mA</span>
        {ma > 20 && <span role="status" className="max-w-48 text-xs text-accent">{t.tooMuch}</span>}
      </div>
    </div>
  );
}

function Pwm() {
  const t = useMessages(labMessages);
  const [d, setD] = useState(64);
  const pct = Math.round((d / 255) * 100);
  const w = 240, h = 48, period = 60, on = (period * d) / 255;
  const path = [0, 1, 2, 3].map((i) => `M${i * period},${h} V8 H${i * period + on} V${h} H${(i + 1) * period}`).join(" ");
  return (
    <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-center">
      <div className="space-y-4">
        <Slider label={`${t.duty} (analogWrite)`} value={d} min={0} max={255} step={1} unit={`= ${pct}%`} onChange={setD} />
        <svg viewBox={`0 0 ${w} ${h + 4}`} className="h-14 w-full" aria-hidden>
          <path d={path} fill="none" stroke="#d993ff" strokeWidth="2" />
        </svg>
        <p className="font-mono text-sm text-fg-muted">{t.average}: {((5 * d) / 255).toFixed(2)} V</p>
      </div>
      <div className="flex justify-center"><Led level={d / 255} /></div>
    </div>
  );
}

function Divider() {
  const t = useMessages(labMessages);
  const [r1, setR1] = useState(10);
  const [r2, setR2] = useState(10);
  const vout = (5 * r2) / (r1 + r2);
  return (
    <div className="space-y-4">
      <Slider label={t.top} value={r1} min={1} max={100} step={1} unit="kΩ" onChange={setR1} />
      <Slider label={t.bottom} value={r2} min={1} max={100} step={1} unit="kΩ" onChange={setR2} />
      <p className="flex flex-wrap gap-x-6 font-mono text-sm text-fg">
        <span>{t.vout}: {vout.toFixed(2)} V</span>
        <span>{t.reading}: {Math.round((vout / 5) * 1023)}</span>
      </p>
    </div>
  );
}

type UnoPart = "usb" | "jack" | "power" | "analog" | "digital" | "pwm" | "serial" | "reset" | "led" | "chip";
const UNO_PARTS: UnoPart[] = ["usb", "jack", "power", "digital", "pwm", "serial", "analog", "led", "reset", "chip"];
const TOP_PINS = ["AREF", "GND", "13", "12", "~11", "~10", "~9", "8", "", "7", "~6", "~5", "4", "~3", "2", "TX1", "RX0"];
const BOTTOM_PINS = ["", "IOREF", "RESET", "3.3V", "5V", "GND", "GND", "Vin", "", "A0", "A1", "A2", "A3", "A4", "A5"];
const pinPart = (p: string): UnoPart | null =>
  p.startsWith("~") ? "pwm" : /^(TX1|RX0)$/.test(p) ? "serial" : /^\d+$/.test(p) ? "digital" : /^A\d$/.test(p) ? "analog" : /^(3\.3V|5V|GND|Vin)$/.test(p) ? "power" : null;

/** Arduino Uno map: tap a part (or pick it from the list) to read what it does. */
function Uno() {
  const t = useMessages(labMessages).uno;
  const [sel, setSel] = useState<UnoPart>("digital");
  const on = (p: UnoPart | null) => p !== null && (p === sel || (sel === "digital" && p === "pwm"));
  const glow = (p: UnoPart) => (p === sel ? "#a78bfa" : "transparent");
  const pick = (p: UnoPart) => () => setSel(p);
  return (
    <div className="space-y-4">
      <svg viewBox="0 0 700 520" className="mx-auto block w-full max-w-2xl select-none" aria-hidden>
        <rect x="40" y="20" width="640" height="480" rx="22" fill="#0e6a87" />
        <text x="360" y="250" fill="#ffffff" opacity=".9" fontSize="44" fontWeight="700" textAnchor="middle" fontFamily="monospace">UNO</text>
        <g onClick={pick("usb")} className="cursor-pointer"><rect x="0" y="62" width="130" height="104" rx="6" fill="#b9bfc7" stroke={glow("usb")} strokeWidth="8" /><rect x="14" y="84" width="60" height="60" rx="4" fill="#8d939b" /></g>
        <g onClick={pick("jack")} className="cursor-pointer"><rect x="6" y="364" width="118" height="96" rx="8" fill="#202024" stroke={glow("jack")} strokeWidth="8" /><circle cx="56" cy="412" r="20" fill="#3a3a40" /></g>
        <g onClick={pick("reset")} className="cursor-pointer"><rect x="150" y="42" width="44" height="44" rx="6" fill="#d9dde2" stroke={glow("reset")} strokeWidth="8" /><circle cx="172" cy="64" r="12" fill="#c0392b" /></g>
        <g onClick={pick("led")} className="cursor-pointer"><rect x="250" y="132" width="34" height="18" rx="3" fill={sel === "led" ? "#ffd23f" : "#e8c547"} stroke={glow("led")} strokeWidth="6" /><text x="296" y="147" fill="#fff" fontSize="16" fontFamily="monospace">L</text></g>
        <g onClick={pick("chip")} className="cursor-pointer"><rect x="372" y="310" width="270" height="62" rx="6" fill="#1b1b1f" stroke={glow("chip")} strokeWidth="8" />{Array.from({ length: 14 }, (_, i) => <g key={i}><rect x={384 + i * 18} y="300" width="8" height="10" fill="#c7ccd3" /><rect x={384 + i * 18} y="372" width="8" height="10" fill="#c7ccd3" /></g>)}</g>
        <rect x="226" y="30" width="430" height="30" rx="4" fill="#15151a" />
        {TOP_PINS.map((p, i) => p && (
          <g key={`t${i}`} onClick={() => { const k = pinPart(p); if (k) setSel(k); }} className={pinPart(p) ? "cursor-pointer" : undefined}>
            <rect x={232 + i * 25} y="36" width="17" height="17" rx="2" fill={on(pinPart(p)) ? "#a78bfa" : "#3b3b44"} />
            <text x={240 + i * 25} y="80" fill="#fff" fontSize="11" textAnchor="middle" fontFamily="monospace" transform={`rotate(-90 ${240 + i * 25} 80)`} dx="-14" dy="4">{p}</text>
          </g>
        ))}
        <rect x="236" y="458" width="390" height="30" rx="4" fill="#15151a" />
        {BOTTOM_PINS.map((p, i) => p && (
          <g key={`b${i}`} onClick={() => { const k = pinPart(p); if (k) setSel(k); }} className={pinPart(p) ? "cursor-pointer" : undefined}>
            <rect x={242 + i * 26} y="464" width="17" height="17" rx="2" fill={on(pinPart(p)) ? "#a78bfa" : "#3b3b44"} />
            <text x={250 + i * 26} y="446" fill="#fff" fontSize="11" textAnchor="middle" fontFamily="monospace" transform={`rotate(-90 ${250 + i * 26} 446)`} dx="14" dy="4">{p}</text>
          </g>
        ))}
      </svg>
      <div role="group" aria-label={t.hint} className="flex flex-wrap gap-2">
        {UNO_PARTS.map((p) => (
          <button key={p} type="button" aria-pressed={p === sel} onClick={pick(p)}
            className={clsx("min-h-9 rounded-full border px-3 text-sm transition-colors", p === sel ? "border-accent bg-accent/15 text-fg" : "border-line text-fg-muted hover:border-accent/50 hover:text-fg")}>
            {t.parts[p][0]}
          </button>
        ))}
      </div>
      <p role="status" className="rounded-2xl bg-ink-850 p-4 text-fg"><span className="font-semibold">{t.parts[sel][0]}.</span> <span className="text-fg-muted">{t.parts[sel][1]}</span></p>
    </div>
  );
}

const BB_COLS = 12;
const BB_TOP = ["a", "b", "c", "d", "e"];
const BB_BOTTOM = ["f", "g", "h", "i", "j"];
type Hole = { row: string; col: number };
const joined = (a: Hole, b: Hole): boolean => {
  if (a.row.startsWith("r") || b.row.startsWith("r")) return a.row === b.row;
  const half = (r: string) => (BB_TOP.includes(r) ? 0 : 1);
  return a.col === b.col && half(a.row) === half(b.row);
};

/** A small breadboard: tap a hole and every hole joined to it lights up. */
function Breadboard() {
  const t = useMessages(labMessages).bb;
  const [sel, setSel] = useState<Hole>({ row: "b", col: 7 });
  const name = (h: Hole) => (h.row === "rp1" || h.row === "rp2" ? `${t.plus} ${h.col}` : h.row === "rm1" || h.row === "rm2" ? `${t.minus} ${h.col}` : `${h.col}${h.row}`);
  const rail = sel.row.startsWith("r");
  const others = rail ? [] : BB_TOP.concat(BB_BOTTOM).filter((r) => joined(sel, { row: r, col: sel.col }) && r !== sel.row).map((r) => `${sel.col}${r}`);
  const row = (row: string, label: string, tone: string) => (
    <div key={row} className="flex items-center gap-1">
      <span className={clsx("w-5 shrink-0 text-center font-mono text-xs", tone)} aria-hidden>{label}</span>
      {Array.from({ length: BB_COLS }, (_, i) => {
        const h = { row, col: i + 1 };
        const isSel = h.row === sel.row && h.col === sel.col;
        const lit = joined(sel, h);
        return (
          <button key={i} type="button" aria-label={t.hole(name(h))} aria-pressed={isSel} onClick={() => setSel(h)}
            className={clsx("h-5 w-5 shrink-0 rounded-[5px] border transition-colors sm:h-6 sm:w-6",
              isSel ? "border-accent bg-accent" : lit ? "border-accent/70 bg-accent/40" : "border-line bg-ink-950 hover:border-accent/50")} />
        );
      })}
    </div>
  );
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <div className="inline-flex flex-col gap-1 rounded-2xl bg-[#ece8df] p-3">
          {row("rp1", "+", "font-bold text-[#d63a3a]")}
          {row("rm1", "−", "font-bold text-[#2f6fd6]")}
          <div className="h-2" />
          {BB_TOP.map((r) => row(r, r, "text-[#55524b]"))}
          <div className="my-1 h-2 rounded bg-[#d6d1c5]" />
          {BB_BOTTOM.map((r) => row(r, r, "text-[#55524b]"))}
          <div className="h-2" />
          {row("rp2", "+", "font-bold text-[#d63a3a]")}
          {row("rm2", "−", "font-bold text-[#2f6fd6]")}
        </div>
      </div>
      <p role="status" className="rounded-2xl bg-ink-850 p-4 text-fg">
        <span className="font-mono font-semibold">{name(sel)}</span>{" · "}
        <span className="text-fg-muted">{rail ? t.rail : `${t.strip} ${t.connected}: ${others.join(", ")}.`}</span>
      </p>
      <p className="text-xs text-fg-subtle">{t.hint}</p>
    </div>
  );
}

const BAND_HEX = ["#1b1b1b", "#7b4a2a", "#d1342f", "#ef7d22", "#f4d03f", "#2e9e4f", "#2f6fd6", "#8e44ad", "#8a8a8a", "#f5f5f5", "#d4af37"];

/** Resistor colour code: pick three bands, read the value. */
function Colors() {
  const t = useMessages(labMessages).rc;
  const [b, setB] = useState<[number, number, number]>([2, 2, 1]);
  const ohms = (b[0] * 10 + b[1]) * (b[2] === 10 ? 0.1 : 10 ** b[2]);
  const [v, u] = ohms >= 1e6 ? [ohms / 1e6, 2] : ohms >= 1e3 ? [ohms / 1e3, 1] : [ohms, 0];
  const value = `${String(Math.round(v * 100) / 100).replace(".", t.dec)} ${t.units[u]}`;
  const set = (i: number) => (e: ChangeEvent<HTMLSelectElement>) => setB((x) => { const n: [number, number, number] = [...x]; n[i] = Number(e.target.value); return n; });
  const labels = [t.band1, t.band2, t.mult];
  const choices = [[...Array(10).keys()], [...Array(10).keys()], [0, 1, 2, 3, 4, 5, 6, 10]];
  return (
    <div className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-center">
      <div className="space-y-3">
        {labels.map((label, i) => (
          <label key={label} className="flex items-center justify-between gap-3 text-sm text-fg-muted">
            <span className="inline-flex items-center gap-2"><span aria-hidden className="h-4 w-4 rounded-full border border-line" style={{ background: BAND_HEX[b[i]!] }} />{label}</span>
            <select value={b[i]} onChange={set(i)} className="min-h-9 rounded-lg border border-line bg-ink-950 px-2 text-fg">
              {choices[i]!.map((c) => <option key={c} value={c}>{t.colors[c]}{i === 2 ? ` ×${c === 10 ? 0.1 : 10 ** c}` : ` (${c})`}</option>)}
            </select>
          </label>
        ))}
        <p className="text-xs text-fg-subtle">{t.tolerance}</p>
      </div>
      <div className="flex flex-col items-center gap-3">
        <svg viewBox="0 0 260 60" className="h-16 w-64" aria-hidden>
          <line x1="0" y1="30" x2="260" y2="30" stroke="#b9bfc7" strokeWidth="4" />
          <rect x="50" y="10" width="160" height="40" rx="18" fill="#e6c79c" />
          {[0, 1, 2].map((i) => <rect key={i} x={78 + i * 26} y="10" width="12" height="40" fill={BAND_HEX[b[i]!]} />)}
          <rect x="176" y="10" width="12" height="40" fill={BAND_HEX[10]} />
        </svg>
        <p role="status" className="font-mono text-2xl text-fg"><span className="sr-only">{t.value}: </span>{value}</p>
      </div>
    </div>
  );
}

/** Small hands-on widgets inside lessons. */
export function LabWidgetView({ kind }: { kind: LabWidget }) {
  return (
    <div className="mt-4 rounded-2xl border border-line bg-ink-900 p-4 sm:p-5">
      {kind === "ohm" ? <Ohm /> : kind === "pwm" ? <Pwm /> : kind === "divider" ? <Divider /> : kind === "uno" ? <Uno /> : kind === "breadboard" ? <Breadboard /> : <Colors />}
    </div>
  );
}
