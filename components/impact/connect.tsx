"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { UserRound } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { useAuth } from "@/components/auth/auth-provider";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { LOCALE_NAME, LOCALE_TAG } from "@/lib/i18n/config";
import { impactMessages } from "@/lib/i18n/messages/impact";
import { EXPERTISE, MENTOR_LANGS, MentorRow, MentorSchema, MentorshipSchema, parseRows } from "@/lib/impact/schemas";
import { field, Label, primaryBtn, SendStatus, SignedIn, stateOf, type SendState } from "@/components/impact/ui";
import { z } from "zod";

const OwnProfile = MentorRow.omit({ maker: true }).extend({ status: z.string() });

type Expertise = (typeof EXPERTISE)[number];
type Lang = (typeof MENTOR_LANGS)[number];

export function MentorList() {
  const m = useMessages(impactMessages);
  const t = m.connect;
  const ids = { ex: useId(), lang: useId() };
  const [rows, setRows] = useState<z.infer<typeof MentorRow>[]>([]);
  const [ex, setEx] = useState("");
  const [lang, setLang] = useState("");
  useEffect(() => {
    let off = false;
    void (async () => {
      try {
        const { data } = await getSupabaseBrowserClient().rpc("public_mentors");
        if (!off) setRows(parseRows(MentorRow, data));
      } catch { /* empty list */ }
    })();
    return () => { off = true; };
  }, []);
  const shown = useMemo(() => rows.filter((r) => (!ex || r.expertise.includes(ex)) && (!lang || r.languages.includes(lang))), [rows, ex, lang]);

  return (
    <div>
      <div className="flex flex-wrap gap-3">
        <div><Label htmlFor={ids.ex}>{t.filterExpertise}</Label>
          <select id={ids.ex} value={ex} onChange={(e) => setEx(e.target.value)} className={`${field} h-11`}>
            <option value="">{t.any}</option>
            {EXPERTISE.map((k) => <option key={k} value={k}>{m.expertise[k]}</option>)}
          </select></div>
        <div><Label htmlFor={ids.lang}>{t.filterLanguage}</Label>
          <select id={ids.lang} value={lang} onChange={(e) => setLang(e.target.value)} className={`${field} h-11`}>
            <option value="">{t.any}</option>
            {MENTOR_LANGS.map((k) => <option key={k} value={k}>{LOCALE_NAME[k]}</option>)}
          </select></div>
      </div>
      {shown.length === 0 ? <p className="mt-6 text-sm text-fg-subtle">{t.mentorsEmpty}</p> : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((r) => (
            <li key={r.maker} className="rounded-[28px] border border-line bg-ink-850 p-5">
              <p className="flex items-center gap-2 font-semibold text-fg"><UserRound className="h-4 w-4 text-accent" aria-hidden />@{r.maker}</p>
              <p className="mt-1 text-xs text-fg-subtle">{r.languages.map((l) => LOCALE_NAME[l as Lang] ?? l).join(" · ")}{r.region ? ` · ${r.region}` : ""}</p>
              <p className="mt-3 whitespace-pre-wrap break-words text-sm text-fg-muted">{r.bio}</p>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {r.expertise.map((k) => <li key={k} className="rounded-full border border-line px-2.5 py-0.5 text-xs text-fg-muted">{m.expertise[k] ?? k}</li>)}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function toggle<T>(list: T[], v: T): T[] { return list.includes(v) ? list.filter((x) => x !== v) : [...list, v]; }

export function MentorProfileForm() {
  return <SignedIn><ProfileForm /></SignedIn>;
}

function ProfileForm() {
  const m = useMessages(impactMessages);
  const t = m.connect;
  const { userId } = useAuth();
  const ids = { region: useId(), bio: useId(), hint: useId() };
  const [expertise, setExpertise] = useState<Expertise[]>([]);
  const [languages, setLanguages] = useState<Lang[]>([]);
  const [region, setRegion] = useState("");
  const [bio, setBio] = useState("");
  const [adult, setAdult] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [state, setState] = useState<SendState>("idle");

  const load = useCallback(async () => {
    if (!userId) return;
    const { data } = await getSupabaseBrowserClient().from("mentor_profiles").select("expertise, languages, region, bio, status").eq("user_id", userId).maybeSingle();
    const p = OwnProfile.safeParse(data);
    if (!p.success) return;
    setExpertise(p.data.expertise.filter((x): x is Expertise => (EXPERTISE as readonly string[]).includes(x)));
    setLanguages(p.data.languages.filter((x): x is Lang => (MENTOR_LANGS as readonly string[]).includes(x)));
    setRegion(p.data.region ?? ""); setBio(p.data.bio); setStatus(p.data.status);
  }, [userId]);
  useEffect(() => { void load(); }, [load]);

  const parsed = MentorSchema.safeParse({ expertise, languages, region, bio, adult });
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed.success || state === "sending") return;
    setState("sending");
    const v = parsed.data;
    const { error } = await getSupabaseBrowserClient().rpc("save_mentor_profile", {
      p_expertise: v.expertise, p_languages: v.languages, p_region: v.region || null, p_bio: v.bio, p_adult: v.adult,
    });
    if (error) { setState(stateOf(error.code)); return; }
    setState("sent");
    await load();
  };
  const chip = (on: boolean) => `inline-flex min-h-9 items-center rounded-full border px-3 text-sm ${on ? "border-accent bg-accent/15 text-fg" : "border-line text-fg-muted hover:text-fg"}`;

  return (
    <form onSubmit={send} className="max-w-2xl space-y-4" noValidate>
      {status && <p className="text-sm text-fg-muted">{t.yourStatus} <span className="font-semibold text-fg">{m.mentorStatus[status] ?? status}</span></p>}
      <fieldset>
        <legend className="text-sm text-fg-muted">{t.fExpertise}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {EXPERTISE.map((k) => <button key={k} type="button" aria-pressed={expertise.includes(k)} onClick={() => setExpertise(toggle(expertise, k))} className={chip(expertise.includes(k))}>{m.expertise[k]}</button>)}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm text-fg-muted">{t.fLanguages}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {MENTOR_LANGS.map((k) => <button key={k} type="button" aria-pressed={languages.includes(k)} onClick={() => setLanguages(toggle(languages, k))} className={chip(languages.includes(k))}>{LOCALE_NAME[k]}</button>)}
        </div>
      </fieldset>
      <div><Label htmlFor={ids.region}>{t.fRegion}</Label><input id={ids.region} value={region} maxLength={80} onChange={(e) => setRegion(e.target.value)} className={`${field} h-11`} /></div>
      <div>
        <Label htmlFor={ids.bio}>{t.fBio}</Label>
        <textarea id={ids.bio} value={bio} maxLength={500} rows={4} aria-describedby={ids.hint} onChange={(e) => setBio(e.target.value)} className={`${field} py-2`} />
        <p id={ids.hint} className="mt-1 text-xs text-fg-subtle">{t.fBioHint} {bio.trim().length}/500</p>
      </div>
      <label className="flex items-start gap-2 text-sm text-fg-muted"><input type="checkbox" checked={adult} onChange={(e) => setAdult(e.target.checked)} className="mt-1 accent-[#a78bfa]" />{t.fAdult}</label>
      <button type="submit" disabled={!parsed.success || state === "sending"} className={primaryBtn}>{t.saveProfile}</button>
      <SendStatus state={state} sent={t.saved} />
    </form>
  );
}

type MyReq = { id: number; topic: string; status: string; created_at: string };

export function MentorshipRequestForm() {
  return <SignedIn><RequestForm /></SignedIn>;
}

function RequestForm() {
  const m = useMessages(impactMessages);
  const t = m.connect;
  const { locale } = useLocale();
  const { userId } = useAuth();
  const ids = { topic: useId(), lang: useId(), msg: useId(), hint: useId() };
  const [topic, setTopic] = useState<Expertise>("programming");
  const [language, setLanguage] = useState<Lang>(locale);
  const [message, setMessage] = useState("");
  const [state, setState] = useState<SendState>("idle");
  const [mine, setMine] = useState<MyReq[]>([]);

  const load = useCallback(async () => {
    if (!userId) return;
    const { data } = await getSupabaseBrowserClient().from("mentorship_requests").select("id, topic, status, created_at").order("created_at", { ascending: false }).limit(20);
    if (Array.isArray(data)) setMine(data as MyReq[]);
  }, [userId]);
  useEffect(() => { void load(); }, [load]);

  const parsed = MentorshipSchema.safeParse({ topic, language, message });
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed.success || state === "sending") return;
    setState("sending");
    const v = parsed.data;
    const { error } = await getSupabaseBrowserClient().rpc("request_mentorship", { p_topic: v.topic, p_language: v.language, p_message: v.message });
    if (error) { setState(stateOf(error.code)); return; }
    setState("sent"); setMessage("");
    await load();
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
      <form onSubmit={send} className="space-y-4" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor={ids.topic}>{t.fTopic}</Label>
            <select id={ids.topic} value={topic} onChange={(e) => setTopic(e.target.value as Expertise)} className={`${field} h-11`}>
              {EXPERTISE.map((k) => <option key={k} value={k}>{m.expertise[k]}</option>)}
            </select></div>
          <div><Label htmlFor={ids.lang}>{t.fLanguage}</Label>
            <select id={ids.lang} value={language} onChange={(e) => setLanguage(e.target.value as Lang)} className={`${field} h-11`}>
              {MENTOR_LANGS.map((k) => <option key={k} value={k}>{LOCALE_NAME[k]}</option>)}
            </select></div>
        </div>
        <div>
          <Label htmlFor={ids.msg}>{t.fMessage}</Label>
          <textarea id={ids.msg} value={message} maxLength={1000} rows={5} aria-describedby={ids.hint} onChange={(e) => setMessage(e.target.value)} className={`${field} py-2`} />
          <p id={ids.hint} className="mt-1 text-xs text-fg-subtle">{t.fMessageHint} {message.trim().length}/1000</p>
        </div>
        <button type="submit" disabled={!parsed.success || state === "sending"} className={primaryBtn}>{t.sendRequest}</button>
        <SendStatus state={state} />
      </form>
      {mine.length > 0 && (
        <div>
          <h3 className="font-semibold text-fg">{t.myRequests}</h3>
          <ul className="mt-3 space-y-2">
            {mine.map((r) => (
              <li key={r.id} className="rounded-2xl border border-line p-3 text-sm">
                <span className="block text-fg">{m.expertise[r.topic] ?? r.topic}</span>
                <span className="text-fg-muted">{new Date(r.created_at).toLocaleDateString(LOCALE_TAG[locale])} · {m.reqStatus[r.status] ?? r.status}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
