"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarCheck, HandHelping, School, UserRound } from "lucide-react";
import type { z } from "zod";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { useToast } from "@/components/ui/toast";
import { LOCALE_NAME, LOCALE_TAG, isLocale } from "@/lib/i18n/config";
import { impactMessages } from "@/lib/i18n/messages/impact";
import { AdminEvent, AdminMentor, AdminMentorship, AdminQueue, AdminSchool, parseRows } from "@/lib/impact/schemas";
import { buttonClass } from "@/components/ui/button";
import { StoriesAdmin } from "./stories-admin";

type Queue = z.infer<typeof AdminQueue>;
const REQ_STATUSES = ["new", "matched", "done", "declined"] as const;
const small = buttonClass("secondary", "sm");
const card = "rounded-2xl border border-line bg-ink-900 p-4 text-sm";

/** Moderators: outreach events, school applications, mentors and mentorship requests (0008). Shown inside the admin panel, which checks is_admin first. */
export function ImpactAdmin() {
  const m = useMessages(impactMessages);
  const t = m.admin;
  const { locale } = useLocale();
  const toast = useToast();
  const [queue, setQueue] = useState<Queue | null>(null);
  const [events, setEvents] = useState<z.infer<typeof AdminEvent>[]>([]);
  const [schools, setSchools] = useState<z.infer<typeof AdminSchool>[]>([]);
  const [mentors, setMentors] = useState<z.infer<typeof AdminMentor>[]>([]);
  const [reqs, setReqs] = useState<z.infer<typeof AdminMentorship>[]>([]);

  const load = useCallback(async () => {
    const s = getSupabaseBrowserClient();
    const [q, e, sc, me, r] = await Promise.all([
      s.rpc("admin_impact_queue"), s.rpc("admin_outreach_events"), s.rpc("admin_school_partners"),
      s.rpc("admin_mentor_profiles"), s.rpc("admin_mentorship_requests"),
    ]);
    const qp = AdminQueue.safeParse(q.data);
    setQueue(qp.success ? qp.data : null);
    setEvents(parseRows(AdminEvent, e.data));
    setSchools(parseRows(AdminSchool, sc.data));
    setMentors(parseRows(AdminMentor, me.data));
    setReqs(parseRows(AdminMentorship, r.data));
  }, []);
  useEffect(() => { void load(); }, [load]);

  const call = async (fn: string, args: Record<string, unknown>) => {
    const { error } = await getSupabaseBrowserClient().rpc(fn, args);
    if (error) toast(error.message); else await load();
  };
  const date = (d: string) => new Date(d).toLocaleDateString(LOCALE_TAG[locale]);
  const approved = mentors.filter((x) => x.status === "approved");
  /** admin_mentorship_requests returns the mentor's maker name (unique); the picker needs the user id. */
  const mentorId = (name: string | null) => (name ? (mentors.find((x) => x.maker === name)?.user_id ?? null) : null);
  const lang = (l: string) => (isLocale(l) ? LOCALE_NAME[l] : l);
  const Empty = () => <p className="mt-3 text-sm text-fg-subtle">{t.empty}</p>;

  return (
    <div className="space-y-8">
      <h2 className="text-lg font-semibold text-fg">{t.title}</h2>
      {queue && (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {(Object.keys(queue) as (keyof Queue)[]).map((k) => (
            <div key={k} className="rounded-2xl border border-line bg-ink-850 p-3">
              <dt className="text-xs text-fg-muted">{t.queue[k] ?? k}</dt>
              <dd className="mt-1 font-mono text-2xl text-fg">{queue[k]}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="adm-events">
          <h3 id="adm-events" className="flex items-center gap-2 font-semibold text-fg"><CalendarCheck className="h-5 w-5 text-accent" aria-hidden />{t.events}</h3>
          {events.length === 0 ? <Empty /> : (
            <ul className="mt-3 space-y-2">
              {events.map((e) => (
                <li key={e.id} className={card}>
                  <p className="break-words font-semibold text-fg">{e.title}</p>
                  <p className="mt-1 text-xs text-fg-subtle">@{e.maker} · {e.held_on.slice(0, 10)} · {m.kinds[e.kind] ?? e.kind}{e.region ? ` · ${e.region}` : ""} · {e.people_reached} / {e.new_to_first}</p>
                  {e.notes && <p className="mt-2 whitespace-pre-wrap break-words text-fg-muted">{e.notes}</p>}
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-fg-muted">
                    <span>{m.evStatus[e.status] ?? e.status}</span>
                    {e.status !== "verified" && <button type="button" className={small} onClick={() => void call("verify_outreach_event", { p_id: e.id, p_status: "verified" })}>{t.verify}</button>}
                    {e.status !== "rejected" && <button type="button" className={small} onClick={() => void call("verify_outreach_event", { p_id: e.id, p_status: "rejected" })}>{t.reject}</button>}
                    {e.status !== "pending" && <button type="button" className={small} onClick={() => void call("verify_outreach_event", { p_id: e.id, p_status: "pending" })}>{t.reopen}</button>}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="adm-schools">
          <h3 id="adm-schools" className="flex items-center gap-2 font-semibold text-fg"><School className="h-5 w-5 text-accent" aria-hidden />{t.schools}</h3>
          {schools.length === 0 ? <Empty /> : (
            <ul className="mt-3 space-y-2">
              {schools.map((s) => (
                <li key={s.id} className={card}>
                  <p className="break-words font-semibold text-fg">{s.school_name} · {s.city}, {s.country}</p>
                  <p className="mt-1 text-xs text-fg-subtle">@{s.maker} · {m.roles[s.contact_role] ?? s.contact_role} · {s.students_est} · {s.list_publicly ? t.listed : t.notListed} · {date(s.created_at)}</p>
                  <p className="mt-2 whitespace-pre-wrap break-words text-fg-muted">{s.message}</p>
                  <p className="mt-2 text-xs text-fg-subtle">{t.contact}: {s.email ?? t.noContact}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-fg-muted">
                    <span>{m.schoolStatus[s.status] ?? s.status}</span>
                    {s.status !== "approved" && <button type="button" className={small} onClick={() => void call("set_school_partner_status", { p_id: s.id, p_status: "approved" })}>{t.approve}</button>}
                    {s.status !== "declined" && <button type="button" className={small} onClick={() => void call("set_school_partner_status", { p_id: s.id, p_status: "declined" })}>{t.decline}</button>}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="adm-mentors">
          <h3 id="adm-mentors" className="flex items-center gap-2 font-semibold text-fg"><UserRound className="h-5 w-5 text-accent" aria-hidden />{t.mentors}</h3>
          {mentors.length === 0 ? <Empty /> : (
            <ul className="mt-3 space-y-2">
              {mentors.map((x) => (
                <li key={x.user_id} className={card}>
                  <p className="font-semibold text-fg">@{x.maker}</p>
                  <p className="mt-1 text-xs text-fg-subtle">{x.expertise.map((k) => m.expertise[k] ?? k).join(", ")} · {x.languages.map(lang).join(", ")}{x.region ? ` · ${x.region}` : ""}</p>
                  <p className="mt-2 whitespace-pre-wrap break-words text-fg-muted">{x.bio}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-fg-muted">
                    <span>{m.mentorStatus[x.status] ?? x.status}</span>
                    {x.status !== "approved" && <button type="button" className={small} onClick={() => void call("set_mentor_status", { p_user: x.user_id, p_status: "approved" })}>{t.approve}</button>}
                    {x.status !== "suspended" && <button type="button" className={small} onClick={() => void call("set_mentor_status", { p_user: x.user_id, p_status: "suspended" })}>{t.suspend}</button>}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="adm-mentorship">
          <h3 id="adm-mentorship" className="flex items-center gap-2 font-semibold text-fg"><HandHelping className="h-5 w-5 text-accent" aria-hidden />{t.mentorship}</h3>
          {reqs.length === 0 ? <Empty /> : (
            <ul className="mt-3 space-y-2">
              {reqs.map((r) => (
                <li key={r.id} className={card}>
                  <p className="font-semibold text-fg">{m.expertise[r.topic] ?? r.topic} · {lang(r.language)}</p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-fg-muted">{r.message}</p>
                  <p className="mt-2 text-xs text-fg-subtle">@{r.maker} · {date(r.created_at)}{r.mentor ? ` · ${t.mentor}: @${r.mentor}` : ""}</p>
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-fg-muted">
                    <label className="flex items-center gap-2">{t.status}
                      <select value={r.status} onChange={(e) => void call("set_mentorship_request", { p_id: r.id, p_status: e.target.value, p_mentor: mentorId(r.mentor) })} className="h-8 rounded-lg border border-line bg-ink-850 px-2 text-fg">
                        {REQ_STATUSES.map((s) => <option key={s} value={s}>{m.reqStatus[s]}</option>)}
                      </select>
                    </label>
                    <label className="flex items-center gap-2">{t.mentor}
                      <select value={mentorId(r.mentor) ?? ""} onChange={(e) => void call("set_mentorship_request", { p_id: r.id, p_status: e.target.value ? "matched" : r.status, p_mentor: e.target.value || null })} className="h-8 rounded-lg border border-line bg-ink-850 px-2 text-fg">
                        <option value="">{t.noMentor}</option>
                        {approved.map((x) => <option key={x.user_id} value={x.user_id}>@{x.maker}</option>)}
                      </select>
                    </label>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <StoriesAdmin />
    </div>
  );
}
