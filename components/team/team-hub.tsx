"use client";

import { useCallback, useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { clsx } from "clsx";
import { ArrowLeft, Copy, FileText, LogOut, RefreshCw, ShieldCheck, Users } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { OfficialTeamPicker } from "@/components/team/official-team-picker";
import { useAuth } from "@/components/auth/auth-provider";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { useToast } from "@/components/ui/toast";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { teamMessages } from "@/lib/i18n/messages/team";
import { portfolioMessages } from "@/lib/i18n/messages/portfolio";
import { buttonClass } from "@/components/ui/button";
import { RobotsTab } from "./robots-tab";
import { TeamDetails } from "./team-details";
import {
  CreateTeamSchema, GOAL_AREAS, GOAL_STATUS, GoalSchema, JoinSchema, MeetingSchema, MyTeamRow, OverviewSchema, PLAN_KEYS,
  PlanText, SKILL_LINKS, TEAM_ROLES, TEAM_SKILLS, type MyTeam, type Overview, type PlanKey, type TeamRole,
} from "@/lib/team/schemas";

type T = (typeof teamMessages)["en"];
type RpcError = { code?: string } | null;

const field = "mt-1 w-full rounded-xl border border-line bg-ink-900 px-3 text-fg focus:border-accent focus:outline-none";
const primary = buttonClass("primary");
const ghost = buttonClass("secondary", "sm");
const card = "rounded-[28px] border border-line bg-ink-850 p-5 sm:p-6";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function errorText(t: T, e: RpcError, leaving = false): string {
  switch (e?.code) {
    case "54000": return t.error.limit;
    case "P0002": return t.error.notFound;
    case "42501": return t.error.forbidden;
    case "22023": return leaving ? t.error.lastCoach : t.error.invalid;
    case "22P02": case "23514": return t.error.invalid;
    default: return t.error.generic;
  }
}

function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm text-fg-muted">{label}</label>
      {children(id)}
      {hint && <p className="mt-1 text-xs text-fg-subtle">{hint}</p>}
    </div>
  );
}

