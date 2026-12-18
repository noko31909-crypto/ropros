"use client";

import { CheckCircle2 } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { ftcMessages } from "@/lib/i18n/messages/ftc";
import { FTC_PASS } from "@/content/ftc";
import { useFtcProgress } from "./use-ftc-progress";

/** A "passed" tick for one lesson card. */
export function LessonTick({ lesson }: { lesson: string }) {
  const t = useMessages(ftcMessages);
  const { scores } = useFtcProgress();
  if ((scores[lesson] ?? 0) < FTC_PASS) return null;
  return <span className="inline-flex items-center gap-1 text-xs font-semibold text-signal"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden />{t.passed}</span>;
}

/** "n of m lessons passed" for the academy header. */
export function AcademyProgress({ lessons }: { lessons: string[] }) {
  const t = useMessages(ftcMessages);
  const { scores } = useFtcProgress();
  const done = lessons.filter((l) => (scores[l] ?? 0) >= FTC_PASS).length;
  return (
    <div className="max-w-sm">
      <p className="text-sm text-fg-muted">{t.progress(done, lessons.length)}</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-ink-800" role="progressbar" aria-valuemin={0} aria-valuemax={lessons.length} aria-valuenow={done}>
        <div className="h-full rounded-full bg-signal transition-[width]" style={{ width: `${lessons.length ? (done / lessons.length) * 100 : 0}%` }} />
      </div>
    </div>
  );
}
