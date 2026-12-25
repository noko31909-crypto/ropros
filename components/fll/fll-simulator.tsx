"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { CheckCircle2, Circle, FilePlus2, Pause, Play, RotateCcw, X } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { buttonClass } from "@/components/ui/button";
import { fllMessages, missionName } from "@/lib/i18n/messages/fll";
import { FllSim, MATCH_S, MAX_FILES, compileProject, validFileName, type PyFile } from "@/lib/fll/sim/run";
import type { PyErr } from "@/lib/fll/sim/py";
import { FLL_EXAMPLES } from "@/lib/fll/sim/examples";
import { sensorAt } from "@/lib/fll/sim/missions";
import { FLL_CAMERA_MODES, type FllCameraMode } from "@/lib/fll/sim/scene";
import { PORTS } from "@/lib/fll/sim/robot";
import { PythonEditor } from "./python-editor";
import { TableView, type TableState } from "./table-view";

type UiStatus = "ready" | "running" | "paused" | "done" | "timeup" | "error";
const fill = (tpl: string, args: (string | number)[]) => tpl.replace(/\{(\d)\}/g, (_, i: string) => String(args[Number(i)] ?? ""));
const clock = (s: number) => { const t = Math.max(0, Math.ceil(s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };
const blank = () => new FllSim([]);

export function FllSimulator() {
  const t = useMessages(fllMessages);
  const ids = { ex: useId(), code: useId(), speed: useId(), cam: useId(), lite: useId(), file: useId() };
  const first = FLL_EXAMPLES[0]!;
  const [example, setExample] = useState(first.id);
  const [files, setFiles] = useState<PyFile[]>(first.files);
  const [active, setActive] = useState(0);
  const [adding, setAdding] = useState<string | null>(null);
  const [fileErr, setFileErr] = useState("");
  const cur = Math.min(active, files.length - 1);
  const code = files[cur]!.code;
  const setCode = (v: string) => setFiles((fs) => fs.map((f, i) => (i === cur ? { ...f, code: v } : f)));
  const [speed, setSpeed] = useState(1);
  const [status, setStatus] = useState<UiStatus>("ready");
  const [error, setError] = useState<PyErr | null>(null);
  const [, setFrame] = useState(0);
  const [camera, setCamera] = useState<FllCameraMode>("broadcast");
  const [lite, setLite] = useState(false);
  const sim = useRef<FllSim>(blank());
  const raf = useRef<number | null>(null);
  const last = useRef(0);
  const lastUi = useRef(0);
  const draw = useRef<(() => void) | null>(null);
  const dirty = useRef(true);
  const speedRef = useRef(1);
  speedRef.current = speed;
  const statusRef = useRef<UiStatus>("ready");
  statusRef.current = status;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator.hardwareConcurrency ?? 8) <= 2) setLite(true);
    const id = new URLSearchParams(window.location.search).get("example");
    const ex = FLL_EXAMPLES.find((e) => e.id === id);
    if (ex) { setExample(ex.id); setFiles(ex.files); setActive(0); }
  }, []);

  const fresh = useCallback(() => {
    sim.current = blank();
    setStatus("ready"); setError(null); setFrame((f) => f + 1); dirty.current = true;
  }, []);

  // One loop: advances the program while it runs, lets the robot and mission animations settle, redraws on change.
  useEffect(() => {
    const loop = (now: number) => {
      const s = sim.current;
      const dt = Math.min(50, now - last.current) * speedRef.current;
      last.current = now;
      let changed = false;
      if (statusRef.current !== "paused") {
        if (s.status === "running") {
          s.advance(dt);
          changed = true;
          if (s.status !== "running") { if (s.status === "error") { setError(s.error ?? null); setActive(s.error?.file ?? 0); } setStatus(s.status); }
        } else if (s.moving) { s.coast(dt); changed = true; }
      }
      if (changed || dirty.current) { draw.current?.(); dirty.current = false; }
      if (changed && now - lastUi.current > 120) { lastUi.current = now; setFrame((f) => f + 1); }
      raf.current = requestAnimationFrame(loop);
    };
    last.current = performance.now();
    raf.current = requestAnimationFrame(loop);
    return () => { if (raf.current !== null) cancelAnimationFrame(raf.current); };
  }, []);

  useEffect(() => {
    const away = () => { if (statusRef.current === "running") setStatus("paused"); };
    const vis = () => { if (document.hidden) away(); };
    window.addEventListener("blur", away); document.addEventListener("visibilitychange", vis);
    return () => { window.removeEventListener("blur", away); document.removeEventListener("visibilitychange", vis); };
  }, []);

  useEffect(() => { dirty.current = true; }, [camera, lite]);

  // Phones: long panels start folded so the table and the code stay close together.
  const folds = useRef<(HTMLDetailsElement | null)[]>([]);
  const fieldBox = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (window.matchMedia("(min-width: 1024px)").matches) folds.current.forEach((d) => { if (d) d.open = true; });
  }, []);

  const run = () => {
    const c = compileProject(files);
    if (!c.ok) { setError(c.error); setActive(c.error.file ?? 0); setStatus("error"); sim.current = blank(); setFrame((f) => f + 1); dirty.current = true; return; }
    sim.current = new FllSim(c.program, { files: c.files });
    sim.current.advance(0);
    if (sim.current.status === "error") { setError(sim.current.error ?? null); setActive(sim.current.error?.file ?? 0); setStatus("error"); }
    else if (sim.current.status !== "running") setStatus(sim.current.status);
    else { setError(null); setStatus("running"); }
    dirty.current = true;
    last.current = performance.now();
    // When Run is pressed from the editor on a phone, bring the table back into view.
    const box = fieldBox.current?.getBoundingClientRect();
    if (box && (box.bottom < 80 || box.top > window.innerHeight - 80)) {
      fieldBox.current?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  };
  const pickExample = (id: string) => {
    const ex = FLL_EXAMPLES.find((e) => e.id === id);
    if (!ex) return;
    setExample(id); setFiles(ex.files); setActive(0); setAdding(null); setFileErr(""); fresh();
  };

  const addFile = () => {
    const name = (adding ?? "").trim().replace(/\.py$/, "");
    if (files.length >= MAX_FILES) return setFileErr(fill(t.files.max, [MAX_FILES]));
    if (!validFileName(name)) return setFileErr(t.files.badName);
    if (files.some((f) => f.name === name)) return setFileErr(t.files.exists);
    setFiles((fs) => [...fs, { name, code: "" }]); setActive(files.length); setAdding(null); setFileErr("");
  };
  const removeFile = (i: number) => {
    if (i === 0 || !window.confirm(fill(t.files.confirmRemove, [`${files[i]!.name}.py`]))) return;
    setFiles((fs) => fs.filter((_, j) => j !== i)); setActive(0); setError(null);
  };
  const errFile = error?.file ?? 0;

  const s = sim.current;
  const w = s.world;
  const pose = s.robot.pose;
  const left = MATCH_S - s.timeMs / 1000;
  const hud = { clock: clock(left), points: s.points, label: t.practice };
  const hudRef = useRef(hud);
  hudRef.current = hud;
  const scene = (): TableState => {
    const cur = sim.current;
    return { world: cur.world, pose: cur.robot.pose, motors: cur.robot.motors.map((m) => m.pos), hud: hudRef.current };
  };
  const [sx, sy] = s.robot.sensorXY();
  const reading = sensorAt(sx, sy);
  const errText = error ? fill(t.errors[error.code], error.code === "unknownName" ? [error.args[0] ?? "", error.args[1] === "import" ? t.importHint : ""] : error.args) : "";
  const field = "h-11 w-full rounded-xl border border-line bg-ink-900 px-3 text-fg focus:border-accent focus:outline-none";
  const label = "block text-sm text-fg-muted";
  const solved = w.missions.filter((m) => m.done).length;
  const fold = "group rounded-[20px] border border-line bg-ink-850 [&_summary::-webkit-details-marker]:hidden";
  const summary = "flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 py-2 text-sm font-semibold text-fg";
  const chevron = <span aria-hidden className="text-fg-subtle transition-transform group-open:rotate-90">›</span>;
  const pauseBtn = status === "running"
    ? <button type="button" onClick={() => setStatus("paused")} className={buttonClass("secondary")}><Pause aria-hidden />{t.pause}</button>
    : status === "paused"
      ? <button type="button" onClick={() => { last.current = performance.now(); setStatus("running"); }} className={buttonClass("secondary")}><Play aria-hidden />{t.resume}</button>
      : null;

  return (
    <div className="mt-8">
      <div className="grid grid-cols-2 gap-3 rounded-[28px] border border-line bg-ink-850 p-4 sm:p-5 lg:grid-cols-4">
        <div className="col-span-2">
          <label htmlFor={ids.ex} className={label}>{t.examplesLabel}</label>
          <select id={ids.ex} value={example} onChange={(e) => pickExample(e.target.value)} className={`mt-1 ${field}`}>
            {FLL_EXAMPLES.map((ex) => <option key={ex.id} value={ex.id}>{t.examples[ex.id] ?? ex.id}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={ids.speed} className={label}>{t.speed}</label>
          <select id={ids.speed} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className={`mt-1 ${field}`}>
            <option value={1}>1×</option><option value={2}>2×</option><option value={4}>4×</option>
          </select>
        </div>
        <div>
          <label htmlFor={ids.cam} className={label}>{t.camera}</label>
          <select id={ids.cam} value={camera} onChange={(e) => setCamera(e.target.value as FllCameraMode)} className={`mt-1 ${field}`}>
            {FLL_CAMERA_MODES.map((m) => <option key={m} value={m}>{t.cameras[m]}</option>)}
          </select>
        </div>
        <p className="col-span-2 text-xs text-fg-subtle lg:col-span-4">{t.reviewed}</p>
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="order-2 lg:order-1">
          <label htmlFor={ids.code} className="block font-semibold text-fg">{t.editor}</label>
          <p className="mt-1 text-xs text-fg-subtle pointer-coarse:hidden">{t.editorHint}</p>
          <p className="mt-1 hidden text-xs text-fg-subtle pointer-coarse:block">{t.touch.hint}</p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5" role="group" aria-label={t.files.label}>
            {files.map((f, i) => (
              <span key={f.name} className={`flex items-center rounded-xl border ${i === cur ? "border-accent bg-accent-soft text-fg" : "border-line bg-ink-900 text-fg-muted"}`}>
                <button type="button" aria-pressed={i === cur} onClick={() => setActive(i)}
                  className={`h-11 touch-manipulation px-3 font-mono text-sm ${error && errFile === i ? "text-accent underline decoration-wavy" : ""}`}>{f.name}.py</button>
                {i > 0 && i === cur && (
                  <button type="button" onClick={() => removeFile(i)} aria-label={fill(t.files.remove, [`${f.name}.py`])}
                    className="flex h-11 w-9 items-center justify-center text-fg-subtle hover:text-fg"><X className="h-4 w-4" aria-hidden /></button>
                )}
              </span>
            ))}
            {adding === null && files.length < MAX_FILES && (
              <button type="button" onClick={() => { setAdding(""); setFileErr(""); }} className={`${buttonClass("ghost")} touch-manipulation`}><FilePlus2 aria-hidden />{t.files.add}</button>
            )}
          </div>
          {adding !== null && (
            <form className="mt-2 flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); addFile(); }}>
              <label htmlFor={ids.file} className="sr-only">{t.files.name}</label>
              <span className="flex min-w-0 flex-1 items-center rounded-xl border border-line bg-ink-900 pr-3 focus-within:border-accent">
                <input id={ids.file} autoFocus value={adding} onChange={(e) => setAdding(e.target.value)} placeholder="arm" maxLength={27}
                  autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-describedby={fileErr ? `${ids.file}-e` : undefined}
                  className="h-11 min-w-0 flex-1 bg-transparent px-3 font-mono text-fg outline-none" />
                <span className="font-mono text-fg-subtle">.py</span>
              </span>
              <button type="submit" className={buttonClass("secondary")}>{t.files.create}</button>
              <button type="button" onClick={() => { setAdding(null); setFileErr(""); }} className={buttonClass("ghost")}>{t.files.cancel}</button>
              {fileErr && <p id={`${ids.file}-e`} role="alert" className="w-full text-xs text-accent">{fileErr}</p>}
            </form>
          )}
          {files.length > 1 && <p className="mt-2 text-xs text-fg-subtle">{t.files.note}</p>}
          <PythonEditor key={files[cur]!.name} id={ids.code} value={code} onChange={setCode} onRun={run} errorLine={error && errFile === cur ? error.line || undefined : undefined} describedBy={error ? `${ids.code}-err` : undefined}
            keys={{ label: t.touch.keys, indent: t.touch.indent, outdent: t.touch.outdent }} />
          {error && (
            <p id={`${ids.code}-err`} role="alert" className="mt-2 rounded-2xl border border-accent/50 bg-accent-soft px-4 py-3 font-mono text-sm text-fg">
              {error.line > 0 && <span className="font-semibold">{files.length > 1 ? fill(t.files.at, [`${files[errFile]?.name ?? "main"}.py`, error.line]) : fill(t.line, [error.line])}: </span>}{errText}
            </p>
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <section aria-labelledby={`${ids.code}-con`} className="rounded-[20px] border border-line bg-ink-850 p-4">
              <h3 id={`${ids.code}-con`} className="text-sm font-semibold text-fg">{t.console}</h3>
              {s.console.length > 0
                ? <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap font-mono text-xs leading-5 text-signal">{s.console.slice(-40).join("\n")}</pre>
                : <p className="mt-2 text-xs text-fg-subtle">{t.consoleEmpty}</p>}
            </section>
            <details ref={(el) => { folds.current[0] = el; }} className={fold}>
              <summary className={summary}>{t.state}{chevron}</summary>
              <dl className="grid px-4 pb-4 grid-cols-2 gap-x-3 gap-y-1 font-mono text-xs text-fg-muted">
                <dt>{t.x} / {t.y}</dt><dd className="text-fg">{Math.round(pose.x * 1000)} / {Math.round(pose.y * 1000)} mm</dd>
                <dt>{t.yaw}</dt><dd className="text-fg">{s.robot.yawDeci()}</dd>
                {s.robot.motors.map((m, i) => (
                  <div key={i} className="contents"><dt>{t.encoders} {PORTS[i]}</dt><dd className="text-fg">{Math.round(m.pos)}°</dd></div>
                ))}
                <dt>{t.sensor}</dt><dd className="text-fg">{t.colors[String(reading.color)]} · {t.reflection} {reading.reflection}</dd>
              </dl>
            </details>
          </div>
          <details ref={(el) => { folds.current[1] = el; }} className={`mt-4 ${fold}`}>
            <summary className={summary}>{t.robotTitle}{chevron}</summary>
            <p className="px-4 pb-4 text-xs leading-5 text-fg-muted">{t.robotDesc}</p>
          </details>
          <details ref={(el) => { folds.current[3] = el; }} className={`mt-4 ${fold}`}>
            <summary className={summary}>{t.libs.title}{chevron}</summary>
            <div className="px-4 pb-4 text-xs leading-5 text-fg-muted">
              <p>{t.libs.intro}</p>
              <dl className="mt-2 grid gap-1">
                {(Object.keys(t.libs.items) as (keyof typeof t.libs.items)[]).map((k) => (
                  <div key={k} className="flex flex-wrap gap-x-2"><dt className="font-mono text-fg">{k}</dt><dd>{t.libs.items[k]}</dd></div>
                ))}
              </dl>
              <p className="mt-2">{t.libs.own}</p>
            </div>
          </details>
        </div>

        <div className="order-1 lg:order-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label htmlFor={ids.lite} className="flex h-11 items-center gap-2 text-sm text-fg-muted">
              <input id={ids.lite} type="checkbox" checked={lite} onChange={(e) => setLite(e.target.checked)} className="h-4 w-4 accent-[#a78bfa]" />
              {t.lite}
            </label>
          </div>
          <div ref={fieldBox} role="group" aria-label={`${t.field}. ${t.fieldDesc}`} className="relative mt-1 scroll-mt-20 rounded-[24px] border border-line bg-ink-900 p-2">
            <TableView scene={scene} mode={camera} lite={lite} label={t.fieldDesc} drawRef={draw} onOrbit={() => setCamera("orbit")} />
            <div aria-hidden className="pointer-events-none absolute left-4 top-4 flex flex-wrap gap-2 font-mono text-xs">
              <span className="rounded-full bg-ink-950/80 px-3 py-1 text-fg">{clock(left)}</span>
              <span className="rounded-full bg-ink-950/80 px-3 py-1 text-signal">{s.points}</span>
            </div>
          </div>
          <p className="mt-2 text-xs text-fg-subtle">{t.viewHint}</p>
          <div className="mt-3 hidden flex-wrap gap-2 lg:flex">
            <button type="button" onClick={run} className={buttonClass("primary")}><Play aria-hidden />{t.run}</button>
            {pauseBtn}
            <button type="button" onClick={fresh} className={buttonClass("ghost")}><RotateCcw aria-hidden />{t.reset}</button>
          </div>
          <p className="mt-3 text-sm text-fg-muted" role="status" aria-live="polite">{t.status[status]}</p>

          <details ref={(el) => { folds.current[2] = el; }} className={`mt-4 ${fold}`}>
            <summary className={summary}>
              <span className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
                {t.missionsTitle}
                <span className="font-mono text-xs font-normal text-signal">{fill(t.touch.solved, [solved, w.missions.length])} · {t.practice}: {s.points}</span>
              </span>
              {chevron}
            </summary>
            <div className="px-4 pb-4">
            <ul className="grid gap-1.5 text-xs sm:grid-cols-2">
              {w.missions.map((m) => {
                const avoidLive = m.def.kind === "avoid" && !w.finished;
                return (
                  <li key={m.def.id} className="flex items-start gap-2">
                    {m.done ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-signal" aria-hidden /> : <Circle className="mt-0.5 h-4 w-4 shrink-0 text-fg-subtle" aria-hidden />}
                    <span className="min-w-0">
                      <span className="font-mono text-fg-subtle">{String(m.def.id).padStart(2, "0")}</span>{" "}
                      <span className="text-fg">{missionName(m.def.id)}</span>{" "}
                      <span className="text-fg-muted">— {avoidLive ? (m.touched ? t.touched : t.intact) : m.done ? t.done : t.open}</span>
                      <span className="block text-fg-subtle">{t.kinds[m.def.kind]}{m.def.dock ? ` · ${t.dock[m.def.dock]}` : ""}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
            <p className="mt-3 text-xs leading-5 text-fg-subtle">{t.missionsNote}</p>
            <p className="mt-2 text-xs leading-5 text-fg-subtle">{t.omitted}</p>
            </div>
          </details>
        </div>
      </div>

      {/* Phones and tablets: the run controls stay just above the tab bar (h-16 + border) while the code is edited. */}
      <div role="group" aria-label={t.touch.controls}
        className="sticky bottom-[calc(4rem+1px+env(safe-area-inset-bottom,0px))] z-30 mt-6 mb-2 flex items-center gap-2 rounded-2xl border border-line bg-ink-950/95 px-3 py-2 shadow-lg shadow-black/40 backdrop-blur lg:hidden">
        <button type="button" onClick={run} className={`${buttonClass("primary")} touch-manipulation`}><Play aria-hidden />{t.run}</button>
        {pauseBtn}
        <button type="button" onClick={fresh} aria-label={t.reset} className={`${buttonClass("ghost")} touch-manipulation`}><RotateCcw aria-hidden /><span className="hidden sm:inline">{t.reset}</span></button>
        <span aria-hidden className="ml-auto shrink-0 text-right font-mono text-xs leading-4">
          <span className="block text-fg">{clock(left)}</span><span className="block text-signal">{s.points}</span>
        </span>
      </div>
    </div>
  );
}
