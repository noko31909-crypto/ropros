"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

const KEYS: Record<string, [number, number]> = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

/** The control stick from the guide's phone page: drag the knob, or use the keyboard while the pad or the scene is in use. */
export function DrivePad({ label, onStick, disabled }: { label: string; onStick: (x: number, y: number) => void; disabled: boolean }) {
  const pad = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState<[number, number]>([0, 0]);
  const held = useRef(new Set<string>());
  const send = useRef(onStick);
  useEffect(() => { send.current = onStick; });

  const set = (x: number, y: number) => { setKnob([x, y]); send.current(x, y); };
  const point = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = pad.current?.getBoundingClientRect();
    if (!r || disabled) return;
    let x = (e.clientX - r.left - r.width / 2) / (r.width * 0.34), y = -(e.clientY - r.top - r.height / 2) / (r.height * 0.34);
    const d = Math.hypot(x, y);
    if (d > 1) { x /= d; y /= d; }
    set(x, y);
  };

  useEffect(() => {
    if (disabled) { held.current.clear(); setKnob([0, 0]); send.current(0, 0); return; }
    const keys = held.current;
    const push = () => { let x = 0, y = 0; for (const k of keys) { x += KEYS[k]![0]; y += KEYS[k]![1]; } x = Math.sign(x) * (y ? 0.55 : 0.8); y = Math.sign(y); setKnob([x, y]); send.current(x, y); };
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    const down = (e: KeyboardEvent) => { if (!KEYS[e.code] || e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return; e.preventDefault(); if (!keys.has(e.code)) { keys.add(e.code); push(); } };
    const up = (e: KeyboardEvent) => { if (keys.delete(e.code)) push(); };
    const blur = () => { if (keys.size) { keys.clear(); push(); } };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", blur);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); keys.clear(); };
  }, [disabled]);

  return (
    <div ref={pad} role="group" aria-label={label}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); point(e); }}
      onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) point(e); }}
      onPointerUp={() => set(0, 0)} onPointerCancel={() => set(0, 0)}
      className={`relative h-32 w-32 touch-none select-none rounded-full border border-white/15 bg-[#15151a]/75 backdrop-blur-sm sm:h-36 sm:w-36 ${disabled ? "opacity-40" : "cursor-pointer"}`}>
      <span className="absolute inset-[18%] rounded-full border border-dashed border-white/15" aria-hidden />
      <span aria-hidden className="absolute left-1/2 top-1/2 h-14 w-14 rounded-full bg-[#a78bfa] shadow-[0_6px_18px_rgba(0,0,0,.45)]"
        style={{ transform: `translate(calc(-50% + ${(knob[0] * 44).toFixed(1)}px), calc(-50% + ${(-knob[1] * 44).toFixed(1)}px))` }} />
    </div>
  );
}
