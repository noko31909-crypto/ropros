"use client";

import { useEffect, useRef, type MutableRefObject, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { Camera, Check, Copy, Flag, Hand, Play, RotateCcw, Shuffle, Square } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { roverMessages } from "@/lib/i18n/messages/rover";
import { CELL, NOSE, ROOM, SIZE, TUNE, TUNE_RANGE, withTune, type Obstacle, type Tune } from "@/lib/workshop/rover/sim";
import type { DriveMode, RoverStage } from "@/lib/workshop/rover/stage";
import { useCopy } from "./step-panel";

const KEYS = Object.keys(TUNE) as (keyof Tune)[];
const UNITS: Record<keyof Tune, string> = { CRUISE: "", STOP_CM: "cm", SLOW_CM: "cm", TURN_MS: "ms" };

/** The test drive: who drives, the sketch's numbers, a map with movable obstacles and the serial output. */
export function DrivePanel({ stage, onDraw, source, mode, setMode, pwm, setPwm, top, setTop, tune, setTune, goal, log, clearLog, again, nextLayout, live }: {
  stage: RefObject<RoverStage | null>; onDraw: MutableRefObject<(() => void) | null>; source: string; mode: DriveMode; setMode: (m: DriveMode) => void; pwm: number; setPwm: (v: number) => void;
  top: boolean; setTop: (v: boolean) => void; tune: Tune; setTune: (t: Tune) => void; goal: boolean; log: string[]; clearLog: () => void; again: () => void; nextLayout: () => void; live: boolean;
}) {
  const t = useMessages(roverMessages).drive;
  const [copied, copy] = useCopy();
  const out = useRef<HTMLDivElement | null>(null);
  useEffect(() => { const el = out.current; if (el) el.scrollTop = el.scrollHeight; }, [log]);
  if (!live) return null;
  const set = (k: keyof Tune, v: number) => setTune({ ...tune, [k]: v });
  const same = KEYS.every((k) => tune[k] === TUNE[k]);
  return (
    <>
      <div role="group" aria-label={t.mode} className="mt-5 grid grid-cols-3 gap-1 rounded-2xl border border-line bg-ink-900 p-1">
        {([["sketch", Play, t.sketch], ["manual", Hand, t.manual], ["stop", Square, t.stop]] as const).map(([id, Icon, name]) => (
          <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl text-sm font-semibold ${mode === id ? "bg-accent text-ink-950" : "text-fg-muted hover:text-fg"}`}><Icon className="h-4 w-4" aria-hidden />{name}</button>
        ))}
      </div>
      {mode === "manual" && (
        <div className="mt-3">
          <p className="text-sm text-fg-muted">{t.keys}</p>
          <label className="mt-2 flex items-center gap-3 text-sm text-fg">{t.speed}<input type="range" min={100} max={255} step={5} value={pwm} onChange={(e) => setPwm(Number(e.target.value))} className="h-10 min-w-0 flex-1 accent-[var(--color-accent)]" /><span className="w-9 text-right font-mono">{pwm}</span></label>
        </div>
      )}
      <p className={`mt-3 flex items-start gap-2 text-sm ${goal ? "text-fg" : "text-fg-muted"}`}>{goal ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden /> : <Flag className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />}{goal ? t.goalDone : t.goal}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={again} className="btn btn-secondary btn-sm"><RotateCcw aria-hidden />{t.again}</button>
        <button type="button" onClick={() => setTop(!top)} className="btn btn-secondary btn-sm"><Camera aria-hidden />{top ? t.follow : t.top}</button>
        <button type="button" onClick={nextLayout} className="btn btn-secondary btn-sm"><Shuffle aria-hidden />{t.layout}</button>
      </div>

      <h3 className="mt-6 text-sm font-semibold text-fg">{t.tuneTitle}</h3>
      <p className="mt-0.5 text-xs text-fg-subtle">{t.tuneHow}</p>
      <div className="mt-2 space-y-2.5 rounded-2xl border border-line bg-ink-900 p-3.5">
        {KEYS.map((k) => (
          <label key={k} className="block">
            <span className="flex items-baseline justify-between gap-2 font-mono text-[13px] text-fg"><span><span className="text-fg-subtle">const int </span>{k}<span className="text-fg-subtle"> =</span></span><span className="font-semibold text-accent">{tune[k]}<span className="font-normal text-fg-subtle"> {UNITS[k]}</span></span></span>
            <input type="range" min={TUNE_RANGE[k][0]} max={TUNE_RANGE[k][1]} step={TUNE_RANGE[k][2]} value={tune[k]} onChange={(e) => set(k, Number(e.target.value))} className="block h-8 w-full accent-[var(--color-accent)]" />
            <span className="block text-xs text-fg-subtle">{t.tune[k]}</span>
          </label>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={() => copy("tuned", withTune(source, tune))} className="btn btn-secondary btn-sm">{copied ? <Check aria-hidden /> : <Copy aria-hidden />}{copied ? t.copied : t.copy}</button>
        {!same && <button type="button" onClick={() => setTune(TUNE)} className="btn btn-ghost btn-sm">{t.reset}</button>}
      </div>

      <h3 className="mt-6 text-sm font-semibold text-fg">{t.map}</h3>
      <p className="mt-0.5 text-xs text-fg-subtle">{t.mapHow}</p>
      <FloorMap stage={stage} onDraw={onDraw} label={t.map} />

      <div className="mt-6 flex items-center justify-between"><h3 className="text-sm font-semibold text-fg">{t.log} <span className="font-mono text-xs font-normal text-fg-subtle">9600</span></h3>{log.length > 0 && <button type="button" onClick={clearLog} className="btn btn-ghost btn-sm">{t.clear}</button>}</div>
      <div ref={out} role="log" aria-live="off" tabIndex={0} aria-label={t.log} className="mt-2 h-40 overflow-y-auto rounded-2xl border border-line bg-ink-900 p-3 font-mono text-xs leading-5 text-fg-muted">
        {log.length ? log.map((l, i) => <p key={i} className={l.startsWith("clear") ? "" : "text-fg"}>{l}</p>) : <p className="font-sans text-fg-subtle">{t.logEmpty}</p>}
      </div>
    </>
  );
}

/** The floor from above. Obstacles can be dragged, also while the car drives. */
function FloorMap({ stage, onDraw, label }: { stage: RefObject<RoverStage | null>; onDraw: MutableRefObject<(() => void) | null>; label: string }) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const held = useRef<{ o: Obstacle; dx: number; dy: number } | null>(null);
  const PAD = 40, W = 2 * (ROOM.hx + PAD), H = 2 * (ROOM.hy + PAD);
  useEffect(() => {
    const draw = () => {
      const cv = canvas.current, s = stage.current, x = cv?.getContext("2d");
      if (!cv || !s || !x) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
      if (!w) return;
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const k = w / W, r = s.rover, nx = Math.ceil((2 * ROOM.hx) / CELL);
      x.setTransform(k, 0, 0, -k, w / 2, h / 2);
      x.fillStyle = "#b9a98b"; x.fillRect(-W / 2, -H / 2, W, H);
      x.fillStyle = "#f1eff7"; x.fillRect(-ROOM.hx, -ROOM.hy, 2 * ROOM.hx, 2 * ROOM.hy);
      x.fillStyle = "#d9cffa";
      for (const c of r.seen) { const cx = (c % nx) * CELL - ROOM.hx, cy = Math.floor(c / nx) * CELL - ROOM.hy; x.fillRect(cx, cy, Math.min(CELL, ROOM.hx - cx), Math.min(CELL, ROOM.hy - cy)); }
      if (r.cm > 0 && r.cm < 999) { x.strokeStyle = "#0b7d6d"; x.lineWidth = 12; x.setLineDash([40, 30]); x.beginPath(); x.moveTo(r.x + Math.cos(r.yaw) * NOSE, r.y + Math.sin(r.yaw) * NOSE); const d = NOSE + r.cm * 10; x.lineTo(r.x + Math.cos(r.yaw) * d, r.y + Math.sin(r.yaw) * d); x.stroke(); x.setLineDash([]); }
      for (const o of s.obstacles) {
        const z = SIZE[o.kind];
        x.save(); x.translate(o.x, o.y); x.rotate(o.yaw); x.beginPath();
        if (z.r) x.arc(0, 0, z.r, 0, 7); else x.rect(-z.hx, -z.hy, z.hx * 2, z.hy * 2);
        x.fillStyle = held.current?.o === o ? "#7c3aed" : o.kind === "can" ? "#c2414f" : o.kind === "books" ? "#4a6fc4" : "#c39a5f"; x.fill(); x.restore();
      }
      x.save(); x.translate(r.x, r.y); x.rotate(r.yaw); x.fillStyle = "#26262e"; x.beginPath(); x.moveTo(NOSE + 20, 0); x.lineTo(-100, 88); x.lineTo(-60, 0); x.lineTo(-100, -88); x.closePath(); x.fill(); x.restore();
    };
    onDraw.current = draw;
    return () => { onDraw.current = null; };
  }, [stage, onDraw, W, H]);
  const at = (e: ReactPointerEvent<HTMLCanvasElement>) => { const b = e.currentTarget.getBoundingClientRect(); return { x: ((e.clientX - b.left) / b.width - 0.5) * W, y: -((e.clientY - b.top) / b.height - 0.5) * H }; };
  return (
    <canvas ref={canvas} role="img" aria-label={label} style={{ aspectRatio: `${W} / ${H}` }} className="mt-2 block w-full cursor-grab touch-none rounded-2xl active:cursor-grabbing"
      onPointerDown={(e) => {
        const p = at(e), near = (stage.current?.obstacles ?? []).map((o) => ({ o, d: Math.hypot(o.x - p.x, o.y - p.y) })).sort((a, b) => a.d - b.d)[0];
        if (near && near.d < 210) { e.currentTarget.setPointerCapture(e.pointerId); held.current = { o: near.o, dx: near.o.x - p.x, dy: near.o.y - p.y }; }
      }}
      onPointerMove={(e) => { const h = held.current; if (!h) return; const p = at(e), z = SIZE[h.o.kind], m = Math.max(z.hx, z.hy); h.o.x = Math.max(m - ROOM.hx, Math.min(ROOM.hx - m, p.x + h.dx)); h.o.y = Math.max(m - ROOM.hy, Math.min(ROOM.hy - m, p.y + h.dy)); }}
      onPointerUp={() => { held.current = null; }} onPointerCancel={() => { held.current = null; }} />
  );
}
