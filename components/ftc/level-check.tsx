"use client";

import { useEffect, useState } from "react";
import { useMessages } from "@/components/i18n/locale-provider";
import { ftcExtraMessages } from "@/lib/i18n/messages/ftc-extra";
import { FtcQuiz, type QuizQuestion } from "./quiz";

/**
 * Ten random questions from a level, picked after mount so the server and client render the same first frame.
 * mode "pre" is the before check (first attempt kept); the default is the level check that counts as "after".
 */
export function LevelCheck({ level, pool, mode = "post" }: { level: number; pool: QuizQuestion[]; mode?: "pre" | "post" }) {
  const t = useMessages(ftcExtraMessages).check;
  const [picked, setPicked] = useState<QuizQuestion[] | null>(null);
  useEffect(() => {
    const a = [...pool];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    setPicked(a.slice(0, 10));
  }, [pool]);
  if (!picked) return <p className="text-fg-muted" aria-live="polite">{t.loading}</p>;
  return mode === "pre"
    ? <FtcQuiz lesson={`l${level}-pre`} questions={picked} pre={level} />
    : <FtcQuiz lesson={`l${level}-check`} questions={picked} />;
}
