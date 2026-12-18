"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { clsx } from "clsx";
import { ArrowRight, Check, RotateCcw, X } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { labMessages } from "@/lib/i18n/messages/lab";
import { MASTERED, nextMastery } from "@/content/lab/skills";
import { SwitchSays } from "./switch-says";
import { useLabProgress } from "./use-lab-progress";

export type PracticeOption = { text: string; ok: boolean; why: string };
export type PracticeQuestion = { id: string; prompt: string; code?: string; options: PracticeOption[] };
type Round = { q: PracticeQuestion; order: number[] }[];

const ROUND = 3;
const shuffle = <T,>(a: T[]): T[] => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j]!, b[i]!]; } return b; };

/** A round of three questions. Missed questions come first next time; Switch explains each wrong option. */
export function Practice({ skill, questions, unlocks }: { skill: string; questions: PracticeQuestion[]; unlocks: { slug: string; title: string }[] }) {
  const t = useMessages(labMessages);
  const { loaded, signedIn, progress, save } = useLabProgress();
  const [round, setRound] = useState<Round>([]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [justMastered, setJustMastered] = useState(false);
  const mine = progress[skill] ?? { p: 0, missed: [] };
  const pct = Math.round(mine.p * 100);

  const build = useCallback((only?: string[]) => {
    const missed = new Set(only ?? mine.missed);
    const first = shuffle(questions.filter((q) => missed.has(q.id)));
    const rest = only ? [] : shuffle(questions.filter((q) => !missed.has(q.id)));
    const pick = [...first, ...rest].slice(0, ROUND);
    setRound(pick.map((q) => ({ q, order: shuffle(q.options.map((_, i) => i)) })));
    setIdx(0); setPicked(null); setResults([]); setJustMastered(false);
  }, [questions, mine.missed]);

  // Rounds are random, so they start after mount (no server/client mismatch).
  const [started, setStarted] = useState(false);
  useEffect(() => { if (loaded && !started) { build(); setStarted(true); } }, [loaded, started, build]);

  const cur = round[idx];
  const done = round.length > 0 && results.length === round.length && picked === null;

  const choose = useCallback((i: number) => {
    if (!cur || picked !== null) return;
    const opt = cur.q.options[cur.order[i]!];
    if (!opt) return;
    setPicked(i);
    setResults((r) => [...r, opt.ok]);
    const p = nextMastery(mine.p, opt.ok);
    const missed = opt.ok ? mine.missed.filter((m) => m !== cur.q.id) : [...new Set([cur.q.id, ...mine.missed])];
    if (mine.p < MASTERED && p >= MASTERED) setJustMastered(true);
    save(skill, { p, missed });
  }, [cur, picked, mine, save, skill]);

  const next = useCallback(() => { if (picked === null) return; setPicked(null); if (idx + 1 < round.length) setIdx(idx + 1); }, [picked, idx, round.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (["1", "2", "3", "4"].includes(e.key)) choose(Number(e.key) - 1);
      else if (e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [choose, next]);

  const missedNow = useMemo(() => round.filter((_, i) => results[i] === false).map((r) => r.q.id), [round, results]);
  const chosen = cur && picked !== null ? cur.q.options[cur.order[picked]!] : undefined;
  const mastered = mine.p >= MASTERED;

  return (
    <section aria-labelledby="practice" className="rounded-[28px] border border-line bg-ink-850 p-5 sm:p-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="practice" className="text-2xl font-semibold text-fg">{t.practice}</h2>
          <p className="mt-1 text-sm text-fg-muted">{t.practiceLead}</p>
        </div>
        <div className="w-full sm:w-56">
          <p className="text-sm text-fg-muted">{mastered ? t.mastered : t.mastery(pct)}</p>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-ink-800" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={t.mastery(pct)}>
            <div className="h-full rounded-full bg-gradient-to-r from-[#a43ade] to-accent transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>

      {!cur && !done && <div aria-busy="true" className="mt-6 h-48 animate-pulse rounded-2xl bg-ink-900 motion-reduce:animate-none" />}

      {cur && !done && (
        <div className="mt-6">
          <p className="font-mono text-xs text-fg-subtle">{t.progress(idx + 1, round.length)} · {t.keys}</p>
          <h3 className="mt-2 text-xl font-semibold text-fg">{cur.q.prompt}</h3>
          {cur.q.code && <pre className="mt-3 overflow-x-auto rounded-2xl border border-line bg-ink-950 p-4 font-mono text-sm text-fg"><code>{cur.q.code}</code></pre>}
          <ol className="mt-4 grid gap-2">
            {cur.order.map((oi, i) => {
              const o = cur.q.options[oi]!;
              const state = picked === null ? "idle" : o.ok ? "right" : picked === i ? "wrong" : "dim";
              return (
                <li key={oi}>
                  <button type="button" onClick={() => choose(i)} disabled={picked !== null}
                    className={clsx("flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-base transition-colors",
                      state === "idle" && "border-line bg-ink-900 text-fg hover:border-accent/50",
                      state === "right" && "border-signal/60 bg-signal-soft text-fg",
                      state === "wrong" && "border-accent/60 bg-accent-soft text-fg",
                      state === "dim" && "border-line bg-ink-900 text-fg-subtle")}>
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-ink-700 font-mono text-xs">
                      {state === "right" ? <Check className="h-4 w-4 text-signal" aria-hidden /> : state === "wrong" ? <X className="h-4 w-4 text-accent" aria-hidden /> : i + 1}
                    </span>
                    {o.text}
                  </button>
                </li>
              );
            })}
          </ol>
          {chosen && (
            <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between" role="status">
              <SwitchSays pose={chosen.ok ? "px-ok" : "px-oops"} alt={chosen.ok ? t.altOk : t.altOops} size="sm">
                <b className={chosen.ok ? "text-signal" : "text-accent"}>{chosen.ok ? t.correct : t.wrong}</b>{" "}{chosen.why}
              </SwitchSays>
              <button type="button" onClick={next} autoFocus
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-ink-950 hover:bg-accent-hover">
                {idx + 1 < round.length ? t.next : t.seeResult}<ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </div>
          )}
        </div>
      )}

      {done && (
        <div className="mt-6 space-y-5">
          <SwitchSays pose={justMastered ? "trophy" : "px-cheer"} alt={justMastered ? t.altTrophy : t.altOk} size={justMastered ? "lg" : "md"}>
            <b>{t.score(results.filter(Boolean).length, results.length)}.</b> {justMastered ? t.say.master : t.say.done}
          </SwitchSays>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => build()} className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-ink-950 hover:bg-accent-hover">{t.again}</button>
            {missedNow.length > 0 && (
              <button type="button" onClick={() => build(missedNow)} className="inline-flex h-11 items-center gap-2 rounded-xl border border-ink-700 bg-ink-900 px-5 text-sm font-semibold text-fg hover:border-fg-subtle">
                <RotateCcw className="h-4 w-4" aria-hidden />{t.retry}
              </button>
            )}
          </div>
        </div>
      )}

      {mastered && unlocks.length > 0 && (
        <div className="mt-8 border-t border-line pt-6">
          <h3 className="text-lg font-semibold text-fg">{t.unlockTitle}</h3>
          <p className="mt-1 text-sm text-fg-muted">{t.unlockBody}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {unlocks.map((u) => (
              <li key={u.slug}><Link href={`/projects/${u.slug}`} className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-accent-soft px-4 py-2 text-sm text-fg hover:border-accent">{u.title}<ArrowRight className="h-4 w-4 text-accent" aria-hidden /></Link></li>
            ))}
          </ul>
        </div>
      )}
      {loaded && <p className="mt-6 text-xs text-fg-subtle">{signedIn ? t.accountNote : t.localNote}</p>}
    </section>
  );
}
