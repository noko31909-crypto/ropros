"use client";

import { useEffect, useMemo, useRef, useState, type RefObject, type PointerEvent as ReactPointerEvent } from "react";
import type { Arena } from "@/lib/ftc/sim/arena";
import { FLOWER_SPOTS } from "@/lib/ftc/sim/arena";
import { makeView, render, type Camera, type V3 } from "@/lib/ftc/sim/render3d";
import { cameraFor, dynamicScene, flowerFaces, staticFaces, type CameraMode, type Orbit } from "@/lib/ftc/sim/scene";
import type { DriveKind, Pose } from "@/lib/ftc/sim/robot";
import type { RobotModel } from "@/lib/ftc/sim/robot-model";
import { GLArena, type Hud, type Particle } from "@/lib/ftc/sim/gl/renderer";
import { ease, lerp, lerp3 } from "@/lib/ftc/sim/gl/math";
import type { RobotAnim } from "@/lib/ftc/sim/gl/world";

export type SceneState = { arena: Arena; pose: Pose; drive: DriveKind; intakeOn: boolean; model?: RobotModel | null; hud?: Hud };

const WHEEL_R = 0.048, MEC_K = 0.11 + 0.193, TRACK = 0.193;
const unit = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const blend = (a: Camera, b: Camera, k: number): Camera => ({
  eye: lerp3(a.eye, b.eye, k), target: lerp3(a.target, b.target, k), fov: lerp(a.fov, b.fov, k), up: unit(lerp3(a.up ?? [0, 0, 1], b.up ?? [0, 0, 1], k)),
});

/**
 * The 3D arena. WebGL when available (and not in lite mode), else the canvas software renderer.
 * The simulator calls `drawRef.current()` whenever something changed.
 */
