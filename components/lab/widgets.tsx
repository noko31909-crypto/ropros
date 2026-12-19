"use client";

import { useId, useState } from "react";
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

/** Small hands-on widgets inside lessons: Ohm's law, PWM duty cycle, voltage divider. */
export function LabWidgetView({ kind }: { kind: LabWidget }) {
  return (
    <div className="mt-4 rounded-2xl border border-line bg-ink-900 p-4 sm:p-5">
      {kind === "ohm" ? <Ohm /> : kind === "pwm" ? <Pwm /> : <Divider />}
    </div>
  );
}
