"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { BookOpen, Handshake } from "lucide-react";
import type { z } from "zod";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { useToast } from "@/components/ui/toast";
import { buttonClass } from "@/components/ui/button";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { assessMessages } from "@/lib/i18n/messages/assess";
import {
  AdminCaseStudy, AdminCollaboration, AdminSchool, CaseStudySchema, CollaborationSchema, PARTNER_KINDS, parseRows,
} from "@/lib/impact/schemas";

const field = "mt-1 w-full rounded-xl border border-line bg-ink-900 px-3 py-2 text-fg focus:border-accent focus:outline-none";
const card = "rounded-2xl border border-line bg-ink-900 p-4 text-sm";
type School = z.infer<typeof AdminSchool>;
type Case = z.infer<typeof AdminCaseStudy>;
type Collab = z.infer<typeof AdminCollaboration>;

/** Moderators: case studies of approved, listed schools and STEM collaborations (0010). Real records only. */
export function StoriesAdmin() {
  const t = useMessages(assessMessages);
  const toast = useToast();
  const [schools, setSchools] = useState<School[]>([]);
  const [cases, setCases] = useState<Case[]>([]);
  const [collabs, setCollabs] = useState<Collab[]>([]);

  const load = useCallback(async () => {
    const s = getSupabaseBrowserClient();
    const [sc, cs, co] = await Promise.all([s.rpc("admin_school_partners"), s.rpc("admin_case_studies"), s.rpc("admin_collaborations")]);
    setSchools(parseRows(AdminSchool, sc.data).filter((x) => x.status === "approved" && x.list_publicly));
    setCases(parseRows(AdminCaseStudy, cs.data));
    setCollabs(parseRows(AdminCollaboration, co.data));
  }, []);
  useEffect(() => { void load(); }, [load]);

  const call = async (fn: string, args: Record<string, unknown>) => {
    const { error } = await getSupabaseBrowserClient().rpc(fn, args);
    if (error) { toast(error.code === "22023" ? t.admin.invalid : t.admin.error); return false; }
    toast(t.admin.saved);
    await load();
    return true;
  };

  return (
    <div className="space-y-8">
      <section aria-labelledby="adm-cases">
        <h3 id="adm-cases" className="flex items-center gap-2 font-semibold text-fg"><BookOpen className="h-5 w-5 text-accent" aria-hidden />{t.admin.casesTitle}</h3>
        <p className="mt-1 text-sm text-fg-muted">{t.admin.casesHint}</p>
        {schools.length === 0 ? <p className="mt-3 text-sm text-fg-subtle">{t.admin.noSchools}</p> : (
          <ul className="mt-3 space-y-3">
            {schools.map((s) => <CaseEditor key={s.id} school={s} current={cases.find((c) => c.partner_id === s.id)} onSave={call} />)}
          </ul>
        )}
      </section>

      <section aria-labelledby="adm-collab">
        <h3 id="adm-collab" className="flex items-center gap-2 font-semibold text-fg"><Handshake className="h-5 w-5 text-accent" aria-hidden />{t.admin.collabTitle}</h3>
        <p className="mt-1 text-sm text-fg-muted">{t.admin.collabHint}</p>
        <div className="mt-3"><CollabEditor onSave={call} /></div>
        {collabs.length > 0 && (
          <ul className="mt-4 space-y-3">
            {collabs.map((c) => <CollabItem key={c.id} c={c} onSave={call} />)}
          </ul>
        )}
      </section>
    </div>
  );
}

type Save = (fn: string, args: Record<string, unknown>) => Promise<boolean>;

