"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Gamepad2, Pause, Play, RotateCcw } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { buttonClass } from "@/components/ui/button";
import { simMessages } from "@/lib/i18n/messages/sim";
import { compile, type SimErr } from "@/lib/ftc/sim/lang";
import { Simulation, fmt, type Gamepad } from "@/lib/ftc/sim/vm";
import { DEFAULT_CONFIG, FIELD_M, ROBOT_M, clip, type DriveKind, type RobotConfig } from "@/lib/ftc/sim/robot";
import { SIM_EXAMPLES } from "@/lib/ftc/sim/examples";
import { FieldView } from "./field";

type UiStatus = "ready" | "running" | "paused" | "done" | "timeup" | "error";
const KEY_AXES: Record<string, [string, number]> = { w: ["left_stick_y", -1], s: ["left_stick_y", 1], q: ["left_stick_x", -1], e: ["left_stick_x", 1], a: ["right_stick_x", -1], d: ["right_stick_x", 1] };
const KEY_BUTTONS: Record<string, string> = { "1": "a", "2": "b", "3": "x", "4": "y" };
const PAD_AXES = ["left_stick_x", "left_stick_y", "right_stick_x", "right_stick_y"];
const PAD_BUTTONS: Record<number, string> = { 0: "a", 1: "b", 2: "x", 3: "y", 4: "left_bumper", 5: "right_bumper", 12: "dpad_up", 13: "dpad_down", 14: "dpad_left", 15: "dpad_right" };

const statusOf = (s: Simulation): UiStatus => s.status;
const fill = (tpl: string, args: (string | number)[]) => tpl.replace(/\{(\d)\}/g, (_, i: string) => String(args[Number(i)] ?? ""));

