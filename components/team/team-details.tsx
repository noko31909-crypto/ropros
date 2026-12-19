"use client";

import { useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { clsx } from "clsx";
import { BadgeCheck, CircleDashed, CircleSlash, Clock3, Pencil } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { teamMessages } from "@/lib/i18n/messages/team";
import { OfficialTeamPicker } from "@/components/team/official-team-picker";
import { officialTeamsMessages } from "@/lib/i18n/messages/official-teams";
import { buttonClass } from "@/components/ui/button";
import { UpdateTeamSchema, type Overview, type OfficialStatus } from "@/lib/team/schemas";

type Run = (fn: string, args: Record<string, unknown>) => Promise<boolean>;

const field = "mt-1 h-11 w-full rounded-xl border border-line bg-ink-900 px-3 text-fg focus:border-accent focus:outline-none";
const card = "rounded-[28px] border border-line bg-ink-850 p-5 sm:p-6";

/** The official check of a team (0012), for every member. */
export function OfficialBadge({ team }: { team: Overview["team"] }) {
  const t = useMessages(officialTeamsMessages).hub;
  const s: OfficialStatus = team.official_status;
  const look: Record<OfficialStatus, { icon: typeof BadgeCheck; cls: string; text: string; hint?: string }> = {
    none: { icon: CircleDashed, cls: "border-line text-fg-muted", text: t.status.none, hint: t.noneHint },
    matched: { icon: Clock3, cls: "border-signal/40 text-fg", text: t.status.matched(team.ftc_number ?? 0, team.official_name) },
    verified: { icon: BadgeCheck, cls: "border-accent/50 bg-accent-soft text-fg", text: t.status.verified, hint: t.verifiedHint },
    rejected: { icon: CircleSlash, cls: "border-line text-fg-muted", text: t.status.rejected },
  };
  const l = look[s];
  const Icon = l.icon;
  return (
    <div>
      <p className={clsx("inline-flex max-w-full items-center gap-2 rounded-full border px-3 py-1.5 text-sm", l.cls)}>
        <Icon className={clsx("h-4 w-4 shrink-0", s === "verified" ? "text-accent" : s === "matched" ? "text-signal" : "text-fg-subtle")} aria-hidden />
        <span className="break-words">{l.text}</span>
      </p>
      {l.hint && <p className="mt-2 text-xs text-fg-subtle">{l.hint}</p>}
    </div>
  );
}

/** Team details card: the official status for everyone, the edit form for the coach (update_team, 0012). */
export function TeamDetails({ team, isCoach, run, onSaved }: { team: Overview["team"]; isCoach: boolean; run: Run; onSaved: () => Promise<void> }) {
  const t = useMessages(officialTeamsMessages).hub;
  const tm = useMessages(teamMessages);
  const ids = { name: useId(), num: useId(), region: useId(), list: useId() };
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(team.name);
  const [num, setNum] = useState(team.ftc_number ? String(team.ftc_number) : "");
  const [region, setRegion] = useState(team.region ?? "");
  const [listed, setListed] = useState(team.list_publicly);
  const [busy, setBusy] = useState(false);
  const parsed = UpdateTeamSchema.safeParse({ name, ftcNumber: num, region, listPublicly: listed });

  const reset = () => {
    setName(team.name); setNum(team.ftc_number ? String(team.ftc_number) : ""); setRegion(team.region ?? ""); setListed(team.list_publicly);
    setEditing(false);
  };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!parsed.success || busy) return;
    setBusy(true);
    const v = parsed.data;
    const ok = await run("update_team", {
      p_team: team.id, p_name: v.name, p_ftc_number: v.ftcNumber ? Number(v.ftcNumber) : null, p_region: v.region || null, p_list_publicly: v.listPublicly,
    });
    setBusy(false);
    if (ok) { setEditing(false); await onSaved(); }
  };

  return (
    <section className={card} aria-labelledby={`${ids.name}-title`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id={`${ids.name}-title`} className="font-semibold text-fg">{t.details}</h3>
        {isCoach && !editing && (
          <button type="button" onClick={() => setEditing(true)} className={buttonClass("secondary", "sm")}><Pencil className="h-4 w-4" aria-hidden />{t.edit}</button>
        )}
      </div>
      <div className="mt-3"><OfficialBadge team={team} /></div>
      {!editing ? (
        <p className="mt-3 text-sm text-fg-muted">
          {team.list_publicly ? t.listed : t.notListed}
          {" · "}<Link href="/teams" className="text-accent hover:text-accent-hover">{t.publicList}</Link>
          {!isCoach && <span className="block text-xs text-fg-subtle">{t.coachOnly}</span>}
        </p>
      ) : (
        <form onSubmit={save} className="mt-4 space-y-4" noValidate>
          <OfficialTeamPicker onPick={(p) => { setName(p.name); setNum(String(p.number)); if (p.city) setRegion(p.city); }} />
          <div>
            <label htmlFor={ids.name} className="text-sm text-fg-muted">{tm.name}</label>
            <input id={ids.name} value={name} maxLength={80} onChange={(e) => setName(e.target.value)} className={field} />
          </div>
          <div>
            <label htmlFor={ids.num} className="text-sm text-fg-muted">{tm.ftcNumber}</label>
            <input id={ids.num} value={num} inputMode="numeric" maxLength={5} onChange={(e) => setNum(e.target.value)} className={clsx(field, "font-mono")} />
            <p className="mt-1 text-xs text-fg-subtle">{t.numberHint}</p>
          </div>
          <div>
            <label htmlFor={ids.region} className="text-sm text-fg-muted">{tm.region}</label>
            <input id={ids.region} value={region} maxLength={80} onChange={(e) => setRegion(e.target.value)} className={field} />
          </div>
          <div className="flex items-start gap-3">
            <input id={ids.list} type="checkbox" checked={listed} onChange={(e) => setListed(e.target.checked)} className="mt-1 h-4 w-4 accent-accent" />
            <label htmlFor={ids.list} className="text-sm text-fg">
              {t.listPublicly}
              <span className="block text-xs text-fg-subtle">{t.listHint}</span>
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={!parsed.success || busy} className={buttonClass("primary")}>{t.save}</button>
            <button type="button" onClick={reset} className={buttonClass("ghost")}>{t.cancel}</button>
          </div>
        </form>
      )}
    </section>
  );
}