export function ArenaView({ scene, mode, lite, label, drawRef, onOrbit }: {
  scene: () => SceneState; mode: CameraMode; lite: boolean; label: string;
  drawRef: RefObject<(() => void) | null>; onOrbit: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const orbit = useRef<Orbit>({ yaw: -2.1, pitch: 0.62, dist: 5.4 });
  const zoom = useRef(1);
  const spin = useRef(0);
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const instant = useRef(false);
  const dirty = useRef(true);
  const [glFailed, setGlFailed] = useState(false);
  const useGL = !lite && !glFailed;
  const statics = useMemo(() => (useGL ? [] : [...staticFaces(lite), ...FLOWER_SPOTS.flatMap(([x, y, wall]) => flowerFaces({ x, y, wall }, lite))]), [lite, useGL]);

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
    if (s.intakeOn) spin.current += 0.6;
    const view = makeView(cameraFor(modeRef.current, s.pose, orbit.current, 0, true), w, h, zoom.current);
    const dyn = dynamicScene(s.arena, s.pose, s.drive, "red", s.intakeOn, spin.current, lite, s.model);
    render(ctx, view, statics.concat(dyn.faces), dyn.sprites, { background: "#0f0f12", edges: !lite, lite });
  };
  drawRef.current = useGL ? () => { dirty.current = true; } : drawSoft;

  useEffect(() => { if (!useGL) drawSoft(); });

  // WebGL loop: renders while something moves, pauses when the page is hidden, lowers resolution when frames run long.
  useEffect(() => {
    if (!useGL) return;
    const cv = canvas.current;
    if (!cv) return;
    const lowPower = (navigator.hardwareConcurrency ?? 8) <= 4;
    const gl = GLArena.create(cv, { lowPower });
    if (!gl) { setGlFailed(true); return; }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf: number | null = null;
    let last = performance.now(), ema = 16, quality = lowPower ? 0.8 : 1, settleUntil = 0, goodSince = 0;
    let cam: Camera | null = null, shownMode = modeRef.current;
    let trans: { from: Camera; t0: number } | null = null;
    let lastPose: Pose | null = null, lastArena: Arena | null = null, lastHeld = 0, launchAt = -1e9;
    let flySpeed = 0, prevW = 0, prevH = 0, rendering = false;
    const anim: RobotAnim = { wheels: [0, 0, 0, 0], intake: 0, flywheel: 0 };
    const particles: Particle[] = [];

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

      // Wheels, intake and flywheel follow the robot's motion.
      if (s.arena !== lastArena) { lastArena = s.arena; lastHeld = s.arena.held.length; lastPose = null; particles.length = 0; moving = true; }
      if (lastPose && dt > 0) {
        const dx = s.pose.x - lastPose.x, dy = s.pose.y - lastPose.y;
        let dth = s.pose.theta - lastPose.theta;
        dth = Math.atan2(Math.sin(dth), Math.cos(dth));
        if (Math.hypot(dx, dy) < 0.5 && (dx !== 0 || dy !== 0 || dth !== 0)) {
          const c = Math.cos(s.pose.theta), sn = Math.sin(s.pose.theta);
          const vx = (dx * c + dy * sn) / dt, vy = (-dx * sn + dy * c) / dt, w = dth / dt;
          const sp = s.drive === "mecanum"
            ? [vx - vy - MEC_K * w, vx + vy + MEC_K * w, vx + vy - MEC_K * w, vx - vy + MEC_K * w]
            : [vx - TRACK * w, vx + TRACK * w, vx - TRACK * w, vx + TRACK * w];
          sp.forEach((v, i) => { anim.wheels[i] = anim.wheels[i]! + (v / WHEEL_R) * dt; });
          moving = true;
        }
      }
      lastPose = { ...s.pose };
      if (s.intakeOn) { anim.intake += 22 * dt; moving = true; }
      const held = s.arena.held.length;
      if (held < lastHeld) {
        launchAt = now;
        if (!still) {
          const c = Math.cos(s.pose.theta), sn = Math.sin(s.pose.theta);
          const o: V3 = [s.pose.x + 0.13 * c, s.pose.y + 0.13 * sn, 0.47];
          for (let i = 0; i < 14; i++) {
            const a = Math.random() * Math.PI * 2, u = 0.25 + Math.random() * 0.5;
            particles.push({ p: [...o], v: [c * 0.6 + Math.cos(a) * u, sn * 0.6 + Math.sin(a) * u, 0.5 + Math.random() * 0.6], age: 0, life: 0.45 + Math.random() * 0.35 });
          }
        }
      }
      lastHeld = held;
      const target = s.intakeOn || now - launchAt < 1500 ? 45 : 0;
      flySpeed += (target - flySpeed) * Math.min(1, dt * 3);
      if (flySpeed > 0.2) { anim.flywheel += flySpeed * dt; moving = true; }
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]!;
        p.age += dt;
        if (p.age >= p.life) { particles.splice(i, 1); continue; }
        p.p = [p.p[0] + p.v[0] * dt, p.p[1] + p.v[1] * dt, p.p[2] + p.v[2] * dt];
        p.v = [p.v[0] * 0.94, p.v[1] * 0.94, p.v[2] * 0.94 - 0.4 * dt];
        moving = true;
      }

      // Camera: smooth transitions between modes (cut under reduced motion), slow broadcast sweep.
      const want = cameraFor(modeRef.current, s.pose, orbit.current, now / 1000, still);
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
      if (modeRef.current === "broadcast" && !still) moving = true;
      if (modeRef.current === "follow") moving = true;

      // Size: CSS size × devicePixelRatio (max 2) × adaptive quality.
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cw = cv.clientWidth, ch = cv.clientHeight;
      if (cw > 0 && ch > 0) {
        // Moving frames use the adaptive quality; once the scene is still, one frame is redrawn at full resolution.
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
          gl.render({ cam, zoom: zoom.current, arena: s.arena, pose: s.pose, drive: s.drive, alliance: "red", intakeOn: s.intakeOn, model: s.model, anim, particles, hud: s.hud }, W, H);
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
    o.pitch = Math.min(1.5, Math.max(0.12, o.pitch + dy * 0.006));
    drawRef.current?.();
  };
  const onUp = (e: ReactPointerEvent<HTMLCanvasElement>) => { pointers.current.delete(e.pointerId); if (pointers.current.size < 2) pinch.current = 0; };

  return (
    <canvas key={useGL ? "gl" : "2d"} ref={canvas} role="img" aria-label={label} data-renderer={useGL ? "webgl" : "canvas"}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
      className="block aspect-[4/3] w-full touch-none sm:aspect-[16/10] rounded-[20px] bg-ink-950" />
  );
}