/** Team Hub (0009): teams, members, a sustainability plan, goals, meetings and a skills matrix. Visible to members only. */
export function TeamHub() {
  const t = useMessages(teamMessages);
  const { ready, userId, openAuth } = useAuth();
  const [teams, setTeams] = useState<MyTeam[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const { data } = await getSupabaseBrowserClient().rpc("my_teams");
      const rows = Array.isArray(data) ? data.flatMap((r) => { const p = MyTeamRow.safeParse(r); return p.success ? [p.data] : []; }) : [];
      setTeams(rows);
    } catch { setTeams([]); }
  }, []);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("team");
    if (q && UUID.test(q)) setSelected(q);
  }, []);
  useEffect(() => { if (ready && userId) void load(); }, [ready, userId, load]);

  const select = (id: string | null) => {
    setSelected(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("team", id); else url.searchParams.delete("team");
    window.history.replaceState(null, "", url);
  };

  if (!ready) return null;
  if (!userId) {
    return (
      <section className={card}>
        <h2 className="text-xl font-semibold text-fg">{t.signedOutTitle}</h2>
        <p className="mt-2 max-w-2xl text-fg-muted">{t.signedOutBody}</p>
        <button type="button" onClick={() => openAuth()} className={clsx(primary, "mt-4")}>{t.signIn}</button>
      </section>
    );
  }
  const current = teams?.find((x) => x.id === selected);
  if (selected && current) return <TeamView team={current} userId={userId} onBack={() => select(null)} onChanged={load} onLeft={() => { select(null); void load(); }} />;

  return (
    <div className="space-y-10">
      <section aria-labelledby="my-teams">
        <h2 id="my-teams" className="text-2xl font-semibold text-fg">{t.myTeams}</h2>
        {teams === null ? null : teams.length === 0 ? <p className="mt-3 text-fg-muted">{t.noTeams}</p> : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {teams.map((x) => (
              <li key={x.id}>
                <button type="button" onClick={() => select(x.id)} className="flex h-full w-full flex-col items-start rounded-[28px] border border-line bg-ink-850 p-5 text-left hover:border-accent/40">
                  <span className="font-mono text-xs text-fg-subtle">{x.ftc_number ? `#${x.ftc_number}` : ""} {t.roles[x.role]}</span>
                  <span className="mt-2 text-lg font-semibold text-fg">{x.name}</span>
                  <span className="mt-1 inline-flex items-center gap-1 text-sm text-fg-muted"><Users className="h-4 w-4" aria-hidden />{t.members(x.members)}{x.region ? ` · ${x.region}` : ""}</span>
                  <span className="mt-3 text-sm font-semibold text-accent">{t.open}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="grid gap-6 lg:grid-cols-2">
        <CreateTeam onDone={async (id) => { await load(); select(id); }} />
        <JoinTeam onDone={async (id) => { await load(); select(id); }} />
      </div>
    </div>
  );
}

function CreateTeam({ onDone }: { onDone: (id: string) => Promise<void> }) {
  const t = useMessages(teamMessages);
  const [name, setName] = useState("");
  const [num, setNum] = useState("");
  const [region, setRegion] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const parsed = CreateTeamSchema.safeParse({ name, ftcNumber: num, region });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!parsed.success || busy) return;
    setBusy(true); setMsg("");
    const v = parsed.data;
    const { data, error } = await getSupabaseBrowserClient().rpc("create_team", { p_name: v.name, p_ftc_number: v.ftcNumber ? Number(v.ftcNumber) : null, p_region: v.region || null });
    setBusy(false);
    if (error || typeof data !== "string") { setMsg(errorText(t, error)); return; }
    setName(""); setNum(""); setRegion("");
    await onDone(data);
  };
  return (
    <form onSubmit={submit} className={clsx(card, "space-y-4")} noValidate>
      <h2 className="text-xl font-semibold text-fg">{t.createTitle}</h2>
      <p className="text-sm text-fg-muted">{t.createHint}</p>
      <OfficialTeamPicker onPick={(p) => { setName(p.name); setNum(String(p.number)); if (p.city) setRegion(p.city); }} />
      <Field label={t.name}>{(id) => <input id={id} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} className={clsx(field, "h-11")} />}</Field>
      <Field label={t.ftcNumber} hint={t.ftcNumberHint}>{(id) => <input id={id} value={num} inputMode="numeric" maxLength={5} onChange={(e) => setNum(e.target.value)} className={clsx(field, "h-11 font-mono")} />}</Field>
      <Field label={t.region}>{(id) => <input id={id} value={region} maxLength={80} onChange={(e) => setRegion(e.target.value)} className={clsx(field, "h-11")} />}</Field>
      <button type="submit" disabled={!parsed.success || busy} className={primary}>{t.create}</button>
      <p aria-live="polite" className="text-sm text-accent">{msg}</p>
    </form>
  );
}

function JoinTeam({ onDone }: { onDone: (id: string) => Promise<void> }) {
  const t = useMessages(teamMessages);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const parsed = JoinSchema.safeParse({ code });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!parsed.success || busy) return;
    setBusy(true); setMsg("");
    const { data, error } = await getSupabaseBrowserClient().rpc("join_team", { p_code: parsed.data.code });
    setBusy(false);
    if (error) { setMsg(errorText(t, error)); return; }
    // join_team returns null for an unknown or malformed code.
    if (typeof data !== "string") { setMsg(t.error.notFound); return; }
    setCode("");
    await onDone(data);
  };
  return (
    <form onSubmit={submit} className={clsx(card, "space-y-4")} noValidate>
      <h2 className="text-xl font-semibold text-fg">{t.joinTitle}</h2>
      <Field label={t.code}>{(id) => <input id={id} value={code} maxLength={8} autoComplete="off" onChange={(e) => setCode(e.target.value)} className={clsx(field, "h-11 font-mono")} />}</Field>
      <button type="submit" disabled={!parsed.success || busy} className={primary}>{t.join}</button>
      <p aria-live="polite" className="text-sm text-accent">{msg}</p>
    </form>
  );
}

type Tab = keyof T["tabs"];
const TABS: Tab[] = ["overview", "plan", "goals", "meetings", "skills", "robots"];

