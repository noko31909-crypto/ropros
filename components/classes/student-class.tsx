"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { clsx } from "clsx";
import { ArrowRight, Check, LogOut } from "lucide-react";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { buttonClass } from "@/components/ui/button";
import { ClassCodeSchema, NicknameSchema, StudentKeySchema, currentStep, type StudentView } from "@/lib/classes/schemas";
import { classMessages } from "@/lib/i18n/messages/classes";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { loadSession, markClass, openSession } from "./session";
import { Field, card, field, guideTitle, type RpcError, type T } from "./ui";

function joinError(t: T, e: RpcError): string {
  switch (e?.code) {
    case "54000": return e.hint === "full" ? t.error.full : t.error.wait;
    case "42501": return t.error.closed;
    case "23505": return t.error.taken;
    case "22023": return t.error.badName;
    default: return t.error.generic;
  }
}

/** /class: a student joins with a code and a nickname, or continues with their key. No account. */
export function StudentClass() {
  const t = useMessages(classMessages);
  const [state, setState] = useState<"loading" | "out" | "in" | "error">("loading");
  const [view, setView] = useState<StudentView | null>(null);
  const [newKey, setNewKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadSession().then((s) => { if (!cancelled) { setView(s); setState(s ? "in" : "out"); } }, () => { if (!cancelled) setState("error"); });
    return () => { cancelled = true; };
  }, []);

  const signedOut = () => { markClass(false); setView(null); setNewKey(null); setState("out"); };

  if (newKey) {
    return (
      <section className={clsx(card, "max-w-xl border-accent/40")}>
        <h2 className="text-xl font-semibold text-fg">{t.keyTitle}</h2>
        <p className="mt-3 break-all font-mono text-3xl tracking-wider text-fg">{newKey}</p>
        <p className="mt-2 text-fg-muted">{t.keyBody}</p>
        <button type="button" onClick={() => setNewKey(null)} className={buttonClass("primary", "md", "mt-4")}>{t.keyDone}</button>
      </section>
    );
  }
  if (state === "loading") return null;
  if (state === "in" && view) return <Dashboard view={view} onOut={signedOut} />;
  return (
    <div className="space-y-4">
      {state === "error" && <p role="alert" className="text-sm text-accent">{t.error.generic}</p>}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Join onJoined={(key, s) => { setNewKey(key); setView(s); setState(s ? "in" : "out"); }} />
        <Continue onOpened={(s) => { setView(s); setState("in"); }} />
      </div>
    </div>
  );
}

function Join({ onJoined }: { onJoined: (key: string, view: StudentView | null) => void }) {
  const t = useMessages(classMessages);
  const [code, setCode] = useState("");
  const [nickname, setNickname] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  // The teacher's link is /class#CODE. The code leaves the address bar right away.
  useEffect(() => {
    const fromLink = ClassCodeSchema.safeParse(window.location.hash.slice(1));
    if (!fromLink.success) return;
    setCode(fromLink.data);
    window.history.replaceState(null, "", window.location.pathname);
  }, []);
  const c = ClassCodeSchema.safeParse(code), n = NicknameSchema.safeParse(nickname);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !code.trim() || !nickname.trim()) return;
    if (!c.success) { setMsg(t.error.badCode); return; }
    if (!n.success) { setMsg(t.error.badName); return; }
    setBusy(true); setMsg("");
    try {
      // Straight to the database, so its limit on wrong codes counts this network and not our server.
      const { data, error } = await getSupabaseBrowserClient().rpc("join_class", { p_code: c.data, p_nickname: n.data });
      const key = StudentKeySchema.safeParse(data);
      if (error) setMsg(joinError(t, error));
      else if (!key.success) setMsg(t.error.badCode);
      // Joined. The key is shown even if this device could not be logged in, because it is given only once.
      else onJoined(key.data, await openSession(key.data).catch(() => null));
    } catch { setMsg(t.error.generic); }
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className={clsx(card, "space-y-4")} noValidate>
      <h2 className="text-xl font-semibold text-fg">{t.joinTitle}</h2>
      <p className="text-sm text-fg-muted">{t.joinLead}</p>
      <Field label={t.joinCode}>{(id) => <input id={id} value={code} maxLength={8} autoComplete="off" autoCapitalize="characters" spellCheck={false} onChange={(e) => setCode(e.target.value)} className={clsx(field, "font-mono uppercase tracking-widest")} />}</Field>
      <Field label={t.nickname} hint={t.nicknameHint}>{(id) => <input id={id} value={nickname} maxLength={20} autoComplete="off" onChange={(e) => setNickname(e.target.value)} className={field} />}</Field>
      <button type="submit" disabled={busy || !code.trim() || !nickname.trim()} className={buttonClass("primary")}>{t.join}</button>
      <p aria-live="polite" className="text-sm text-accent">{msg}</p>
    </form>
  );
}

