"use client";

import { useId, useState, type ReactNode } from "react";
import { useMessages } from "@/components/i18n/locale-provider";
import { useLocale } from "@/components/i18n/locale-provider";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { ftcMessages } from "@/lib/i18n/messages/ftc";
import { armTorque, batteryRuntime, driveSpeed, encoderDistance, gearTrain, type CalcResult } from "@/lib/ftc/calc";
import { ftcExtraMessages } from "@/lib/i18n/messages/ftc-extra";

import type { FtcTool } from "@/lib/ftc/tools";
export type { FtcTool } from "@/lib/ftc/tools";

function Num({ label, value, onChange, step = "any" }: { label: string; value: string; onChange: (v: string) => void; step?: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-sm text-fg-muted">{label}</label>
      <input id={id} type="number" inputMode="decimal" step={step} value={value} onChange={(e) => onChange(e.target.value)}
        className="mt-1 h-11 w-full rounded-xl border border-line bg-ink-900 px-3 font-mono text-fg focus:border-accent focus:outline-none" />
    </div>
  );
}

function Shell({ title, formula, notes, result, children }: { title: string; formula: string; notes: string; result: ReactNode; children: ReactNode }) {
  const t = useMessages(ftcMessages).calc;
  return (
    <section className="rounded-[28px] border border-line bg-ink-850 p-5 sm:p-6" aria-label={title}>
      <h3 className="text-lg font-semibold text-fg">{title}</h3>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">{children}</div>
      <div className="mt-5 rounded-2xl border border-line bg-ink-900 p-4" aria-live="polite">{result}</div>
      <p className="mt-4 text-sm text-fg-muted"><b className="text-fg">{t.formula}:</b> <code className="font-mono text-xs text-fg">{formula}</code></p>
      <p className="mt-2 text-sm text-fg-muted"><b className="text-fg">{t.assumptions}:</b> {notes}</p>
    </section>
  );
}

function useFmt() {
  const { locale } = useLocale();
  return (n: number, digits = 2) => n.toLocaleString(LOCALE_TAG[locale], { maximumFractionDigits: digits });
}

function Out<T>({ r, children }: { r: CalcResult<T>; children: (v: T) => ReactNode }) {
  const t = useMessages(ftcMessages).calc;
  return r.ok ? <dl className="grid gap-2 sm:grid-cols-3">{children(r.value)}</dl> : <p role="alert" className="text-sm text-accent">{t.error[r.error]}</p>;
}

function Row({ k, v }: { k: string; v: string }) {
  return <div><dt className="text-xs text-fg-muted">{k}</dt><dd className="font-mono text-lg text-fg">{v}</dd></div>;
}

function GearRatio() {
  const t = useMessages(ftcMessages).calc.gear;
  const fmt = useFmt();
  const [rpm, setRpm] = useState("6000");
  const [torque, setTorque] = useState("0.1");
  const [eff, setEff] = useState("0.9");
  const [stages, setStages] = useState([{ driving: "20", driven: "60" }]);
  const r = gearTrain({ rpm: Number(rpm), torqueNm: Number(torque), efficiency: Number(eff),
    stages: stages.map((s) => ({ driving: Number(s.driving), driven: Number(s.driven) })) });
  return (
    <Shell title={t.title} formula={t.formulaText} notes={t.notes}
      result={<Out r={r}>{(v) => <><Row k={t.ratio} v={`${fmt(v.ratio, 3)} : 1`} /><Row k={t.outRpm} v={`${fmt(v.rpm, 0)} RPM`} /><Row k={t.outTorque} v={`${fmt(v.torqueNm, 3)} N·m`} /></>}</Out>}>
      <Num label={t.rpm} value={rpm} onChange={setRpm} />
      <Num label={t.torque} value={torque} onChange={setTorque} />
      {stages.map((s, i) => (
        <fieldset key={i} className="rounded-2xl border border-line p-3 sm:col-span-2">
          <legend className="px-1 text-sm font-semibold text-fg">{t.stage(i + 1)}</legend>
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <Num label={t.driving} value={s.driving} step="1" onChange={(v) => setStages((st) => st.map((x, j) => j === i ? { ...x, driving: v } : x))} />
            <Num label={t.driven} value={s.driven} step="1" onChange={(v) => setStages((st) => st.map((x, j) => j === i ? { ...x, driven: v } : x))} />
            {stages.length > 1 && (
              <button type="button" onClick={() => setStages((st) => st.filter((_, j) => j !== i))}
                className="h-11 rounded-xl border border-line px-3 text-sm text-fg-muted hover:text-fg">{t.removeStage}</button>
            )}
          </div>
        </fieldset>
      ))}
      <Num label={t.efficiency} value={eff} onChange={setEff} />
      {stages.length < 4 && (
        <button type="button" onClick={() => setStages((st) => [...st, { driving: "20", driven: "40" }])}
          className="h-11 self-end rounded-xl border border-line px-3 text-sm font-semibold text-accent hover:border-accent/50">{t.addStage}</button>
      )}
    </Shell>
  );
}

