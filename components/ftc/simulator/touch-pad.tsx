"use client";

import { useRef, type PointerEvent as ReactPointerEvent, type RefObject } from "react";

/** What the on-screen controls currently press, merged into the simulated gamepad. */
export type TouchState = { left_stick_x: number; left_stick_y: number; right_stick_x: number; right_trigger: number; a: boolean };
export const emptyTouch = (): TouchState => ({ left_stick_x: 0, left_stick_y: 0, right_stick_x: 0, right_trigger: 0, a: false });

type Labels = { title: string; hint: string; drive: string; turn: string; launch: string; intake: string };

/** A thumb stick: drag inside the ring; it springs back to the centre on release. */
function Stick({ label, onMove, axes }: { label: string; onMove: (x: number, y: number) => void; axes: "xy" | "x" }) {
  const knob = useRef<HTMLSpanElement>(null);
  const active = useRef<number | null>(null);
  const set = (x: number, y: number) => {
    if (knob.current) knob.current.style.transform = `translate(${x * 34}px, ${y * 34}px)`;
    onMove(x, y);
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (active.current !== e.pointerId) return;
    const r = e.currentTarget.getBoundingClientRect();
    let x = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
    let y = axes === "x" ? 0 : (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    set(Math.abs(x) < 0.08 ? 0 : x, Math.abs(y) < 0.08 ? 0 : y);
  };
  const end = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (active.current !== e.pointerId) return;
    active.current = null; set(0, 0);
  };
  return (
    <div role="img" aria-label={label}
      onPointerDown={(e) => { active.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
      onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
      className="relative grid h-28 w-28 touch-none select-none place-items-center rounded-full border border-line bg-ink-900/90">
      <span ref={knob} className="h-12 w-12 rounded-full border border-accent/60 bg-ink-800 shadow-lg shadow-black/40 transition-transform duration-75 motion-reduce:transition-none" />
    </div>
  );
}

/** On-screen TeleOp controls for touch screens; writes into `state` (read by the simulation loop). */
export function TouchPad({ state, labels }: { state: RefObject<TouchState>; labels: Labels }) {
  const hold = (key: "right_trigger" | "a", on: boolean) => {
    if (key === "right_trigger") state.current.right_trigger = on ? 1 : 0; else state.current.a = on;
  };
  const press = (key: "right_trigger" | "a") => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => { e.currentTarget.setPointerCapture(e.pointerId); hold(key, true); },
    onPointerUp: () => hold(key, false), onPointerCancel: () => hold(key, false), onLostPointerCapture: () => hold(key, false),
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
  });
  const btn = "grid h-16 w-16 touch-none select-none place-items-center rounded-full border text-sm font-semibold active:scale-95 motion-reduce:active:scale-100";
  return (
    <section aria-label={labels.title} className="mt-3 rounded-[24px] border border-line bg-ink-850 p-3">
      <p className="text-xs text-fg-subtle">{labels.hint}</p>
      <div className="mt-3 flex items-center justify-between gap-3">
        <Stick label={labels.drive} axes="xy" onMove={(x, y) => { state.current.left_stick_x = x; state.current.left_stick_y = y; }} />
        <div className="flex flex-col items-center gap-2">
          <button type="button" aria-label={labels.launch} {...press("right_trigger")} className={`${btn} border-accent/70 bg-accent/20 text-accent`}>{labels.launch}</button>
          <button type="button" aria-label={labels.intake} {...press("a")} className={`${btn} h-12 w-12 border-signal/60 bg-signal/10 text-signal`}>A</button>
        </div>
        <Stick label={labels.turn} axes="x" onMove={(x) => { state.current.right_stick_x = x; }} />
      </div>
    </section>
  );
}
