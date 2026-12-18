import { z } from "zod";

export const TEAM_ROLES = ["coach", "captain", "member"] as const;
export const GOAL_AREAS = ["outreach", "engineering", "programming", "business", "sustain", "portfolio"] as const;
export const GOAL_STATUS = ["planned", "doing", "done"] as const;
export const TEAM_SKILLS = ["programming", "mechanical", "cad", "electronics", "outreach", "business", "portfolio", "strategy", "driving"] as const;
export const PLAN_KEYS = ["recruitment", "succession", "funding", "skills", "mentors"] as const;
export type TeamRole = (typeof TEAM_ROLES)[number];
export type PlanKey = (typeof PLAN_KEYS)[number];

const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
const id = z.number().int();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}/);
const nullText = z.string().nullable();
const teamNumber = z.number().int().positive().nullable();

/** Rows from my_teams() (0009). invite_code is null unless the maker is a coach or captain. */
export const MyTeamRow = z.object({
  id: uuid, name: z.string(), ftc_number: teamNumber, region: nullText, role: z.enum(TEAM_ROLES),
  members: z.number().int().nonnegative(), invite_code: nullText,
});
export type MyTeam = z.infer<typeof MyTeamRow>;

/** team_overview(p_team) (0009). */
export const OverviewSchema = z.object({
  team: z.object({ id: uuid, name: z.string(), ftc_number: teamNumber, region: nullText }),
  members: z.array(z.object({ user_id: uuid, maker: z.string(), role: z.enum(TEAM_ROLES), joined_at: z.string() })),
  plan: z.object({
    recruitment: z.string().nullable(), succession: z.string().nullable(), funding: z.string().nullable(),
    skills: z.string().nullable(), mentors: z.string().nullable(), updated_at: z.string().nullable(),
  }).nullable(),
  goals: z.array(z.object({ id, title: z.string(), area: z.enum(GOAL_AREAS), due_on: day.nullable(), status: z.enum(GOAL_STATUS) })),
  meetings: z.array(z.object({ id, held_on: day, attendees: z.number().int().nonnegative(), topics: z.string() })),
  skills: z.array(z.object({ user_id: uuid, skill: z.enum(TEAM_SKILLS), level: z.number().int().min(0).max(3) })),
});
export type Overview = z.infer<typeof OverviewSchema>;

const today = () => new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
const optShort = (max: number) => z.string().trim().max(max).refine((s) => s.length === 0 || s.length >= 2);

/** Same limits as the 0009 functions; the database checks them again. */
export const CreateTeamSchema = z.object({
  name: z.string().trim().min(2).max(80),
  ftcNumber: z.string().trim().regex(/^(\d{1,5})?$/).refine((v) => v === "" || Number(v) >= 1),
  region: optShort(80),
});
export const JoinSchema = z.object({ code: z.string().trim().length(8).regex(/^[A-Za-z0-9]+$/) });
export const MeetingSchema = z.object({
  heldOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => d >= "2020-01-01" && d <= today()),
  attendees: z.number().int().min(0).max(200),
  topics: z.string().trim().min(2).max(500),
});
export const GoalSchema = z.object({
  title: z.string().trim().min(2).max(120),
  area: z.enum(GOAL_AREAS),
  due: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
  status: z.enum(GOAL_STATUS),
});
export const PlanText = z.string().max(2000);

/** Where to learn a skill the team lacks. */
export const SKILL_LINKS: Record<(typeof TEAM_SKILLS)[number], string> = {
  programming: "/ftc#level-3", mechanical: "/ftc#level-4", cad: "/ftc/l4-design-process", electronics: "/lab",
  outreach: "/evidence", business: "/ftc#level-5", portfolio: "/ftc/l5-portfolio", strategy: "/ftc/l5-strategy-scouting", driving: "/ftc/l3-teleop",
};
