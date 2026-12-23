"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Layers, Minus, Play, Plus, RotateCcw, Tag, Volume2, VolumeX } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { roverMessages } from "@/lib/i18n/messages/rover";
import { KIT, PIN, STEPS, TASKS, TIMELINES, WIRES, stepIndex, type KitId, type StepId } from "@/lib/workshop/rover/data";
import { ALL_TASKS, FRESH_ROVER, readRover, writeRover, type RoverSaved } from "@/lib/workshop/rover/save";
import { explored } from "@/lib/workshop/rover/sim";
import { START, type DriveMode, RoverStage, type RoverState } from "@/lib/workshop/rover/stage";
import { play } from "@/lib/workshop/sound";
import { DrivePad } from "../drive-pad";
import { Player, SceneButton, StepStrip } from "../player";
import { SceneView, type SceneLabel } from "../scene-view";
import { DrivePanel } from "./drive-panel";
import { StepPanel } from "./step-panel";

const GOAL = 0.6, MAX_LOG = 80;

/** The rover build on /workshop: the scene, its player, the steps and the test drive. `catalog` maps a row to its parts-catalog id. */
export function RoverBuilder({ catalog, source }: { catalog: Partial<Record<KitId, string>>; source: string }) {
  const t = useMessages(roverMessages);
  const stage = useRef<RoverStage | null>(null);
  const [saved, setSaved] = useState<RoverSaved>(FRESH_ROVER);
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [ended, setEnded] = useState(false);
  const [task, setTask] = useState(-1);
  const [speed, setSpeed] = useState(1);
  const [apart, setApart] = useState(false);
  const [labelsOn, setLabelsOn] = useState(true);
  const [wide, setWide] = useState(false);
  const [sound, setSound] = useState(false);
  const [kit, setKit] = useState<KitId | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const [pinKey, setPinKey] = useState("");
  const [mode, setMode] = useState<DriveMode>("stop");
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const [pwm, setPwm] = useState(200);
  const [top, setTop] = useState(false);
  const [layout, setLayout] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const step = saved.step, at = stepIndex(step), driving = step === "drive", text = t.steps[step];
  const scrub = useRef<HTMLInputElement | null>(null);
  const hud = useRef<Record<string, HTMLSpanElement | null>>({});
  const onDraw = useRef<(() => void) | null>(null);
  const seen = useRef(0);

  useEffect(() => {
    const s = readRover(), hash = STEPS.find((x) => `#${x}` === window.location.hash);
    setSaved(hash ? { ...s, step: hash } : s); setLoaded(true);
    const mq = window.matchMedia("(min-width: 1024px)"), on = () => setWide(mq.matches);
    on(); mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  useEffect(() => { if (loaded) writeRover(saved); }, [loaded, saved]);

  const go = useCallback((s: StepId) => {
    setSaved((v) => ({ ...v, step: s }));
    setPlaying(true); setEnded(false); setTask(-1); setApart(false); setKit(null); setHover(null); setPinned(null); setMode("stop"); setStick({ x: 0, y: 0 }); setTop(false);
    window.history.replaceState(null, "", `#${s}`);
  }, []);
  const move = useCallback((d: number) => { const s = STEPS[at + d]; if (s) go(s); }, [at, go]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const el = e.target;
      if (mode === "manual" || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || (el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT|PRE)$/.test(el.tagName)))) return;
      if (e.key === "ArrowRight") { e.preventDefault(); move(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); move(-1); }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [mode, move]);

  const pinName = useCallback((id: string) => { const p = PIN[id]!; return `${t.owners[p.owner]} ${p.label}`; }, [t]);
  const wire = hover ?? pinned;
  const state = useMemo<RoverState>(() => ({ ...START, step, playing, speed, explode: apart ? 1 : 0, kit, wires: wire === null ? null : [wire], drive: mode, stick, pwm, top, tune: saved.tune }), [step, playing, speed, apart, kit, wire, mode, stick, pwm, top, saved.tune]);
  const labels = useMemo<SceneLabel[]>(() => (step === "parts"
    ? KIT.filter((k) => k === kit || (labelsOn && wide)).map((k) => ({ kind: "kit", id: k, text: t.kit[k].name, hot: k === kit }))
    : labelsOn && pinKey ? pinKey.split("|").map((id) => ({ kind: "pin", id, text: PIN[id]!.label, hot: true })) : []), [step, kit, labelsOn, wide, pinKey, t]);

  const frame = () => {
    const s = stage.current;
    if (!s) return;
    if (!driving) {
      if (scrub.current && document.activeElement !== scrub.current) scrub.current.value = String(s.time / s.total);
      if (s.task !== task) setTask(s.task);
      const key = s.pins().join("|");
      if (key !== pinKey) setPinKey(key);
      return;
    }
    const w = s.rover, h = hud.current, put = (k: string, v: string) => { const el = h[k]; if (el && el.textContent !== v) el.textContent = v; };
    put("cm", w.cm === 0 ? "…" : w.cm === 999 ? t.drive.none : `${w.cm} ${t.drive.cm}`);
    put("pwm", `${Math.round(w.left)}/${Math.round(w.right)}`);
    put("bumps", String(w.bumps));
    const now = performance.now();
    if (now - seen.current > 250) {
      seen.current = now;
      const share = explored(w, s.obstacles);
      put("floor", `${Math.round(share * 100)}%`);
      if (share >= GOAL && w.bumps === 0 && !saved.goal) { setSaved((v) => ({ ...v, goal: true })); if (sound) play("win"); }
    }
    onDraw.current?.();
  };

  const playOrPause = () => {
    const s = stage.current;
    if (playing && !ended) { setPlaying(false); return; }
    s?.seek(s.time >= s.total - 0.05 ? 0 : s.time);
    setEnded(false); setPlaying(true);
  };
  const replay = (k: number) => { setPinned(null); setApart(false); stage.current?.replay(k); setEnded(false); setPlaying(true); };
  const pinWire = (i: number) => {
    if (pinned === i) { setPinned(null); return; }
    const s = stage.current, clip = TIMELINES[step].wires.get(i);
    if (s && clip && s.time < clip.t0 + clip.dur) { s.seek(s.total); setPlaying(false); }
    setPinned(i);
  };
  const again = (n = layout) => { stage.current?.resetRover(n); setLayout(n); setLog([]); setMode("stop"); setStick({ x: 0, y: 0 }); };
  const full = (s: StepId) => TASKS[s] > 0 && Array.from({ length: TASKS[s] }, (_, i) => saved.done.includes(`${s}:${i}`)).every(Boolean);
  const finished = (s: StepId) => (s === "parts" ? saved.kit.length === KIT.length : s === "drive" ? saved.goal : full(s));
  const chosen = step === "parts" && kit ? t.kit[kit] : null;
  const caption = chosen ? `${chosen.name}. ${chosen.why}` : !driving && task >= 0 ? text.tasks[task] : null;

  return (
    <div className="mt-6 flex flex-col gap-4 lg:grid lg:h-[clamp(620px,calc(100svh-7rem),880px)] lg:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="contents lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col lg:gap-3">
        <div className="sticky top-[4.5rem] z-20 h-[46svh] min-h-[300px] overflow-hidden rounded-[28px] border border-line bg-[#e9e9ec] max-lg:shadow-[0_10px_24px_-18px_rgba(0,0,0,.5)] lg:relative lg:top-0 lg:z-auto lg:h-auto lg:min-h-0 lg:flex-1">
          {failed ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 bg-ink-850 p-6 text-center"><p className="font-semibold text-fg">{t.noGl.title}</p><p className="max-w-md text-sm text-fg-muted">{t.noGl.body}</p></div>
          ) : (
            <SceneView create={RoverStage.create} state={state} inset={driving || !TASKS[step] ? [8, 8] : wide ? [14, 72] : [10, 112]} labels={labels} label={t.scene(text.title)} stageRef={stage} onReady={() => setReady(true)} onFail={() => setFailed(true)}
              events={{
                frame, end: () => { setPlaying(false); setEnded(true); }, kit: setKit, land: (w) => { if (sound) play(w === "wire" ? "plug" : "snap"); },
                print: (l) => setLog((v) => [...v.slice(1 - MAX_LOG), l]),
              }}>
              {!ready && <p className="absolute inset-0 flex items-center justify-center text-sm text-[#4a4a56]">{t.loading}</p>}
              {driving && (
                <dl className="pointer-events-none absolute left-3 right-[3.75rem] top-3 grid grid-cols-4 gap-1 sm:right-auto sm:gap-1.5">
                  {([["cm", t.drive.distance], ["pwm", t.drive.pwm], ["bumps", t.drive.bumps], ["floor", t.drive.floor]] as const).map(([k, name]) => (
                    <div key={k} className="min-w-0 rounded-xl bg-white/90 px-2 py-1.5 sm:min-w-[6.5rem] sm:px-3">
                      <dt className="truncate text-[10px] text-[#55555f] sm:text-xs">{name}</dt><dd className="whitespace-nowrap font-mono text-[11px] font-semibold leading-5 text-[#16161b] sm:text-base"><span ref={(el) => { hud.current[k] = el; }}>0</span></dd>
                    </div>
                  ))}
                </dl>
              )}
              <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5">
                <SceneButton className="max-lg:hidden" label={t.view.zoomIn} onClick={() => stage.current?.zoomBy(1.25)}><Plus /></SceneButton>
                <SceneButton className="max-lg:hidden" label={t.view.zoomOut} onClick={() => stage.current?.zoomBy(0.8)}><Minus /></SceneButton>
                <SceneButton label={t.view.reset} onClick={() => stage.current?.resetCamera()}><RotateCcw /></SceneButton>
                {!driving && step !== "parts" && <SceneButton label={apart ? t.view.collapse : t.view.explode} pressed={apart} onClick={() => setApart(!apart)}><Layers /></SceneButton>}
                {!driving && <SceneButton className="max-lg:hidden" label={t.view.labels} pressed={labelsOn} onClick={() => setLabelsOn(!labelsOn)}><Tag /></SceneButton>}
                <SceneButton className="max-lg:hidden" label={sound ? t.view.soundOff : t.view.soundOn} pressed={sound} onClick={() => { setSound(!sound); if (!sound) play("plug"); }}>{sound ? <Volume2 /> : <VolumeX />}</SceneButton>
              </div>
              {driving && mode === "manual" && <div className="absolute bottom-3 left-3 z-10 sm:bottom-5 sm:left-5"><DrivePad label={t.drive.stick} disabled={false} onStick={(x, y) => setStick({ x, y })} /></div>}
              {driving && mode === "stop" && ready && (
                <div className="absolute inset-x-0 bottom-4 flex justify-center px-4"><button type="button" onClick={() => setMode("sketch")} className="btn btn-primary shadow-lg"><Play aria-hidden />{t.drive.sketch}</button></div>
              )}
              {caption && (
                <p key={caption} className={`pointer-events-none absolute inset-x-3 line-clamp-2 rounded-2xl bg-white/90 px-3.5 py-2 text-xs leading-snug sm:text-[13px] text-[#26262e] sm:inset-x-auto sm:left-5 sm:max-w-md ${TASKS[step] ? "bottom-[3.9rem]" : "bottom-3 sm:bottom-5"} ${chosen ? "" : "lg:hidden"}`}>
                  {!chosen && <span className="mr-1.5 font-mono font-semibold text-[#6d28d9]">{task + 1}/{TASKS[step]}</span>}{caption}
                </p>
              )}
              {TASKS[step] > 0 && <Player scrub={scrub} playing={playing} ended={ended} speed={speed} marks={TIMELINES[step].tasks.slice(1).map((x) => x.t0 / TIMELINES[step].total)} toggle={playOrPause} setSpeed={setSpeed}
                seek={(k) => { const s = stage.current; if (!s) return; s.seek(k * s.total); setPlaying(false); setEnded(false); }} />}
            </SceneView>
          )}
        </div>

        <StepStrip at={at} go={(i) => go(STEPS[i]!)} steps={STEPS.map((x) => ({ id: x, short: t.steps[x].short, done: finished(x), image: `/workshop/steps/${x}.webp` }))} />
      </div>

      <section aria-label={text.title} className="flex min-w-0 flex-col overflow-hidden rounded-[28px] border border-line bg-ink-850 lg:min-h-0">
        <div key={step} className="min-h-0 flex-1 p-5 lg:overflow-y-auto">
          <div className="flex items-start gap-3.5">
            <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-base font-semibold text-ink-950">{at + 1}</span>
            <div className="min-w-0"><h2 className="text-xl font-semibold leading-tight text-fg">{text.title}</h2><p className="mt-0.5 text-xs text-fg-subtle">{t.step(at + 1, STEPS.length)}. {t.progress(saved.done.length, ALL_TASKS.length)}</p></div>
          </div>
          <p className="mt-4 text-[15px] leading-relaxed text-fg-muted">{text.intro}</p>
          {driving ? (
            <DrivePanel stage={stage} onDraw={onDraw} source={source} mode={mode} setMode={setMode} pwm={pwm} setPwm={setPwm} top={top} setTop={setTop} tune={saved.tune} setTune={(tune) => setSaved((v) => ({ ...v, tune }))}
              goal={saved.goal} log={log} clearLog={() => setLog([])} again={() => again()} nextLayout={() => again(layout + 1)} live={!failed} />
          ) : (
            <StepPanel step={step} task={task} catalog={catalog} source={source} saved={saved} setSaved={setSaved} kit={kit} setKit={setKit} replay={replay} live={!failed}
              wire={wire} pinned={pinned} hoverWire={setHover} pinWire={pinWire} pinName={pinName} wires={WIRES.flatMap((w, i) => (w.step === step ? [i] : []))} />
          )}
        </div>
        <div className="flex items-center gap-2 border-t border-line p-3.5">
          <button type="button" disabled={at === 0} onClick={() => move(-1)} className="btn btn-secondary"><ArrowLeft aria-hidden />{t.back}</button>
          {at < STEPS.length - 1
            ? <button type="button" onClick={() => move(1)} className="btn btn-primary ml-auto min-w-0"><span className="truncate">{t.next(t.steps[STEPS[at + 1]!].short)}</span><ArrowRight aria-hidden /></button>
            : <button type="button" onClick={() => { setSaved((v) => ({ ...v, done: [] })); go("parts"); }} className="btn btn-ghost ml-auto"><RotateCcw aria-hidden />{t.restart}</button>}
        </div>
      </section>
    </div>
  );
}
