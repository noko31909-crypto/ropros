"use client";

import { useState } from "react";
import { clsx } from "clsx";
import { CheckCircle2, XCircle } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { useAuth } from "@/components/auth/auth-provider";
import { ftcMessages } from "@/lib/i18n/messages/ftc";
import { FTC_PASS } from "@/content/ftc";
import { useFtcProgress } from "./use-ftc-progress";

export type QuizQuestion = { id: string; prompt: string; options: { text: string; ok: boolean; why: string }[] };

/** Lesson quiz: answer every question, then see each choice explained. The best score is saved (0007). */
export function FtcQuiz({ lesson, questions }: { lesson: string; questions: QuizQuestion[] }) {
  const t = useMessages(ftcMessages);
  const { openAuth } = useAuth();
  const { signedIn, scores, save } = useFtcProgress();
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);
  const complete = questions.every((q) => picked[q.id] !== undefined);
  const correct = questions.filter((q) => q.options[picked[q.id] ?? -1]?.ok).length;
  const score = questions.length ? Math.round((correct / questions.length) * 100) : 0;
  const best = scores[lesson];

  const check = () => {
    if (!complete) return;
    setChecked(true);
    save(lesson, score);
  };

  return (
    <div className="space-y-6">
      {best !== undefined && best >= FTC_PASS && !checked && (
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
                    <input type="radio" name={q.id} className="mt-1 accent-[#ff169d]" checked={isPicked} disabled={checked}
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
            className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50">
            {t.quizCheck}
          </button>
        ) : (
          <>
            <p className="font-semibold text-fg">{t.quizScore(correct, questions.length)}</p>
            <p className={score >= FTC_PASS ? "text-signal" : "text-fg-muted"}>{score >= FTC_PASS ? t.quizPass : t.quizRetry}</p>
            <button type="button" onClick={() => { setPicked({}); setChecked(false); }}
              className="inline-flex min-h-11 items-center rounded-full border border-line px-5 font-semibold text-fg hover:border-accent/50">{t.quizAgain}</button>
          </>
        )}
        {!signedIn && (
          <button type="button" onClick={() => openAuth()} className="text-sm text-accent underline-offset-4 hover:underline">{t.quizSignIn}</button>
        )}
      </div>
    </div>
  );
}
