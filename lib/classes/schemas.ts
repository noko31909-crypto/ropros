import { z } from "zod";
import { toCsv } from "../impact/csv.ts";

/** Classes (0013). The database checks every limit again; these keep the forms honest and the answers typed. */
const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
const count = z.number().int().nonnegative();
export const GuideSlug = z.string().regex(/^[a-z0-9-]{3,64}$/);

export const MAX_CLASS_GUIDES = 20;
export const MAX_CLASS_STUDENTS = 40;

export const ClassNameSchema = z.string().trim().min(2).max(60);
export const ClassCodeSchema = z.string().trim().toUpperCase().regex(/^[A-HJ-NP-Z2-9]{8}$/);
/** The personal key of a student: 12 characters, 60 random bits. */
export const StudentKeySchema = z.string().trim().toUpperCase().regex(/^[A-HJ-NP-Z2-9]{12}$/);
/** Same rule as clean_nickname(): no at sign, slashes, angle brackets, control or invisible characters, at most 4 digits. */
export const NicknameSchema = z.string().trim().min(2).max(20)
  .refine((s) => !/[@/\\<>\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/.test(s))
  .refine((s) => s.replace(/[^0-9]/g, "").length <= 4);

export const MyClassRow = z.object({ id: uuid, name: z.string(), join_open: z.boolean(), students: count, guides: count, created_at: z.string() });
export type MyClass = z.infer<typeof MyClassRow>;

const Progress = z.object({ slug: GuideSlug, step: count, steps: count, started: z.boolean(), finished: z.boolean(), confirmed: z.boolean() });
export const BoardSchema = z.object({
  id: uuid, name: z.string(), join_open: z.boolean(), invite_code: z.string(), guides: z.array(GuideSlug),
  students: z.array(z.object({ id: uuid, nickname: z.string(), joined_at: z.string(), progress: z.array(Progress) })),
});
export type Board = z.infer<typeof BoardSchema>;
export type BoardStudent = Board["students"][number];

/** class_me(): what a student sees about themselves. */
export const StudentViewSchema = z.object({
  class: z.string(), nickname: z.string(),
  guides: z.array(z.object({ slug: GuideSlug, ticks: z.array(z.boolean()).max(40), finished: z.boolean(), confirmed: z.boolean() })),
});
export type StudentView = z.infer<typeof StudentViewSchema>;

export const SessionBody = z.object({ key: StudentKeySchema }).strict();
export const StepsBody = z.object({ slug: GuideSlug, ticks: z.array(z.boolean()).min(1).max(40) }).strict();

export const TotalsRow = z.object({ joined: count, started: count, finished_any: count, finished_all: count, teacher_confirmed: count });
export type Totals = z.infer<typeof TotalsRow>;
const COLUMNS = ["joined", "started", "finished_any", "finished_all", "teacher_confirmed"] as const satisfies readonly (keyof Totals)[];

/** The export holds totals only: one header row and one row of numbers, with no class name and no nicknames. */
export const totalsCsv = (t: Totals): string => toCsv([[...COLUMNS], COLUMNS.map((c) => t[c])]);

/** The step a student is on: the first one without a tick, counted from 1 (the last one when all are ticked). */
export function currentStep(ticks: readonly boolean[]): number {
  const i = ticks.indexOf(false);
  return i < 0 ? ticks.length : i + 1;
}

/** Saved ticks fitted to the steps the guide has now (guides are edited). */
export const fitTicks = (ticks: readonly boolean[], steps: number): boolean[] => Array.from({ length: steps }, (_, i) => ticks[i] === true);
