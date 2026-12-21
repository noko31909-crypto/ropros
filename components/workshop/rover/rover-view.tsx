"use client";

import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { RoverStage, type RoverEvents, type RoverState } from "@/lib/workshop/rover/stage";

export type RoverLabel = { kind: "kit" | "pin"; id: string; text: string; hot?: boolean };

/** The rover's canvas: hands state to the scene, turns pointers into orbit, zoom and taps, and moves the labels. */
export function RoverView({ state, inset, events, labels, label, stageRef, onReady, onFail, children }: {
  state: RoverState; inset: [number, number]; events: RoverEvents; labels: RoverLabel[]; label: string; stageRef: RefObject<RoverStage | null>;
  onReady: () => void; onFail: () => void; children?: ReactNode;
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const spans = useRef(new Map<string, HTMLSpanElement>());
  const latest = useRef({ state, inset, events, labels, onReady, onFail });
  useEffect(() => { latest.current = { state, inset, events, labels, onReady, onFail }; if (stageRef.current) { stageRef.current.state = state; stageRef.current.inset = inset; } });

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stage = RoverStage.create(cv, { lowPower: (navigator.hardwareConcurrency ?? 8) <= 4, reduced: motion.matches });
    if (!stage) { latest.current.onFail(); return; }
    stageRef.current = stage;
    stage.state = latest.current.state; stage.inset = latest.current.inset;
    let first = true;
    stage.events = {
      end: () => latest.current.events.end?.(), kit: (id) => latest.current.events.kit?.(id), print: (s) => latest.current.events.print?.(s),
      land: (w) => latest.current.events.land?.(w), lost: () => latest.current.onFail(),
      frame: () => {
        if (first) { first = false; latest.current.onReady(); }
        latest.current.events.frame?.();
        const w = cv.clientWidth, h = cv.clientHeight;
        for (const l of latest.current.labels) {
          const el = spans.current.get(`${l.kind}:${l.id}`);
          if (!el) continue;
          const p = stage.labelAt(l.kind, l.id), show = p !== null && p[0] > 4 && p[0] < w - 4 && p[1] > 12 && p[1] < h - 4;
          el.style.opacity = show ? "1" : "0";
          if (show) el.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) translate(-50%, ${l.kind === "pin" ? "-120%" : "0"})`;
        }
      },
    };
    const vis = () => (document.hidden ? stage.stop() : stage.start());
    const onMotion = () => { stage.reduced = motion.matches; };
    // Off screen the scene rests.
    const io = new IntersectionObserver(([e]) => (e?.isIntersecting ? stage.start() : stage.stop()), { rootMargin: "80px" });
    io.observe(cv);
    document.addEventListener("visibilitychange", vis);
    motion.addEventListener("change", onMotion);
    const onWheel = (e: WheelEvent) => { e.preventDefault(); stage.zoomBy(Math.exp(-e.deltaY * 0.0012)); };
    cv.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
      motion.removeEventListener("change", onMotion);
      cv.removeEventListener("wheel", onWheel);
      stage.dispose();
      stageRef.current = null;
    };
  }, [stageRef]);

  const pointers = useRef(new Map<number, { x: number; y: number; x0: number; y0: number; moved: boolean }>());
  const pinch = useRef(0);
  const at = (e: ReactPointerEvent<HTMLCanvasElement>): [number, number] => { const r = e.currentTarget.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const gap = () => { const [a, b] = [...pointers.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = at(e);
    pointers.current.set(e.pointerId, { x, y, x0: x, y0: y, moved: false });
    if (pointers.current.size > 1) { pinch.current = gap(); for (const p of pointers.current.values()) p.moved = true; }
  };
  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const stage = stageRef.current, p = pointers.current.get(e.pointerId);
    if (!stage || !p) return;
    const [x, y] = at(e), dx = x - p.x, dy = y - p.y;
    p.x = x; p.y = y;
    if (pointers.current.size > 1) { const d = gap(); if (pinch.current > 0 && d > 0) stage.zoomBy(d / pinch.current); pinch.current = d; return; }
    if (!p.moved && Math.hypot(x - p.x0, y - p.y0) < 7) return;
    p.moved = true;
    stage.orbit(dx, dy);
  };
  const onUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const p = pointers.current.get(e.pointerId);
    pointers.current.delete(e.pointerId);
    pinch.current = 0;
    if (p && !p.moved && e.type === "pointerup") stageRef.current?.tap(p.x, p.y);
  };

  return (
    <div className="absolute inset-0 overflow-hidden">
      <canvas ref={canvas} role="img" aria-label={label} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        className="block h-full w-full cursor-grab touch-none select-none active:cursor-grabbing" />
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {labels.map((l) => (
          <span key={`${l.kind}:${l.id}`} ref={(el) => { if (el) spans.current.set(`${l.kind}:${l.id}`, el); else spans.current.delete(`${l.kind}:${l.id}`); }}
            className={`absolute left-0 top-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold leading-4 opacity-0 shadow-sm sm:text-xs ${l.kind === "pin" ? "font-mono" : ""} ${
              l.hot ? "z-10 bg-[#6d28d9] text-white" : "bg-white/90 text-[#26262e]"}`}>
            {l.text}
          </span>
        ))}
      </div>
      {children}
    </div>
  );
}
