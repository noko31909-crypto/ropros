"use client";

import { useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { impactMessages } from "@/lib/i18n/messages/impact";
import { assessMessages } from "@/lib/i18n/messages/assess";
import { CollaborationRow, ImpactStats, parseRows, type ImpactStatsData } from "@/lib/impact/schemas";
import type { z } from "zod";

const ZERO: ImpactStatsData = {
  learners: 0, lessons_passed: 0, milestones_verified: 0, events_verified: 0, people_reached: 0, new_to_first: 0,
  schools_approved: 0, mentors_approved: 0, mentorship_matched: 0, help_done: 0,
  assessments: { pairs: 0, avg_pre: 0, avg_post: 0 }, months: [],
};

function lastMonths(count: number): string[] {
  const d = new Date();
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - i, 1));
    out.push(m.toISOString().slice(0, 7));
  }
  return out;
}

/** Live counts from impact_stats() (0008). Zero until there is verified data; never estimated. */
export function ImpactDashboard() {
  const t = useMessages(impactMessages).impact;
  const a = useMessages(assessMessages);
  const { locale } = useLocale();
  const [s, setS] = useState<ImpactStatsData>(ZERO);
  const [collabs, setCollabs] = useState<z.infer<typeof CollaborationRow>[]>([]);
  useEffect(() => {
    let off = false;
    void (async () => {
      try {
        const supabase = getSupabaseBrowserClient();
        const [stats, list] = await Promise.all([supabase.rpc("impact_stats"), supabase.rpc("public_collaborations")]);
        const p = ImpactStats.safeParse(stats.data);
        if (off) return;
        if (p.success) setS(p.data);
        setCollabs(parseRows(CollaborationRow, list.data));
      } catch { /* keep zeros */ }
    })();
    return () => { off = true; };
  }, []);

  const n = (x: number) => x.toLocaleString(LOCALE_TAG[locale]);
  const groups: { key: keyof typeof t.groups; items: [string, number][] }[] = [
    { key: "learn", items: [[t.learners, s.learners], [t.lessonsPassed, s.lessons_passed], [t.milestonesVerified, s.milestones_verified]] },
    { key: "reach", items: [[t.eventsVerified, s.events_verified], [t.peopleReached, s.people_reached], [t.newToFirst, s.new_to_first]] },
    { key: "connect", items: [[t.schoolsApproved, s.schools_approved], [t.mentorsApproved, s.mentors_approved], [t.mentorshipMatched, s.mentorship_matched], [t.helpDone, s.help_done]] },
  ];
  const byMonth = new Map(s.months.map((m) => [m.month, m]));
  const months = lastMonths(12).map((m) => ({ month: m, events: byMonth.get(m)?.events ?? 0, reached: byMonth.get(m)?.reached ?? 0 }));
  const max = Math.max(1, ...months.map((m) => m.events));
  const label = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString(LOCALE_TAG[locale], { month: "short", year: "2-digit", timeZone: "UTC" });

  return (
    <div className="space-y-10">
      {groups.map((g) => (
        <section key={g.key} aria-labelledby={`impact-${g.key}`}>
          <h2 id={`impact-${g.key}`} className="text-xl font-semibold text-fg">{t.groups[g.key].title}</h2>
          <p className="mt-1 text-sm text-fg-muted">{t.groups[g.key].body}</p>
          <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {g.items.map(([lbl, v]) => (
              <div key={lbl} className="rounded-[28px] border border-line bg-ink-850 p-5">
                <dt className="text-sm text-fg-muted">{lbl}</dt>
                <dd className="mt-2 font-mono text-3xl font-semibold text-fg">{n(v)}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}

      <section aria-labelledby="impact-assess">
        <h2 id="impact-assess" className="text-xl font-semibold text-fg">{a.impact.title}</h2>
        <p className="mt-1 text-sm text-fg-muted">{a.impact.body}</p>
        <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {([[a.impact.pairs, n(s.assessments.pairs)], [a.impact.avgPre, `${s.assessments.avg_pre}%`], [a.impact.avgPost, `${s.assessments.avg_post}%`]] as const).map(([lbl, v]) => (
            <div key={lbl} className="rounded-[28px] border border-line bg-ink-850 p-5">
              <dt className="text-sm text-fg-muted">{lbl}</dt>
              <dd className="mt-2 font-mono text-3xl font-semibold text-fg">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 max-w-3xl text-sm text-fg-subtle">{a.impact.note}</p>
      </section>

      <section aria-labelledby="impact-chart" className="rounded-[28px] border border-line bg-ink-850 p-5 sm:p-6">
        <h2 id="impact-chart" className="text-xl font-semibold text-fg">{t.chartTitle}</h2>
        <div className="mt-6 flex h-48 items-end gap-1.5 sm:gap-3" aria-hidden>
          {months.map((m) => (
            <div key={m.month} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              <span className="font-mono text-[11px] text-fg-muted">{m.events > 0 ? m.events : ""}</span>
              <div className="w-full rounded-t-md bg-accent transition-[height] motion-reduce:transition-none" style={{ height: `${(m.events / max) * 100}%`, minHeight: m.events > 0 ? 4 : 1 }} />
              <span className="w-full truncate text-center text-[10px] text-fg-subtle">{label(m.month)}</span>
            </div>
          ))}
        </div>
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-fg-muted hover:text-fg">{t.chartTable}</summary>
          <table className="mt-3 w-full text-left">
            <thead><tr className="text-fg-subtle"><th className="py-1 font-normal">{t.chartMonth}</th><th className="py-1 font-normal">{t.chartEvents}</th><th className="py-1 font-normal">{t.chartReached}</th></tr></thead>
            <tbody>
              {months.map((m) => <tr key={m.month} className="border-t border-line text-fg"><td className="py-1">{label(m.month)}</td><td className="py-1 font-mono">{n(m.events)}</td><td className="py-1 font-mono">{n(m.reached)}</td></tr>)}
            </tbody>
          </table>
        </details>
      </section>

      <section aria-labelledby="impact-collab">
        <h2 id="impact-collab" className="text-xl font-semibold text-fg">{a.collab.title}</h2>
        <p className="mt-1 text-sm text-fg-muted">{a.collab.body}</p>
        {collabs.length === 0 ? (
          <p className="mt-4 rounded-[28px] border border-dashed border-line p-5 text-sm text-fg-muted">{a.collab.empty}</p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {collabs.map((c) => (
              <li key={`${c.partner_name}-${c.held_on}`} className="rounded-[28px] border border-line bg-ink-850 p-5">
                <p className="font-semibold text-fg">{c.partner_name}</p>
                <p className="mt-0.5 text-xs text-fg-subtle">{a.collab.kinds[c.partner_kind] ?? c.partner_kind} · {new Date(`${c.held_on.slice(0, 10)}T00:00:00Z`).toLocaleDateString(LOCALE_TAG[locale], { dateStyle: "medium", timeZone: "UTC" })}</p>
                <p className="mt-2 whitespace-pre-line text-sm text-fg-muted">{c.activity}</p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="impact-notes">
        <h2 id="impact-notes" className="text-lg font-semibold text-fg">{t.notesTitle}</h2>
        <ul className="mt-3 max-w-3xl list-disc space-y-1 pl-5 text-sm text-fg-muted">
          {t.notes.map((x) => <li key={x}>{x}</li>)}
        </ul>
      </section>
    </div>
  );
}
