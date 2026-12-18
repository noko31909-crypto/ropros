"use client";

import { Award, Info } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { ftcExtraMessages } from "@/lib/i18n/messages/ftc-extra";
import { FTC_PASS } from "@/content/ftc";
import { PrintButton } from "@/components/first/print-button";
import { useFtcProgress } from "./use-ftc-progress";

/** The learner's passed level checks (l<N>-check). A record of learning on RoPros, never an official FIRST certificate. */
export function CompletionRecord({ levels }: { levels: { n: number; title: string }[] }) {
  const t = useMessages(ftcExtraMessages).cert;
  const { locale } = useLocale();
  const { ready, profile } = useAuth();
  const { scores } = useFtcProgress();
  if (!ready) return null;
  const passed = levels.flatMap((l) => {
    const s = scores[`l${l.n}-check`];
    return s !== undefined && s >= FTC_PASS ? [{ ...l, score: s }] : [];
  });
  const disclaimer = (
    <p className="flex items-start gap-2 rounded-2xl border border-accent/40 bg-accent-soft p-4 text-sm font-semibold text-fg print:border-black print:bg-white print:text-black">
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{t.disclaimer}
    </p>
  );
  if (passed.length === 0) return <div className="space-y-4"><p className="text-fg-muted">{t.none}</p>{disclaimer}</div>;
  return (
    <div className="space-y-6">
      <article className="rounded-[28px] border border-line bg-ink-850 p-6 sm:p-10 print:border-black print:bg-white print:text-black">
        <p className="flex items-center gap-2 font-mono text-sm text-accent print:text-black"><Award className="h-5 w-5" aria-hidden />RoPros · FTC Academy</p>
        <h2 className="mt-4 text-2xl font-semibold text-fg print:text-black sm:text-3xl">{t.title}</h2>
        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div><dt className="text-xs text-fg-muted print:text-black">{t.learner}</dt><dd className="mt-1 text-lg text-fg print:text-black">{profile ? `@${profile.name}` : t.guest}</dd></div>
          <div><dt className="text-xs text-fg-muted print:text-black">{t.date}</dt><dd className="mt-1 text-lg text-fg print:text-black">{new Date().toLocaleDateString(LOCALE_TAG[locale], { day: "numeric", month: "long", year: "numeric" })}</dd></div>
        </dl>
        <ul className="mt-6 space-y-2">
          {passed.map((l) => <li key={l.n} className="rounded-2xl border border-line p-3 text-fg print:border-black print:text-black"><b>{t.levelPassed(l.n, l.score)}</b> — {l.title}</li>)}
        </ul>
        <div className="mt-6">{disclaimer}</div>
      </article>
      <PrintButton label={t.print} />
    </div>
  );
}
