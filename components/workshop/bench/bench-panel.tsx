"use client";

import { useEffect, useRef, type Dispatch, type SetStateAction } from "react";
import Link from "next/link";
import { Check, Copy, Play, Terminal } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { useWorkbench } from "@/components/workbench/workbench-provider";
import { benchMessages } from "@/lib/i18n/messages/bench";
import { roverMessages } from "@/lib/i18n/messages/rover";
import type { Plan } from "@/lib/workshop/bench/plan";
import type { BenchSaved } from "@/lib/workshop/bench/save";
import type { BuildWords } from "@/lib/workshop/bench/words";
import { Heading, Tick, WIRE_DOT, useCopy } from "../rover/step-panel";

/** The guide's program. `baud` is null when it prints to a terminal instead of a serial port. */
export type Source = { files: { filename: string; source: string }[]; lines: string[]; baud: number | null };

/** The text side of one step: parts, tasks, wires, code or output, then the check and the mistake to avoid. */
export function BenchPanel({ at, plan, words, source, task, live, saved, setSaved, group, setGroup, replay, wire, pinned, hoverWire, pinWire }: {
  at: number; plan: Plan; words: BuildWords; source: Source; task: number; live: boolean; saved: BenchSaved; setSaved: Dispatch<SetStateAction<BenchSaved>>;
  group: string | null; setGroup: (id: string | null) => void; replay: (k: number) => void;
  wire: number | null; pinned: number | null; hoverWire: (i: number | null) => void; pinWire: (i: number) => void;
}) {
  const t = useMessages(roverMessages), tb = useMessages(benchMessages), bench = useWorkbench(), [copied, copy] = useCopy();
  const step = plan.steps[at]!, text = words.steps[at]!, kind = step.kind, wires = step.tasks.flatMap((k) => k.wires);
  const rows = useRef(new Map<string, HTMLLIElement>());
  // A part tapped on the mat brings its row into view, inside the panel only.
  useEffect(() => { const el = group && rows.current.get(group), box = el && el.closest<HTMLElement>("[class*='overflow-y-auto']"); if (el && box && box.scrollHeight > box.clientHeight) { const a = el.getBoundingClientRect(), b = box.getBoundingClientRect(); if (a.top < b.top || a.bottom > b.bottom) box.scrollTop += a.top - b.top - b.height / 2; } }, [group]);

  if (kind === "parts") {
    const owned = words.rows.filter((r) => r.part !== undefined && bench.parts.includes(r.part)).map((r) => r.id), fresh = owned.filter((k) => !saved.kit.includes(k));
    return (
      <>
        <Heading note={t.parts.have(saved.kit.length, words.rows.length)}>{t.need}</Heading>
        <ul className="-mx-2 mt-1">
          {words.rows.map((r) => (
            <li key={r.id} ref={(el) => { if (el) rows.current.set(r.id, el); else rows.current.delete(r.id); }} onPointerEnter={(e) => { if (e.pointerType === "mouse") setGroup(r.id); }} onPointerLeave={(e) => { if (e.pointerType === "mouse") setGroup(null); }}
              className={`flex items-center gap-3 rounded-2xl px-3.5 py-1 ${group === r.id ? "bg-accent-soft" : ""}`}>
              <Tick on={saved.kit.includes(r.id)} label={t.parts.tick(r.name)} onClick={() => setSaved((v) => ({ ...v, kit: v.kit.includes(r.id) ? v.kit.filter((x) => x !== r.id) : [...v.kit, r.id] }))} />
              <button type="button" onClick={() => setGroup(group === r.id ? null : r.id)} onFocus={() => setGroup(r.id)} className="min-w-0 flex-1 py-1.5 text-left">
                <span className="block text-sm font-medium leading-snug text-fg">{r.name}</span>
                <span className="block text-xs leading-snug text-fg-subtle">{r.why}{owned.includes(r.id) ? `. ${t.parts.owned}` : ""}</span>
              </button>
              <span className="shrink-0 font-mono text-sm text-fg-muted">×{r.qty}</span>
            </li>
          ))}
        </ul>
        {words.extra.length > 0 && <p className="mt-3 text-xs leading-relaxed text-fg-subtle"><span className="font-semibold text-fg-muted">{tb.notShown}:</span> {words.extra.join(", ")}.</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          {bench.ready && fresh.length > 0 && <button type="button" onClick={() => setSaved((v) => ({ ...v, kit: [...v.kit, ...fresh] }))} className="btn btn-secondary btn-sm"><Check aria-hidden />{t.parts.fromBench}</button>}
          <Link href="/shopping" className="btn btn-ghost btn-sm">{t.parts.shop}</Link>
        </div>
      </>
    );
  }

  const done = text.tasks.filter((_, i) => saved.done.includes(`${at}:${i}`)).length;
  /** Safety notes come up where power first gets connected from outside, or with the code when USB is the only source. */
  const warn = kind === "supply" ? step.n === 1 : kind === "code" && !plan.steps.some((s) => s.kind === "supply");
  return (
    <>
      {text.tasks.length > 0 && <>
        <Heading note={`${done} / ${text.tasks.length}`}>{t.todo}</Heading>
        <ol className="-mx-2 mt-1.5">
          {text.tasks.map((x, i) => {
            const key = `${at}:${i}`, on = saved.done.includes(key), now = live && task === i;
            return (
              <li key={key} aria-current={now ? "true" : undefined} className={`flex items-start gap-3 rounded-2xl px-3.5 py-2.5 transition-colors ${now ? "bg-accent-soft" : ""}`}>
                <Tick on={on} label={t.doneTask(i + 1)} onClick={() => setSaved((v) => ({ ...v, done: on ? v.done.filter((d) => d !== key) : [...v.done, key] }))}>{String(i + 1)}</Tick>
                <p className={`min-w-0 flex-1 break-words pt-0.5 text-sm leading-relaxed ${on && !now ? "text-fg-subtle" : "text-fg"}`}>{x}</p>
                {live && <button type="button" onClick={() => replay(i)} aria-label={t.replay(i + 1)} title={t.replay(i + 1)} className="-my-1.5 -mr-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-fg-subtle hover:bg-ink-800 hover:text-accent"><Play className="h-4 w-4" aria-hidden /></button>}
              </li>
            );
          })}
        </ol>
      </>}
      {wires.length > 0 && <>
        <Heading note={String(wires.length)}>{t.wires.title}</Heading>
        <ul className="-mx-2 mt-1.5" onPointerLeave={() => hoverWire(null)}>
          {wires.map((i) => {
            const w = words.wires[i]!;
            return (
              <li key={i}>
                <button type="button" aria-label={`${t.wires.show(w.a, w.b)}${w.note ? `. ${w.note}` : ""}`} aria-pressed={pinned === i} onClick={() => pinWire(i)} onPointerEnter={(e) => { if (e.pointerType === "mouse") hoverWire(i); }} onFocus={() => hoverWire(i)} onBlur={() => hoverWire(null)}
                  className={`block min-h-11 w-full rounded-2xl px-3.5 py-2 text-left ${wire === i ? "bg-accent-soft text-fg" : "text-fg-muted hover:text-fg"}`}>
                  <span className="grid grid-cols-[1fr_2.25rem_1fr] items-center gap-2 font-mono text-[13px] leading-snug"><span className="min-w-0 break-words">{w.a}</span><span aria-hidden className="h-1.5 rounded-full ring-1 ring-ink-700" style={{ background: WIRE_DOT[w.color] }} /><span className="min-w-0 break-words">{w.b}</span></span>
                  {w.note && <span className="mt-0.5 block text-xs leading-snug text-fg-subtle">{w.note}</span>}
                </button>
              </li>
            );
          })}
        </ul>
        {live && <p className="mt-2 text-xs text-fg-subtle">{tb.wiresHow}</p>}
      </>}
      {warn && words.safety.length > 0 && <>
        <Heading>{tb.safety}</Heading>
        <ul className="mt-3 list-disc space-y-1.5 pl-4 text-sm leading-relaxed text-fg-muted marker:text-accent">{words.safety.map((s) => <li key={s}>{s}</li>)}</ul>
      </>}
      {kind === "code" && source.files.map((f) => (
        <div key={f.filename}>
          <Heading note={f.filename}>{tb.program}</Heading>
          <pre tabIndex={0} aria-label={f.filename} className="mt-3 max-h-72 overflow-auto rounded-2xl border border-line bg-ink-900 p-3.5 font-mono text-[11.5px] leading-5 text-fg-muted"><code>{f.source}</code></pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => copy(f.filename, f.source)} className="btn btn-secondary btn-sm">{copied === f.filename ? <Check aria-hidden /> : <Copy aria-hidden />}{copied === f.filename ? t.code.copied : t.code.copy}</button>
            {source.baud !== null && <Link href={`/serial?baud=${source.baud}`} className="btn btn-ghost btn-sm"><Terminal aria-hidden />{t.code.serial}</Link>}
          </div>
        </div>
      ))}
      {kind === "run" && <>
        <Heading>{tb.output}</Heading>
        <pre tabIndex={0} aria-label={tb.output} className="mt-3 max-h-64 overflow-auto rounded-2xl border border-line bg-ink-900 p-3.5 font-mono text-[11.5px] leading-5 text-fg-muted"><code>{source.lines.join("\n")}</code></pre>
        <p className="mt-2 text-xs text-fg-subtle">{tb.outputNote}</p>
      </>}
      <dl className="mt-6 space-y-4 border-t border-line pt-4 text-sm leading-relaxed">
        <div><dt className="font-semibold text-fg">{t.check}</dt><dd className="mt-0.5 text-fg-muted">{text.check}</dd></div>
        <div><dt className="font-semibold text-fg">{t.mistake}</dt><dd className="mt-0.5 text-fg-muted">{text.mistake}</dd></div>
      </dl>
    </>
  );
}
