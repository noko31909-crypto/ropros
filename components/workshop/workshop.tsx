"use client";

import { MAKER } from "@/lib/edition";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Cable, Check, Eraser, Eye, Gauge, Hammer, Lightbulb, Minus, Plus, Power, RotateCcw, Rows3, Tag, Undo2, Volume2, VolumeX, Wrench } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { useWorkbench } from "@/components/workbench/workbench-provider";
import { workshopMessages } from "@/lib/i18n/messages/workshop";
import { GUIDE_SLUG, PARTS, PART_IDS, PIN, PINS, PLAN, blockedBy, colorFor, extraWires, missingWires, nextPart, sameWire, type PartId, type Wire } from "@/lib/workshop/car";
import { BUCK_GOOD, BUCK_MAX, BUCK_MIN, FAULTS, FAULT_IDS, VBAT, BUCK_DROP, drivesWell, measure, mix, solve, symptom, type FaultId, type Issue } from "@/lib/workshop/circuit";
import { COURSE } from "@/lib/workshop/drive";
import { FRESH, STAGES, readSaved, writeSaved, type Saved, type StageId } from "@/lib/workshop/save";
import { play, type Sound } from "@/lib/workshop/sound";
import type { Stage, StageState } from "@/lib/workshop/stage";
import { DrivePad } from "./drive-pad";
import { WorkshopView, type Label } from "./workshop-view";

type Tab = "build" | "repair";
type Tool = "wire" | "meter";
type Mood = "wave" | "think" | "ok" | "oops" | "win" | "fix";
type Say = { mood: Mood; title: string; body: string; tone?: "bad" | "good" };
const ART: Record<Mood, string> = { wave: MAKER ? "/switch/px-cheer.webp" : "/switch/wave.webp", think: MAKER ? "/switch/px-code.webp" : "/switch/think.webp", ok: "/switch/px-ok.webp", oops: "/switch/px-oops.webp", win: "/switch/px-win.webp", fix: "/switch/px-fix.webp" };
const ALL = new Set<PartId>(PART_IDS);
const DOT: Record<Wire["color"], string> = { red: "#de2c34", black: "#4a4a56", orange: "#f68c28", yellow: "#f6ce32", green: "#38ba60", blue: "#3e80f6", white: "#ececf2" };
const inGoodRange = (v: number) => v >= BUCK_GOOD[0] && v <= BUCK_GOOD[1];
const COMPONENT_KINDS = [...new Set(PART_IDS.map((id) => PARTS[id].component))];

