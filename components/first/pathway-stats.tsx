"use client";

import { useEffect, useState } from "react";
import { z } from "zod";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { firstMessages } from "@/lib/i18n/messages/first";

const Count = z.object({ reported: z.number().int().nonnegative(), verified: z.number().int().nonnegative() });
/** Shape of first_pathway_stats() (0007). Anything else is treated as no data. */
export const StatsSchema = z.object({
  learners: z.number().int().nonnegative(),
  lessons_passed: z.number().int().nonnegative(),
  milestones: z.record(z.string(), Count),
  requests_done: z.number().int().nonnegative(),
});
export type PathwayStatsData = z.infer<typeof StatsSchema>;

const ZERO: PathwayStatsData = { learners: 0, lessons_passed: 0, milestones: {}, requests_done: 0 };

/** Real counts from the database, zero when there is no data yet. Never estimated. */
export function PathwayStats() {
  const t = useMessages(firstMessages).home;
  const { locale } = useLocale();
  const [s, setS] = useState<PathwayStatsData>(ZERO);
  useEffect(() => {
    let off = false;
    void (async () => {
      try {
        const { data } = await getSupabaseBrowserClient().rpc("first_pathway_stats");
        const p = StatsSchema.safeParse(data);
        if (!off && p.success) setS(p.data);
      } catch { /* keep zeros */ }
    })();
    return () => { off = true; };
  }, []);
  const n = (x: number) => x.toLocaleString(LOCALE_TAG[locale]);
  const m = (k: string) => s.milestones[k] ?? { reported: 0, verified: 0 };
  const items: [string, number, number | null][] = [
    [t.learners, s.learners, null],
    [t.lessons, s.lessons_passed, null],
    [t.interested, m("interested_in_joining").reported, null],
    [t.joined, m("joined_team").reported, m("joined_team").verified],
  ];
  return (
    <div>
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {items.map(([label, v, verified]) => (
          <div key={label} className="rounded-[28px] border border-line bg-ink-850 p-5">
            <dt className="text-sm text-fg-muted">{label}</dt>
            <dd className="mt-2 font-mono text-3xl font-semibold text-fg">{n(v)}</dd>
            {verified !== null && <dd className="mt-1 text-xs text-signal">{t.verifiedOf(verified)}</dd>}
          </div>
        ))}
      </dl>
      <p className="mt-3 max-w-3xl text-sm text-fg-subtle">{t.statsNote}</p>
    </div>
  );
}
