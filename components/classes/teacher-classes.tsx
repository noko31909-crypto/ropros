"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { clsx } from "clsx";
import { ArrowLeft, Check, Download, Link2, Plus, RefreshCw, Users, X } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { buttonClass } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { BoardSchema, ClassNameSchema, MAX_CLASS_GUIDES, MyClassRow, NicknameSchema, TotalsRow, totalsCsv, type Board, type BoardStudent, type MyClass, type Totals } from "@/lib/classes/schemas";
import { classMessages } from "@/lib/i18n/messages/classes";
import { PROJECTS } from "@/lib/projects";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { Field, card, field, guideTitle, type RpcError, type T } from "./ui";

const ghost = buttonClass("secondary", "sm");

function errorText(t: T, e: RpcError): string {
  switch (e?.code) {
    case "54000": return t.error.limit;
    case "42501": return t.error.forbidden;
    case "23505": return t.error.taken;
    default: return t.error.generic;
  }
}

/** One database call. Never throws: a network failure comes back as an error too. */
async function rpc(fn: string, args: Record<string, unknown> = {}): Promise<{ data: unknown; error: RpcError }> {
  try {
    const { data, error } = await getSupabaseBrowserClient().rpc(fn, args);
    return { data, error };
  } catch { return { data: null, error: {} }; }
}

/** /classes: the teacher's classes (0013). Everything is checked again by the database functions. */
export function TeacherClasses() {
  const t = useMessages(classMessages);
  const { ready, userId, openAuth } = useAuth();
  const [rows, setRows] = useState<MyClass[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await rpc("my_classes");
    const parsed = MyClassRow.array().safeParse(data);
    setFailed(Boolean(error) || !parsed.success);
    if (parsed.success) setRows(parsed.data);
  }, []);
  useEffect(() => { if (userId) void load(); else { setRows(null); setSelected(null); } }, [userId, load]);

  if (!ready) return null;
  if (!userId) {
    return (
      <section className={card}>
        <h2 className="text-xl font-semibold text-fg">{t.signedOutTitle}</h2>
        <p className="mt-2 max-w-2xl text-fg-muted">{t.signedOutBody}</p>
        <button type="button" onClick={() => openAuth()} className={buttonClass("primary", "md", "mt-4")}>{t.signIn}</button>
      </section>
    );
  }
  if (selected) return <ClassView key={selected} id={selected} onBack={() => { setSelected(null); void load(); }} />;
  return (
    <div className="space-y-10">
      <section aria-labelledby="my-classes">
        <h2 id="my-classes" className="text-2xl font-semibold text-fg">{t.mine}</h2>
        {failed && <p role="alert" className="mt-3 text-sm text-accent">{t.error.generic}</p>}
        {rows?.length === 0 && <p className="mt-3 text-fg-muted">{t.none}</p>}
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows?.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => setSelected(c.id)} className="flex h-full w-full flex-col items-start rounded-[28px] border border-line bg-ink-850 p-5 text-left hover:border-accent/40">
                <span className="text-lg font-semibold text-fg">{c.name}</span>
                <span className="mt-1 inline-flex items-center gap-1 text-sm text-fg-muted"><Users className="h-4 w-4" aria-hidden />{t.students(c.students)} · {t.guidesCount(c.guides)}</span>
                <span className="mt-3 text-sm font-semibold text-accent">{t.open}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      <CreateClass onDone={(id) => setSelected(id)} />
    </div>
  );
}

function CreateClass({ onDone }: { onDone: (id: string) => void }) {
  const t = useMessages(classMessages);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const parsed = ClassNameSchema.safeParse(name);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!parsed.success || busy) return;
    setBusy(true); setMsg("");
    const { data, error } = await rpc("create_class", { p_name: parsed.data });
    setBusy(false);
    if (error || typeof data !== "string") { setMsg(errorText(t, error)); return; }
    onDone(data);
  };
  return (
    <form onSubmit={submit} className={clsx(card, "max-w-xl space-y-4")} noValidate>
      <h2 className="text-xl font-semibold text-fg">{t.createTitle}</h2>
      <p className="text-sm text-fg-muted">{t.createHint}</p>
      <Field label={t.name}>{(id) => <input id={id} value={name} maxLength={60} placeholder={t.namePlaceholder} onChange={(e) => setName(e.target.value)} className={field} />}</Field>
      <button type="submit" disabled={!parsed.success || busy} className={buttonClass("primary")}>{t.create}</button>
      <p aria-live="polite" className="text-sm text-accent">{msg}</p>
    </form>
  );
}

