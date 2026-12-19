"use client";

import { useEffect, useId, useState } from "react";
import { School } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { impactMessages } from "@/lib/i18n/messages/impact";
import { CaseStudyRow, parseRows, SCHOOL_ROLES, SchoolRow, SchoolSchema } from "@/lib/impact/schemas";
import { assessMessages } from "@/lib/i18n/messages/assess";
import { field, Label, primaryBtn, SendStatus, SignedIn, stateOf, type SendState } from "@/components/impact/ui";
import type { z } from "zod";

/** Published case studies (public_case_studies, 0010): written by moderators, only with the school's agreement. */
export function CaseStudies() {
  const t = useMessages(assessMessages).cases;
  const { locale } = useLocale();
  const [rows, setRows] = useState<z.infer<typeof CaseStudyRow>[]>([]);
  useEffect(() => {
    let off = false;
    void (async () => {
      try {
        const { data } = await getSupabaseBrowserClient().rpc("public_case_studies");
        if (!off) setRows(parseRows(CaseStudyRow, data));
      } catch { /* empty list */ }
    })();
    return () => { off = true; };
  }, []);
  if (rows.length === 0) return <p className="rounded-[28px] border border-dashed border-line p-5 text-sm text-fg-muted">{t.empty}</p>;
  return (
    <ul className="grid gap-4 lg:grid-cols-2">
      {rows.map((r) => (
        <li key={`${r.school_name}:${r.city}`}>
          <article className="h-full rounded-[28px] border border-line bg-ink-850 p-5 sm:p-6">
            <h3 className="break-words text-lg font-semibold text-fg">{r.school_name}</h3>
            <p className="text-sm text-fg-subtle">{r.city}, {r.country} · {t.updated} {new Date(r.case_updated_at).toLocaleDateString(LOCALE_TAG[locale], { month: "long", year: "numeric" })}</p>
            <p className="mt-3 whitespace-pre-line text-fg-muted">{r.case_summary}</p>
            {r.outcomes && (
              <>
                <h4 className="mt-4 text-sm font-semibold text-fg">{t.outcomes}</h4>
                <p className="mt-1 whitespace-pre-line text-sm text-fg-muted">{r.outcomes}</p>
              </>
            )}
          </article>
        </li>
      ))}
    </ul>
  );
}

export function PartnerSchools() {
  const t = useMessages(impactMessages).schools;
  const { locale } = useLocale();
  const [rows, setRows] = useState<z.infer<typeof SchoolRow>[]>([]);
  useEffect(() => {
    let off = false;
    void (async () => {
      try {
        const { data } = await getSupabaseBrowserClient().rpc("public_school_partners");
        if (!off) setRows(parseRows(SchoolRow, data));
      } catch { /* empty list */ }
    })();
    return () => { off = true; };
  }, []);
  if (rows.length === 0) return <p className="text-sm text-fg-subtle">{t.partnersEmpty}</p>;
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map((r) => (
        <li key={`${r.school_name}:${r.city}`} className="flex gap-3 rounded-[28px] border border-line bg-ink-850 p-5">
          <School className="h-5 w-5 shrink-0 text-accent" aria-hidden />
          <span className="min-w-0">
            <span className="block break-words font-semibold text-fg">{r.school_name}</span>
            <span className="text-sm text-fg-muted">{r.city}, {r.country} · {t.since(new Date(r.since).toLocaleDateString(LOCALE_TAG[locale], { month: "long", year: "numeric" }))}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function SchoolApplication() {
  return <SignedIn><Form /></SignedIn>;
}

function Form() {
  const m = useMessages(impactMessages);
  const t = m.schools;
  const ids = { school: useId(), city: useId(), country: useId(), role: useId(), students: useId(), msg: useId(), hint: useId() };
  const [school, setSchool] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("");
  const [role, setRole] = useState<(typeof SCHOOL_ROLES)[number]>("teacher");
  const [students, setStudents] = useState("0");
  const [listPublicly, setList] = useState(false);
  const [contactOk, setContact] = useState(false);
  const [message, setMessage] = useState("");
  const [state, setState] = useState<SendState>("idle");

  const parsed = SchoolSchema.safeParse({ school, city, country, role, students: Number(students), listPublicly, message, contactOk });
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed.success || state === "sending") return;
    setState("sending");
    const v = parsed.data;
    const { error } = await getSupabaseBrowserClient().rpc("apply_school_partner", {
      p_school_name: v.school, p_city: v.city, p_country: v.country, p_contact_role: v.role, p_students_est: v.students,
      p_list_publicly: v.listPublicly, p_message: v.message, p_contact_ok: v.contactOk,
    });
    if (error) { setState(stateOf(error.code)); return; }
    setState("sent"); setMessage("");
  };
  const check = "mt-1 accent-[#a78bfa]";

  return (
    <form onSubmit={send} className="max-w-2xl space-y-4" noValidate>
      <div><Label htmlFor={ids.school}>{t.fSchool}</Label><input id={ids.school} value={school} maxLength={120} onChange={(e) => setSchool(e.target.value)} className={`${field} h-11`} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><Label htmlFor={ids.city}>{t.fCity}</Label><input id={ids.city} value={city} maxLength={80} onChange={(e) => setCity(e.target.value)} className={`${field} h-11`} /></div>
        <div><Label htmlFor={ids.country}>{t.fCountry}</Label><input id={ids.country} value={country} maxLength={80} onChange={(e) => setCountry(e.target.value)} className={`${field} h-11`} /></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><Label htmlFor={ids.role}>{t.fRole}</Label>
          <select id={ids.role} value={role} onChange={(e) => setRole(e.target.value as (typeof SCHOOL_ROLES)[number])} className={`${field} h-11`}>
            {SCHOOL_ROLES.map((r) => <option key={r} value={r}>{m.roles[r]}</option>)}
          </select></div>
        <div><Label htmlFor={ids.students}>{t.fStudents}</Label><input id={ids.students} type="number" inputMode="numeric" min={0} max={5000} value={students} onChange={(e) => setStudents(e.target.value)} className={`${field} h-11`} /></div>
      </div>
      <div>
        <Label htmlFor={ids.msg}>{t.fMessage}</Label>
        <textarea id={ids.msg} value={message} maxLength={1000} rows={5} aria-describedby={ids.hint} onChange={(e) => setMessage(e.target.value)} className={`${field} py-2`} />
        <p id={ids.hint} className="mt-1 text-xs text-fg-subtle">{t.fMessageHint} {message.trim().length}/1000</p>
      </div>
      <label className="flex items-start gap-2 text-sm text-fg-muted"><input type="checkbox" checked={listPublicly} onChange={(e) => setList(e.target.checked)} className={check} />{t.fList}</label>
      <label className="flex items-start gap-2 text-sm text-fg-muted"><input type="checkbox" checked={contactOk} onChange={(e) => setContact(e.target.checked)} className={check} />{t.fContact}</label>
      <button type="submit" disabled={!parsed.success || state === "sending"} className={primaryBtn}>{t.submit}</button>
      <SendStatus state={state} />
    </form>
  );
}
