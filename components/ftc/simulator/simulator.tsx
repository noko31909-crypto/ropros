"use client";

import { TouchPad, emptyTouch, type TouchState } from "./touch-pad";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Gamepad2, Pause, Play, RotateCcw } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { buttonClass } from "@/components/ui/button";
import { simMessages } from "@/lib/i18n/messages/sim";
import { compile, type SimErr, type Stmt } from "@/lib/ftc/sim/lang";
import { Simulation, fmt, type Gamepad } from "@/lib/ftc/sim/vm";
import { DEFAULT_CONFIG, clip, type DriveKind, type RobotConfig } from "@/lib/ftc/sim/robot";
import { Arena, FLIP_THRESHOLD, INTAKE_CAPACITY, START_POSES, upSide } from "@/lib/ftc/sim/arena";
import { CAMERA_MODES, type CameraMode } from "@/lib/ftc/sim/scene";
import type { RobotModel } from "@/lib/ftc/sim/robot-model";
import { SIM_EXAMPLES } from "@/lib/ftc/sim/examples";
import { ArenaView, type SceneState } from "./arena-view";
import { RobotLoader } from "./robot-loader";

type UiStatus = "ready" | "running" | "paused" | "done" | "timeup" | "error";
const KEY_AXES: Record<string, [string, number]> = {
  w: ["left_stick_y", -1], arrowup: ["left_stick_y", -1], s: ["left_stick_y", 1], arrowdown: ["left_stick_y", 1],
  a: ["left_stick_x", -1], arrowleft: ["left_stick_x", -1], d: ["left_stick_x", 1], arrowright: ["left_stick_x", 1],
  q: ["right_stick_x", -1], e: ["right_stick_x", 1], " ": ["right_trigger", 1],
};
const KEY_BUTTONS: Record<string, string> = { f: "a", "1": "a", "2": "b", "3": "x", "4": "y" };
const PAD_AXES = ["left_stick_x", "left_stick_y", "right_stick_x", "right_stick_y"];
const PAD_BUTTONS: Record<number, string> = { 0: "a", 1: "b", 2: "x", 3: "y", 4: "left_bumper", 5: "right_bumper", 12: "dpad_up", 13: "dpad_down", 14: "dpad_left", 15: "dpad_right" };
const AUTO_S = 30, TELEOP_S = 120;

