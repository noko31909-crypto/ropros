"use client";

import { useState } from "react";
import { clsx } from "clsx";
import { CheckCircle2, XCircle } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { useAuth } from "@/components/auth/auth-provider";
import { ftcMessages } from "@/lib/i18n/messages/ftc";
import { assessMessages } from "@/lib/i18n/messages/assess";
import { FTC_PASS } from "@/content/ftc";
import { useFtcProgress } from "./use-ftc-progress";

export type QuizQuestion = { id: string; prompt: string; options: { text: string; ok: boolean; why: string }[] };

/**
 * Lesson quiz: answer every question, then see each choice explained. The best score is saved (0007).
 * With `pre` (a level number) it is the before check: only the first attempt is kept (save_ftc_pre, 0010).
 */
export function FtcQuiz({ lesson, questions, pre }: { lesson: string; questions: QuizQuestion[]; pre?: number }) {
  const t = useMessages(ftcMessages);
  const a = useMessages(assessMessages).pre;
  const { openAuth } = useAuth();
  const { signedIn, scores, save, savePre } = useFtcProgress();
  const [preNote, setPreNote] = useState<string | null>(null);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);
  const complete = questions.every((q) => picked[q.id] !== undefined);
  const correct = questions.filter((q) => q.options[picked[q.id] ?? -1]?.ok).length;
  const score = questions.length ? Math.round((correct / questions.length) * 100) : 0;
  const best = scores[lesson];

  const check = () => {
    if (!complete) return;
    setChecked(true);
    if (pre === undefined) { save(lesson, score); return; }
    const hadPre = scores[`l${pre}-pre`] !== undefined;
    const hadCheck = scores[`l${pre}-check`] !== undefined;
    setPreNote(savePre(pre, score) ? a.saved : hadPre ? a.already : hadCheck ? a.tooLate : a.already);
  };

  return (
    <div className="space-y-6">
      {pre === undefined && best !== undefined && best >= FTC_PASS && !checked && (
        <p className="inline-flex items-center gap-2 rounded-full border border-signal/40 bg-signal/10 px-3 py-1 text-sm text-signal">
          <CheckCircle2 className="h-4 w-4" aria-hidden />{t.passed} · {best} %
        </p>
      )}
      {questions.map((q, qi) => (
        <fieldset key={q.id} className="rounded-[28px] border border-line bg-ink-850 p-5 sm:p-6">
          <legend className="sr-only">{q.prompt}</legend>
          <p className="font-semibold text-fg"><span className="mr-2 font-mono text-accent">{qi + 1}.</span>{q.prompt}</p>
          <div className="mt-4 space-y-2">
            {q.options.map((o, oi) => {
              const isPicked = picked[q.id] === oi;
              const show = checked && (isPicked || o.ok);
              return (
                <label key={oi} className={clsx("block cursor-pointer rounded-2xl border p-3 transition-colors",
                  show && o.ok ? "border-signal/60 bg-signal/5" : show && isPicked ? "border-accent/60 bg-accent-soft" : isPicked ? "border-accent/50" : "border-line hover:border-fg-subtle")}>
                  <span className="flex items-start gap-3">
                    <input type="radio" name={q.id} className="mt-1 accent-[#a78bfa]" checked={isPicked} disabled={checked}
                      onChange={() => setPicked((p) => ({ ...p, [q.id]: oi }))} />
                    <span className="text-fg">{o.text}</span>
                  </span>
                  {show && (
                    <span className="mt-2 flex items-start gap-2 pl-7 text-sm text-fg-muted">
                      {o.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-signal" aria-hidden /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />}
                      <span><b className="text-fg">{o.ok ? t.right : t.wrong}.</b> {o.why}</span>
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
      <div className="flex flex-wrap items-center gap-3" aria-live="polite">
        {!checked ? (
          <button type="button" onClick={check} disabled={!complete}
            className="btn btn-primary">
            {t.quizCheck}
          </button>
        ) : (
          <>
            <p className="font-semibold text-fg">{t.quizScore(correct, questions.length)}</p>
            {pre === undefined
              ? <p className={score >= FTC_PASS ? "text-signal" : "text-fg-muted"}>{score >= FTC_PASS ? t.quizPass : t.quizRetry}</p>
              : preNote && <p className="text-fg-muted">{preNote}</p>}
            <button type="button" onClick={() => { setPicked({}); setChecked(false); setPreNote(null); }}
              className="btn btn-secondary">{t.quizAgain}</button>
          </>
        )}
        {!signedIn && (
          <button type="button" onClick={() => openAuth()} className="text-left text-sm text-accent underline-offset-4 hover:underline pointer-coarse:min-h-11">{t.quizSignIn}</button>
        )}
      </div>
    </div>
  );
}
