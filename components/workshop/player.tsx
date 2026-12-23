"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { Check, Pause, Play, RotateCcw } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { roverMessages } from "@/lib/i18n/messages/rover";

const SPEEDS = [0.5, 1, 2];

/** Play, scrub and speed for one step of a 3D build. The scene moves the slider through `scrub`; `marks` are the starts of tasks, 0 to 1. */
export function Player({ scrub, playing, ended, speed, marks, toggle, seek, setSpeed }: {
  scrub: RefObject<HTMLInputElement | null>; playing: boolean; ended: boolean; speed: number; marks: number[]; toggle: () => void; seek: (k: number) => void; setSpeed: (v: number) => void;
}) {
  const t = useMessages(roverMessages).view, label = ended ? t.again : playing ? t.pause : t.play;
  return (
    <div className="absolute inset-x-3 bottom-3 z-10 flex items-center gap-2 rounded-full bg-white/90 py-1 pl-1 pr-2 text-[#26262e] sm:inset-x-5 sm:bottom-4">
      <button type="button" onClick={toggle} aria-label={label} title={label}
        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#7c3aed] text-white transition-colors hover:bg-[#6d28d9] [&_svg]:h-4 [&_svg]:w-4">{ended ? <RotateCcw aria-hidden /> : playing ? <Pause aria-hidden /> : <Play aria-hidden />}</button>
      <div className="relative min-w-0 flex-1">
        <input ref={scrub} type="range" min={0} max={1} step={0.001} defaultValue={0} aria-label={t.time} onChange={(e) => seek(Number(e.target.value))} onPointerUp={(e) => e.currentTarget.blur()} className="block h-10 w-full cursor-pointer accent-[#7c3aed]" />
        {marks.map((k, i) => <span key={i} aria-hidden className="pointer-events-none absolute top-[1.72rem] h-1.5 w-0.5 rounded-full bg-[#8f8f9c]" style={{ left: `calc(${k * 100}% + ${(8 - k * 16).toFixed(1)}px)` }} />)}
      </div>
      <button type="button" onClick={() => setSpeed(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]!)} aria-label={`${t.speed}: ${speed}×`} title={t.speed}
        className="inline-flex h-10 min-w-11 shrink-0 items-center justify-center rounded-full px-2 font-mono text-sm font-semibold hover:bg-black/5">{speed}×</button>
    </div>
  );
}

/** The row of steps under the scene. The open one stays in view without moving the page. */
export function StepStrip({ steps, at, go }: { steps: { id: string; short: string; done: boolean; image?: string }[]; at: number; go: (i: number) => void }) {
  const t = useMessages(roverMessages), strip = useRef<HTMLOListElement | null>(null);
  useEffect(() => {
    const box = strip.current, el = box?.children[at] as HTMLElement | undefined;
    if (box && el) box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [at]);
  return (
    <nav aria-label={t.stepsLabel} className="order-first -mx-5 sm:-mx-8 lg:order-none lg:mx-0">
      <ol ref={strip} className="relative flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:thin] sm:px-8 lg:px-0">
        {steps.map((s, i) => (
          <li key={s.id} className="shrink-0">
            <button type="button" onClick={() => go(i)} aria-current={i === at ? "step" : undefined}
              className={`flex ${s.image ? "w-[7.4rem]" : "w-max max-w-[11rem] pr-1.5"} flex-col overflow-hidden rounded-2xl border text-left transition-colors ${i === at ? "border-accent bg-accent-soft" : "border-line bg-ink-850 hover:border-accent/50"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- small static renders of the scene */}
              {s.image && <img src={s.image} alt="" width={236} height={140} loading="lazy" className="hidden aspect-[236/140] w-full object-cover sm:block" />}
              <span className="flex min-h-11 items-center gap-1.5 px-2.5 py-1 text-xs font-medium leading-tight text-fg sm:min-h-10">
                <span className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full font-mono text-[11px] ${s.done ? "bg-accent text-ink-950" : "border border-ink-700 text-fg-muted"}`}>{s.done ? <Check className="h-3 w-3" aria-hidden /> : i + 1}</span>{s.short}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function SceneButton({ label, onClick, pressed, className = "", children }: { label: string; onClick: () => void; pressed?: boolean; className?: string; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} aria-pressed={pressed} onClick={onClick}
      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl shadow-sm transition-colors [&_svg]:h-4 [&_svg]:w-4 ${pressed ? "bg-[#7c3aed] text-white" : "bg-white/90 text-[#26262e] hover:bg-white"} ${className}`}>{children}</button>
  );
}
