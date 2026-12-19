"use client";

import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, RefreshCw, Users } from "lucide-react";
import type { z } from "zod";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { useToast } from "@/components/ui/toast";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { officialTeamsMessages } from "@/lib/i18n/messages/official-teams";
import { OfficialSyncStatus, SyncResponse, VerificationRow, parseList, type Verification } from "@/lib/team/schemas";
import { apiSeason } from "@/lib/ftc/events-schema";
import { SEASON } from "@/lib/ftc/official";
import { buttonClass } from "@/components/ui/button";

const small = buttonClass("secondary", "sm");
const card = "rounded-2xl border border-line bg-ink-900 p-4 text-sm";
const season = apiSeason(SEASON.name);

/** Moderators: copy Kazakhstan's official FTC teams, then verify or reject Team Hub teams that match one (0012). */
export function OfficialTeamsAdmin() {
  const t = useMessages(officialTeamsMessages).admin;
  const { locale } = useLocale();
  const toast = useToast();
  const [status, setStatus] = useState<z.infer<typeof OfficialSyncStatus> | null>(null);
  const [rows, setRows] = useState<Verification[]>([]);
  const [syncing, setSyncing] = useState(false);

  const load = useCallback(async () => {
    const s = getSupabaseBrowserClient();
    const [st, q] = await Promise.all([s.rpc("admin_official_teams_status"), s.rpc("admin_team_verifications")]);
    const p = OfficialSyncStatus.safeParse(st.data);
    setStatus(p.success ? p.data : null);
    setRows(parseList(VerificationRow, q.data));
  }, []);
  useEffect(() => { void load(); }, [load]);

  const sync = async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const res = await fetch("/api/admin/ftc-teams/sync", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ region: "KZ", season }),
      });
      const body = SyncResponse.safeParse(await res.json().catch(() => ({})));
      const err = body.success ? body.data.error : undefined;
      if (res.ok && body.success) {
        toast(body.data.complete === false ? t.partial : t.synced(body.data.total ?? 0));
      } else {
        toast(err === "not_configured" ? t.notConfigured : err === "upstream_auth" ? t.upstreamAuth : err === "upstream" ? t.upstream : err === "rate_limited" ? t.rateLimited : t.failed);
      }
    } catch {
      toast(t.failed);
    } finally {
      setSyncing(false);
      await load();
    }
  };

  const decide = async (id: string, p_status: "verified" | "rejected") => {
    const { error } = await getSupabaseBrowserClient().rpc("admin_verify_team", { p_team: id, p_status });
    if (error) toast(error.code === "23505" ? t.duplicate : error.message); else await load();
  };
  const when = (d: string) => new Date(d).toLocaleString(LOCALE_TAG[locale], { dateStyle: "medium", timeStyle: "short" });

  return (
    <section aria-labelledby="adm-official" className="space-y-4">
      <h2 id="adm-official" className="flex items-center gap-2 text-lg font-semibold text-fg"><BadgeCheck className="h-5 w-5 text-accent" aria-hidden />{t.title}</h2>
      <p className="max-w-3xl text-sm text-fg-muted">{t.lead}</p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => void sync()} disabled={syncing} className={buttonClass("primary", "sm")}>
          <RefreshCw className={syncing ? "h-4 w-4 motion-safe:animate-spin" : "h-4 w-4"} aria-hidden />{syncing ? t.syncing : t.sync(season)}
        </button>
        <span className="text-xs text-fg-subtle">{status?.last ? t.lastSync(when(status.last.synced_at), status.last.by) : t.never}</span>
      </div>
      {status && (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {([["teams", status.teams], ["matched", status.matched], ["verified", status.verified], ["rejected", status.rejected]] as const).map(([k, v]) => (
            <div key={k} className="rounded-2xl border border-line bg-ink-850 p-3">
              <dt className="text-xs text-fg-muted">{t.counts[k]}</dt>
              <dd className="mt-1 font-mono text-2xl text-fg">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      <h3 className="flex items-center gap-2 font-semibold text-fg"><Users className="h-5 w-5 text-accent" aria-hidden />{t.queue}</h3>
      {rows.length === 0 ? <p className="text-sm text-fg-subtle">{t.empty}</p> : (
        <ul className="grid gap-2 lg:grid-cols-2">
          {rows.map((r) => (
            <li key={r.team_id} className={card}>
              <p className="break-words font-semibold text-fg">{r.team_name} <span className="font-mono text-fg-subtle">#{r.ftc_number ?? "?"}</span></p>
              <p className="mt-1 break-words text-xs text-fg-muted">
                {t.official}: {r.official_name ? `${r.official_name}${r.official_city ? `, ${r.official_city}` : ""}${r.official_country ? `, ${r.official_country}` : ""} (${r.official_season ?? "?"})` : t.noOfficial}
              </p>
              <p className="mt-1 break-words text-xs text-fg-subtle">
                {t.coaches}: {r.coaches.length ? r.coaches.map((c) => `@${c}`).join(", ") : "-"} · {t.members(r.members)}{r.list_publicly ? ` · ${t.listed}` : ""}
              </p>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-fg-muted">
                <span>{t.status[r.official_status]}</span>
                {r.official_status !== "verified" && <button type="button" className={small} onClick={() => void decide(r.team_id, "verified")}>{t.verify}</button>}
                {r.official_status !== "rejected" && <button type="button" className={small} onClick={() => void decide(r.team_id, "rejected")}>{t.reject}</button>}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