function Continue({ onOpened }: { onOpened: (view: StudentView) => void }) {
  const t = useMessages(classMessages);
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy || !key.trim()) return;
    setBusy(true); setMsg("");
    try {
      const view = await openSession(key.trim());
      if (view) { onOpened(view); return; }
      setMsg(t.error.badKey);
    } catch { setMsg(t.error.generic); }
    setBusy(false);
  };
  return (
    <form onSubmit={submit} className={clsx(card, "space-y-4")} noValidate>
      <h2 className="text-xl font-semibold text-fg">{t.haveKey}</h2>
      <Field label={t.key} hint={t.keyHint}>{(id) => <input id={id} value={key} maxLength={12} autoComplete="off" autoCapitalize="characters" spellCheck={false} onChange={(e) => setKey(e.target.value)} className={clsx(field, "font-mono uppercase tracking-widest")} />}</Field>
      <button type="submit" disabled={busy || !key.trim()} className={buttonClass("secondary")}>{t.enter}</button>
      <p aria-live="polite" className="text-sm text-accent">{msg}</p>
    </form>
  );
}

function Dashboard({ view, onOut }: { view: StudentView; onOut: () => void }) {
  const t = useMessages(classMessages);
  const { locale } = useLocale();
  const [msg, setMsg] = useState("");
  const out = async (leave: boolean) => {
    if (leave && !window.confirm(t.leaveConfirm)) return;
    setMsg("");
    try {
      const res = leave
        ? await fetch("/api/class/leave", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })
        : await fetch("/api/class/session", { method: "DELETE" });
      if (res.ok) onOut(); else setMsg(t.error.generic);
    } catch { setMsg(t.error.generic); }
  };
  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-fg-muted">{view.class}</p>
        <h2 className="mt-1 text-3xl font-semibold text-fg">{t.hello(view.nickname)}</h2>
        <p className="mt-2 max-w-2xl text-fg-muted">{t.howto}</p>
      </div>
      <section aria-labelledby="student-guides">
        <h3 id="student-guides" className="text-xl font-semibold text-fg">{t.yourGuides}</h3>
        {view.guides.length === 0 && <p className="mt-2 text-fg-muted">{t.waitGuides}</p>}
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {view.guides.map((g) => (
            <li key={g.slug}>
              <Link href={`/projects/${g.slug}`} className="flex h-full flex-col rounded-[28px] border border-line bg-ink-850 p-5 hover:border-accent/40">
                <span className="text-lg font-semibold text-fg">{guideTitle(g.slug, locale)}</span>
                <span className={clsx("mt-2 text-sm", g.finished ? "text-emerald-300" : "text-fg-muted")}>
                  {g.finished ? t.finished : g.ticks.includes(true) ? t.step(currentStep(g.ticks), g.ticks.length) : t.notStarted}
                </span>
                {g.confirmed && <span className="mt-1 inline-flex items-center gap-1 text-sm text-emerald-300"><Check className="h-4 w-4" aria-hidden />{t.confirmed}</span>}
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-accent">{t.open}<ArrowRight className="h-4 w-4" aria-hidden /></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className={card}>
        <button type="button" onClick={() => void out(false)} className={buttonClass("secondary", "sm")}><LogOut className="h-4 w-4" aria-hidden />{t.logout}</button>
        <p className="mt-2 text-xs text-fg-subtle">{t.logoutHint}</p>
        <button type="button" onClick={() => void out(true)} className={buttonClass("danger", "sm", "mt-4")}>{t.leave}</button>
        <p aria-live="polite" className="mt-2 text-sm text-accent">{msg}</p>
      </section>
    </div>
  );
}
