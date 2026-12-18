"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import { z } from "zod";
import { ArrowLeft, Download, ExternalLink, Printer } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { useAuth } from "@/components/auth/auth-provider";
import { useMessages } from "@/components/i18n/locale-provider";
import { portfolioMessages } from "@/lib/i18n/messages/portfolio";
import { teamMessages } from "@/lib/i18n/messages/team";
import { impactMessages } from "@/lib/i18n/messages/impact";
import { OFFICIAL, SEASON } from "@/lib/ftc/official";
import { OverviewSchema, type Overview } from "@/lib/team/schemas";
import { buildDraft, estimatePages, toMarkdown, type Cover, type DraftSection, type DraftWords, type OwnEvent } from "@/lib/team/portfolio";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EventRow = z.object({
  title: z.string(), kind: z.string(), held_on: z.string().regex(/^\d{4}-\d{2}-\d{2}/),
  people_reached: z.number().int().nonnegative(), new_to_first: z.number().int().nonnegative(), status: z.string(),
});
const field = "mt-1 w-full rounded-xl border border-line bg-ink-900 px-3 text-fg focus:border-accent focus:outline-none";
const card = "rounded-[28px] border border-line bg-ink-850 p-5 sm:p-6";
const button = "inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-5 font-semibold text-fg hover:border-accent/50";

type State = { kind: "loading" } | { kind: "forbidden" } | { kind: "error" } | { kind: "ready"; data: Overview; events: OwnEvent[] };

