"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { BadgeCheck, Search } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { officialTeamsMessages } from "@/lib/i18n/messages/official-teams";
import { PublicTeamRow, filterTeams, parseList, type PublicTeam } from "@/lib/team/schemas";

/** The public list from public_teams() (0012): official FIRST data, plus "on ropros" for verified teams that chose to be listed. */
export function TeamList() {
  const t = useMessages(officialTeamsMessages).page;
  const { locale } = useLocale();
  const id = useId();
  const [rows, setRows] = useState<PublicTeam[] | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    let off = false;
    void (async () => {
      try {
        const { data } = await getSupabaseBrowserClient().rpc("public_teams", { p_season: null });
        if (!off) setRows(parseList(PublicTeamRow, data));
      } catch { if (!off) setRows([]); }
    })();
    return () => { off = true; };
  }, []);

  const shown = useMemo(() => filterTeams(rows ?? [], q), [rows, q]);
  const synced = rows?.reduce<string | null>((max, r) => (max === null || r.synced_at > max ? r.synced_at : max), null) ?? null;
  const date = (d: string) => new Date(d).toLocaleDateString(LOCALE_TAG[locale], { day: "numeric", month: "long", year: "numeric" });

  return (
    <section aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="sr-only">{t.title}</h2>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full max-w-md">
          <label htmlFor={id} className="text-sm text-fg-muted">{t.search}</label>
          <div className="relative mt-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle" aria-hidden />
            <input id={id} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchPlaceholder} maxLength={80}
              className="h-11 w-full rounded-xl border border-line bg-ink-900 pl-9 pr-3 text-fg focus:border-accent focus:outline-none" />
          </div>
        </div>
        {rows && rows.length > 0 && <p aria-live="polite" className="text-sm text-fg-subtle">{t.count(shown.length, rows.length)}</p>}
      </div>

      {rows === null ? null : rows.length === 0 ? <p className="mt-6 text-fg-muted">{t.none}</p> : shown.length === 0 ? <p className="mt-6 text-fg-muted">{t.empty}</p> : (
        <div className="mt-6 overflow-x-auto rounded-[28px] border border-line bg-ink-850">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-fg-subtle">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">{t.number}</th>
                <th scope="col" className="px-4 py-3 font-medium">{t.name}</th>
                <th scope="col" className="px-4 py-3 font-medium">{t.city}</th>
                <th scope="col" className="px-4 py-3 font-medium">{t.rookie}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shown.map((r) => (
                <tr key={r.team_number}>
                  <td className="px-4 py-3 font-mono text-fg">{r.team_number}</td>
                  <td className="px-4 py-3 text-fg">
                    <span className="break-words">{r.name_short ?? "-"}</span>
                    {r.on_ropros && (
                      <span title={t.onRoprosHint} className="ml-2 inline-flex items-center gap-1 rounded-full border border-accent/50 bg-accent-soft px-2 py-0.5 text-xs text-fg">
                        <BadgeCheck className="h-3.5 w-3.5 text-accent" aria-hidden />{t.onRopros}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-fg-muted">{r.city ?? "-"}</td>
                  <td className="px-4 py-3 font-mono text-fg-muted">{r.rookie_year ?? "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-4 text-xs text-fg-subtle">{t.attribution}. {synced ? t.synced(date(synced)) : t.notSynced}</p>
    </section>
  );
}
