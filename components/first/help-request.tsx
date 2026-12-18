"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { z } from "zod";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { useAuth } from "@/components/auth/auth-provider";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { firstMessages } from "@/lib/i18n/messages/first";

export const HELP_KINDS = ["join_team", "start_team", "school_club", "mentorship", "workshop"] as const;

/** Same limits as submit_help_request() (0007); the database checks them again. */
export const HelpRequestSchema = z.object({
  kind: z.enum(HELP_KINDS),
  region: z.string().trim().max(80).refine((s) => s.length === 0 || s.length >= 2),
  message: z.string().trim().min(10).max(1000),
  contactOk: z.boolean(),
});

type Mine = { id: number; kind: string; status: string; created_at: string };

export function HelpRequest() {
  const t = useMessages(firstMessages);
  const { locale } = useLocale();
  const { ready, userId, openAuth } = useAuth();
  const ids = { kind: useId(), region: useId(), msg: useId(), hint: useId() };
  const [kind, setKind] = useState<(typeof HELP_KINDS)[number]>("mentorship");
  const [region, setRegion] = useState("");
  const [message, setMessage] = useState("");
  const [contactOk, setContactOk] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error" | "limit">("idle");
  const [mine, setMine] = useState<Mine[]>([]);

  const load = useCallback(async () => {
    if (!userId) return;
    const { data } = await getSupabaseBrowserClient().from("help_requests").select("id, kind, status, created_at").order("created_at", { ascending: false }).limit(20);
    if (Array.isArray(data)) setMine(data as Mine[]);
  }, [userId]);
  useEffect(() => { if (ready) void load(); }, [ready, load]);

  if (!ready) return null;
  if (!userId) return <button type="button" onClick={() => openAuth()} className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-semibold text-white hover:bg-accent-hover">{t.helpSignIn}</button>;

  const parsed = HelpRequestSchema.safeParse({ kind, region, message, contactOk });
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed.success || state === "sending") return;
    setState("sending");
    const v = parsed.data;
    const { error } = await getSupabaseBrowserClient().rpc("submit_help_request", {
      p_kind: v.kind, p_region: v.region || null, p_message: v.message, p_contact_ok: v.contactOk,
    });
    if (error) { setState(error.code === "54000" ? "limit" : "error"); return; }
    setState("sent"); setMessage(""); setRegion("");
    await load();
  };
  const field = "mt-1 w-full rounded-xl border border-line bg-ink-900 px-3 text-fg focus:border-accent focus:outline-none";

  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
      <form onSubmit={send} className="space-y-4" noValidate>
        <div>
          <label htmlFor={ids.kind} className="text-sm text-fg-muted">{t.helpKind}</label>
          <select id={ids.kind} value={kind} onChange={(e) => setKind(e.target.value as (typeof HELP_KINDS)[number])} className={`${field} h-11`}>
            {HELP_KINDS.map((k) => <option key={k} value={k}>{t.helpKinds[k]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={ids.region} className="text-sm text-fg-muted">{t.helpRegion}</label>
          <input id={ids.region} value={region} maxLength={80} onChange={(e) => setRegion(e.target.value)} className={`${field} h-11`} />
        </div>
        <div>
          <label htmlFor={ids.msg} className="text-sm text-fg-muted">{t.helpMessage}</label>
          <textarea id={ids.msg} value={message} maxLength={1000} rows={5} aria-describedby={ids.hint} onChange={(e) => setMessage(e.target.value)} className={`${field} py-2`} />
          <p id={ids.hint} className="mt-1 text-xs text-fg-subtle">{t.helpMessageHint} {message.trim().length}/1000</p>
        </div>
        <label className="flex items-start gap-2 text-sm text-fg-muted">
          <input type="checkbox" checked={contactOk} onChange={(e) => setContactOk(e.target.checked)} className="mt-1 accent-[#ff169d]" />{t.helpContact}
        </label>
        <p className="text-xs text-fg-subtle">{t.helpMinor} {t.helpLimit}</p>
        <button type="submit" disabled={!parsed.success || state === "sending"}
          className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-semibold text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50">{t.helpSend}</button>
        <p aria-live="polite" className="text-sm">
          {state === "sent" && <span className="text-signal">{t.helpSent}</span>}
          {state === "error" && <span className="text-accent">{t.helpError}</span>}
          {state === "limit" && <span className="text-accent">{t.helpLimit}</span>}
        </p>
      </form>
      {mine.length > 0 && (
        <div>
          <h3 className="font-semibold text-fg">{t.helpMine}</h3>
          <ul className="mt-3 space-y-2">
            {mine.map((r) => (
              <li key={r.id} className="rounded-2xl border border-line p-3 text-sm">
                <span className="block text-fg">{t.helpKinds[r.kind] ?? r.kind}</span>
                <span className="text-fg-muted">{new Date(r.created_at).toLocaleDateString(LOCALE_TAG[locale])} · {t.helpStatus[r.status] ?? r.status}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
