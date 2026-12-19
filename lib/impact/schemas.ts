import { z } from "zod";

export const EVENT_KINDS = ["workshop", "demo", "school_visit", "competition", "online", "other"] as const;
export const EXPERTISE = ["programming", "mechanical", "cad", "electronics", "outreach", "business", "portfolio", "strategy"] as const;
export const MENTOR_LANGS = ["en", "ru", "kk"] as const;
export const SCHOOL_ROLES = ["teacher", "administrator", "parent", "student"] as const;

const n = z.number().int().nonnegative();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}/);
const optText = (max: number) => z.string().trim().max(max).refine((s) => s.length === 0 || s.length >= 2);

/** Same limits as submit_outreach_event() (0008); the database checks them again. */
export const OutreachSchema = z.object({
  title: z.string().trim().min(3).max(120),
  kind: z.enum(EVENT_KINDS),
  heldOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => d >= "2020-01-01" && d <= new Date(Date.now() + 86_400_000).toISOString().slice(0, 10)),
  region: optText(80),
  reached: n.max(10_000),
  newToFirst: n.max(10_000),
  notes: z.string().trim().max(1000),
}).refine((v) => v.newToFirst <= v.reached, { path: ["newToFirst"] });

export const SchoolSchema = z.object({
  school: z.string().trim().min(2).max(120),
  city: z.string().trim().min(2).max(80),
  country: z.string().trim().min(2).max(80),
  role: z.enum(SCHOOL_ROLES),
  students: n.max(5000),
  listPublicly: z.boolean(),
  message: z.string().trim().min(10).max(1000),
  contactOk: z.boolean(),
});

export const MentorSchema = z.object({
  expertise: z.array(z.enum(EXPERTISE)).min(1).max(EXPERTISE.length),
  languages: z.array(z.enum(MENTOR_LANGS)).min(1).max(3),
  region: optText(80),
  bio: z.string().trim().min(20).max(500),
  adult: z.literal(true),
});

export const MentorshipSchema = z.object({
  topic: z.enum(EXPERTISE),
  language: z.enum(MENTOR_LANGS),
  message: z.string().trim().min(10).max(1000),
});

export const EvidenceRow = z.object({
  id: z.number(), maker: z.string(), title: z.string(), kind: z.string(), held_on: date,
  region: z.string().nullable(), people_reached: n, new_to_first: n,
});
export const SchoolRow = z.object({ school_name: z.string(), city: z.string(), country: z.string(), since: z.string() });
export const MentorRow = z.object({ maker: z.string(), expertise: z.array(z.string()), languages: z.array(z.string()), region: z.string().nullable(), bio: z.string() });

export const ImpactStats = z.object({
  learners: n, lessons_passed: n, milestones_verified: n, events_verified: n, people_reached: n, new_to_first: n,
  schools_approved: n, mentors_approved: n, mentorship_matched: n, help_done: n,
  // 0010: before and after level checks. Older databases return no such key, so it defaults to zeros.
  assessments: z.object({ pairs: n, avg_pre: n.max(100), avg_post: n.max(100) }).default({ pairs: 0, avg_pre: 0, avg_post: 0 }),
  months: z.array(z.object({ month: z.string().regex(/^\d{4}-\d{2}$/), events: n, reached: n })),
});
export type ImpactStatsData = z.infer<typeof ImpactStats>;

export const AdminQueue = z.object({
  events_pending: n, schools_new: n, mentors_pending: n, mentorship_new: n, help_new: n, milestones_unverified: n,
});

export const AdminEvent = EvidenceRow.extend({ notes: z.string().nullable(), status: z.string(), created_at: z.string() });
export const AdminSchool = z.object({
  id: z.number(), maker: z.string(), school_name: z.string(), city: z.string(), country: z.string(), contact_role: z.string(),
  students_est: n, list_publicly: z.boolean(), message: z.string(), email: z.string().nullable(), status: z.string(), created_at: z.string(),
});
export const AdminMentor = z.object({
  user_id: z.string(), maker: z.string(), expertise: z.array(z.string()), languages: z.array(z.string()),
  region: z.string().nullable(), bio: z.string(), status: z.string(), updated_at: z.string(),
});
export const AdminMentorship = z.object({
  id: z.number(), maker: z.string(), topic: z.string(), language: z.string(), message: z.string(), status: z.string(),
  mentor: z.string().nullable(), created_at: z.string(),
});

export const PARTNER_KINDS = ["engineer", "scientist", "company", "university", "nonprofit", "other"] as const;
export const CollaborationRow = z.object({ partner_name: z.string(), partner_kind: z.string(), activity: z.string(), held_on: date });
export const CaseStudyRow = z.object({
  school_name: z.string(), city: z.string(), country: z.string(), case_summary: z.string(), outcomes: z.string(), case_updated_at: z.string(),
});
export const AdminCollaboration = CollaborationRow.extend({ id: z.number(), consent_to_list: z.boolean(), published: z.boolean(), created_at: z.string() });
export const AdminCaseStudy = z.object({
  partner_id: z.number(), school_name: z.string(), case_summary: z.string(), outcomes: z.string(), published: z.boolean(), updated_at: z.string(),
});

/** Same limits as admin_save_collaboration() (0010); the database checks them again. */
export const CollaborationSchema = z.object({
  partner: z.string().trim().min(2).max(120),
  kind: z.enum(PARTNER_KINDS),
  activity: z.string().trim().min(10).max(1000),
  heldOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => d >= "2020-01-01" && d <= new Date().toISOString().slice(0, 10)),
  consent: z.boolean(),
  published: z.boolean(),
}).refine((v) => !v.published || v.consent, { path: ["published"] });

/** Same limits as admin_save_case_study() (0010). */
export const CaseStudySchema = z.object({
  summary: z.string().trim().min(20).max(1500),
  outcomes: z.string().trim().max(1000),
  published: z.boolean(),
});

/** Parses an RPC array result row by row; rows that do not match are dropped. */
export function parseRows<T>(schema: z.ZodType<T>, data: unknown): T[] {
  if (!Array.isArray(data)) return [];
  const out: T[] = [];
  for (const r of data) { const p = schema.safeParse(r); if (p.success) out.push(p.data); }
  return out;
}