export function FtcSimulator() {
  const t = useMessages(simMessages);
  const ids = { ex: useId(), drive: useId(), mode: useId(), limit: useId(), speed: useId(), code: useId(), wheel: useId(), ticks: useId(), rpm: useId() };
  const first = SIM_EXAMPLES[0]!;
  const [example, setExample] = useState(first.id);
  const [code, setCode] = useState(first.code);
  const [drive, setDrive] = useState<DriveKind>(first.drive);
  const [teleop, setTeleop] = useState(false);
  const [limit, setLimit] = useState(30);
  const [speed, setSpeed] = useState(1);
  const [cfg, setCfg] = useState({ wheel: "96", ticks: "537.7", rpm: "312" });
  const [status, setStatus] = useState<UiStatus>("ready");
  const [error, setError] = useState<SimErr | null>(null);
  const [, setFrame] = useState(0);
  const [padOn, setPadOn] = useState(false);
  const sim = useRef<Simulation | null>(null);
  const raf = useRef<number | null>(null);
  const last = useRef(0);
  const keys = useRef(new Set<string>());
  const tabEscape = useRef(false);
  const speedRef = useRef(1);
  speedRef.current = speed;

  const robotConfig = useCallback((d: DriveKind): RobotConfig => {
    const n = (v: string, lo: number, hi: number, dflt: number) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? clip(x, lo, hi) : dflt; };
    return { ...DEFAULT_CONFIG, drive: d, wheelDiameterMm: n(cfg.wheel, 30, 200, 96), ticksPerRev: n(cfg.ticks, 1, 10000, 537.7), maxRpm: n(cfg.rpm, 10, 2000, 312) };
  }, [cfg]);

  const stopLoop = () => { if (raf.current !== null) cancelAnimationFrame(raf.current); raf.current = null; };

  const fresh = useCallback((d: DriveKind = drive) => {
    stopLoop();
    sim.current = new Simulation(robotConfig(d), [], limit);
    setStatus("ready"); setError(null); setFrame((f) => f + 1);
  }, [drive, limit, robotConfig]);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("example");
    const ex = SIM_EXAMPLES.find((e) => e.id === id);
    if (ex) { setExample(ex.id); setCode(ex.code); setDrive(ex.drive); setTeleop(!!ex.teleop); setLimit(ex.teleop ? 120 : 30); }
  }, []);
  useEffect(() => { if (!sim.current || status === "ready") fresh(); }, [drive, cfg]);
  useEffect(() => () => stopLoop(), []);
  useEffect(() => {
    const on = () => setPadOn(navigator.getGamepads?.().some((g) => g) ?? false);
    window.addEventListener("gamepadconnected", on); window.addEventListener("gamepaddisconnected", on);
    return () => { window.removeEventListener("gamepadconnected", on); window.removeEventListener("gamepaddisconnected", on); };
  }, []);

  const readGamepad = (): Gamepad => {
    const g: Gamepad = {};
    for (const k of keys.current) {
      const axis = KEY_AXES[k]; if (axis) g[axis[0]] = ((g[axis[0]] as number | undefined) ?? 0) + axis[1];
      const b = KEY_BUTTONS[k]; if (b) g[b] = true;
    }
    const pad = navigator.getGamepads?.().find((p) => p);
    if (pad) {
      PAD_AXES.forEach((name, i) => { const v = pad.axes[i] ?? 0; if (Math.abs(v) > 0.05) g[name] = v; });
      Object.entries(PAD_BUTTONS).forEach(([i, name]) => { if (pad.buttons[Number(i)]?.pressed) g[name] = true; });
      g.left_trigger = pad.buttons[6]?.value ?? 0; g.right_trigger = pad.buttons[7]?.value ?? 0;
    }
    return g;
  };

  const loop = useCallback((now: number) => {
    const s = sim.current;
    if (!s) return;
    const dt = Math.min(50, now - last.current) * speedRef.current;
    last.current = now;
    if (s.status === "running" || s.status === "ready") {
      s.gamepad = readGamepad();
      s.advance(dt);
      const after = statusOf(s);
      if (after === "error") setError(s.error ?? null);
      if (after !== "running") setStatus(after);
    } else s.coast(dt);
    setFrame((f) => f + 1);
    raf.current = s.status === "running" || s.moving ? requestAnimationFrame(loop) : null;
  }, []);

  const start = () => { last.current = performance.now(); stopLoop(); raf.current = requestAnimationFrame(loop); };

  const run = () => {
    const c = compile(code, drive);
    stopLoop();
    if (!c.ok) { setError(c.error); setStatus("error"); sim.current = new Simulation(robotConfig(drive), [], limit); setFrame((f) => f + 1); return; }
    sim.current = new Simulation(robotConfig(drive), c.program, limit);
    setError(null); setStatus("running");
    start();
  };
  const pause = () => { stopLoop(); setStatus("paused"); };
  const resume = () => { setStatus("running"); start(); };

  const pickExample = (id: string) => {
    const ex = SIM_EXAMPLES.find((e) => e.id === id);
    if (!ex) return;
    setExample(id); setCode(ex.code); setDrive(ex.drive); setTeleop(!!ex.teleop); setLimit(ex.teleop ? 120 : 30);
    fresh(ex.drive);
  };

  const onEditorKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); return; }
    if (e.key === "Escape") { tabEscape.current = true; return; }
    if (e.key === "Tab" && !e.shiftKey && !tabEscape.current) {
      e.preventDefault();
      const el = e.currentTarget, a = el.selectionStart, b = el.selectionEnd;
      const next = code.slice(0, a) + "  " + code.slice(b);
      setCode(next);
      requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = a + 2; });
      return;
    }
    tabEscape.current = false;
  };

  const onFieldKey = (down: boolean) => (e: KeyboardEvent<HTMLDivElement>) => {
    const k = e.key.toLowerCase();
    if (!(k in KEY_AXES) && !(k in KEY_BUTTONS)) return;
    e.preventDefault();
    if (down) keys.current.add(k); else keys.current.delete(k);
  };

  const s = sim.current;
  const pose = s?.robot.pose ?? { x: FIELD_M / 2, y: 0.6, theta: Math.PI / 2 };
  const lines = code.split("\n").length;
  const field = "h-11 w-full rounded-xl border border-line bg-ink-900 px-3 text-fg focus:border-accent focus:outline-none";
  const label = "block text-sm text-fg-muted";

  return (
    <div className="mt-8">
      <div className="grid gap-3 rounded-[28px] border border-line bg-ink-850 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <label htmlFor={ids.ex} className={label}>{t.examplesLabel}</label>
          <select id={ids.ex} value={example} onChange={(e) => pickExample(e.target.value)} className={`mt-1 ${field}`}>
            {SIM_EXAMPLES.map((ex) => <option key={ex.id} value={ex.id}>{t.examples[ex.id] ?? ex.id}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={ids.drive} className={label}>{t.drive}</label>
          <select id={ids.drive} value={drive} onChange={(e) => { const d = e.target.value as DriveKind; setDrive(d); fresh(d); }} className={`mt-1 ${field}`}>
            <option value="tank">{t.tank}</option><option value="mecanum">{t.mecanum}</option>
          </select>
        </div>
        <div>
          <label htmlFor={ids.mode} className={label}>{t.mode}</label>
          <select id={ids.mode} value={teleop ? "teleop" : "auto"} onChange={(e) => { const tel = e.target.value === "teleop"; setTeleop(tel); setLimit(tel ? 120 : 30); }} className={`mt-1 ${field}`}>
            <option value="auto">{t.auto}</option><option value="teleop">{t.teleop}</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={ids.limit} className={label}>{t.timeLimit}</label>
            <select id={ids.limit} value={limit} onChange={(e) => setLimit(Number(e.target.value))} className={`mt-1 ${field}`}>
              {[15, 30, 60, 120].map((v) => <option key={v} value={v}>{v}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor={ids.speed} className={label}>{t.speed}</label>
            <select id={ids.speed} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className={`mt-1 ${field}`}>
              <option value={1}>1×</option><option value={2}>2×</option>
            </select>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <label htmlFor={ids.code} className="block font-semibold text-fg">{t.editor}</label>
          <p className="mt-1 text-xs text-fg-subtle">{t.editorHint}</p>
          <div className="mt-2 flex overflow-hidden rounded-[20px] border border-line bg-ink-950 focus-within:border-accent">
            <div aria-hidden className="select-none border-r border-line px-2 py-3 text-right font-mono text-xs leading-6 text-fg-subtle">
              {Array.from({ length: lines }, (_, i) => <div key={i} className={error && error.line === i + 1 ? "text-accent" : undefined}>{i + 1}</div>)}
            </div>
            <textarea id={ids.code} value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={onEditorKey} spellCheck={false} autoCapitalize="off" autoCorrect="off"
              rows={Math.max(18, lines + 1)} wrap="off" aria-describedby={error ? `${ids.code}-err` : undefined} aria-invalid={error ? true : undefined}
              className="min-w-0 flex-1 resize-y bg-transparent px-3 py-3 font-mono text-xs leading-6 text-fg outline-none" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={run} className={buttonClass("primary")}><Play aria-hidden />{t.run}</button>
            {status === "running" && <button type="button" onClick={pause} className={buttonClass("secondary")}><Pause aria-hidden />{t.pause}</button>}
            {status === "paused" && <button type="button" onClick={resume} className={buttonClass("secondary")}><Play aria-hidden />{t.resume}</button>}
            <button type="button" onClick={() => fresh()} className={buttonClass("ghost")}><RotateCcw aria-hidden />{t.reset}</button>
          </div>
          <p className="mt-3 text-sm text-fg-muted" role="status" aria-live="polite">{t.status[status]}</p>
          {error && (
            <p id={`${ids.code}-err`} role="alert" className="mt-2 rounded-2xl border border-accent/50 bg-accent-soft px-4 py-3 font-mono text-sm text-fg">
              {error.line > 0 && <span className="font-semibold">{fill(t.line, [error.line])}: </span>}{fill(t.errors[error.code], error.args)}
            </p>
          )}
        </div>

        <div>
          <div tabIndex={0} role="group" aria-label={`${t.field}. ${t.fieldDesc}${teleop ? ` ${t.keys}` : ""}`}
            onKeyDown={onFieldKey(true)} onKeyUp={onFieldKey(false)} onBlur={() => keys.current.clear()}
            className="rounded-[28px] border border-line bg-ink-900 p-3 focus-visible:border-accent">
            <FieldView pose={pose} trail={s?.trail ?? []} drive={drive} robotM={ROBOT_M} label={t.field} />
          </div>
          <p className="mt-2 flex items-start gap-2 text-xs text-fg-subtle">
            <Gamepad2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>{t.keys}{padOn && <strong className="ml-1 text-signal">{t.gamepadOn}</strong>}</span>
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <section aria-labelledby={`${ids.code}-tel`} className="rounded-[20px] border border-line bg-ink-850 p-4">
              <h3 id={`${ids.code}-tel`} className="text-sm font-semibold text-fg">{t.telemetry}</h3>
              {s && s.telemetry.length > 0
                ? <pre className="mt-2 whitespace-pre-wrap font-mono text-xs leading-5 text-signal">{s.telemetry.join("\n")}</pre>
                : <p className="mt-2 text-xs text-fg-subtle">{t.telemetryEmpty}</p>}
            </section>
            <section aria-labelledby={`${ids.code}-state`} className="rounded-[20px] border border-line bg-ink-850 p-4">
              <h3 id={`${ids.code}-state`} className="text-sm font-semibold text-fg">{t.state}</h3>
              <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-xs text-fg-muted">
                <dt>{t.time}</dt><dd className="text-fg">{fmt((s?.timeMs ?? 0) / 1000)} s</dd>
                <dt>{t.x} / {t.y}</dt><dd className="text-fg">{Math.round(pose.x * 100)} / {Math.round(pose.y * 100)} cm</dd>
                <dt>{t.heading}</dt><dd className="text-fg">{fmt(Math.round((s?.robot.yawDeg() ?? 0) * 10) / 10)}°</dd>
                {s && Object.entries(s.robot.motors).map(([name, m]) => (
                  <div key={name} className="contents"><dt className="truncate">{name}</dt><dd className="text-fg">{Math.round(m.ticks)}</dd></div>
                ))}
              </dl>
            </section>
          </div>

          <details className="mt-4 rounded-[20px] border border-line bg-ink-850 p-4">
            <summary className="cursor-pointer text-sm font-semibold text-fg">{t.robot}</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {([["wheel", t.wheel], ["ticks", t.ticks], ["rpm", t.rpm]] as const).map(([k, l]) => (
                <div key={k}>
                  <label htmlFor={ids[k]} className={label}>{l}</label>
                  <input id={ids[k]} type="number" inputMode="decimal" step="any" value={cfg[k]} onChange={(e) => setCfg({ ...cfg, [k]: e.target.value })} className={`mt-1 font-mono ${field}`} />
                </div>
              ))}
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
