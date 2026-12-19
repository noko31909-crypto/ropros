"use client";

import { useEffect, useMemo, useRef, type RefObject, type PointerEvent as ReactPointerEvent } from "react";
import type { Arena } from "@/lib/ftc/sim/arena";
import { FLOWER_SPOTS } from "@/lib/ftc/sim/arena";
import { makeView, render } from "@/lib/ftc/sim/render3d";
import { cameraFor, dynamicScene, flowerFaces, staticFaces, type CameraMode, type Orbit } from "@/lib/ftc/sim/scene";
import type { DriveKind, Pose } from "@/lib/ftc/sim/robot";
import type { RobotModel } from "@/lib/ftc/sim/robot-model";

export type SceneState = { arena: Arena; pose: Pose; drive: DriveKind; intakeOn: boolean; model?: RobotModel | null };

/** The 3D arena on a canvas. The simulator calls `drawRef.current()` whenever something changed. */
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
  const statics = useMemo(() => [...staticFaces(lite), ...FLOWER_SPOTS.flatMap(([x, y, wall]) => flowerFaces({ x, y, wall }, lite))], [lite]);

  const draw = () => {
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
    const view = makeView(cameraFor(modeRef.current, s.pose, orbit.current), w, h, zoom.current);
    const dyn = dynamicScene(s.arena, s.pose, s.drive, "red", s.intakeOn, spin.current, lite, s.model);
    render(ctx, view, statics.concat(dyn.faces), dyn.sprites, { background: "#140a1d", edges: !lite, lite });
  };
  drawRef.current = draw;

  useEffect(() => { draw(); });

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const ro = new ResizeObserver(() => drawRef.current?.());
    ro.observe(cv);
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom.current = Math.min(3, Math.max(0.5, zoom.current * Math.exp(-e.deltaY * 0.0012)));
      drawRef.current?.();
    };
    cv.addEventListener("wheel", onWheel, { passive: false });
    return () => { ro.disconnect(); cv.removeEventListener("wheel", onWheel); };
  }, [drawRef]);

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
    if (modeRef.current !== "orbit") onOrbit();
    modeRef.current = "orbit";
    const o = orbit.current;
    o.yaw -= dx * 0.008;
    o.pitch = Math.min(1.5, Math.max(0.12, o.pitch + dy * 0.006));
    drawRef.current?.();
  };
  const onUp = (e: ReactPointerEvent<HTMLCanvasElement>) => { pointers.current.delete(e.pointerId); if (pointers.current.size < 2) pinch.current = 0; };

  return (
    <canvas ref={canvas} role="img" aria-label={label}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
      className="block aspect-[16/10] w-full touch-none rounded-[20px] bg-ink-950" />
  );
}