function TeamView({ team, userId, onBack, onChanged, onLeft }: { team: MyTeam; userId: string; onBack: () => void; onChanged: () => Promise<void>; onLeft: () => void }) {
  const t = useMessages(teamMessages);
  const tp = useMessages(portfolioMessages);
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("overview");
  const [data, setData] = useState<Overview | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data: raw, error } = await getSupabaseBrowserClient().rpc("team_overview", { p_team: team.id });
      const p = OverviewSchema.safeParse(raw);
      if (error || !p.success) { setFailed(true); return; }
      setData(p.data); setFailed(false);
    } catch { setFailed(true); }
  }, [team.id]);
  useEffect(() => { void load(); }, [load]);

  /** Runs an RPC, reports errors, then reloads the team. Returns true on success. */
  const run = useCallback(async (fn: string, args: Record<string, unknown>, leaving = false) => {
    const { error } = await getSupabaseBrowserClient().rpc(fn, args);
    if (error) { toast(errorText(t, error, leaving)); return false; }
    await load();
    return true;
  }, [load, t, toast]);

  const canEditPlan = team.role === "coach" || team.role === "captain";
  return (
    <div>
      <button type="button" onClick={onBack} className="inline-flex items-center gap-2 text-sm text-fg-muted hover:text-accent"><ArrowLeft className="h-4 w-4" aria-hidden />{t.back}</button>
      <h2 className="mt-4 text-3xl font-semibold text-fg">{team.name}</h2>
      <p className="mt-1 font-mono text-sm text-fg-subtle">{team.ftc_number ? `FTC #${team.ftc_number} · ` : ""}{team.region ? `${team.region} · ` : ""}{t.roles[team.role]}</p>
      <Link href={`/team-hub/portfolio?team=${team.id}`} className="btn btn-secondary btn-sm mt-3"><FileText className="h-4 w-4 text-accent" aria-hidden />{tp.open}</Link>
      <div role="tablist" aria-label={team.name} className="mt-6 flex flex-wrap gap-2">
        {TABS.map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
            className={clsx("h-10 rounded-full border px-4 text-sm", tab === k ? "border-accent bg-accent-soft text-fg" : "border-line text-fg-muted hover:text-fg")}>{t.tabs[k]}</button>
        ))}
      </div>
      <div role="tabpanel" className="mt-6">
        {failed && <p className="text-accent">{t.error.generic}</p>}
        {data && tab === "overview" && <OverviewTab team={team} data={data} userId={userId} run={run} onChanged={onChanged} onLeft={onLeft} />}
        {data && tab === "plan" && <PlanTab teamId={team.id} plan={data.plan} canEdit={canEditPlan} run={run} />}
        {data && tab === "goals" && <GoalsTab teamId={team.id} goals={data.goals} run={run} />}
        {data && tab === "meetings" && <MeetingsTab teamId={team.id} meetings={data.meetings} run={run} />}
        {data && tab === "skills" && <SkillsTab teamId={team.id} data={data} userId={userId} run={run} />}
        {tab === "robots" && <RobotsTab team={team} />}
      </div>
    </div>
  );
}

type Run = (fn: string, args: Record<string, unknown>, leaving?: boolean) => Promise<boolean>;

function useDate() {
  const { locale } = useLocale();
  return (d: string) => new Date(d.length === 10 ? `${d}T00:00:00` : d).toLocaleDateString(LOCALE_TAG[locale], { day: "numeric", month: "short", year: "numeric" });
}

