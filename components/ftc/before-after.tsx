"use client";

import Link from "next/link";
import { ArrowRight, ClipboardCheck } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { assessMessages } from "@/lib/i18n/messages/assess";
import { useFtcProgress } from "./use-ftc-progress";

/** A learner's before score, level check score and gain for one level. Offers the before check while it still makes sense. */
export function BeforeAfter({ level, offerPre = true }: { level: number; offerPre?: boolean }) {
  const t = useMessages(assessMessages);
  const { scores } = useFtcProgress();
  const pre = scores[`l${level}-pre`];
  const post = scores[`l${level}-check`];

  if (pre === undefined && post === undefined) {
    return offerPre ? (
      <Link href={`/ftc/check/${level}?mode=pre`} className="btn btn-ghost btn-sm">
        <ClipboardCheck className="text-accent" aria-hidden />{t.pre.cta}
      </Link>
    ) : null;
  }
  if (pre === undefined) return null;
  return (
    <p className="inline-flex flex-wrap items-center gap-2 rounded-full border border-line bg-ink-850 px-3 py-1.5 text-sm text-fg-muted">
      <span>{t.ba.before} <b className="font-mono text-fg">{pre}%</b></span>
      <ArrowRight className="h-3.5 w-3.5 text-accent" aria-hidden />
      {post === undefined
        ? <span>{t.ba.noAfter}</span>
        : <>
            <span>{t.ba.after} <b className="font-mono text-fg">{post}%</b></span>
            <span className={post - pre >= 0 ? "font-mono text-signal" : "font-mono text-fg-subtle"}>({t.ba.gain(post - pre)})</span>
          </>}
    </p>
  );
}