function DriveSpeed() {
  const t = useMessages(ftcMessages).calc.drive;
  const fmt = useFmt();
  const [rpm, setRpm] = useState("312");
  const [dia, setDia] = useState("104");
  const [derate, setDerate] = useState("0.8");
  const [dist, setDist] = useState("3.6");
  const r = driveSpeed({ wheelRpm: Number(rpm), wheelDiameterMm: Number(dia), derate: Number(derate), distanceM: Number(dist) });
  return (
    <Shell title={t.title} formula={t.formulaText} notes={t.notes}
      result={<Out r={r}>{(v) => <><Row k={t.ideal} v={`${fmt(v.idealMs)} m/s`} /><Row k={t.real} v={`${fmt(v.realMs)} m/s`} /><Row k={t.time} v={`${fmt(v.seconds, 1)} s`} /></>}</Out>}>
      <Num label={t.rpm} value={rpm} onChange={setRpm} />
      <Num label={t.diameter} value={dia} onChange={setDia} />
      <Num label={t.derate} value={derate} onChange={setDerate} />
      <Num label={t.distance} value={dist} onChange={setDist} />
    </Shell>
  );
}

function EncoderDistance() {
  const t = useMessages(ftcMessages).calc.encoder;
  const fmt = useFmt();
  const [tpr, setTpr] = useState("537.7");
  const [dia, setDia] = useState("104");
  const [mode, setMode] = useState<"d" | "t">("d");
  const [ticks, setTicks] = useState("1000");
  const [mm, setMm] = useState("600");
  const r = encoderDistance(mode === "d"
    ? { ticksPerRev: Number(tpr), wheelDiameterMm: Number(dia), ticks: Number(ticks) }
    : { ticksPerRev: Number(tpr), wheelDiameterMm: Number(dia), distanceMm: Number(mm) });
  return (
    <Shell title={t.title} formula={t.formulaText} notes={t.notes}
      result={<Out r={r}>{(v) => <><Row k={t.circumference} v={`${fmt(v.circumferenceMm, 1)} mm`} /><Row k={t.perTick} v={`${fmt(v.mmPerTick, 3)} mm`} />
        <Row k={t.result} v={mode === "d" ? `${fmt(v.distanceMm, 1)} mm` : `${fmt(v.ticks, 0)} ticks`} /></>}</Out>}>
      <Num label={t.tpr} value={tpr} onChange={setTpr} />
      <Num label={t.diameter} value={dia} onChange={setDia} />
      <div role="radiogroup" aria-label={t.mode} className="flex gap-2 sm:col-span-2">
        {([["d", t.toDistance], ["t", t.toTicks]] as const).map(([k, label]) => (
          <button key={k} type="button" role="radio" aria-checked={mode === k} onClick={() => setMode(k)}
            className={`h-10 rounded-full border px-4 text-sm ${mode === k ? "border-accent bg-accent-soft text-fg" : "border-line text-fg-muted"}`}>{label}</button>
        ))}
      </div>
      {mode === "d" ? <Num label={t.ticks} value={ticks} onChange={setTicks} /> : <Num label={t.distance} value={mm} onChange={setMm} />}
    </Shell>
  );
}

function ArmTorque() {
  const t = useMessages(ftcExtraMessages).arm;
  const fmt = useFmt();
  const [mass, setMass] = useState("0.5");
  const [dist, setDist] = useState("0.3");
  const [stall, setStall] = useState("0.18");
  const [ratio, setRatio] = useState("50");
  const [safety, setSafety] = useState("2");
  const r = armTorque({ massKg: Number(mass), distanceM: Number(dist), motorStallNm: Number(stall), gearRatio: Number(ratio), safety: Number(safety) });
  return (
    <Shell title={t.title} formula={t.formulaText} notes={t.notes}
      result={<Out r={r}>{(v) => <><Row k={t.required} v={`${fmt(v.requiredNm, 2)} N·m`} /><Row k={t.available} v={`${fmt(v.availableNm, 2)} N·m`} />
        <Row k={t.margin} v={`${fmt(v.margin, 2)}× · ${v.ok ? t.enough : t.notEnough}`} /></>}</Out>}>
      <Num label={t.mass} value={mass} onChange={setMass} />
      <Num label={t.distance} value={dist} onChange={setDist} />
      <Num label={t.stall} value={stall} onChange={setStall} />
      <Num label={t.ratio} value={ratio} onChange={setRatio} />
      <Num label={t.safety} value={safety} onChange={setSafety} />
    </Shell>
  );
}

function BatteryRuntime() {
  const t = useMessages(ftcExtraMessages).battery;
  const fmt = useFmt();
  const [cap, setCap] = useState("3");
  const [cur, setCur] = useState("8");
  const [usable, setUsable] = useState("0.7");
  const r = batteryRuntime({ capacityAh: Number(cap), avgCurrentA: Number(cur), usable: Number(usable) });
  return (
    <Shell title={t.title} formula={t.formulaText} notes={t.notes}
      result={<Out r={r}>{(v) => <Row k={t.minutes} v={`${fmt(v.minutes, 1)} min`} />}</Out>}>
      <Num label={t.capacity} value={cap} onChange={setCap} />
      <Num label={t.current} value={cur} onChange={setCur} />
      <Num label={t.usable} value={usable} onChange={setUsable} />
    </Shell>
  );
}

export function FtcCalculator({ tool }: { tool: FtcTool }) {
  if (tool === "gear-ratio") return <GearRatio />;
  if (tool === "drivetrain-speed") return <DriveSpeed />;
  if (tool === "arm-torque") return <ArmTorque />;
  if (tool === "battery-runtime") return <BatteryRuntime />;
  return <EncoderDistance />;
}