function OverviewTab({ team, data, userId, run, onChanged, onLeft }: { team: MyTeam; data: Overview; userId: string; run: Run; onChanged: () => Promise<void>; onLeft: () => void }) {
  const t = useMessages(teamMessages);
  const toast = useToast();
  const date = useDate();
  const [code, setCode] = useState(team.invite_code);
  const isCoach = team.role === "coach";
  const copy = async () => {
    if (!code) return;
    try { await navigator.clipboard.writeText(code); toast(t.copied); } catch { /* clipboard blocked: the code is on screen */ }
  };
  const rotate = async () => {
    const { data: next, error } = await getSupabaseBrowserClient().rpc("rotate_invite_code", { p_team: team.id });
    if (error || typeof next !== "string") { toast(errorText(t, error)); return; }
    setCode(next);
    await onChanged();
  };
  const leave = async () => {
    if (!window.confirm(t.leaveConfirm)) return;
    const { error } = await getSupabaseBrowserClient().rpc("leave_team", { p_team: team.id });
    if (error) { toast(errorText(t, error, true)); return; }
    onLeft();
  };
  return (
    <div className="space-y-6">
      <p className="flex items-start gap-2 text-sm text-fg-subtle"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-signal" aria-hidden />{t.privacy}</p>
      <TeamDetails key={`${data.team.name}|${data.team.ftc_number}|${data.team.region}|${data.team.list_publicly}`} team={data.team} isCoach={isCoach} run={run} onSaved={onChanged} />
      {code && (
        <section className={card}>
          <h3 className="font-semibold text-fg">{t.inviteCode}</h3>
          <p className="mt-2 font-mono text-2xl tracking-wider text-fg">{code}</p>
          <p className="mt-1 text-xs text-fg-subtle">{t.inviteHint}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void copy()} className={ghost}><Copy className="h-4 w-4" aria-hidden />{t.copy}</button>
            {isCoach && <button type="button" onClick={() => void rotate()} className={ghost}><RefreshCw className="h-4 w-4" aria-hidden />{t.rotate}</button>}
          </div>
        </section>
      )}
      <section className={card}>
        <h3 className="font-semibold text-fg">{t.members(data.members.length)}</h3>
        <ul className="mt-3 divide-y divide-line">
          {data.members.map((m) => (
            <li key={m.user_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span>
                <Link href={`/makers/${encodeURIComponent(m.maker)}`} className="font-semibold text-fg hover:text-accent">@{m.maker}</Link>
                {m.user_id === userId && <span className="ml-2 text-xs text-fg-subtle">({t.skills.you})</span>}
                <span className="block text-xs text-fg-subtle">{t.joined} {date(m.joined_at)}</span>
              </span>
              {isCoach && m.user_id !== userId ? (
                <span className="flex items-center gap-2">
                  <label className="sr-only" htmlFor={`role-${m.user_id}`}>{t.role}</label>
                  <select id={`role-${m.user_id}`} value={m.role} onChange={(e) => void run("set_member_role", { p_team: team.id, p_user: m.user_id, p_role: e.target.value })}
                    className="h-9 rounded-lg border border-line bg-ink-900 px-2 text-sm text-fg">
                    {TEAM_ROLES.map((r) => <option key={r} value={r}>{t.roles[r]}</option>)}
                  </select>
                  <button type="button" className={ghost} onClick={() => { if (window.confirm(t.removeConfirm)) void run("remove_member", { p_team: team.id, p_user: m.user_id }); }}>{t.remove}</button>
                </span>
              ) : <span className="text-sm text-fg-muted">{t.roles[m.role as TeamRole]}</span>}
            </li>
          ))}
        </ul>
      </section>
      <button type="button" onClick={() => void leave()} className={ghost}><LogOut className="h-4 w-4" aria-hidden />{t.leave}</button>
    </div>
  );
}

function PlanTab({ teamId, plan, canEdit, run }: { teamId: string; plan: Overview["plan"]; canEdit: boolean; run: Run }) {
  const t = useMessages(teamMessages);
  const toast = useToast();
  const date = useDate();
  const [v, setV] = useState<Record<PlanKey, string>>(() => ({
    recruitment: plan?.recruitment ?? "", succession: plan?.succession ?? "", funding: plan?.funding ?? "", skills: plan?.skills ?? "", mentors: plan?.mentors ?? "",
  }));
  const [busy, setBusy] = useState(false);
  const valid = PLAN_KEYS.every((k) => PlanText.safeParse(v[k]).success);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true);
    const ok = await run("save_team_plan", { p_team: teamId, p_recruitment: v.recruitment, p_succession: v.succession, p_funding: v.funding, p_skills: v.skills, p_mentors: v.mentors });
    setBusy(false);
    if (ok) toast(t.saved);
  };
  return (
    <form onSubmit={save} className="space-y-5" noValidate>
      <p className="max-w-3xl text-fg-muted">{t.plan.lead}</p>
      <p className="max-w-3xl text-sm text-fg-subtle">{t.plan.note}</p>
      {!canEdit && <p className="text-sm text-fg-subtle">{t.plan.readOnly}</p>}
      {PLAN_KEYS.map((k) => (
        <div key={k} className={card}>
          <Field label={t.plan.sections[k].label} hint={t.plan.sections[k].prompt}>
            {(id) => <textarea id={id} value={v[k]} maxLength={2000} rows={4} readOnly={!canEdit}
              onChange={(e) => setV((cur) => ({ ...cur, [k]: e.target.value }))} className={clsx(field, "py-2")} />}
          </Field>
        </div>
      ))}
      {plan?.updated_at && <p className="text-xs text-fg-subtle">{t.plan.updated(date(plan.updated_at))}</p>}
      {canEdit && <button type="submit" disabled={!valid || busy} className={primary}>{busy ? t.saving : t.plan.save}</button>}
    </form>
  );
}

type Goal = Overview["goals"][number];