/** Builds an editable portfolio draft from a team's Team Hub records (team_overview, 0009) and the maker's own outreach events (0008). Nothing is saved. */
export function PortfolioDraft() {
  const t = useMessages(portfolioMessages);
  const tm = useMessages(teamMessages);
  const ti = useMessages(impactMessages);
  const { ready, userId, openAuth } = useAuth();
  const [team, setTeam] = useState<string | null | undefined>(undefined);
  const [state, setState] = useState<State>({ kind: "loading" });
  const [cover, setCover] = useState<Cover>({ name: "", number: "", region: "" });
  const [sections, setSections] = useState<DraftSection[]>([]);
  const [ticks, setTicks] = useState<boolean[]>([]);
  const ids = useId();

  const words: DraftWords = useMemo(() => ({
    ...t.words, kinds: ti.kinds, areas: tm.goals.areas, skillNames: tm.skills.names,
  }), [t, ti, tm]);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("team");
    setTeam(q && UUID.test(q) ? q : null);
  }, []);

  const load = useCallback(async (id: string) => {
    setState({ kind: "loading" });
    try {
      const s = getSupabaseBrowserClient();
      const [{ data: raw, error }, { data: ev }] = await Promise.all([
        s.rpc("team_overview", { p_team: id }),
        s.from("outreach_events").select("title, kind, held_on, people_reached, new_to_first, status").order("held_on", { ascending: true }).limit(200),
      ]);
      if (error) { setState({ kind: error.code === "42501" ? "forbidden" : "error" }); return; }
      const parsed = OverviewSchema.safeParse(raw);
      if (!parsed.success) { setState({ kind: "error" }); return; }
      const events = Array.isArray(ev) ? ev.flatMap((r) => { const p = EventRow.safeParse(r); return p.success ? [p.data] : []; }) : [];
      setState({ kind: "ready", data: parsed.data, events });
      const tm0 = parsed.data.team;
      setCover({ name: tm0.name, number: tm0.ftc_number ? String(tm0.ftc_number) : "", region: tm0.region ?? "" });
    } catch { setState({ kind: "error" }); }
  }, []);

  useEffect(() => { if (ready && userId && team) void load(team); }, [ready, userId, team, load]);

  const rebuild = useCallback(() => {
    if (state.kind === "ready") setSections(buildDraft(state.data, state.events, words, SEASON.judgingFrom));
  }, [state, words]);
  useEffect(() => { rebuild(); }, [rebuild]);

  if (!ready || team === undefined) return null;
  const backHref = team ? `/team-hub?team=${team}` : "/team-hub";
  const back = <Link href={backHref} className="inline-flex items-center gap-2 text-sm text-fg-muted hover:text-accent print:hidden"><ArrowLeft className="h-4 w-4" aria-hidden />{t.back}</Link>;

  if (!userId) {
    return <div className={card}><p className="text-fg-muted">{t.signIn}</p><button type="button" onClick={() => openAuth(t.signIn)} className="mt-4 inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-semibold text-white hover:bg-accent-hover">{t.signInButton}</button></div>;
  }
  if (!team) return <div className="space-y-4">{back}<p className={card}>{t.pickTeam}</p></div>;
  if (state.kind !== "ready") {
    const msg = state.kind === "loading" ? t.loading : state.kind === "forbidden" ? t.notMember : t.error;
    return <div className="space-y-4">{back}<p className={card} role={state.kind === "loading" ? "status" : "alert"}>{msg}</p></div>;
  }

  const pages = estimatePages(sections);
  const max = SEASON.portfolioPages;
  const markdown = () => toMarkdown(cover, sections, t.draftNote);
  const download = () => {
    const url = URL.createObjectURL(new Blob([markdown()], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `portfolio-draft-${(cover.name || "team").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "team"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const setSection = (i: number, patch: Partial<DraftSection>) => setSections((all) => all.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const coverLine = [cover.number.trim() ? `FTC #${cover.number.trim()}` : "", cover.region.trim()].filter(Boolean).join(" · ");

  return (
    <div>
      <div className="space-y-8 print:hidden">
        {back}
        <p className="rounded-2xl border border-accent/40 bg-accent-soft p-4 text-sm font-semibold text-fg">{t.draftNote}</p>

        <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <div className="space-y-6">
            <section className={card} aria-labelledby={`${ids}-cover`}>
              <h2 id={`${ids}-cover`} className="text-xl font-semibold text-fg">{t.coverTitle}</h2>
              <p className="mt-1 text-sm text-fg-subtle">{t.coverHint}</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {([["name", t.teamName, 80], ["number", t.teamNumber, 5], ["region", t.region, 80]] as const).map(([k, label, len]) => (
                  <div key={k}>
                    <label htmlFor={`${ids}-${k}`} className="text-sm text-fg-muted">{label}</label>
                    <input id={`${ids}-${k}`} value={cover[k]} maxLength={len} inputMode={k === "number" ? "numeric" : undefined}
                      onChange={(e) => setCover((c) => ({ ...c, [k]: e.target.value }))} className={`${field} h-11`} />
                  </div>
                ))}
              </div>
            </section>

            <section aria-labelledby={`${ids}-sections`}>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 id={`${ids}-sections`} className="text-xl font-semibold text-fg">{t.sectionsTitle}</h2>
                  <p className="mt-1 max-w-2xl text-sm text-fg-subtle">{t.sectionsHint}</p>
                </div>
                <button type="button" onClick={rebuild} className="inline-flex min-h-9 items-center rounded-full border border-line px-3 text-sm text-fg-muted hover:text-fg">{t.reset}</button>
              </div>
              <div className="mt-4 space-y-4">
                {sections.map((s, i) => (
                  <div key={s.key} className={card}>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label htmlFor={`${ids}-s-${s.key}`} className="font-semibold text-fg">{s.title}</label>
                      <label className="flex items-center gap-2 text-sm text-fg-muted">
                        <input type="checkbox" checked={s.include} onChange={(e) => setSection(i, { include: e.target.checked })} className="h-4 w-4 accent-[var(--color-accent)]" />{t.include}
                      </label>
                    </div>
                    <textarea id={`${ids}-s-${s.key}`} value={s.body} rows={Math.min(18, Math.max(5, s.body.split("\n").length + 1))}
                      onChange={(e) => setSection(i, { body: e.target.value })} className={`${field} py-2 font-mono text-sm`} />
                  </div>
                ))}
              </div>
            </section>
          </div>

          <aside className="space-y-6">
            <section className={card} aria-labelledby={`${ids}-budget`}>
              <h2 id={`${ids}-budget`} className="text-lg font-semibold text-fg">{t.budgetTitle}</h2>
              <p className="mt-2 text-sm text-fg-muted">{t.budget({ name: SEASON.name, manual: SEASON.manualVersion, pages: max, mb: SEASON.portfolioMaxMb, since: SEASON.judgingFrom })}</p>
              <p className={`mt-3 font-mono text-sm ${pages > max ? "text-accent" : "text-signal"}`} role="status">{t.estimate(pages, max)}</p>
              {pages > max && <p className="mt-1 text-sm text-accent">{t.over}</p>}
              <p className="mt-2 text-xs text-fg-subtle">{t.estimateNote}</p>
            </section>
            <section className={card} aria-labelledby={`${ids}-check`}>
              <h2 id={`${ids}-check`} className="text-lg font-semibold text-fg">{t.checklistTitle}</h2>
              <p className="mt-1 text-xs text-fg-subtle">{t.checklistHint}</p>
              <ul className="mt-3 space-y-2">
                {t.checks.map((c, i) => (
                  <li key={c}>
                    <label className="flex items-start gap-2 text-sm text-fg-muted">
                      <input type="checkbox" checked={ticks[i] ?? false} onChange={(e) => setTicks((x) => { const n = [...x]; n[i] = e.target.checked; return n; })} className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--color-accent)]" />{c}
                    </label>
                  </li>
                ))}
              </ul>
              <a href={OFFICIAL.manual} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-1 text-sm text-accent hover:underline">{t.manualLink}<ExternalLink className="h-3.5 w-3.5" aria-hidden /></a>
            </section>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => window.print()} className={button}><Printer className="h-4 w-4 text-accent" aria-hidden />{t.print}</button>
              <button type="button" onClick={download} className={button}><Download className="h-4 w-4 text-accent" aria-hidden />{t.download}</button>
            </div>
          </aside>
        </div>
      </div>

      <article data-print-doc className="hidden print:block print:text-black">
        <section className="flex min-h-[60vh] flex-col justify-center">
          <h1 className="text-4xl font-semibold">{cover.name || "—"}</h1>
          {coverLine && <p className="mt-3 text-xl">{coverLine}</p>}
          <p className="mt-10 text-sm">{t.draftNote}</p>
        </section>
        {sections.filter((s) => s.include).map((s) => (
          <section key={s.key} className="break-before-page pt-2">
            <h2 className="text-2xl font-semibold">{s.title}</h2>
            <div className="mt-4 text-sm leading-relaxed">
              {s.body.split("\n").map((line, i) => line.startsWith("### ")
                ? <h3 key={i} className="mt-4 text-base font-semibold">{line.slice(4)}</h3>
                : <p key={i} className="min-h-[1em] whitespace-pre-wrap">{line}</p>)}
            </div>
          </section>
        ))}
      </article>
    </div>
  );
}
