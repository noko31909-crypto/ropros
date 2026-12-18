"use client";

import { useCallback, useEffect, useState } from "react";
import { clsx } from "clsx";
import { BadgeCheck, CheckSquare, Square } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { useAuth } from "@/components/auth/auth-provider";
import { useMessages } from "@/components/i18n/locale-provider";
import { useToast } from "@/components/ui/toast";
import { firstMessages } from "@/lib/i18n/messages/first";

export const MILESTONES = ["learned_about_first", "interested_in_joining", "joined_team", "started_team", "attended_event", "started_school_club"] as const;
export const ROLES = ["learner", "team_member", "teacher", "mentor"] as const;

type Row = { milestone: string; verified_at: string | null };

/** Self-reported FIRST milestones (report_journey_milestone, 0007) and the self-declared role (set_my_role). */
export function Journey() {
  const t = useMessages(firstMessages);
  const { ready, userId, openAuth } = useAuth();
  const toast = useToast();
  const [rows, setRows] = useState<Row[]>([]);
  const [role, setRole] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    const supabase = getSupabaseBrowserClient();
    const [m, r] = await Promise.all([
      supabase.from("journey_milestones").select("milestone, verified_at"),
      supabase.from("member_roles").select("role").maybeSingle(),
    ]);
    if (Array.isArray(m.data)) setRows(m.data as Row[]);
    const rr = r.data as { role?: unknown } | null;
    setRole(typeof rr?.role === "string" ? rr.role : null);
  }, [userId]);

  useEffect(() => { if (ready) void load(); }, [ready, load]);

  if (!ready) return null;
  if (!userId) {
    return <button type="button" onClick={() => openAuth()} className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-semibold text-white hover:bg-accent-hover">{t.journeySignIn}</button>;
  }

  const report = async (m: string) => {
    if (busy || rows.some((r) => r.milestone === m)) return;
    setBusy(true);
    const { error } = await getSupabaseBrowserClient().rpc("report_journey_milestone", { p_milestone: m });
    setBusy(false);
    if (error) toast(t.helpError); else await load();
  };
  const pickRole = async (r: string) => {
    const { error } = await getSupabaseBrowserClient().rpc("set_my_role", { p_role: r });
    if (!error) setRole(r);
  };

  return (
    <div className="space-y-8">
      <fieldset>
        <legend className="font-semibold text-fg">{t.roleTitle}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {ROLES.map((r) => (
            <button key={r} type="button" aria-pressed={role === r} onClick={() => void pickRole(r)}
              className={clsx("inline-flex min-h-10 items-center rounded-full border px-4 text-sm", role === r ? "border-accent bg-accent-soft text-fg" : "border-line text-fg-muted hover:text-fg")}>{t.roles[r]}</button>
          ))}
        </div>
        <p className="mt-2 text-xs text-fg-subtle">{t.roleNote}</p>
      </fieldset>
      <ul className="grid gap-2 sm:grid-cols-2">
        {MILESTONES.map((m) => {
          const row = rows.find((r) => r.milestone === m);
          return (
            <li key={m}>
              <button type="button" disabled={busy || Boolean(row)} onClick={() => void report(m)} aria-pressed={Boolean(row)}
                className={clsx("flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-colors", row ? "border-signal/40 bg-signal/5" : "border-line hover:border-accent/40")}>
                {row ? <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-signal" aria-hidden /> : <Square className="mt-0.5 h-5 w-5 shrink-0 text-fg-subtle" aria-hidden />}
                <span>
                  <span className="block text-fg">{t.milestones[m]}</span>
                  {row && <span className={clsx("mt-1 inline-flex items-center gap-1 text-xs", row.verified_at ? "text-signal" : "text-fg-subtle")}>
                    {row.verified_at && <BadgeCheck className="h-3.5 w-3.5" aria-hidden />}{row.verified_at ? t.verified : t.selfReported}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