function GoalsTab({ teamId, goals, run }: { teamId: string; goals: Goal[]; run: Run }) {
  const t = useMessages(teamMessages);
  const date = useDate();
  const [editing, setEditing] = useState<Goal | "new" | null>(null);
  return (
    <div className="space-y-5">
      {editing === null && <button type="button" onClick={() => setEditing("new")} className={primary}>{t.goals.add}</button>}
      {editing !== null && <GoalForm teamId={teamId} goal={editing === "new" ? null : editing} run={run} onDone={() => setEditing(null)} />}
      {goals.length === 0 ? <p className="text-fg-muted">{t.goals.empty}</p> : (
        <div className="grid gap-4 lg:grid-cols-3">
          {GOAL_STATUS.map((s) => (
            <section key={s} className={card} aria-label={t.goals.statuses[s]}>
              <h3 className="font-semibold text-fg">{t.goals.statuses[s]}</h3>
              <ul className="mt-3 space-y-2">
                {goals.filter((g) => g.status === s).map((g) => (
                  <li key={g.id} className="rounded-2xl border border-line p-3">
                    <p className="text-fg">{g.title}</p>
                    <p className="mt-1 text-xs text-fg-subtle">{t.goals.areas[g.area]}{g.due_on ? ` · ${date(g.due_on)}` : ""}</p>
                    <div className="mt-2 flex gap-2">
                      <button type="button" className={ghost} onClick={() => setEditing(g)}>{t.goals.edit}</button>
                      <button type="button" className={ghost} onClick={() => { if (window.confirm(t.goals.deleteConfirm)) void run("delete_goal", { p_id: g.id }); }}>{t.goals.delete}</button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function GoalForm({ teamId, goal, run, onDone }: { teamId: string; goal: Goal | null; run: Run; onDone: () => void }) {
  const t = useMessages(teamMessages);
  const [title, setTitle] = useState(goal?.title ?? "");
  const [area, setArea] = useState<Goal["area"]>(goal?.area ?? "engineering");
  const [due, setDue] = useState(goal?.due_on?.slice(0, 10) ?? "");
  const [status, setStatus] = useState<Goal["status"]>(goal?.status ?? "planned");
  const [busy, setBusy] = useState(false);
  const parsed = GoalSchema.safeParse({ title, area, due, status });
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!parsed.success || busy) return;
    setBusy(true);
    const v = parsed.data;
    const ok = await run("save_goal", { p_team: teamId, p_id: goal?.id ?? null, p_title: v.title, p_area: v.area, p_due_on: v.due || null, p_status: v.status });
    setBusy(false);
    if (ok) onDone();
  };
  return (
    <form onSubmit={save} className={clsx(card, "grid gap-4 sm:grid-cols-2")} noValidate>
      <div className="sm:col-span-2"><Field label={t.goals.fTitle}>{(id) => <input id={id} value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} className={clsx(field, "h-11")} />}</Field></div>
      <Field label={t.goals.area}>{(id) => (
        <select id={id} value={area} onChange={(e) => setArea(e.target.value as Goal["area"])} className={clsx(field, "h-11")}>
          {GOAL_AREAS.map((a) => <option key={a} value={a}>{t.goals.areas[a]}</option>)}
        </select>
      )}</Field>
      <Field label={t.goals.status}>{(id) => (
        <select id={id} value={status} onChange={(e) => setStatus(e.target.value as Goal["status"])} className={clsx(field, "h-11")}>
          {GOAL_STATUS.map((s) => <option key={s} value={s}>{t.goals.statuses[s]}</option>)}
        </select>
      )}</Field>
      <Field label={t.goals.due}>{(id) => <input id={id} type="date" value={due} onChange={(e) => setDue(e.target.value)} className={clsx(field, "h-11")} />}</Field>
      <div className="flex items-end gap-2">
        <button type="submit" disabled={!parsed.success || busy} className={primary}>{t.goals.save}</button>
        <button type="button" onClick={onDone} className={ghost}>{t.goals.cancel}</button>
      </div>
    </form>
  );
}

function MeetingsTab({ teamId, meetings, run }: { teamId: string; meetings: Overview["meetings"]; run: Run }) {
  const t = useMessages(teamMessages);
  const date = useDate();
  const [heldOn, setHeldOn] = useState(() => new Date().toISOString().slice(0, 10));
  const [attendees, setAttendees] = useState("0");
  const [topics, setTopics] = useState("");
  const [busy, setBusy] = useState(false);
  const parsed = MeetingSchema.safeParse({ heldOn, attendees: Number(attendees), topics });
  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!parsed.success || busy) return;
    setBusy(true);
    const v = parsed.data;
    const ok = await run("add_meeting", { p_team: teamId, p_held_on: v.heldOn, p_attendees: v.attendees, p_topics: v.topics });
    setBusy(false);
    if (ok) setTopics("");
  };
  return (
    <div className="space-y-6">
      <form onSubmit={add} className={clsx(card, "grid gap-4 sm:grid-cols-2")} noValidate>
        <Field label={t.meetings.date}>{(id) => <input id={id} type="date" value={heldOn} onChange={(e) => setHeldOn(e.target.value)} className={clsx(field, "h-11")} />}</Field>
        <Field label={t.meetings.attendees}>{(id) => <input id={id} type="number" min={0} max={200} value={attendees} onChange={(e) => setAttendees(e.target.value)} className={clsx(field, "h-11 font-mono")} />}</Field>
        <div className="sm:col-span-2"><Field label={t.meetings.topics}>{(id) => <textarea id={id} value={topics} maxLength={500} rows={3} onChange={(e) => setTopics(e.target.value)} className={clsx(field, "py-2")} />}</Field></div>
        <div><button type="submit" disabled={!parsed.success || busy} className={primary}>{t.meetings.add}</button></div>
      </form>
      {meetings.length === 0 ? <p className="text-fg-muted">{t.meetings.empty}</p> : (
        <ol className="space-y-3">
          {meetings.map((m) => (
            <li key={m.id} className={clsx(card, "flex flex-wrap items-start justify-between gap-3")}>
              <span className="min-w-0">
                <span className="font-mono text-sm text-accent">{date(m.held_on)} · {t.meetings.people(m.attendees)}</span>
                <span className="mt-1 block whitespace-pre-line break-words text-fg">{m.topics}</span>
              </span>
              <button type="button" className={ghost} onClick={() => { if (window.confirm(t.meetings.deleteConfirm)) void run("delete_meeting", { p_id: m.id }); }}>{t.meetings.delete}</button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function SkillsTab({ teamId, data, userId, run }: { teamId: string; data: Overview; userId: string; run: Run }) {
  const t = useMessages(teamMessages);
  const level = (u: string, s: string) => data.skills.find((x) => x.user_id === u && x.skill === s)?.level ?? 0;
  const gaps = TEAM_SKILLS.filter((s) => !data.members.some((m) => level(m.user_id, s) >= 2));
  return (
    <div className="space-y-6">
      <p className="max-w-3xl text-fg-muted">{t.skills.lead}</p>
      <div className="overflow-x-auto rounded-[28px] border border-line">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-ink-850 text-left text-fg-muted">
            <tr><th scope="col" className="p-3">{t.skills.member}</th>{TEAM_SKILLS.map((s) => <th key={s} scope="col" className="p-3">{t.skills.names[s]}</th>)}</tr>
          </thead>
          <tbody>
            {data.members.map((m) => (
              <tr key={m.user_id} className="border-t border-line">
                <th scope="row" className="p-3 text-left font-semibold text-fg">@{m.maker}{m.user_id === userId ? ` (${t.skills.you})` : ""}</th>
                {TEAM_SKILLS.map((s) => (
                  <td key={s} className="p-2">
                    {m.user_id === userId ? (
                      <select aria-label={`${t.skills.names[s]}: @${m.maker}`} value={level(m.user_id, s)}
                        onChange={(e) => void run("set_my_skill", { p_team: teamId, p_skill: s, p_level: Number(e.target.value) })}
                        className="h-9 w-full rounded-lg border border-line bg-ink-900 px-1 font-mono text-fg">
                        {t.skills.levels.map((l, i) => <option key={i} value={i}>{l}</option>)}
                      </select>
                    ) : <span className={clsx("font-mono", level(m.user_id, s) >= 2 ? "text-signal" : "text-fg-muted")}>{level(m.user_id, s)}</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className={card} aria-labelledby="gaps">
        <h3 id="gaps" className="font-semibold text-fg">{t.skills.gaps}</h3>
        {gaps.length === 0 ? <p className="mt-2 text-sm text-fg-muted">{t.skills.noGaps}</p> : (
          <ul className="mt-3 flex flex-wrap gap-2">
            {gaps.map((s) => (
              <li key={s} className="flex items-center gap-2 rounded-full border border-line px-3 py-1 text-sm">
                <span className="text-fg">{t.skills.names[s]}</span>
                <Link href={SKILL_LINKS[s]} className="text-accent hover:underline">{t.skills.learn}</Link>
                <Link href="/connect#request" className="text-fg-muted hover:text-accent">{t.skills.mentor}</Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
