"use client";

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import Link from "next/link";
import { Check, Copy, Play, Terminal } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { useWorkbench } from "@/components/workbench/workbench-provider";
import { roverMessages } from "@/lib/i18n/messages/rover";
import { KIT, KIT_QTY, WIRES, needsFor, type KitId, type StepId, type WireColor } from "@/lib/workshop/rover/data";
import type { RoverSaved } from "@/lib/workshop/rover/save";

export const WIRE_DOT: Record<WireColor | "white" | "brown", string> = { red: "#e02830", black: "#3a3a44", cyan: "#12bad4", pink: "#f062aa", purple: "#9454de", blue: "#3070f0", orange: "#f68820", gray: "#8e92a0", yellow: "#f6c824", green: "#30b258", white: "#eeeef4", brown: "#885430" };

export function useCopy(): [string | null, (key: string, text: string) => void] {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return [copied, (key, text) => { void navigator.clipboard?.writeText(text).then(() => { setCopied(key); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setCopied(null), 1600); }, () => undefined); }];
}

export function Heading({ children, note }: { children: string; note?: string }) {
  return <div className="mt-6 flex items-center justify-between gap-3 border-b border-line pb-2"><h3 className="text-sm font-semibold text-fg">{children}</h3>{note && <span className="font-mono text-xs text-fg-subtle">{note}</span>}</div>;
}
export function Tick({ on, label, onClick, children }: { on: boolean; label: string; onClick: () => void; children?: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} aria-label={label} onClick={onClick} className="group -m-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full">
      <span className={`inline-flex h-7 w-7 items-center justify-center rounded-full font-mono text-xs font-semibold transition-colors ${on ? "bg-accent text-ink-950" : "border border-ink-700 text-fg-muted group-hover:border-accent"}`}>{on ? <Check className="h-3.5 w-3.5" aria-hidden /> : children}</span>
    </button>
  );
}

