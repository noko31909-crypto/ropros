"use client";

import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { Stage, type StageEvents, type StageState } from "@/lib/workshop/stage";

export type Label = { kind: "part" | "pin"; id: string; text: string; tone?: "accent" | "signal" | "plain" };

/** The canvas: hands state to the scene, turns pointers into part drags, wires, orbit and zoom, and places the labels. */
export function WorkshopView({ state, events, labels, label, stageRef, onReady, onFail, children }: {
  state: StageState; events: StageEvents; labels: Label[]; label: string; stageRef: RefObject<Stage | null>;
  onReady: () => void; onFail: () => void; children?: ReactNode;
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const spans = useRef(new Map<string, HTMLSpanElement>());
  const labelsRef = useRef(labels);
  const cb = useRef({ events, onReady, onFail });
  const stateRef = useRef(state);
  useEffect(() => { labelsRef.current = labels; }, [labels]);
  useEffect(() => { cb.current = { events, onReady, onFail }; });
  useEffect(() => { stateRef.current = state; if (stageRef.current) stageRef.current.state = state; }, [state, stageRef]);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stage = Stage.create(cv, { lowPower: (navigator.hardwareConcurrency ?? 8) <= 4, reduced: motion.matches });
    if (!stage) { cb.current.onFail(); return; }
    stageRef.current = stage;
    stage.state = stateRef.current;
    let first = true;
    stage.events = {
      part: (id, how) => cb.current.events.part?.(id, how), pin: (id) => cb.current.events.pin?.(id), join: (a, b) => cb.current.events.join?.(a, b),
      wire: (i) => cb.current.events.wire?.(i), drive: (e, w) => cb.current.events.drive?.(e, w), lost: () => cb.current.onFail(),
      frame: () => {
        if (first) { first = false; cb.current.onReady(); }
        cb.current.events.frame?.();
        const w = cv.clientWidth, h = cv.clientHeight;
        for (const l of labelsRef.current) {
          const el = spans.current.get(`${l.kind}:${l.id}`);
          if (!el) continue;
          const p = stage.labelAt(l.kind, l.id);
          const show = p !== null && p[0] > 4 && p[0] < w - 4 && p[1] > 4 && p[1] < h - 4;
          el.style.opacity = show ? "1" : "0";
          if (show) el.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) translate(-50%, ${l.kind === "pin" ? "-190%" : "20%"})`;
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
  const grabbed = useRef(false);
  const pinch = useRef(0);
  const at = (e: ReactPointerEvent<HTMLCanvasElement>): [number, number] => { const r = e.currentTarget.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const gap = () => { const [a, b] = [...pointers.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };

  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const [x, y] = at(e);
    pointers.current.set(e.pointerId, { x, y, x0: x, y0: y, moved: false });
    if (pointers.current.size === 1) { stage.dragging = false; grabbed.current = stage.down(x, y, e.pointerType !== "mouse"); }
    else { stage.cancel(); grabbed.current = false; pinch.current = gap(); for (const p of pointers.current.values()) p.moved = true; }
  };
  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const stage = stageRef.current, p = pointers.current.get(e.pointerId);
    if (!stage || !p) return;
    const [x, y] = at(e), dx = x - p.x, dy = y - p.y;
    p.x = x; p.y = y;
    if (pointers.current.size > 1) { const d = gap(); if (pinch.current > 0 && d > 0) stage.zoomBy(d / pinch.current); pinch.current = d; return; }
    if (!p.moved && Math.hypot(x - p.x0, y - p.y0) < 7) return;
    if (!p.moved) { p.moved = true; stage.dragging = true; }
    if (grabbed.current) stage.move(x, y);
    else stage.orbit(dx, dy);
  };
  const onUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const stage = stageRef.current, p = pointers.current.get(e.pointerId);
    pointers.current.delete(e.pointerId);
    pinch.current = 0;
    if (!stage || !p) return;
    if (e.type === "pointercancel") stage.cancel();
    else if (pointers.current.size === 0) stage.up(p.x, p.y, !p.moved, e.pointerType !== "mouse");
    stage.dragging = false;
    grabbed.current = false;
  };

  return (
    <div className="relative h-full w-full overflow-hidden">
      <canvas ref={canvas} role="img" aria-label={label} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        className="block h-full w-full cursor-grab touch-none select-none active:cursor-grabbing" />
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {labels.map((l) => (
          <span key={`${l.kind}:${l.id}`} ref={(el) => { if (el) spans.current.set(`${l.kind}:${l.id}`, el); else spans.current.delete(`${l.kind}:${l.id}`); }}
            className={`absolute left-0 top-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 opacity-0 sm:text-xs ${l.kind === "pin" ? "font-mono" : ""} ${
              l.tone === "accent" ? "border-[#a78bfa] bg-[#a78bfa] text-[#0f0f12]" : l.tone === "signal" ? "border-[#2ee6c9] bg-[#2ee6c9] text-[#0f0f12]" : "border-white/10 bg-[#15151a]/80 text-[#e6e6ec]"}`}>
            {l.text}
          </span>
        ))}
      </div>
      {children}
    </div>
  );
}