function CaseEditor({ school, current, onSave }: { school: School; current?: Case; onSave: Save }) {
  const t = useMessages(assessMessages).admin;
  const id = useId();
  const [summary, setSummary] = useState(current?.case_summary ?? "");
  const [outcomes, setOutcomes] = useState(current?.outcomes ?? "");
  const [published, setPublished] = useState(current?.published ?? false);
  useEffect(() => { setSummary(current?.case_summary ?? ""); setOutcomes(current?.outcomes ?? ""); setPublished(current?.published ?? false); }, [current]);
  const p = CaseStudySchema.safeParse({ summary, outcomes, published });
  return (
    <li className={card}>
      <p className="font-semibold text-fg">{school.school_name} <span className="font-normal text-fg-subtle">· {school.city}, {school.country}</span></p>
      <label htmlFor={`${id}-s`} className="mt-3 block text-fg-muted">{t.summary}</label>
      <textarea id={`${id}-s`} value={summary} maxLength={1500} rows={4} onChange={(e) => setSummary(e.target.value)} className={field} />
      <label htmlFor={`${id}-o`} className="mt-3 block text-fg-muted">{t.outcomes}</label>
      <textarea id={`${id}-o`} value={outcomes} maxLength={1000} rows={3} onChange={(e) => setOutcomes(e.target.value)} className={field} />
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-fg"><input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} className="h-4 w-4 accent-[#a78bfa]" />{t.published}</label>
        <button type="button" disabled={!p.success} className={buttonClass("primary", "sm")}
          onClick={() => { if (p.success) void onSave("admin_save_case_study", { p_id: school.id, p_summary: p.data.summary, p_outcomes: p.data.outcomes, p_published: p.data.published }); }}>
          {t.save}
        </button>
      </div>
    </li>
  );
}

const today = () => new Date().toISOString().slice(0, 10);

function CollabEditor({ initial, onSave, onDone }: { initial?: Collab; onSave: Save; onDone?: () => void }) {
  const t = useMessages(assessMessages);
  const id = useId();
  const [partner, setPartner] = useState(initial?.partner_name ?? "");
  const [kind, setKind] = useState(initial?.partner_kind ?? "engineer");
  const [activity, setActivity] = useState(initial?.activity ?? "");
  const [heldOn, setHeldOn] = useState(initial?.held_on.slice(0, 10) ?? today());
  const [consent, setConsent] = useState(initial?.consent_to_list ?? false);
  const [published, setPublished] = useState(initial?.published ?? false);
  const p = CollaborationSchema.safeParse({ partner, kind, activity, heldOn, consent, published });
  const submit = async () => {
    if (!p.success) return;
    const ok = await onSave("admin_save_collaboration", {
      p_id: initial?.id ?? null, p_partner_name: p.data.partner, p_partner_kind: p.data.kind, p_activity: p.data.activity,
      p_held_on: p.data.heldOn, p_consent: p.data.consent, p_published: p.data.published,
    });
    if (ok && !initial) { setPartner(""); setActivity(""); setConsent(false); setPublished(false); }
    if (ok) onDone?.();
  };
  return (
    <div className={card}>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-1">
          <label htmlFor={`${id}-p`} className="block text-fg-muted">{t.admin.partner}</label>
          <input id={`${id}-p`} value={partner} maxLength={120} onChange={(e) => setPartner(e.target.value)} className={`${field} h-11`} />
        </div>
        <div>
          <label htmlFor={`${id}-k`} className="block text-fg-muted">{t.admin.kind}</label>
          <select id={`${id}-k`} value={kind} onChange={(e) => setKind(e.target.value)} className={`${field} h-11`}>
            {PARTNER_KINDS.map((k) => <option key={k} value={k}>{t.collab.kinds[k]}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-d`} className="block text-fg-muted">{t.admin.date}</label>
          <input id={`${id}-d`} type="date" min="2020-01-01" max={today()} value={heldOn} onChange={(e) => setHeldOn(e.target.value)} className={`${field} h-11`} />
        </div>
      </div>
      <label htmlFor={`${id}-a`} className="mt-3 block text-fg-muted">{t.admin.activity}</label>
      <textarea id={`${id}-a`} value={activity} maxLength={1000} rows={3} onChange={(e) => setActivity(e.target.value)} className={field} />
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-fg"><input type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); if (!e.target.checked) setPublished(false); }} className="h-4 w-4 accent-[#a78bfa]" />{t.admin.consent}</label>
        <label className="flex items-center gap-2 text-fg"><input type="checkbox" checked={published} disabled={!consent} onChange={(e) => setPublished(e.target.checked)} className="h-4 w-4 accent-[#a78bfa]" />{t.admin.published}</label>
        <button type="button" disabled={!p.success} onClick={() => void submit()} className={buttonClass("primary", "sm")}>{initial ? t.admin.save : t.admin.add}</button>
        {onDone && <button type="button" onClick={onDone} className={buttonClass("ghost", "sm")}>{t.admin.cancel}</button>}
      </div>
    </div>
  );
}

function CollabItem({ c, onSave }: { c: Collab; onSave: Save }) {
  const t = useMessages(assessMessages);
  const { locale } = useLocale();
  const [editing, setEditing] = useState(false);
  if (editing) return <li><CollabEditor initial={c} onSave={onSave} onDone={() => setEditing(false)} /></li>;
  return (
    <li className={card}>
      <p className="font-semibold text-fg">{c.partner_name} <span className="font-normal text-fg-subtle">· {t.collab.kinds[c.partner_kind] ?? c.partner_kind} · {new Date(`${c.held_on.slice(0, 10)}T00:00:00Z`).toLocaleDateString(LOCALE_TAG[locale], { timeZone: "UTC" })}</span></p>
      <p className="mt-1 whitespace-pre-line text-fg-muted">{c.activity}</p>
      <p className="mt-2 text-xs text-fg-subtle">{c.published ? t.admin.published : t.admin.draft}{c.consent_to_list ? ` · ${t.admin.consent}` : ""}</p>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => setEditing(true)} className={buttonClass("secondary", "sm")}>{t.admin.edit}</button>
        <button type="button" onClick={() => { if (window.confirm(`${t.admin.remove}: ${c.partner_name}?`)) void onSave("admin_delete_collaboration", { p_id: c.id }); }} className={buttonClass("danger", "sm")}>{t.admin.remove}</button>
      </div>
    </li>
  );
}