function ClassView({ id, onBack }: { id: string; onBack: () => void }) {
  const t = useMessages(classMessages);
  const toast = useToast();
  const [board, setBoard] = useState<Board | null>(null);
  const [totals, setTotals] = useState<Totals | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [issued, setIssued] = useState<{ nickname: string; key: string } | null>(null);

  const load = useCallback(async () => {
    const [b, n] = await Promise.all([rpc("class_board", { p_class: id }), rpc("class_totals", { p_class: id })]);
    const pb = BoardSchema.safeParse(b.data);
    const pn = TotalsRow.array().length(1).safeParse(n.data);
    if (b.error || n.error || !pb.success || !pn.success) { setFailed(true); return; }
    setBoard(pb.data); setTotals(pn.data[0] ?? null); setFailed(false);
  }, [id]);
  useEffect(() => { void load(); }, [load]);

  /** Runs one change, says what went wrong, then reloads. Returns the answer, or undefined after an error. */
  const run = async (fn: string, args: Record<string, unknown> = {}): Promise<unknown> => {
    if (busy) return undefined;
    setBusy(true);
    const { data, error } = await rpc(fn, { p_class: id, ...args });
    if (error) toast(errorText(t, error)); else await load();
    setBusy(false);
    return error ? undefined : data;
  };
  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); toast(t.copied); } catch { /* clipboard blocked: the text is on screen */ }
  };
  /** Always the numbers of this moment, so the file never holds a stale board. */
  const download = async () => {
    const { data, error } = await rpc("class_totals", { p_class: id });
    const row = TotalsRow.array().length(1).safeParse(data);
    if (error || !row.success || !row.data[0]) { toast(errorText(t, error)); return; }
    const url = URL.createObjectURL(new Blob([totalsCsv(row.data[0])], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "class-totals.csv" });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const newKey = async (s: BoardStudent) => {
    if (!window.confirm(t.newKeyConfirm)) return;
    const key = await run("reset_student_key", { p_student: s.id });
    if (typeof key === "string") setIssued({ nickname: s.nickname, key });
  };
  const rename = (s: BoardStudent) => {
    const typed = window.prompt(t.renamePrompt, s.nickname);
    if (typed === null) return;
    const nick = NicknameSchema.safeParse(typed);
    if (!nick.success) { toast(t.error.badName); return; }
    void run("edit_class_student", { p_student: s.id, p_nickname: nick.data });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="inline-flex min-h-10 items-center gap-2 text-sm text-fg-muted hover:text-accent"><ArrowLeft className="h-4 w-4" aria-hidden />{t.back}</button>
        <button type="button" onClick={() => void load()} className={ghost}><RefreshCw className="h-4 w-4" aria-hidden />{t.refresh}</button>
      </div>
      {failed && <p role="alert" className="text-sm text-accent">{t.error.generic}</p>}
      {board && (
        <>
          <h2 className="text-3xl font-semibold text-fg">{board.name}</h2>
          <section className={card} aria-labelledby="class-code">
            <h3 id="class-code" className="font-semibold text-fg">{t.code}</h3>
            <p className="mt-2 font-mono text-3xl tracking-[0.2em] text-fg">{board.invite_code}</p>
            <p className="mt-1 text-xs text-fg-subtle">{t.codeHint}</p>
            <p className="mt-3 text-sm text-fg-muted">{board.join_open ? t.joinOpen : t.joinClosed}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {/* The code sits after # so it never reaches server logs. Page statistics drop it too (lib/page-only.ts). */}
              <button type="button" onClick={() => void copy(`${window.location.origin}/class#${board.invite_code}`)} className={ghost}><Link2 className="h-4 w-4" aria-hidden />{t.copyLink}</button>
              <button type="button" disabled={busy} onClick={() => { if (window.confirm(t.newCodeConfirm)) void run("rotate_class_code"); }} className={ghost}><RefreshCw className="h-4 w-4" aria-hidden />{t.newCode}</button>
              <button type="button" disabled={busy} onClick={() => void run("set_class_joining", { p_open: !board.join_open })} className={ghost}>{board.join_open ? t.closeJoin : t.openJoin}</button>
            </div>
          </section>
          <Guides board={board} busy={busy} run={run} />
          {issued && (
            <section className={clsx(card, "border-accent/40")} role="status">
              <h3 className="font-semibold text-fg">{t.keyFor(issued.nickname)}</h3>
              <p className="mt-2 break-all font-mono text-2xl tracking-wider text-fg">{issued.key}</p>
              <p className="mt-1 text-sm text-fg-muted">{t.keyForHint}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => void copy(issued.key)} className={ghost}>{t.copyKey}</button>
                <button type="button" onClick={() => setIssued(null)} className={ghost}>{t.hide}</button>
              </div>
            </section>
          )}
          <Students board={board} busy={busy} onRename={rename} onKey={(s) => void newKey(s)}
            onRemove={(s) => { if (window.confirm(t.removeConfirm)) void run("edit_class_student", { p_student: s.id, p_nickname: null }); }}
            onConfirm={(s, slug, works) => void run("confirm_class_build", { p_student: s.id, p_slug: slug, p_works: works })} />
          {totals && (
            <section className={card} aria-labelledby="class-totals">
              <h3 id="class-totals" className="font-semibold text-fg">{t.totals}</h3>
              <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {(Object.keys(t.totalLabels) as (keyof Totals)[]).map((k) => (
                  <div key={k} className="flex flex-col-reverse justify-end">
                    <dt className="text-xs text-fg-muted">{t.totalLabels[k]}</dt><dd className="font-mono text-2xl text-fg">{totals[k]}</dd>
                  </div>
                ))}
              </dl>
              <button type="button" onClick={() => void download()} className={clsx(ghost, "mt-4")}><Download className="h-4 w-4" aria-hidden />{t.csv}</button>
              <p className="mt-2 text-xs text-fg-subtle">{t.totalsHint}</p>
            </section>
          )}
          <DeleteClass onDownload={() => void download()} onDelete={async () => {
            const { error } = await rpc("delete_class", { p_class: id });
            if (error) toast(errorText(t, error)); else onBack();
          }} />
        </>
      )}
    </div>
  );
}

