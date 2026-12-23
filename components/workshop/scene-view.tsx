"use client";

import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";

export type SceneLabel = { /** Labels of kind `pin` sit above their point, the others below. */ kind: string; id: string; text: string; hot?: boolean };
/** What the view needs from a scene; RoverStage and BenchStage both fit. */
export type SceneStage = {
  state: unknown; events: { frame?: () => void; lost?: () => void }; inset: [number, number]; reduced: boolean;
  start(): void; stop(): void; dispose(): void; orbit(dx: number, dy: number): void; zoomBy(k: number): void; tap(x: number, y: number): void;
  labelAt(kind: string, id: string): [number, number] | null;
};
type Options = { lowPower: boolean; reduced: boolean };

/** The canvas of a 3D build: hands state to the scene, turns pointers into orbit, zoom and taps, and moves the labels. `create` is read once. */
export function SceneView<T extends SceneStage>({ create, state, inset, events, labels, label, stageRef, onReady, onFail, children }: {
  create: (cv: HTMLCanvasElement, opts: Options) => T | null; state: T["state"]; inset: [number, number]; events: T["events"]; labels: SceneLabel[]; label: string; stageRef: RefObject<T | null>;
  onReady: () => void; onFail: () => void; children?: ReactNode;
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const spans = useRef(new Map<string, HTMLSpanElement>());
  const latest = useRef({ create, state, inset, events, labels, onReady, onFail });
  /** Hands the newest props to the scene; its frame and loss events pass through the view first. */
  const sync = useRef<(() => void) | null>(null);
  useEffect(() => { latest.current = { create, state, inset, events, labels, onReady, onFail }; sync.current?.(); });

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stage = latest.current.create(cv, { lowPower: (navigator.hardwareConcurrency ?? 8) <= 4, reduced: motion.matches });
    if (!stage) { latest.current.onFail(); return; }
    stageRef.current = stage;
    let first = true;
    const lost = () => latest.current.onFail(), frame = () => {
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
    };
    sync.current = () => { const v = latest.current; stage.state = v.state; stage.inset = v.inset; stage.events = { ...v.events, frame, lost } as T["events"]; };
    sync.current();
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
      stageRef.current = null; sync.current = null;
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
