"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Minus, Play, Plus, RotateCcw, Square, Tag, Volume2, VolumeX } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { benchMessages } from "@/lib/i18n/messages/bench";
import { roverMessages } from "@/lib/i18n/messages/rover";
import { timelineOf, type Plan } from "@/lib/workshop/bench/plan";
import { FRESH_BENCH, readBench, writeBench, type BenchSaved } from "@/lib/workshop/bench/save";
import { BenchStage, type BenchState, type Program } from "@/lib/workshop/bench/stage";
import type { BuildWords } from "@/lib/workshop/bench/words";
import { play } from "@/lib/workshop/sound";
import { Player, SceneButton, StepStrip } from "../player";
import { SceneView, type SceneLabel } from "../scene-view";
import { BenchPanel, type Source } from "./bench-panel";

/** A guide's build, generated from its parts and wires: the scene, its player and the steps. Render it with `key={slug}`. */
export function BenchBuilder({ slug, plan, words, program, source }: { slug: string; plan: Plan; words: BuildWords; program: Program; source: Source }) {
  const t = useMessages(roverMessages), tb = useMessages(benchMessages);
  const stage = useRef<BenchStage | null>(null), scrub = useRef<HTMLInputElement | null>(null);
  const [saved, setSaved] = useState<BenchSaved>(FRESH_BENCH);
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [ended, setEnded] = useState(false);
  const [task, setTask] = useState(-1);
  const [speed, setSpeed] = useState(1);
  const [labelsOn, setLabelsOn] = useState(true);
  const [wide, setWide] = useState(false);
  const [sound, setSound] = useState(false);
  const [group, setGroup] = useState<string | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [pinned, setPinned] = useState<number | null>(null);
  const [active, setActive] = useState("");
  const counts = useMemo(() => plan.steps.map((s) => s.tasks.length), [plan]), kit = useMemo(() => words.rows.map((r) => r.id), [words]);
  const at = saved.step, kind = plan.steps[at]!.kind, text = words.steps[at]!, run = kind === "run", last = plan.steps.length - 1;

  useEffect(() => {
    const s = readBench(slug, counts, kit), n = Number(/^#step-(\d+)$/.exec(window.location.hash)?.[1]);
    setSaved(n >= 1 && n <= counts.length ? { ...s, step: n - 1 } : s); setLoaded(true);
    const mq = window.matchMedia("(min-width: 1024px)"), on = () => setWide(mq.matches);
    on(); mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [slug, counts, kit]);
  useEffect(() => { if (loaded) writeBench(slug, saved); }, [slug, loaded, saved]);

  const go = useCallback((n: number) => {
    if (n < 0 || n > last) return;
    setSaved((v) => ({ ...v, step: n }));
    setPlaying(true); setEnded(false); setTask(-1); setGroup(null); setHover(null); setPinned(null);
    window.history.replaceState(null, "", `#step-${n + 1}`);
  }, [last]);
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const el = e.target;
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || (el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT|PRE)$/.test(el.tagName)))) return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(at + 1); } else if (e.key === "ArrowLeft") { e.preventDefault(); go(at - 1); }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [at, go]);

  const wire = hover ?? pinned, line = useMemo(() => timelineOf(plan, at), [plan, at]);
  const state = useMemo<BenchState>(() => ({ step: at, playing, speed, group, wires: wire === null ? null : [wire] }), [at, playing, speed, group, wire]);
  const labels = useMemo<SceneLabel[]>(() => (kind === "parts"
    ? words.rows.filter((r) => r.id === group || (labelsOn && wide)).map((r) => ({ kind: "group", id: r.id, text: r.qty > 1 ? `${r.name} ×${r.qty}` : r.name, hot: r.id === group }))
    : labelsOn && active ? active.split("|").flatMap((i) => { const w = words.wires[Number(i)]!; return [{ kind: "pin", id: `${i}a`, text: w.pa, hot: true }, { kind: "pin", id: `${i}b`, text: w.pb, hot: true }]; }) : []), [kind, words, group, labelsOn, wide, active]);

  const frame = () => {
    const s = stage.current;
    if (!s) return;
    if (scrub.current && document.activeElement !== scrub.current && s.total > 0) scrub.current.value = String(s.time / s.total);
    if (s.task !== task) setTask(s.task);
    const key = s.active().join("|");
    if (key !== active) setActive(key);
  };
  const toggle = () => {
    if (playing && !ended) { setPlaying(false); return; }
    const s = stage.current;
    s?.seek(s.time >= s.total - 0.05 ? 0 : s.time);
    setEnded(false); setPlaying(true);
  };
  const replay = (k: number) => { setPinned(null); stage.current?.replay(k); setEnded(false); setPlaying(true); };
  const pinWire = (i: number) => {
    if (pinned === i) { setPinned(null); return; }
    const s = stage.current, clip = line.wires[i];
    if (s && clip && s.time < clip.t0 + clip.dur) { s.seek(s.total); setPlaying(false); }
    setPinned(i);
  };
  const tasks = counts.reduce((n, v) => n + v, 0);
  const finished = (i: number) => (plan.steps[i]!.kind === "parts" ? saved.kit.length === kit.length : counts[i]! > 0 ? Array.from({ length: counts[i]! }, (_, k) => saved.done.includes(`${i}:${k}`)).every(Boolean) : saved.done.length === tasks);
  const chosen = kind === "parts" && group ? words.rows.find((r) => r.id === group) : undefined;
  const caption = chosen ? `${chosen.name}. ${chosen.why}` : task >= 0 ? text.tasks[task] : null, player = counts[at]! > 0;

  return (
    <div className="mt-6 flex flex-col gap-4 lg:grid lg:h-[clamp(620px,calc(100svh-7rem),880px)] lg:grid-cols-[minmax(0,1fr)_25rem]">
      <div className="contents lg:flex lg:min-h-0 lg:min-w-0 lg:flex-col lg:gap-3">
        <div className="sticky top-[4.5rem] z-20 h-[46svh] min-h-[300px] overflow-hidden rounded-[28px] border border-line bg-[#e9e9ec] max-lg:shadow-[0_10px_24px_-18px_rgba(0,0,0,.5)] lg:relative lg:top-0 lg:z-auto lg:h-auto lg:min-h-0 lg:flex-1">
          {failed ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 bg-ink-850 p-6 text-center"><p className="font-semibold text-fg">{t.noGl.title}</p><p className="max-w-md text-sm text-fg-muted">{t.noGl.body}</p></div>
          ) : (
            <SceneView create={(cv, o) => BenchStage.create(cv, plan, program, o)} state={state} inset={!player ? [8, 8] : wide ? [14, 72] : [10, 112]} labels={labels} label={t.scene(text.title)} stageRef={stage}
              onReady={() => setReady(true)} onFail={() => setFailed(true)} events={{ frame, end: () => { if (player) { setPlaying(false); setEnded(true); } }, group: setGroup, land: (w) => { if (sound) play(w === "wire" ? "plug" : "snap"); } }}>
              {!ready && <p className="absolute inset-0 flex items-center justify-center text-sm text-[#4a4a56]">{t.loading}</p>}
              <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5">
                <SceneButton className="max-lg:hidden" label={t.view.zoomIn} onClick={() => stage.current?.zoomBy(1.25)}><Plus /></SceneButton>
                <SceneButton className="max-lg:hidden" label={t.view.zoomOut} onClick={() => stage.current?.zoomBy(0.8)}><Minus /></SceneButton>
                <SceneButton label={t.view.reset} onClick={() => stage.current?.resetCamera()}><RotateCcw /></SceneButton>
                {!run && <SceneButton className="max-lg:hidden" label={t.view.labels} pressed={labelsOn} onClick={() => setLabelsOn(!labelsOn)}><Tag /></SceneButton>}
                <SceneButton className="max-lg:hidden" label={sound ? t.view.soundOff : t.view.soundOn} pressed={sound} onClick={() => { setSound(!sound); if (!sound) play("plug"); }}>{sound ? <Volume2 /> : <VolumeX />}</SceneButton>
                {run && <SceneButton label={playing ? tb.stop : tb.start} onClick={() => setPlaying(!playing)}>{playing ? <Square /> : <Play />}</SceneButton>}
              </div>
              {caption && (
                <p key={caption} className={`pointer-events-none absolute inset-x-3 line-clamp-2 rounded-2xl bg-white/90 px-3.5 py-2 text-xs leading-snug text-[#26262e] sm:inset-x-auto sm:left-5 sm:max-w-md sm:text-[13px] ${player ? "bottom-[3.9rem]" : "bottom-3 sm:bottom-5"} ${chosen ? "" : "lg:hidden"}`}>
                  {!chosen && <span className="mr-1.5 font-mono font-semibold text-[#6d28d9]">{task + 1}/{counts[at]}</span>}{caption}
                </p>
              )}
              {player && <Player scrub={scrub} playing={playing} ended={ended} speed={speed} marks={line.tasks.slice(1).map((x) => x.t0 / line.total)} toggle={toggle} setSpeed={setSpeed}
                seek={(k) => { const s = stage.current; if (!s) return; s.seek(k * s.total); setPlaying(false); setEnded(false); }} />}
            </SceneView>
          )}
        </div>
        <StepStrip at={at} go={go} steps={words.steps.map((s, i) => ({ id: String(i), short: s.short, done: finished(i) }))} />
      </div>

      <section aria-label={text.title} className="flex min-w-0 flex-col overflow-hidden rounded-[28px] border border-line bg-ink-850 lg:min-h-0">
        <div key={at} className="min-h-0 flex-1 p-5 lg:overflow-y-auto">
          <div className="flex items-start gap-3.5">
            <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-base font-semibold text-ink-950">{at + 1}</span>
            <div className="min-w-0"><h2 className="text-xl font-semibold leading-tight text-fg">{text.title}</h2><p className="mt-0.5 text-xs text-fg-subtle">{t.step(at + 1, plan.steps.length)}. {t.progress(saved.done.length, tasks)}</p></div>
          </div>
          <p className="mt-4 text-[15px] leading-relaxed text-fg-muted">{text.intro}</p>
          <BenchPanel at={at} plan={plan} words={words} source={source} task={task} live={!failed} saved={saved} setSaved={setSaved} group={group} setGroup={setGroup} replay={replay} wire={wire} pinned={pinned} hoverWire={setHover} pinWire={pinWire} />
        </div>
        <div className="flex items-center gap-2 border-t border-line p-3.5">
          <button type="button" disabled={at === 0} onClick={() => go(at - 1)} className="btn btn-secondary"><ArrowLeft aria-hidden />{t.back}</button>
          {at < last
            ? <button type="button" onClick={() => go(at + 1)} className="btn btn-primary ml-auto min-w-0"><span className="truncate">{t.next(words.steps[at + 1]!.short)}</span><ArrowRight aria-hidden /></button>
            : <button type="button" onClick={() => { setSaved((v) => ({ ...v, done: [] })); go(0); }} className="btn btn-ghost ml-auto"><RotateCcw aria-hidden />{t.restart}</button>}
        </div>
      </section>
    </div>
  );
}