/** Everything a build step says: parts, tasks, wires, code, the check and the mistake to avoid. */
export function StepPanel({ step, task, catalog, source, saved, setSaved, kit, setKit, replay, live, wire, pinned, hoverWire, pinWire, pinName, wires }: {
  step: StepId; task: number; catalog: Partial<Record<KitId, string>>; source: string; saved: RoverSaved; setSaved: Dispatch<SetStateAction<RoverSaved>>;
  kit: KitId | null; setKit: (k: KitId | null) => void; replay: (k: number) => void; live: boolean;
  wire: number | null; pinned: number | null; hoverWire: (i: number | null) => void; pinWire: (i: number) => void; pinName: (id: string) => string; wires: number[];
}) {
  const t = useMessages(roverMessages), text = t.steps[step], bench = useWorkbench();
  const [copied, copy] = useCopy();
  const rows = useRef(new Map<KitId, HTMLLIElement>());
  // A part tapped on the mat brings its row into view, inside the panel only.
  useEffect(() => { const el = kit && rows.current.get(kit), box = el && el.closest<HTMLElement>("[class*='overflow-y-auto']"); if (el && box && box.scrollHeight > box.clientHeight) { const a = el.getBoundingClientRect(), b = box.getBoundingClientRect(); if (a.top < b.top || a.bottom > b.bottom) box.scrollTop += a.top - b.top - b.height / 2; } }, [kit]);

  if (step === "parts") {
    const owned = KIT.filter((k) => { const id = catalog[k]; return id !== undefined && bench.parts.includes(id); }), fresh = owned.filter((k) => !saved.kit.includes(k));
    const toggle = (k: KitId) => setSaved((v) => ({ ...v, kit: v.kit.includes(k) ? v.kit.filter((x) => x !== k) : [...v.kit, k] }));
    return (
      <>
        <Heading note={t.parts.have(saved.kit.length, KIT.length)}>{t.need}</Heading>
        <ul className="-mx-2 mt-1">
          {KIT.map((k) => (
            <li key={k} ref={(el) => { if (el) rows.current.set(k, el); else rows.current.delete(k); }} onPointerEnter={(e) => { if (e.pointerType === "mouse") setKit(k); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") setKit(null); }}
              className={`flex items-center gap-3 rounded-2xl px-3.5 py-1 ${kit === k ? "bg-accent-soft" : ""}`}>
              <Tick on={saved.kit.includes(k)} label={t.parts.tick(t.kit[k].name)} onClick={() => toggle(k)} />
              <button type="button" onClick={() => setKit(kit === k ? null : k)} onFocus={() => setKit(k)} className="min-w-0 flex-1 py-1.5 text-left">
                <span className="block text-sm font-medium leading-snug text-fg">{t.kit[k].name}</span>
                <span className="block text-xs leading-snug text-fg-subtle">{t.kit[k].why}{owned.includes(k) ? `. ${t.parts.owned}` : ""}</span>
              </button>
              <span className="shrink-0 font-mono text-sm text-fg-muted">×{KIT_QTY[k]}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-wrap gap-2">
          {bench.ready && fresh.length > 0 && <button type="button" onClick={() => setSaved((v) => ({ ...v, kit: KIT.filter((k) => v.kit.includes(k) || fresh.includes(k)) }))} className="btn btn-secondary btn-sm"><Check aria-hidden />{t.parts.fromBench}</button>}
          <Link href="/shopping" className="btn btn-ghost btn-sm">{t.parts.shop}</Link>
        </div>
      </>
    );
  }

  const done = text.tasks.filter((_, i) => saved.done.includes(`${step}:${i}`)).length, needs = needsFor(step);
  return (
    <>
      {needs.length > 0 && <>
        <Heading>{t.need}</Heading>
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {needs.map((n) => <li key={n.id} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-ink-900 py-1 pl-2.5 pr-3 text-[13px] text-fg-muted"><span className="font-mono font-semibold text-accent">{n.qty}×</span>{t.needs[n.id]}</li>)}
        </ul>
      </>}
      <Heading note={`${done} / ${text.tasks.length}`}>{t.todo}</Heading>
      <ol className="-mx-2 mt-1.5">
        {text.tasks.map((x, i) => {
          const key = `${step}:${i}`, on = saved.done.includes(key), now = live && task === i;
          return (
            <li key={key} aria-current={now ? "true" : undefined} className={`flex items-start gap-3 rounded-2xl px-3.5 py-2.5 transition-colors ${now ? "bg-accent-soft" : ""}`}>
              <Tick on={on} label={t.doneTask(i + 1)} onClick={() => setSaved((v) => ({ ...v, done: on ? v.done.filter((d) => d !== key) : [...v.done, key] }))}>{String(i + 1)}</Tick>
              <p className={`min-w-0 flex-1 pt-0.5 text-sm leading-relaxed ${on && !now ? "text-fg-subtle" : "text-fg"}`}>{x}</p>
              {live && <button type="button" onClick={() => replay(i)} aria-label={t.replay(i + 1)} title={t.replay(i + 1)} className="-my-1.5 -mr-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-fg-subtle hover:bg-ink-800 hover:text-accent"><Play className="h-4 w-4" aria-hidden /></button>}
            </li>
          );
        })}
      </ol>
      {wires.length > 0 && <>
        <Heading>{t.wires.title}</Heading>
        <ul className="-mx-2 mt-1.5" onPointerLeave={() => hoverWire(null)}>
          {wires.map((i) => {
            const w = WIRES[i]!, a = pinName(w.from), b = pinName(w.to);
            return (
              <li key={i}>
                <button type="button" aria-label={t.wires.show(a, b)} aria-pressed={pinned === i} onClick={() => pinWire(i)} onPointerEnter={(e) => { if (e.pointerType === "mouse") hoverWire(i); }} onFocus={() => hoverWire(i)} onBlur={() => hoverWire(null)}
                  className={`grid min-h-11 w-full grid-cols-[1fr_2.25rem_1fr] items-center gap-2 rounded-2xl px-3.5 text-left font-mono text-[13px] ${wire === i ? "bg-accent-soft text-fg" : "text-fg-muted hover:text-fg"}`}>
                  <span>{a}</span><span aria-hidden className="h-1.5 rounded-full ring-1 ring-ink-700" style={{ background: WIRE_DOT[w.color] }} /><span>{b}</span>
                </button>
              </li>
            );
          })}
        </ul>
        {live && <p className="mt-2 text-xs text-fg-subtle">{t.wires.how}</p>}
      </>}
      {step === "code" && <>
        <Heading note="rover_4wd.ino">{t.code.title}</Heading>
        <pre tabIndex={0} aria-label="rover_4wd.ino" className="mt-3 max-h-72 overflow-auto rounded-2xl border border-line bg-ink-900 p-3.5 font-mono text-[11.5px] leading-5 text-fg-muted"><code>{source}</code></pre>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => copy("code", source)} className="btn btn-secondary btn-sm">{copied ? <Check aria-hidden /> : <Copy aria-hidden />}{copied ? t.code.copied : t.code.copy}</button>
          <Link href="/serial?baud=9600" className="btn btn-ghost btn-sm"><Terminal aria-hidden />{t.code.serial}</Link>
        </div>
      </>}
      <dl className="mt-6 space-y-4 border-t border-line pt-4 text-sm leading-relaxed">
        <div><dt className="font-semibold text-fg">{t.check}</dt><dd className="mt-0.5 text-fg-muted">{text.check}</dd></div>
        <div><dt className="font-semibold text-fg">{t.mistake}</dt><dd className="mt-0.5 text-fg-muted">{text.mistake}</dd></div>
      </dl>
    </>
  );
}
