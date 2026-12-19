"use client";

import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { makeView, render, type Camera, type V3 } from "@/lib/ftc/sim/render3d";
import { ease, lerp, lerp3 } from "@/lib/ftc/sim/gl/math";
import { FllGL, type FllHud } from "@/lib/fll/sim/gl";
import { ORBIT0, fllCamera, matFaces, missionPrims, primFaces, robotPrims, tablePrims, type FllCameraMode, type Orbit } from "@/lib/fll/sim/scene";
import type { FllWorld } from "@/lib/fll/sim/world";
import type { Pose } from "@/lib/fll/sim/robot";

export type TableState = { world: FllWorld; pose: Pose; motors: number[]; hud: FllHud };

const unit = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const blend = (a: Camera, b: Camera, k: number): Camera => ({
  eye: lerp3(a.eye, b.eye, k), target: lerp3(a.target, b.target, k), fov: lerp(a.fov, b.fov, k), up: unit(lerp3(a.up ?? [0, 0, 1], b.up ?? [0, 0, 1], k)),
});
const wheelsOf = (m: number[]): [number, number] => [((m[0] ?? 0) * Math.PI) / 180, ((m[1] ?? 0) * Math.PI) / 180];

/** The 3D table: WebGL when available (and not in lite mode), else the canvas software renderer. */
export function TableView({ scene, mode, lite, label, drawRef, onOrbit }: {
  scene: () => TableState; mode: FllCameraMode; lite: boolean; label: string;
  drawRef: RefObject<(() => void) | null>; onOrbit: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const orbit = useRef<Orbit>({ ...ORBIT0 });
  const zoom = useRef(1);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const instant = useRef(false);
  const dirty = useRef(true);
  const [glFailed, setGlFailed] = useState(false);
  const useGL = !lite && !glFailed;
  const statics = useMemo(() => (useGL ? [] : [...primFaces(tablePrims()), ...matFaces(lite)]), [lite, useGL]);

  const drawSoft = () => {
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const dpr = lite ? 1 : Math.min(2, window.devicePixelRatio || 1);
    const w = cv.clientWidth, h = cv.clientHeight;
    if (w === 0 || h === 0) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = scene();
    const view = makeView(fllCamera(modeRef.current, s.pose, orbit.current, 0, true), w, h, zoom.current);
    const dyn = primFaces([...s.world.missions.flatMap(missionPrims), ...robotPrims(s.pose, s.motors[2] ?? 0, wheelsOf(s.motors))]);
    render(ctx, view, statics.concat(dyn), [], { background: "#0f0f12", edges: !lite, lite });
  };
  drawRef.current = useGL ? () => { dirty.current = true; } : drawSoft;

  useEffect(() => { if (!useGL) drawSoft(); });

  // WebGL loop: renders while something moves, pauses when the page is hidden, lowers resolution when frames run long.
  useEffect(() => {
    if (!useGL) return;
    const cv = canvas.current;
    if (!cv) return;
    const lowPower = (navigator.hardwareConcurrency ?? 8) <= 4;
    const gl = FllGL.create(cv, { lowPower });
    if (!gl) { setGlFailed(true); return; }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf: number | null = null;
    let last = performance.now(), ema = 16, quality = lowPower ? 0.8 : 1, settleUntil = 0, goodSince = 0;
    let cam: Camera | null = null, shownMode = modeRef.current, trans: { from: Camera; t0: number } | null = null;
    let prevW = 0, prevH = 0, rendering = false, lastKey = "";

    const frame = (now: number) => {
      raf = null;
      if (document.hidden) return;
      if (gl.contextLost) { setGlFailed(true); return; }
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const still = reduced.matches;
      const s = scene();
      let moving = dirty.current;
      dirty.current = false;
      const key = `${s.pose.x.toFixed(4)}|${s.pose.y.toFixed(4)}|${s.pose.theta.toFixed(4)}|${s.motors.map((m) => m.toFixed(1)).join(",")}|${s.world.missions.map((m) => m.anim.toFixed(3)).join(",")}`;
      if (key !== lastKey) { lastKey = key; moving = true; }

      const want = fllCamera(modeRef.current, s.pose, orbit.current, now / 1000, still);
      if (modeRef.current !== shownMode) {
        shownMode = modeRef.current;
        trans = cam && !still && !instant.current ? { from: cam, t0: now } : null;
        instant.current = false;
      }
      if (trans) {
        const k = (now - trans.t0) / 900;
        cam = k >= 1 ? want : blend(trans.from, want, ease(k));
        if (k >= 1) trans = null;
        moving = true;
      } else cam = want;
      if ((modeRef.current === "broadcast" && !still) || modeRef.current === "follow") moving = true;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = cv.clientWidth, ch = cv.clientHeight;
      if (cw > 0 && ch > 0) {
        const q = moving ? quality : 1;
        const W = Math.max(1, Math.round(cw * dpr * q)), H = Math.max(1, Math.round(ch * dpr * q));
        let draw = moving;
        if (W !== prevW || H !== prevH) { cv.width = W; cv.height = H; prevW = W; prevH = H; draw = true; }
        if (draw) {
          if (moving && rendering) {
            ema = ema * 0.9 + dt * 1000 * 0.1;
            if (now > settleUntil) {
              if (ema > 20 && quality > 0.5) { quality = Math.max(0.5, quality * 0.85); settleUntil = now + 1000; goodSince = now; }
              else if (ema < 14 && quality < 1) { if (now - goodSince > 3000) { quality = Math.min(1, quality * 1.1); settleUntil = now + 1000; goodSince = now; } }
              else goodSince = now;
            }
          }
          gl.render({ cam, zoom: zoom.current, world: s.world, pose: s.pose, arm: s.motors[2] ?? 0, wheels: wheelsOf(s.motors), hud: s.hud }, W, H);
        }
      }
      rendering = moving;
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (raf === null && !document.hidden) { last = performance.now(); dirty.current = true; raf = requestAnimationFrame(frame); } };
    const vis = () => { if (!document.hidden) start(); };
    document.addEventListener("visibilitychange", vis);
    const ro = new ResizeObserver(() => { dirty.current = true; });
    ro.observe(cv);
    start();
    return () => {
      if (raf !== null) cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", vis);
      ro.disconnect();
      gl.dispose();
    };
  }, [useGL]);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ro = useGL ? null : new ResizeObserver(() => drawRef.current?.());
    ro?.observe(cv);
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom.current = Math.min(3, Math.max(0.5, zoom.current * Math.exp(-e.deltaY * 0.0012)));
      drawRef.current?.();
    };
    cv.addEventListener("wheel", onWheel, { passive: false });
    return () => { ro?.disconnect(); cv.removeEventListener("wheel", onWheel); };
  }, [drawRef, useGL]);

  const pointers = useRef(new Map<number, [number, number]>());
  const pinch = useRef(0);
  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.current.size === 2) { const [a, b] = [...pointers.current.values()]; pinch.current = Math.hypot(a![0] - b![0], a![1] - b![1]); }
  };
  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a![0] - b![0], a![1] - b![1]);
      if (pinch.current > 0) zoom.current = Math.min(3, Math.max(0.5, zoom.current * (d / pinch.current)));
      pinch.current = d;
      drawRef.current?.();
      return;
    }
    const dx = e.clientX - prev[0], dy = e.clientY - prev[1];
    if (Math.abs(dx) + Math.abs(dy) < 1) return;
    if (modeRef.current !== "orbit") { onOrbit(); instant.current = true; }
    modeRef.current = "orbit";
    const o = orbit.current;
    o.yaw -= dx * 0.008;
    o.pitch = Math.min(1.5, Math.max(0.15, o.pitch + dy * 0.006));
    drawRef.current?.();
  };
  const onUp = (e: ReactPointerEvent<HTMLCanvasElement>) => { pointers.current.delete(e.pointerId); if (pointers.current.size < 2) pinch.current = 0; };

  return (
    <canvas key={useGL ? "gl" : "2d"} ref={canvas} role="img" aria-label={label} data-renderer={useGL ? "webgl" : "canvas"}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
      className="block aspect-[4/3] w-full touch-none rounded-[20px] bg-ink-950 sm:aspect-[16/9]" />
  );
}
