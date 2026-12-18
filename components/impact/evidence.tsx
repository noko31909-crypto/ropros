"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { Download } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { useAuth } from "@/components/auth/auth-provider";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { impactMessages } from "@/lib/i18n/messages/impact";
import { EVENT_KINDS, EvidenceRow, OutreachSchema, parseRows } from "@/lib/impact/schemas";
import { toCsv } from "@/lib/impact/csv";
import { field, Label, primaryBtn, SendStatus, SignedIn, stateOf, type SendState } from "@/components/impact/ui";
import type { z } from "zod";

type Row = z.infer<typeof EvidenceRow>;
type Mine = { id: number; title: string; kind: string; held_on: string; people_reached: number; status: string };

export function EvidenceList() {
  const t = useMessages(impactMessages);
  const e = t.evidence;
  const { locale } = useLocale();
  const id = useId();
  const [rows, setRows] = useState<Row[]>([]);
  const [kind, setKind] = useState("");
  useEffect(() => {
    let off = false;
    void (async () => {
      try {
        const { data } = await getSupabaseBrowserClient().rpc("public_outreach_evidence");
        if (!off) setRows(parseRows(EvidenceRow, data));
      } catch { /* empty list */ }
    })();
    return () => { off = true; };
  }, []);
  const shown = useMemo(() => (kind ? rows.filter((r) => r.kind === kind) : rows), [rows, kind]);
  const date = (d: string) => new Date(`${d.slice(0, 10)}T00:00:00Z`).toLocaleDateString(LOCALE_TAG[locale], { timeZone: "UTC" });

  const download = () => {
    const c = e.cols;
    const csv = toCsv([
      [c.date, c.title, c.kind, c.region, c.reached, c.newToFirst, c.maker],
      ...shown.map((r) => [r.held_on.slice(0, 10), r.title, t.kinds[r.kind] ?? r.kind, r.region, r.people_reached, r.new_to_first, r.maker]),
    ]);
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "ropros-outreach-evidence.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <Label htmlFor={id}>{e.filterLabel}</Label>
          <select id={id} value={kind} onChange={(ev) => setKind(ev.target.value)} className={`${field} h-11`}>
            <option value="">{e.all}</option>
            {EVENT_KINDS.map((k) => <option key={k} value={k}>{t.kinds[k]}</option>)}
          </select>
        </div>
        <button type="button" onClick={download} disabled={shown.length === 0}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-4 text-sm font-semibold text-fg hover:border-accent/50 disabled:opacity-50">
          <Download className="h-4 w-4 text-accent" aria-hidden />{e.download}
        </button>
      </div>
      {shown.length === 0 ? <p className="mt-6 text-sm text-fg-subtle">{e.empty}</p> : (
        <div className="mt-6 overflow-x-auto rounded-[28px] border border-line">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-ink-850 text-fg-subtle">
              <tr>{[e.cols.date, e.cols.title, e.cols.kind, e.cols.region, e.cols.reached, e.cols.newToFirst, e.cols.maker].map((h) => <th key={h} className="px-4 py-3 font-normal">{h}</th>)}</tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} className="border-t border-line text-fg">
                  <td className="whitespace-nowrap px-4 py-3">{date(r.held_on)}</td>
                  <td className="px-4 py-3 break-words">{r.title}</td>
                  <td className="px-4 py-3">{t.kinds[r.kind] ?? r.kind}</td>
                  <td className="px-4 py-3 text-fg-muted">{r.region ?? "—"}</td>
                  <td className="px-4 py-3 font-mono">{r.people_reached}</td>
                  <td className="px-4 py-3 font-mono">{r.new_to_first}</td>
                  <td className="px-4 py-3 text-fg-muted">@{r.maker}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function EvidenceForm() {
  return <SignedIn><Form /></SignedIn>;
}

function Form() {
  const t = useMessages(impactMessages);
  const e = t.evidence;
  const { locale } = useLocale();
  const { userId } = useAuth();
  const ids = { title: useId(), kind: useId(), date: useId(), region: useId(), reached: useId(), nw: useId(), nwHint: useId(), notes: useId(), notesHint: useId() };
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<(typeof EVENT_KINDS)[number]>("workshop");
  const [heldOn, setHeldOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [region, setRegion] = useState("");
  const [reached, setReached] = useState("0");
  const [newToFirst, setNew] = useState("0");
  const [notes, setNotes] = useState("");
  const [state, setState] = useState<SendState>("idle");
  const [mine, setMine] = useState<Mine[]>([]);

  const load = useCallback(async () => {
    if (!userId) return;
    const { data } = await getSupabaseBrowserClient().from("outreach_events").select("id, title, kind, held_on, people_reached, status").order("held_on", { ascending: false }).limit(30);
    if (Array.isArray(data)) setMine(data as Mine[]);
  }, [userId]);
  useEffect(() => { void load(); }, [load]);

  const parsed = OutreachSchema.safeParse({ title, kind, heldOn, region, reached: Number(reached), newToFirst: Number(newToFirst), notes });
  const send = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!parsed.success || state === "sending") return;
    setState("sending");
    const v = parsed.data;
    const { error } = await getSupabaseBrowserClient().rpc("submit_outreach_event", {
      p_title: v.title, p_kind: v.kind, p_held_on: v.heldOn, p_region: v.region || null,
      p_people_reached: v.reached, p_new_to_first: v.newToFirst, p_notes: v.notes || null,
    });
    if (error) { setState(stateOf(error.code)); return; }
    setState("sent"); setTitle(""); setNotes(""); setReached("0"); setNew("0");
    await load();
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
      <form onSubmit={send} className="space-y-4" noValidate>
        <div><Label htmlFor={ids.title}>{e.fTitle}</Label><input id={ids.title} value={title} maxLength={120} onChange={(x) => setTitle(x.target.value)} className={`${field} h-11`} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor={ids.kind}>{e.fKind}</Label>
            <select id={ids.kind} value={kind} onChange={(x) => setKind(x.target.value as (typeof EVENT_KINDS)[number])} className={`${field} h-11`}>
              {EVENT_KINDS.map((k) => <option key={k} value={k}>{t.kinds[k]}</option>)}
            </select></div>
          <div><Label htmlFor={ids.date}>{e.fDate}</Label><input id={ids.date} type="date" min="2020-01-01" value={heldOn} onChange={(x) => setHeldOn(x.target.value)} className={`${field} h-11`} /></div>
        </div>
        <div><Label htmlFor={ids.region}>{e.fRegion}</Label><input id={ids.region} value={region} maxLength={80} onChange={(x) => setRegion(x.target.value)} className={`${field} h-11`} /></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor={ids.reached}>{e.fReached}</Label><input id={ids.reached} type="number" inputMode="numeric" min={0} max={10000} value={reached} onChange={(x) => setReached(x.target.value)} className={`${field} h-11`} /></div>
          <div><Label htmlFor={ids.nw}>{e.fNew}</Label><input id={ids.nw} type="number" inputMode="numeric" min={0} max={10000} aria-describedby={ids.nwHint} value={newToFirst} onChange={(x) => setNew(x.target.value)} className={`${field} h-11`} /></div>
        </div>
        <p id={ids.nwHint} className="text-xs text-fg-subtle">{e.fNewHint}</p>
        <div>
          <Label htmlFor={ids.notes}>{e.fNotes}</Label>
          <textarea id={ids.notes} value={notes} maxLength={1000} rows={4} aria-describedby={ids.notesHint} onChange={(x) => setNotes(x.target.value)} className={`${field} py-2`} />
          <p id={ids.notesHint} className="mt-1 text-xs text-fg-subtle">{e.fNotesHint} {notes.trim().length}/1000</p>
        </div>
        {!parsed.success && title.length > 0 && <p className="text-xs text-fg-subtle">{t.invalid}</p>}
        <button type="submit" disabled={!parsed.success || state === "sending"} className={primaryBtn}>{e.submit}</button>
        <SendStatus state={state} />
      </form>
      {mine.length > 0 && (
        <div>
          <h3 className="font-semibold text-fg">{e.mine}</h3>
          <ul className="mt-3 space-y-2">
            {mine.map((r) => (
              <li key={r.id} className="rounded-2xl border border-line p-3 text-sm">
                <span className="block break-words text-fg">{r.title}</span>
                <span className="text-fg-muted">{new Date(`${r.held_on.slice(0, 10)}T00:00:00Z`).toLocaleDateString(LOCALE_TAG[locale], { timeZone: "UTC" })} · {t.kinds[r.kind] ?? r.kind} · {r.people_reached} · {t.evStatus[r.status] ?? r.status}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