function Guides({ board, busy, run }: { board: Board; busy: boolean; run: (fn: string, args: Record<string, unknown>) => Promise<unknown> }) {
  const t = useMessages(classMessages);
  const { locale } = useLocale();
  const [pick, setPick] = useState("");
  const free = PROJECTS.filter((p) => !board.guides.includes(p.slug)).sort((a, b) => a.title[locale].localeCompare(b.title[locale], locale));
  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!pick) return;
    await run("set_class_guide", { p_slug: pick, p_assigned: true });
    setPick("");
  };
  return (
    <section className={card} aria-labelledby="class-guides">
      <h3 id="class-guides" className="font-semibold text-fg">{t.guides}</h3>
      {board.guides.length === 0 && <p className="mt-2 text-sm text-fg-muted">{t.noGuides}</p>}
      <ul className="mt-3 flex flex-wrap gap-2">
        {board.guides.map((slug) => (
          <li key={slug} className="inline-flex items-center gap-1 rounded-full border border-line bg-ink-900 pl-3 text-sm text-fg">
            <a href={`/projects/${slug}`} className="hover:text-accent">{guideTitle(slug, locale)}</a>
            <button type="button" disabled={busy} aria-label={t.removeGuide(guideTitle(slug, locale))} className="inline-flex h-10 w-10 items-center justify-center text-fg-muted hover:text-fg"
              onClick={() => { if (window.confirm(t.removeGuideConfirm)) void run("set_class_guide", { p_slug: slug, p_assigned: false }); }}><X className="h-4 w-4" aria-hidden /></button>
          </li>
        ))}
      </ul>
      {board.guides.length < MAX_CLASS_GUIDES && (
        <form onSubmit={add} className="mt-4 flex max-w-xl flex-wrap items-end gap-2">
          <div className="min-w-0 flex-1 basis-60">
            <Field label={t.addGuide}>{(id) => (
              <select id={id} value={pick} onChange={(e) => setPick(e.target.value)} className={field}>
                <option value="">{t.pickGuide}</option>
                {free.map((p) => <option key={p.slug} value={p.slug}>{p.title[locale]}</option>)}
              </select>
            )}</Field>
          </div>
          <button type="submit" disabled={!pick || busy} className={buttonClass("primary")}><Plus className="h-4 w-4" aria-hidden />{t.add}</button>
        </form>
      )}
    </section>
  );
}

