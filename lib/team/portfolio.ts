import type { Overview } from "@/lib/team/schemas";

export const DRAFT_SECTIONS = ["team", "connect", "reach", "engineering", "meetings", "skills"] as const;
export type DraftKey = (typeof DRAFT_SECTIONS)[number];
export type DraftSection = { key: DraftKey; title: string; body: string; include: boolean };
export type OwnEvent = { title: string; kind: string; held_on: string; people_reached: number; new_to_first: number; status: string };
export type Cover = { name: string; number: string; region: string };

/** The words the draft is written with, in the reader's language (from lib/i18n/messages/portfolio.ts). */
export type DraftWords = {
  titles: Record<DraftKey, string>;
  notWritten: string;
  roles: Record<"coach" | "captain" | "member", string>;
  members: string;
  plan: Record<"recruitment" | "succession" | "funding" | "skills" | "mentors", string>;
  kinds: Record<string, string>;
  eventStatus: Record<string, string>;
  reached: (people: number, newToFirst: number) => string;
  noEvents: string;
  eventsNote: string;
  areas: Record<string, string>;
  goalStatus: Record<string, string>;
  noGoals: string;
  due: string;
  meetings: (count: number, from: string, to: string, people: number) => string;
  noMeetings: string;
  recentTopics: string;
  skillNames: Record<string, string>;
  skillLine: (atTwo: number, best: number) => string;
  gap: string;
};

const blank = (s: string | null | undefined, w: DraftWords) => (s && s.trim() ? s.trim() : w.notWritten);

/** Builds the first version of each portfolio section from the team's records. Only records since `since` are used. */
export function buildDraft(data: Overview, events: OwnEvent[], w: DraftWords, since: string): DraftSection[] {
  const plan = data.plan;
  const roleCount = (["coach", "captain", "member"] as const)
    .map((r) => [r, data.members.filter((m) => m.role === r).length] as const)
    .filter(([, n]) => n > 0)
    .map(([r, n]) => `${w.roles[r]}: ${n}`)
    .join(", ");

  const team = [
    `${w.members}: ${data.members.length}${roleCount ? ` (${roleCount})` : ""}`,
    "",
    ...(["recruitment", "succession", "funding"] as const).flatMap((k) => [`### ${w.plan[k]}`, blank(plan?.[k], w), ""]),
  ].join("\n").trim();

  const connect = (["skills", "mentors"] as const).flatMap((k) => [`### ${w.plan[k]}`, blank(plan?.[k], w), ""]).join("\n").trim();

  const recent = events.filter((e) => e.held_on >= since && e.status !== "rejected");
  const reach = recent.length === 0 ? w.noEvents : [
    ...recent.map((e) => `- ${e.held_on.slice(0, 10)} · ${w.kinds[e.kind] ?? e.kind} · ${e.title} — ${w.reached(e.people_reached, e.new_to_first)} (${w.eventStatus[e.status] ?? e.status})`),
    "",
    w.eventsNote,
  ].join("\n");

  const areas = [...new Set(data.goals.map((g) => g.area))];
  const engineering = data.goals.length === 0 ? w.noGoals : areas.flatMap((a) => [
    `### ${w.areas[a] ?? a}`,
    ...data.goals.filter((g) => g.area === a).map((g) => `- [${g.status === "done" ? "x" : " "}] ${g.title} — ${w.goalStatus[g.status] ?? g.status}${g.due_on ? ` (${w.due} ${g.due_on.slice(0, 10)})` : ""}`),
    "",
  ]).join("\n").trim();

  const held = data.meetings.filter((m) => m.held_on >= since).sort((a, b) => a.held_on.localeCompare(b.held_on));
  const meetings = held.length === 0 ? w.noMeetings : [
    w.meetings(held.length, held[0]!.held_on.slice(0, 10), held[held.length - 1]!.held_on.slice(0, 10), held.reduce((s, m) => s + m.attendees, 0)),
    "",
    `### ${w.recentTopics}`,
    ...held.slice(-10).reverse().map((m) => `- ${m.held_on.slice(0, 10)}: ${m.topics}`),
  ].join("\n");

  const skillKeys = Object.keys(w.skillNames);
  const skills = skillKeys.map((s) => {
    const levels = data.skills.filter((x) => x.skill === s).map((x) => x.level);
    const atTwo = levels.filter((l) => l >= 2).length;
    return `- ${w.skillNames[s]}: ${w.skillLine(atTwo, levels.length ? Math.max(...levels) : 0)}${atTwo === 0 ? ` — ${w.gap}` : ""}`;
  }).join("\n");

  const bodies: Record<DraftKey, string> = { team, connect, reach, engineering, meetings, skills };
  return DRAFT_SECTIONS.map((key) => ({ key, title: w.titles[key], body: bodies[key], include: true }));
}

/** Rough page estimate for the budget panel: about 2,800 characters of text per page, at least one page per section. */
export function estimatePages(sections: DraftSection[]): number {
  return sections.filter((s) => s.include).reduce((n, s) => n + Math.max(1, Math.ceil(s.body.length / 2800)), 0);
}

export function toMarkdown(cover: Cover, sections: DraftSection[], draftNote: string): string {
  const line = [cover.number.trim() ? `FTC #${cover.number.trim()}` : "", cover.region.trim()].filter(Boolean).join(" · ");
  const head = [`# ${cover.name.trim() || "—"}`, line, "", `> ${draftNote}`].filter((l, i) => i !== 1 || l).join("\n");
  return [head, ...sections.filter((s) => s.include).map((s) => `## ${s.title}\n\n${s.body.trim()}`)].join("\n\n") + "\n";
}