/** `catalog` maps a guide component to its id in the parts catalog, so the maker's workbench can tick owned parts. */
export function Workshop({ catalog }: { catalog: Record<string, string> }) {
  const t = useMessages(workshopMessages);
  const bench = useWorkbench();
  const stage = useRef<Stage | null>(null);
  const [saved, setSaved] = useState<Saved>(FRESH);
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>("build");
  const [car, setCar] = useState<FaultId>("swap");
  const [broken, setBroken] = useState<{ wires: Wire[]; buck: number }>(FAULTS.swap);
  const [solved, setSolved] = useState(false);
  const [hints, setHints] = useState(0);
  const [tool, setTool] = useState<Tool>("wire");
  const [on, setOn] = useState(false);
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const [picked, setPicked] = useState<string | null>(null);
  const [probes, setProbes] = useState<[string | null, string | null]>([null, null]);
  const [wireAt, setWireAt] = useState<number | null>(null);
  const [burnt, setBurnt] = useState<{ part: PartId; issue: Issue } | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [explode, setExplode] = useState(0);
  const [showLabels, setShowLabels] = useState(true);
  const [sound, setSound] = useState(false);
  const [close, setClose] = useState(true);
  const [run, setRun] = useState<{ gate: number; time: number; done: boolean }>({ gate: 0, time: 0, done: false });
  const clock = useRef<HTMLSpanElement | null>(null);
  const soundRef = useRef(false);
  const cut = useRef<ReturnType<typeof setTimeout> | null>(null);
  const beep = useCallback((s: Sound) => { if (soundRef.current) play(s); }, []);

  useEffect(() => { setSaved(readSaved()); setLoaded(true); setShowLabels(window.matchMedia("(min-width: 640px)").matches); return () => { if (cut.current) clearTimeout(cut.current); }; }, []);
  useEffect(() => { if (loaded) writeSaved(saved); }, [loaded, saved]);

  const building = tab === "build", at: StageId = saved.stage;
  const placed = useMemo(() => new Set(saved.placed), [saved.placed]);
  const assembled = placed.size === PART_IDS.length;
  const wires = building ? saved.wires : broken.wires, buck = building ? saved.buck : broken.buck;
  const mode: StageState["mode"] = building ? at : "repair";
  const next = nextPart(placed);
  const todo = useMemo(() => missingWires(saved.wires), [saved.wires]);
  const strange = useMemo(() => extraWires(saved.wires), [saved.wires]);
  const goal = building && at === "wires" ? todo[0] ?? null : null;
  const cmd = mix(stick.x, stick.y);
  // In the voltage stage the bench has temporary leads: battery to the converter's input, meter on its output.
  const rig = useMemo<Wire[]>(() => PLAN.slice(0, 3).map((w) => ({ ...w })), []);
  const live = building && at === "buck" ? { wires: rig, buck, on: true } : { wires, buck, on };
  const works = useMemo(() => drivesWell({ wires, buck, on: true }), [wires, buck]);

  const metering = mode === "buck" || ((mode === "wires" || mode === "repair") && tool === "meter");
  const red = mode === "buck" ? "buck.OUT+" : probes[0], black = mode === "buck" ? "buck.OUT-" : probes[1];
  const volts = metering && red && black ? measure(live, red, black, cmd) : null;
  const screen = !metering ? "" : red && black ? (volts ?? 0).toFixed(2) : "----";

  const pinName = useCallback((id: string) => { const p = PIN[id]!; return `${t.parts[p.part].short} ${p.label}`; }, [t]);

  /* ---------- actions ---------- */

  const calm = () => { setNote(null); setWireAt(null); if (cut.current) { clearTimeout(cut.current); cut.current = null; } setBurnt(null); };
  const blow = (issue: Issue, part: PartId) => {
    beep("burn"); setBurnt({ part, issue }); setStick({ x: 0, y: 0 });
    if (cut.current) clearTimeout(cut.current);
    cut.current = setTimeout(() => { setOn(false); cut.current = null; }, 900);
  };
  const power = (want: boolean) => {
    calm(); setPicked(null); setOn(want); beep("power");
    if (!want) { setStick({ x: 0, y: 0 }); return; }
    const s = solve({ wires, buck, on: true });
    if (s.issue && s.victim) blow(s.issue, s.victim);
  };
  const steer = (x: number, y: number) => {
    setStick({ x, y });
    if (!on || burnt || (!x && !y)) return;
    const s = solve({ wires, buck, on }, mix(x, y));
    if (s.issue && s.victim) { blow(s.issue, s.victim); return; }
    if (!building && !solved && y > 0.5 && works) { setSolved(true); beep("win"); setSaved((v) => (v.fixed.includes(car) ? v : { ...v, fixed: [...v.fixed, car] })); }
  };
  const setWires = (w: Wire[]) => { if (building) setSaved((v) => ({ ...v, wires: w })); else { setBroken((v) => ({ ...v, wires: w })); setSolved(false); } };
  /** Any change to the wiring happens with the power off, as it should. */
  const touch = () => { calm(); setPicked(null); if (on) { setOn(false); setStick({ x: 0, y: 0 }); } };
  const connect = (from: string, to: string) => {
    if (from === to) return;
    const w = { from, to, color: colorFor(from, to) };
    touch();
    if (wires.some((x) => sameWire(x, w))) return;
    setWires([...wires, w]); beep("plug");
    if (building && extraWires([w]).length) setNote(t.wire.extra);
  };
  const removeWire = (i: number) => { touch(); setWires(wires.filter((_, k) => k !== i)); setNote(t.wire.removed); beep("plug"); };
  const setBuck = (v: number) => {
    const b = Math.round(Math.max(BUCK_MIN, Math.min(BUCK_MAX, v)) * 20) / 20;
    calm();
    if (building) setSaved((s) => ({ ...s, buck: b })); else { setBroken((s) => ({ ...s, buck: b })); setSolved(false); }
    if (on && mode !== "buck") { const s = solve({ wires, buck: b, on: true }); if (s.issue && s.victim) blow(s.issue, s.victim); }
  };
  const place = (id: PartId) => {
    const need = blockedBy(id, placed);
    if (need) { setNote(t.partsPanel.needs(t.parts[need].name)); beep("nope"); return; }
    if (placed.has(id)) return;
    setNote(null); beep("snap");
    setSaved((v) => ({ ...v, placed: PART_IDS.filter((p) => p === id || v.placed.includes(p)) }));
  };
  const go = (s: StageId) => {
    calm(); setPicked(null); setProbes([null, null]); setTool("wire"); setExplode(0); setClose(true); setStick({ x: 0, y: 0 });
    if (s !== "drive") setOn(false);
    else { stage.current?.resetWorld(); setRun({ gate: 0, time: 0, done: false }); }
    setSaved((v) => ({ ...v, stage: s }));
  };
  const openCar = (id: FaultId) => { calm(); setCar(id); setBroken({ wires: FAULTS[id].wires.map((w) => ({ ...w })), buck: FAULTS[id].buck }); setSolved(false); setHints(0); setOn(false); setStick({ x: 0, y: 0 }); setPicked(null); setProbes([null, null]); setTool("wire"); setExplode(0); };
  const openTab = (v: Tab) => { if (v === tab) return; setTab(v); if (v === "repair") openCar(FAULT_IDS.find((f) => !saved.fixed.includes(f)) ?? car); else go(at === "drive" ? "wires" : at); };
  const restart = () => { calm(); setOn(false); setPicked(null); setExplode(0); setTool("wire"); setProbes([null, null]); setSaved((v) => ({ ...FRESH, best: v.best, fixed: v.fixed })); };
  const again = () => { stage.current?.resetWorld(); setRun({ gate: 0, time: 0, done: false }); };

  const onPin = (id: string) => {
    if (tool === "meter") { setNote(null); setProbes(([a, b]) => (!a || b ? [id, null] : a === id ? [a, b] : [a, id])); return; }
    if (picked && picked !== id) connect(picked, id);
    else { calm(); setPicked(picked === id ? null : id); }
  };

  /* ---------- what the scene shows ---------- */

  const view: StageState = {
    mode, placed: building ? placed : ALL, next, wires: building && at === "buck" ? rig : wires, buck, on: live.on,
    pair: goal && tool === "wire" ? [goal.from, goal.to] : null, picked, probes: [red, black], wire: wireAt, close: close && tool === "wire" && !on && !note && explode === 0,
    burnt: burnt?.part ?? null, explode: mode === "drive" ? 0 : explode, screen, stick,
  };
  const labels = useMemo<Label[]>(() => {
    if (mode === "parts") return PART_IDS.filter((id) => !placed.has(id) && (showLabels || id === next)).map((id) => ({ kind: "part" as const, id, text: t.parts[id].short, tone: id === next ? "accent" as const : "plain" as const }));
    if (mode === "drive") return [];
    const out: Label[] = [];
    const add = (id: string | null | undefined, tone: Label["tone"]) => { if (id && !out.some((l) => l.id === id)) out.push({ kind: "pin", id, text: PIN[id]!.label, tone }); };
    add(picked, "signal");
    if (metering) { add(red, "accent"); add(black, "plain"); }
    else if (goal) { add(goal.from, "accent"); add(goal.to, "accent"); }
    if (explode > 0.4 && showLabels) for (const id of PART_IDS) if (id !== "deck") out.push({ kind: "part", id, text: t.parts[id].short, tone: "plain" });
    return out;
  }, [mode, showLabels, placed, next, t, picked, metering, red, black, goal, explode]);

  /* ---------- what Switch says ---------- */

  const sees = useMemo(() => (on && !burnt ? symptom({ wires, buck, on }) : null), [on, burnt, wires, buck]);
  const say = ((): Say => {
    if (burnt) return { mood: "oops", tone: "bad", title: t.issues[burnt.issue].title, body: `${t.issues[burnt.issue].body} ${t.newPart}` };
    if (!building) {
      if (solved) return { mood: "win", tone: "good", title: t.repair.solved, body: `${t.repair.lesson}: ${t.faults[car].lesson}` };
      return { mood: "think", title: t.repair.owner, body: t.faults[car].story };
    }
    if (at === "parts") {
      if (!next) return { mood: "ok", tone: "good", title: t.partsPanel.done, body: t.partsPanel.doneBody };
      return note ? { mood: "think", title: t.parts[next].name, body: note } : { mood: placed.size ? "think" : "wave", title: t.parts[next].name, body: t.parts[next].why };
    }
    if (at === "buck") {
      const v = Math.min(buck, VBAT - BUCK_DROP);
      return { mood: inGoodRange(v) ? "ok" : v > 5.2 ? "oops" : "think", tone: inGoodRange(v) ? "good" : undefined, title: t.buck.title, body: inGoodRange(v) ? t.buck.good : v > 5.5 ? `${t.buck.body} ${t.buck.high(v.toFixed(1))}` : v < 4.5 ? t.buck.low : t.buck.body };
    }
    if (at === "drive") return run.done ? { mood: "win", tone: "good", title: t.drive.finish(run.time.toFixed(1)), body: saved.best ? `${t.drive.best}: ${saved.best.toFixed(1)} ${t.drive.seconds}` : "" } : { mood: "ok", title: t.drive.title, body: on ? t.drive.body : t.drive.needPower };
    if (sees && sees !== "damage") return { mood: sees === "good" ? "win" : "think", tone: sees === "good" ? "good" : undefined, title: t.symptoms[sees].title, body: `${t.symptoms[sees].body}${sees !== "good" && todo.length ? ` ${t.missing(todo.length)}` : ""}` };
    if (note) return { mood: "think", title: t.wire.title, body: note };
    if (picked) return { mood: "think", title: t.wire.picked(pinName(picked)), body: goal && (picked === goal.from || picked === goal.to) ? t.wires[PLAN.indexOf(goal)]! : t.wire.how };
    if (goal) return { mood: "think", title: `${pinName(goal.from)} → ${pinName(goal.to)}`, body: t.wires[PLAN.indexOf(goal)]! };
    return { mood: "ok", tone: "good", title: t.wire.title, body: t.wire.allMade };
  })();

  /* ---------- pieces ---------- */

  const owned = COMPONENT_KINDS.filter((c) => bench.parts.includes(catalog[c] ?? "")).length;
  const powerButton = (
    <button type="button" onClick={() => power(!on)} aria-pressed={on} className={`btn ${on || goal ? "btn-secondary" : "btn-primary"}`}>
      <Power className={`h-4 w-4 ${on ? "text-signal" : ""}`} aria-hidden />{on ? t.power.off : t.power.on}
    </button>
  );
  const toolSwitch = (
    <div role="group" aria-label={t.tools.label} className="inline-flex rounded-full border border-line bg-ink-900 p-1">
      {([["wire", Cable, t.tools.wire], ["meter", Gauge, t.tools.meter]] as const).map(([id, Icon, text]) => (
        <button key={id} type="button" aria-pressed={tool === id} onClick={() => { calm(); setTool(id); setPicked(null); setProbes([null, null]); }}
          className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold ${tool === id ? "bg-accent-soft text-accent" : "text-fg-muted hover:text-fg"}`}>
          <Icon className="h-4 w-4" aria-hidden />{text}
        </button>
      ))}
    </div>
  );
  const meterCard = (
    <div className="rounded-2xl border border-line bg-ink-900 p-4" aria-live="polite">
      <p className="font-mono text-3xl font-semibold text-fg">{red && black ? `${(volts ?? 0).toFixed(2)} V` : "– – –"}</p>
      <p className="mt-1 text-sm text-fg-muted">
        {red && black ? <>{t.tools.between(pinName(red), pinName(black))}{volts === null && <span className="block text-fg-subtle">{t.tools.floating}</span>}</> : red ? t.tools.second(pinName(red)) : t.tools.meterHow}
      </p>
    </div>
  );
  const trimmer = (
    <div>
      <label htmlFor="ws-buck" className="text-sm font-semibold text-fg">{t.buck.set}</label>
      <div className="mt-2 flex items-center gap-2">
        <button type="button" aria-label={t.buck.minus} onClick={() => setBuck(buck - 0.05)} className="btn btn-secondary btn-icon"><Minus className="h-4 w-4" aria-hidden /></button>
        <input id="ws-buck" type="range" min={BUCK_MIN} max={BUCK_MAX} step={0.05} value={buck} onChange={(e) => setBuck(Number(e.target.value))} className="h-11 w-full accent-[var(--color-accent)]" />
        <button type="button" aria-label={t.buck.plus} onClick={() => setBuck(buck + 0.05)} className="btn btn-secondary btn-icon"><Plus className="h-4 w-4" aria-hidden /></button>
      </div>
    </div>
  );
  const manual = <PinPicker tool={tool} onConnect={connect} onMeasure={(a, b) => setProbes([a, b])} pinName={pinName} />;
  const wireRow = (w: Wire, i: number) => (
    <li key={`${w.from}>${w.to}`} className={`flex items-center gap-2 rounded-xl px-2 ${wireAt === i ? "bg-accent-soft" : ""}`}>
      <span className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-ink-700" style={{ background: DOT[w.color] }} aria-hidden />
      <button type="button" onClick={() => setWireAt(wireAt === i ? null : i)} className="min-h-10 flex-1 text-left font-mono text-xs text-fg-muted hover:text-fg">{pinName(w.from)} → {pinName(w.to)}</button>
      <button type="button" onClick={() => removeWire(i)} aria-label={`${t.wire.remove}: ${pinName(w.from)} → ${pinName(w.to)}`} className="btn btn-ghost btn-icon"><Eraser className="h-4 w-4" aria-hidden /></button>
    </li>
  );
  const wireList = wires.length > 0 && (
    <Fold title={`${t.wire.list} (${wires.length})`}><ul className="max-h-72 overflow-y-auto">{wires.map(wireRow)}</ul></Fold>
  );
  const chosen = wireAt !== null ? wires[wireAt] : undefined;
  const chosenCard = chosen && (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-accent/40 bg-accent-soft p-3">
      <p className="font-mono text-sm text-fg">{pinName(chosen.from)} → {pinName(chosen.to)}</p>
      <button type="button" onClick={() => removeWire(wireAt!)} className="btn btn-secondary btn-sm"><Eraser aria-hidden />{t.wire.remove}</button>
    </div>
  );
  const pad = (mode === "drive" || ((mode === "wires" || mode === "repair") && on)) && (
    <div className="absolute bottom-3 right-3 z-10 sm:bottom-5 sm:right-5"><DrivePad label={t.power.stick} disabled={!on || burnt !== null} onStick={steer} /></div>
  );

  if (failed) return (
    <div className="mt-8 rounded-[28px] border border-line bg-ink-850 p-8">
      <h2 className="text-xl font-semibold text-fg">{t.noGl.title}</h2>
      <p className="mt-2 max-w-xl text-fg-muted">{t.noGl.body}</p>
      <Link href={`/projects/${GUIDE_SLUG}`} className="btn btn-primary mt-5">{t.noGl.cta}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
    </div>
  );

  return (
    <div className="mt-6 sm:mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label={t.modes.label} className="inline-flex rounded-full border border-line bg-ink-900 p-1">
          {([["build", Hammer, t.modes.build], ["repair", Wrench, t.modes.repair]] as const).map(([id, Icon, text]) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => openTab(id)}
              className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold ${tab === id ? "bg-accent text-ink-950" : "text-fg-muted hover:text-fg"}`}>
              <Icon className="h-4 w-4" aria-hidden />{text}
            </button>
          ))}
        </div>
        {building ? (
          <ol aria-label={t.stageLabel} className="flex max-w-full gap-1 overflow-x-auto">
            {STAGES.map((s, i) => {
              const open = s === "parts" || (assembled && (s !== "drive" || works));
              const done = s === "parts" ? assembled : s === "buck" ? assembled && inGoodRange(saved.buck) : s === "wires" ? works : saved.best !== null;
              return (
                <li key={s}>
                  <button type="button" disabled={!open} aria-current={at === s ? "step" : undefined} onClick={() => go(s)}
                    className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 text-sm font-medium disabled:opacity-45 ${at === s ? "border-accent/60 bg-accent-soft text-fg" : "border-transparent text-fg-muted enabled:hover:text-fg"}`}>
                    <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full font-mono text-[11px] ${done ? "bg-accent text-ink-950" : "border border-ink-700"}`}>{done ? <Check className="h-3 w-3" aria-hidden /> : i + 1}</span><span className={at === s ? "" : "max-sm:sr-only"}>{t.stages[s]}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        ) : (
          <div className="flex max-w-full items-center gap-1 overflow-x-auto" role="group" aria-label={t.repair.title}>
            {FAULT_IDS.map((f, i) => (
              <button key={f} type="button" aria-pressed={car === f} onClick={() => openCar(f)} aria-label={`${t.repair.car(i + 1)}${saved.fixed.includes(f) ? `, ${t.repair.fixed}` : ""}`}
                className={`inline-flex h-11 min-w-11 items-center justify-center gap-1 rounded-full border px-3 font-mono text-sm ${car === f ? "border-accent/60 bg-accent-soft text-fg" : "border-line text-fg-muted hover:text-fg"}`}>
                {i + 1}{saved.fixed.includes(f) && <Check className="h-3.5 w-3.5 text-accent" aria-hidden />}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_23rem]">
        <div className="relative h-[58svh] min-h-[340px] overflow-hidden rounded-[28px] border border-line bg-[#e9e9ec] lg:h-[min(74svh,760px)]">
          <WorkshopView state={view} labels={labels} label={t.sceneLabel} stageRef={stage} onReady={() => setReady(true)} onFail={() => setFailed(true)}
            events={{
              part: place, pin: onPin, join: (a, b) => (tool === "meter" ? setProbes([a, b]) : connect(a, b)),
              wire: (i) => { if (tool === "wire") { setNote(null); setPicked(null); setWireAt(i); } },
              frame: () => { const w = stage.current?.world; if (w && clock.current) clock.current.textContent = w.time.toFixed(1); },
              drive: (e, w) => {
                beep(e === "finish" ? "win" : "gate");
                setRun({ gate: w.gate, time: w.time, done: e === "finish" });
                if (e === "finish") setSaved((v) => ({ ...v, best: v.best === null || w.time < v.best ? Math.round(w.time * 10) / 10 : v.best }));
              },
            }}>
            {!ready && <p className="absolute inset-0 flex items-center justify-center text-sm text-[#4a4a56]">{t.loading}</p>}
            {mode === "drive" && (
              <p className="absolute left-3 top-3 rounded-2xl bg-[#15151a]/75 px-3.5 py-2 text-sm text-[#e6e6ec] backdrop-blur-sm sm:left-5 sm:top-5">
                <span className="font-mono text-lg font-semibold"><span ref={clock}>0.0</span> {t.drive.seconds}</span>
                <span className="ml-3 text-[#b4b4bf]">{run.done ? t.drive.gate(COURSE.gates.length, COURSE.gates.length) : t.drive.gate(run.gate + 1, COURSE.gates.length)}</span>
              </p>
            )}
            {pad}
            <div className="absolute right-3 top-3 z-10 flex gap-1.5 sm:right-5 sm:top-5">
              <IconButton label={t.view.reset} onClick={() => stage.current?.resetCamera()}><RotateCcw className="h-4 w-4" aria-hidden /></IconButton>
              {mode === "parts" && <IconButton label={t.view.labels} pressed={showLabels} onClick={() => setShowLabels(!showLabels)}><Tag className="h-4 w-4" aria-hidden /></IconButton>}
              <IconButton label={sound ? t.view.soundOff : t.view.soundOn} pressed={sound} onClick={() => { soundRef.current = !sound; setSound(!sound); if (!sound) play("plug"); }}>
                {sound ? <Volume2 className="h-4 w-4" aria-hidden /> : <VolumeX className="h-4 w-4" aria-hidden />}
              </IconButton>
            </div>
            {(mode === "wires" || mode === "repair") && !on && (
              <label className="absolute bottom-3 left-3 z-10 flex items-center gap-2.5 rounded-full bg-[#15151a]/75 px-4 py-1 text-xs font-medium text-[#e6e6ec] backdrop-blur-sm sm:bottom-5 sm:left-5">
                <Rows3 className="h-4 w-4 text-[#a78bfa]" aria-hidden />{t.view.explode}
                <input type="range" min={0} max={1} step={0.02} value={explode} onChange={(e) => setExplode(Number(e.target.value))} className="h-9 w-24 accent-[#a78bfa] sm:w-32" />
              </label>
            )}
          </WorkshopView>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          <div aria-live="polite" className={`flex gap-3 rounded-[28px] border bg-ink-850 p-4 ${say.tone === "bad" ? "border-[#ff5c7a]/60" : say.tone === "good" ? "border-accent/50" : "border-line"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- small static mascot art */}
            <img src={ART[say.mood]} alt="" className="h-16 w-16 shrink-0 object-contain" />
            <div className="min-w-0"><p className="font-semibold text-fg">{say.title}</p><p className="mt-1 text-sm leading-relaxed text-fg-muted">{say.body}</p></div>
          </div>

          {mode === "parts" && <>
            <p className="px-1 text-sm text-fg-subtle">{next ? t.partsPanel.how : t.partsPanel.count(placed.size, PART_IDS.length)}</p>
            {next ? (
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => place(next)} className="btn btn-primary">{t.partsPanel.place}</button>
                <button type="button" onClick={() => { setNote(null); beep("snap"); setSaved((v) => ({ ...v, placed: [...PART_IDS] })); }} className="btn btn-ghost">{t.partsPanel.placeAll}</button>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => go("buck")} className="btn btn-primary">{t.stages.buck}<ArrowRight className="h-4 w-4" aria-hidden /></button>
                <button type="button" onClick={restart} className="btn btn-ghost">{t.partsPanel.restart}</button>
              </div>
            )}
            <div className="rounded-[28px] border border-line bg-ink-850 p-4">
              <p className="text-sm font-semibold text-fg">{t.partsPanel.count(placed.size, PART_IDS.length)}</p>
              <ul className="mt-2">
                {PART_IDS.map((id) => {
                  const onCar = placed.has(id), has = bench.parts.includes(catalog[PARTS[id].component] ?? "");
                  return (
                    <li key={id}>
                      <button type="button" disabled={onCar} onClick={() => place(id)} className="flex min-h-10 w-full items-center gap-2.5 text-left text-sm enabled:hover:text-accent">
                        <span className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${onCar ? "bg-accent text-ink-950" : "border border-ink-700"}`}>{onCar && <Check className="h-3 w-3" aria-hidden />}</span>
                        <span className={onCar ? "text-fg-subtle" : "text-fg"}>{t.parts[id].name}</span>
                        {has && <span className="ml-auto shrink-0 rounded-full border border-line px-2 py-0.5 text-[11px] text-fg-muted">{t.partsPanel.owned}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {bench.ready && bench.parts.length > 0 && <p className="mt-2 border-t border-line pt-3 text-xs text-fg-subtle">{t.partsPanel.ownedCount(owned, COMPONENT_KINDS.length)}. <Link href="/shopping" className="text-accent hover:underline">{t.partsPanel.shop}</Link></p>}
            </div>
          </>}

          {mode === "buck" && <>
            {meterCard}
            <div className="rounded-[28px] border border-line bg-ink-850 p-4">{trimmer}</div>
            <button type="button" onClick={() => go("wires")} className={`btn ${inGoodRange(buck) ? "btn-primary" : "btn-secondary"}`}>{inGoodRange(buck) ? t.buck.next : t.buck.anyway}<ArrowRight className="h-4 w-4" aria-hidden /></button>
          </>}

          {mode === "wires" && <>
            <div className="flex flex-wrap items-center gap-2">
              {goal && !on && tool === "wire" && <button type="button" onClick={() => connect(goal.from, goal.to)} className="btn btn-primary"><Cable className="h-4 w-4" aria-hidden />{t.wire.one}</button>}
              {works && on ? <button type="button" onClick={() => go("drive")} className="btn btn-primary">{t.stages.drive}<ArrowRight className="h-4 w-4" aria-hidden /></button> : null}
              {powerButton}
              {goal && !on && <button type="button" onClick={() => { touch(); setWires([...saved.wires, ...todo.map((w) => ({ ...w }))]); beep("plug"); }} className="btn btn-ghost">{t.wire.rest}</button>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {toolSwitch}
              {saved.wires.length > 0 && <button type="button" onClick={() => { touch(); setWires(saved.wires.slice(0, -1)); }} className="btn btn-ghost btn-sm"><Undo2 aria-hidden />{t.wire.undo}</button>}
              {goal && !on && tool === "wire" && <button type="button" onClick={() => setClose(!close)} aria-pressed={!close} className="btn btn-ghost btn-sm"><Eye aria-hidden />{close ? t.wire.whole : t.wire.near}</button>}
            </div>
            {chosenCard}
            {tool === "meter" && meterCard}
            <div className="rounded-[28px] border border-line bg-ink-850 p-4">
              <p className="text-sm font-semibold text-fg">{t.wire.count(PLAN.length - todo.length, PLAN.length)}</p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-700"><div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${((PLAN.length - todo.length) / PLAN.length) * 100}%` }} /></div>
              <p className="mt-3 text-sm text-fg-muted">{t.wire.how}</p>
              {strange.length > 0 && <p className="mt-2 text-sm text-fg-muted">+{strange.length}: {strange.map((w) => `${pinName(w.from)} → ${pinName(w.to)}`).join(", ")}</p>}
              {wireList}
              <Fold title={t.tools.trimmer}>{trimmer}</Fold>
              {manual}
              {saved.wires.length > 0 && <button type="button" onClick={() => { touch(); setWires([]); }} className="btn btn-ghost btn-sm mt-2"><Eraser aria-hidden />{t.wire.clear}</button>}
            </div>
          </>}

          {mode === "drive" && <>
            <div className="flex flex-wrap gap-2">
              {on ? <button type="button" onClick={again} className="btn btn-primary"><RotateCcw className="h-4 w-4" aria-hidden />{t.drive.again}</button> : powerButton}
              <button type="button" onClick={() => go("wires")} className="btn btn-secondary">{t.drive.toBench}</button>
              <button type="button" onClick={() => openTab("repair")} className="btn btn-ghost"><Wrench className="h-4 w-4" aria-hidden />{t.repair.title}</button>
            </div>
            <div className="rounded-[28px] border border-line bg-ink-850 p-4 text-sm text-fg-muted">
              <p>{t.power.stickHow} {t.power.keys}.</p>
              {saved.best !== null && <p className="mt-2">{t.drive.best}: <span className="font-mono text-fg">{saved.best.toFixed(1)} {t.drive.seconds}</span></p>}
            </div>
          </>}

          {mode === "repair" && <>
            <div className="flex flex-wrap items-center gap-2">
              {solved ? (FAULT_IDS.find((f) => !saved.fixed.includes(f))
                ? <button type="button" onClick={() => openCar(FAULT_IDS.find((f) => !saved.fixed.includes(f))!)} className="btn btn-primary">{t.repair.next}<ArrowRight className="h-4 w-4" aria-hidden /></button>
                : <p className="px-1 text-sm font-semibold text-fg">{t.repair.all}</p>) : powerButton}
              {solved ? <button type="button" onClick={() => openCar(car)} className="btn btn-ghost">{t.repair.restart}</button> : toolSwitch}
            </div>
            {on && !solved && <p className="px-1 text-sm text-fg-muted">{t.power.stickHow} {t.power.keys}.</p>}
            {chosenCard}
            {tool === "meter" && !solved && meterCard}
            <div className="rounded-[28px] border border-line bg-ink-850 p-4">
              <p className="text-sm font-semibold text-fg">{t.repair.progress(saved.fixed.length, FAULT_IDS.length)}</p>
              <p className="mt-1 text-sm text-fg-muted">{saved.fixed.length ? t.repair.how : `${t.repair.lead} ${t.repair.how}`}</p>
              {!solved && <>
                {hints > 0 && <p className="mt-3 rounded-2xl border border-line bg-ink-900 p-3 text-sm text-fg-muted">{t.faults[car].hint}</p>}
                {hints > 1 && <p className="mt-2 rounded-2xl border border-accent/40 bg-accent-soft p-3 text-sm text-fg">{t.faults[car].answer}</p>}
                {hints < 2 && <button type="button" onClick={() => setHints(hints + 1)} className="btn btn-secondary btn-sm mt-3"><Lightbulb aria-hidden />{hints ? t.repair.answer : t.repair.hint}</button>}
              </>}
              <Fold title={t.repair.plan}>
                <p className="text-xs text-fg-subtle">{t.repair.planNote}</p>
                <ul className="mt-1 max-h-72 overflow-y-auto font-mono text-xs text-fg-muted">
                  {PLAN.map((w) => <li key={`${w.from}>${w.to}`} className="flex items-center gap-2 py-1"><span className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-ink-700" style={{ background: DOT[w.color] }} aria-hidden />{pinName(w.from)} → {pinName(w.to)}</li>)}
                </ul>
              </Fold>
              {wireList}
              <Fold title={t.tools.trimmer}>{trimmer}</Fold>
              {manual}
            </div>
          </>}
          <p className="px-1 text-xs text-fg-subtle">{t.view.hint}.</p>
        </div>
      </div>
    </div>
  );
}

function IconButton({ label, onClick, pressed, children }: { label: string; onClick: () => void; pressed?: boolean; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={pressed} onClick={onClick}
      className={`inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#15151a]/75 backdrop-blur-sm transition-colors hover:bg-[#23232b] ${pressed ? "text-[#a78bfa]" : "text-[#e6e6ec]"}`}>{children}</button>
  );
}

function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="mt-3 border-t border-line pt-1">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-fg-muted hover:text-fg">{title}</summary>
      <div className="pb-2">{children}</div>
    </details>
  );
}

/** Two lists instead of tapping: for keyboards, screen readers and small screens. */
function PinPicker({ tool, onConnect, onMeasure, pinName }: { tool: Tool; onConnect: (a: string, b: string) => void; onMeasure: (a: string, b: string) => void; pinName: (id: string) => string }) {
  const t = useMessages(workshopMessages);
  const [a, setA] = useState("bat.+");
  const [b, setB] = useState("bat.-");
  const pick = (id: string, label: string, value: string, set: (v: string) => void) => (
    <label htmlFor={id} className="block text-xs text-fg-subtle">{label}
      <select id={id} value={value} onChange={(e) => set(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-ink-700 bg-ink-900 px-3 text-sm text-fg">
        {PINS.map((p) => <option key={p.id} value={p.id}>{pinName(p.id)}</option>)}
      </select>
    </label>
  );
  return (
    <Fold title={t.wire.manual}>
      <div className="grid gap-2 sm:grid-cols-2">{pick("ws-from", t.wire.from, a, setA)}{pick("ws-to", t.wire.to, b, setB)}</div>
      <button type="button" disabled={a === b} onClick={() => (tool === "meter" ? onMeasure(a, b) : onConnect(a, b))} className="btn btn-secondary btn-sm mt-3">
        {tool === "meter" ? <Gauge aria-hidden /> : <Cable aria-hidden />}{tool === "meter" ? t.tools.meter : t.wire.connect}
      </button>
    </Fold>
  );
}