function Students({ board, busy, onRename, onKey, onRemove, onConfirm }: {
  board: Board; busy: boolean; onRename: (s: BoardStudent) => void; onKey: (s: BoardStudent) => void; onRemove: (s: BoardStudent) => void;
  onConfirm: (s: BoardStudent, slug: string, works: boolean) => void;
}) {
  const t = useMessages(classMessages);
  const { locale } = useLocale();
  return (
    <section className={card} aria-labelledby="class-students">
      <h3 id="class-students" className="font-semibold text-fg">{t.progress} · {t.students(board.students.length)}</h3>
      {board.students.length === 0 ? <p className="mt-2 text-sm text-fg-muted">{t.noStudents}</p> : (
        <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-labelledby="class-students">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-fg-muted">
                <th scope="col" className="py-2 pr-4 font-normal">{t.nickname}</th>
                {board.guides.map((slug) => <th key={slug} scope="col" className="min-w-44 px-3 py-2 font-normal">{guideTitle(slug, locale)}</th>)}
              </tr>
            </thead>
            <tbody>
              {board.students.map((s) => (
                <tr key={s.id} className="border-b border-line align-top last:border-0">
                  <th scope="row" className="min-w-44 py-3 pr-4 font-semibold text-fg">
                    {s.nickname}
                    <span className="mt-1 flex flex-wrap gap-x-3 text-xs font-normal">
                      <button type="button" disabled={busy} onClick={() => onRename(s)} className="min-h-8 text-fg-muted hover:text-fg">{t.rename}</button>
                      <button type="button" disabled={busy} onClick={() => onKey(s)} className="min-h-8 text-fg-muted hover:text-fg">{t.newKey}</button>
                      <button type="button" disabled={busy} onClick={() => onRemove(s)} className="min-h-8 text-fg-muted hover:text-fg">{t.remove}</button>
                    </span>
                  </th>
                  {board.guides.map((slug) => {
                    const p = s.progress.find((x) => x.slug === slug);
                    return (
                      <td key={slug} className="px-3 py-3">
                        {p?.finished ? <span className="inline-flex items-center gap-1 font-semibold text-emerald-300"><Check className="h-4 w-4" aria-hidden />{t.finished}</span>
                          : p?.started ? <span className="text-fg">{t.step(p.step, p.steps)}</span> : <span className="text-fg-subtle">{t.notStarted}</span>}
                        <label className="mt-1 flex min-h-8 cursor-pointer items-center gap-2 text-xs text-fg-muted">
                          <input type="checkbox" className="h-4 w-4 accent-accent" checked={p?.confirmed ?? false} disabled={busy}
                            aria-label={t.worksAria(s.nickname, guideTitle(slug, locale))} onChange={(e) => onConfirm(s, slug, e.target.checked)} />
                          {t.works}
                        </label>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

/** Offers the totals before anything is deleted: afterwards there is nothing left to export. */
function DeleteClass({ onDownload, onDelete }: { onDownload: () => void; onDelete: () => Promise<void> }) {
  const t = useMessages(classMessages);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <section className={card} aria-labelledby="class-delete">
      <h3 id="class-delete" className="font-semibold text-fg">{t.deleteTitle}</h3>
      <p className="mt-1 text-sm text-fg-muted">{t.deleteHint}</p>
      {!open ? <button type="button" onClick={() => setOpen(true)} className={buttonClass("danger", "sm", "mt-3")}>{t.deleteStart}</button> : (
        <div className="mt-4" role="group" aria-label={t.deleteTitle}>
          <p className="text-sm font-semibold text-fg">{t.deleteAsk}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={onDownload} className={buttonClass("primary", "sm")}><Download className="h-4 w-4" aria-hidden />{t.csv}</button>
            <button type="button" disabled={busy} onClick={() => { setBusy(true); void onDelete().finally(() => setBusy(false)); }} className={buttonClass("danger", "sm")}>{t.deleteNow}</button>
            <button type="button" onClick={() => setOpen(false)} className={ghost}>{t.cancel}</button>
          </div>
        </div>
      )}
    </section>
  );
}