const fill = (tpl: string, args: (string | number)[]) => tpl.replace(/\{(\d)\}/g, (_, i: string) => String(args[Number(i)] ?? ""));
const clock = (s: number) => { const t = Math.max(0, Math.ceil(s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };

export function FtcSimulator() {
  const t = useMessages(simMessages);
  const ids = { ex: useId(), drive: useId(), mode: useId(), limit: useId(), speed: useId(), code: useId(), wheel: useId(), ticks: useId(), rpm: useId(), cam: useId(), lite: useId(), match: useId() };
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
  const [camera, setCamera] = useState<CameraMode>("driverRed");
  const [lite, setLite] = useState(false);
  const [matchAuto, setMatchAuto] = useState(false);
  const sim = useRef<Simulation | null>(null);
  const arena = useRef<Arena>(new Arena());
  // A team's imported robot body; its footprint sets the collision size. RobotLoader sets it.
  const robotModel = useRef<RobotModel | null>(null);
  const raf = useRef<number | null>(null);
  const last = useRef(0);
  const lastUi = useRef(0);
  const keys = useRef(new Set<string>());
  const touch = useRef<TouchState>(emptyTouch());
  const tabEscape = useRef(false);
  const draw = useRef<(() => void) | null>(null);
  const dirty = useRef(true);
  const speedRef = useRef(1);
  speedRef.current = speed;
  const statusRef = useRef<UiStatus>("ready");
  statusRef.current = status;
  const matchRef = useRef(false);
  matchRef.current = teleop && matchAuto;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches || (navigator.hardwareConcurrency ?? 8) <= 2) setLite(true);
  }, []);

  const robotConfig = useCallback((d: DriveKind): RobotConfig => {
    const n = (v: string, lo: number, hi: number, dflt: number) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? clip(x, lo, hi) : dflt; };
    return { ...DEFAULT_CONFIG, drive: d, wheelDiameterMm: n(cfg.wheel, 30, 200, 96), ticksPerRev: n(cfg.ticks, 1, 10000, 537.7), maxRpm: n(cfg.rpm, 10, 2000, 312) };
  }, [cfg]);

  const newSim = useCallback((d: DriveKind, program: Stmt[], tel: boolean, lim: number) => {
    arena.current = new Arena(2, robotModel.current?.footprint);
    return new Simulation(robotConfig(d), program, lim, { start: tel ? START_POSES.teleop : START_POSES.auto, world: arena.current });
  }, [robotConfig]);

  const effLimit = teleop && matchAuto ? AUTO_S + TELEOP_S : limit;

  const fresh = useCallback((d: DriveKind = drive, tel: boolean = teleop) => {
    sim.current = newSim(d, [], tel, effLimit);
    setStatus("ready"); setError(null); setFrame((f) => f + 1); dirty.current = true;
  }, [drive, teleop, effLimit, newSim]);

  const freshRef = useRef<() => void>(() => {});
  freshRef.current = () => fresh();
  const applyModel = useCallback((m: RobotModel | null) => {
    robotModel.current = m;
    freshRef.current();
  }, []);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("example");
    const ex = SIM_EXAMPLES.find((e) => e.id === id);
    if (ex) { setExample(ex.id); setCode(ex.code); setDrive(ex.drive); setTeleop(!!ex.teleop); setLimit(ex.teleop ? TELEOP_S : AUTO_S); }
  }, []);
  useEffect(() => { if (!sim.current || statusRef.current === "ready") fresh(); }, [drive, cfg, teleop]);
  useEffect(() => {
    const on = () => setPadOn(navigator.getGamepads?.().some((g) => g) ?? false);
    window.addEventListener("gamepadconnected", on); window.addEventListener("gamepaddisconnected", on);
    return () => { window.removeEventListener("gamepadconnected", on); window.removeEventListener("gamepaddisconnected", on); };
  }, []);

  const readGamepad = (): Gamepad => {
    const g: Gamepad = {};
    for (const k of keys.current) {
      const axis = KEY_AXES[k]; if (axis) g[axis[0]] = clip(((g[axis[0]] as number | undefined) ?? 0) + axis[1], -1, 1);
      const b = KEY_BUTTONS[k]; if (b) g[b] = true;
    }
    const tp = touch.current;
    (["left_stick_x", "left_stick_y", "right_stick_x"] as const).forEach((k) => { if (tp[k] !== 0) g[k] = clip(((g[k] as number | undefined) ?? 0) + tp[k], -1, 1); });
    if (tp.right_trigger > 0) g.right_trigger = tp.right_trigger;
    if (tp.a) g.a = true;
    const pad = navigator.getGamepads?.().find((p) => p);
    if (pad) {
      PAD_AXES.forEach((name, i) => { const v = pad.axes[i] ?? 0; if (Math.abs(v) > 0.05) g[name] = v; });
      Object.entries(PAD_BUTTONS).forEach(([i, name]) => { if (pad.buttons[Number(i)]?.pressed) g[name] = true; });
      g.left_trigger = Math.max(pad.buttons[6]?.value ?? 0, (g.left_trigger as number | undefined) ?? 0);
      g.right_trigger = Math.max(pad.buttons[7]?.value ?? 0, (g.right_trigger as number | undefined) ?? 0);
    }
    return g;
  };

  // One render loop for the page: it advances the robot while a program runs, lets the balls settle, and redraws only on change.
  useEffect(() => {
    const loop = (now: number) => {
      const s = sim.current;
      const dt = Math.min(50, now - last.current) * speedRef.current;
      last.current = now;
      let changed = false;
      if (s && statusRef.current !== "paused") {
        if (s.status === "running") {
          s.gamepad = matchRef.current && s.timeMs < AUTO_S * 1000 ? {} : readGamepad();
          s.advance(dt);
          changed = true;
          if (s.status !== "running") { if (s.status === "error") setError(s.error ?? null); setStatus(s.status); }
        } else if (s.moving || arena.current.active) { s.coast(dt); changed = true; }
      }
      if (changed || dirty.current) { draw.current?.(); dirty.current = false; }
      if (changed && now - lastUi.current > 120) { lastUi.current = now; setFrame((f) => f + 1); }
      raf.current = requestAnimationFrame(loop);
    };
    last.current = performance.now();
    raf.current = requestAnimationFrame(loop);
    return () => { if (raf.current !== null) cancelAnimationFrame(raf.current); };
  }, []);

  // Pause when the page loses focus, so the robot never drives on unattended.
  useEffect(() => {
    const away = () => { if (statusRef.current === "running") { setStatus("paused"); keys.current.clear(); touch.current = emptyTouch(); } };
    const vis = () => { if (document.hidden) away(); };
    window.addEventListener("blur", away); document.addEventListener("visibilitychange", vis);
    return () => { window.removeEventListener("blur", away); document.removeEventListener("visibilitychange", vis); };
  }, []);

  useEffect(() => { dirty.current = true; }, [camera, lite]);

  const run = () => {
    const c = compile(code, drive);
    if (!c.ok) { setError(c.error); setStatus("error"); sim.current = newSim(drive, [], teleop, effLimit); setFrame((f) => f + 1); dirty.current = true; return; }
    sim.current = newSim(drive, c.program, teleop, effLimit);
    sim.current.advance(0);
    setError(null); setStatus("running"); dirty.current = true;
    last.current = performance.now();
  };
  const pause = () => setStatus("paused");
  const resume = () => { last.current = performance.now(); setStatus("running"); };

  const pickExample = (id: string) => {
    const ex = SIM_EXAMPLES.find((e) => e.id === id);
    if (!ex) return;
    setExample(id); setCode(ex.code); setDrive(ex.drive); setTeleop(!!ex.teleop); setLimit(ex.teleop ? TELEOP_S : AUTO_S);
    fresh(ex.drive, !!ex.teleop);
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
  const a = arena.current;
  const pose = s?.robot.pose ?? START_POSES.auto;
  const lines = code.split("\n").length;
  const timeS = (s?.timeMs ?? 0) / 1000;
  const inAuto = teleop && matchAuto && timeS < AUTO_S;
  const phase = !teleop || inAuto ? t.phase.auto : t.phase.teleop;
  const left = teleop && matchAuto ? (inAuto ? AUTO_S - timeS : AUTO_S + TELEOP_S - timeS) : effLimit - timeS;
  const hud = useRef({ phase, clock: clock(left), points: a.total, label: t.practice });
  hud.current = { phase, clock: clock(left), points: a.total, label: t.practice };
  const scene = (): SceneState => ({ arena: arena.current, pose: sim.current?.robot.pose ?? START_POSES.auto, drive: sim.current?.robot.cfg.drive ?? drive, intakeOn: (sim.current?.intakePower ?? 0) > 0.1, model: robotModel.current, hud: hud.current });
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
          <select id={ids.drive} value={drive} onChange={(e) => setDrive(e.target.value as DriveKind)} className={`mt-1 ${field}`}>
            <option value="tank">{t.tank}</option><option value="mecanum">{t.mecanum}</option>
          </select>
        </div>
        <div>
          <label htmlFor={ids.mode} className={label}>{t.mode}</label>
          <select id={ids.mode} value={teleop ? "teleop" : "auto"} onChange={(e) => { const tel = e.target.value === "teleop"; setTeleop(tel); setLimit(tel ? TELEOP_S : AUTO_S); }} className={`mt-1 ${field}`}>
            <option value="auto">{t.auto}</option><option value="teleop">{t.teleop}</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor={ids.limit} className={label}>{t.timeLimit}</label>
            <select id={ids.limit} value={limit} disabled={teleop && matchAuto} onChange={(e) => setLimit(Number(e.target.value))} className={`mt-1 ${field} disabled:opacity-60`}>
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
        {teleop && (
          <label htmlFor={ids.match} className="flex items-center gap-2 text-sm text-fg-muted sm:col-span-2 lg:col-span-5">
            <input id={ids.match} type="checkbox" checked={matchAuto} onChange={(e) => setMatchAuto(e.target.checked)} className="h-4 w-4 accent-[#a78bfa]" />
            {t.matchAuto}
          </label>
        )}
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="order-2 lg:order-1">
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
          {error && (
            <p id={`${ids.code}-err`} role="alert" className="mt-2 rounded-2xl border border-accent/50 bg-accent-soft px-4 py-3 font-mono text-sm text-fg">
              {error.line > 0 && <span className="font-semibold">{fill(t.line, [error.line])}: </span>}{fill(t.errors[error.code], error.args)}
            </p>
          )}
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

        <div className="order-1 lg:order-2">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-44 flex-1">
              <label htmlFor={ids.cam} className={label}>{t.camera}</label>
              <select id={ids.cam} value={camera} onChange={(e) => setCamera(e.target.value as CameraMode)} className={`mt-1 ${field}`}>
                {CAMERA_MODES.map((m) => <option key={m} value={m}>{t.cameras[m]}</option>)}
              </select>
            </div>
            <label htmlFor={ids.lite} className="flex h-11 items-center gap-2 text-sm text-fg-muted">
              <input id={ids.lite} type="checkbox" checked={lite} onChange={(e) => setLite(e.target.checked)} className="h-4 w-4 accent-[#a78bfa]" />
              {t.lite}
            </label>
          </div>
          <div tabIndex={0} role="group" aria-label={`${t.field}. ${t.fieldDesc}${teleop ? ` ${t.keys}` : ""}`}
            onKeyDown={onFieldKey(true)} onKeyUp={onFieldKey(false)} onBlur={() => keys.current.clear()}
            className="relative mt-3 rounded-[24px] border border-line bg-ink-900 p-2 outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/60">
            <ArenaView scene={scene} mode={camera} lite={lite} label={t.fieldDesc} drawRef={draw} onOrbit={() => setCamera("orbit")} />
            <div aria-hidden className="pointer-events-none absolute left-4 top-4 flex flex-wrap gap-2 font-mono text-xs">
              <span className="rounded-full bg-ink-950/80 px-3 py-1 text-fg">{phase} {clock(left)}</span>
              <span className="rounded-full bg-ink-950/80 px-3 py-1 text-signal">{a.total}</span>
            </div>
          </div>
          {teleop && <div className="hidden pointer-coarse:block"><TouchPad state={touch} labels={t.touch} /></div>}
          <p className="mt-2 text-xs text-fg-subtle">{t.viewHint}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={run} className={buttonClass("primary")}><Play aria-hidden />{t.run}</button>
            {status === "running" && <button type="button" onClick={pause} className={buttonClass("secondary")}><Pause aria-hidden />{t.pause}</button>}
            {status === "paused" && <button type="button" onClick={resume} className={buttonClass("secondary")}><Play aria-hidden />{t.resume}</button>}
            <button type="button" onClick={() => fresh()} className={buttonClass("ghost")}><RotateCcw aria-hidden />{t.reset}</button>
          </div>
          <p className="mt-3 text-sm text-fg-muted" role="status" aria-live="polite">{t.status[status]}</p>
          <RobotLoader apply={applyModel} />
          <p className="mt-2 flex items-start gap-2 text-xs text-fg-subtle">
            <Gamepad2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>{t.keys}{padOn && <strong className="ml-1 text-signal">{t.gamepadOn}</strong>}</span>
          </p>

          <section aria-labelledby={`${ids.code}-field`} className="mt-4 rounded-[20px] border border-line bg-ink-850 p-4">
            <h3 id={`${ids.code}-field`} className="text-sm font-semibold text-fg">{t.fieldState}</h3>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs text-fg-muted">
              <dt>{t.clock}</dt><dd className="font-mono text-fg">{phase} {clock(left)} · {fmt(Math.round(timeS * 10) / 10)} s</dd>
              <dt>{t.practice}</dt><dd className="font-mono text-signal">{a.total} (HIVE {a.points.hive} · FLOWERS {a.points.flower})</dd>
              <dt>{t.held}</dt><dd className="font-mono text-fg">{a.held.length} / {INTAKE_CAPACITY}</dd>
              <dt>{t.intake}</dt><dd className="font-mono text-fg">{(s?.intakePower ?? 0) > 0.1 ? t.on : t.off}</dd>
              <dt>{t.launcher}</dt><dd className="font-mono text-fg">{Math.round((s?.launcherPower ?? 0.7) * 100)}%</dd>
              {a.hives.map((h) => (
                <div key={h.alliance} className="contents">
                  <dt>{t.hive[h.alliance]}</dt>
                  <dd className="text-fg">{upSide(h) > 0 ? t.upFar : t.upNear}; {fill(t.toFlip, [h.count, FLIP_THRESHOLD])}</dd>
                </div>
              ))}
              <dt>{t.flowers}</dt><dd className="font-mono text-fg">{a.flowers.map((f) => f.stack).join(" · ")}</dd>
            </dl>
            <p className="mt-2 text-xs text-fg-subtle">{t.tags}</p>
          </section>
        </div>
      </div>
    </div>
  );
}
