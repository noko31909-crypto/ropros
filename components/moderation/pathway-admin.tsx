"use client";

import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Inbox, Milestone } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { useToast } from "@/components/ui/toast";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { firstMessages } from "@/lib/i18n/messages/first";

type Req = { id: number; kind: string; region: string | null; message: string; status: string; created_at: string; maker: string; contact_email: string | null };
type Ms = { user_id: string; maker: string; milestone: string; reported_at: string; verified_at: string | null };
const STATUSES = ["new", "in_progress", "done", "declined"] as const;

/** Moderators: help requests and reported FIRST milestones (0007). Shown inside the admin panel, which checks is_admin first. */
export function PathwayAdmin() {
  const t = useMessages(firstMessages);
  const { locale } = useLocale();
  const toast = useToast();
  const [reqs, setReqs] = useState<Req[]>([]);
  const [ms, setMs] = useState<Ms[]>([]);
  const load = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    const [r, m] = await Promise.all([supabase.rpc("admin_help_requests"), supabase.rpc("admin_journey_milestones")]);
    if (Array.isArray(r.data)) setReqs(r.data as Req[]);
    if (Array.isArray(m.data)) setMs(m.data as Ms[]);
  }, []);
  useEffect(() => { void load(); }, [load]);
  const date = (d: string) => new Date(d).toLocaleDateString(LOCALE_TAG[locale]);

  const setStatus = async (id: number, status: string) => {
    const { error } = await getSupabaseBrowserClient().rpc("set_help_request_status", { p_id: id, p_status: status });
    if (error) toast(error.message); else await load();
  };
  const verify = async (m: Ms, v: boolean) => {
    const { error } = await getSupabaseBrowserClient().rpc("verify_journey_milestone", { p_user: m.user_id, p_milestone: m.milestone, p_verified: v });
    if (error) toast(error.message); else await load();
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section aria-labelledby="help-requests">
        <h2 id="help-requests" className="flex items-center gap-2 text-lg font-semibold text-fg"><Inbox className="h-5 w-5 text-accent" aria-hidden />{t.admin.requests}</h2>
        {reqs.length === 0 ? <p className="mt-3 text-sm text-fg-subtle">{t.admin.empty}</p> : (
          <ul className="mt-3 space-y-2">
            {reqs.map((r) => (
              <li key={r.id} className="rounded-2xl border border-line bg-ink-900 p-4 text-sm">
                <p className="font-semibold text-fg">{t.helpKinds[r.kind] ?? r.kind}{r.region ? ` · ${r.region}` : ""}</p>
                <p className="mt-1 whitespace-pre-wrap break-words text-fg-muted">{r.message}</p>
                <p className="mt-2 text-xs text-fg-subtle">@{r.maker} · {date(r.created_at)} · {t.admin.contact}: {r.contact_email ?? t.admin.noContact}</p>
                <label className="mt-2 flex items-center gap-2 text-xs text-fg-muted">{t.admin.status}
                  <select value={r.status} onChange={(e) => void setStatus(r.id, e.target.value)} className="h-8 rounded-lg border border-line bg-ink-850 px-2 text-fg">
                    {STATUSES.map((s) => <option key={s} value={s}>{t.helpStatus[s]}</option>)}
                  </select>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="reported-milestones">
        <h2 id="reported-milestones" className="flex items-center gap-2 text-lg font-semibold text-fg"><Milestone className="h-5 w-5 text-accent" aria-hidden />{t.admin.milestones}</h2>
        {ms.length === 0 ? <p className="mt-3 text-sm text-fg-subtle">{t.admin.empty}</p> : (
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-ink-900">
            {ms.map((m) => (
              <li key={`${m.user_id}:${m.milestone}`} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <span className="min-w-0 flex-1"><span className="block text-fg">@{m.maker}: {t.milestones[m.milestone] ?? m.milestone}</span><span className="text-xs text-fg-subtle">{date(m.reported_at)}</span></span>
                {m.verified_at && <BadgeCheck className="h-4 w-4 text-signal" aria-label={t.verified} />}
                <button type="button" onClick={() => void verify(m, !m.verified_at)} className="h-9 rounded-full border border-line px-3 text-xs text-fg-muted hover:text-fg">
                  {m.verified_at ? t.admin.unverify : t.admin.verify}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
