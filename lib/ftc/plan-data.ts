import { FTC_LEVELS, type FtcLesson } from "@/content/ftc";
import { labSkill } from "@/content/lab/skills";
import { getProject } from "@/lib/projects";
import type { Locale } from "@/lib/i18n/config";
import { teachMessages } from "@/lib/i18n/messages/teach";
import { buildLessonPlan, planToMarkdown, type LessonPlan, type RelatedItem } from "@/lib/ftc/lesson-plan";

function related(lesson: FtcLesson, locale: Locale): RelatedItem[] {
  const lab = (lesson.related?.lab ?? []).flatMap((id) => { const s = labSkill(id); return s ? [{ title: s.title[locale], href: `/lab/${s.id}` }] : []; });
  const guides = (lesson.related?.guides ?? []).flatMap((slug) => { const p = getProject(slug); return p ? [{ title: p.title[locale], href: `/projects/${slug}` }] : []; });
  return [...lab, ...guides];
}

export const planFor = (lesson: FtcLesson, locale: Locale): LessonPlan => buildLessonPlan(lesson, locale, teachMessages[locale], related(lesson, locale));

export const lessonMarkdown = (lesson: FtcLesson, locale: Locale) => planToMarkdown(planFor(lesson, locale), teachMessages[locale]);

export function levelMarkdown(n: number, locale: Locale): string | null {
  const level = FTC_LEVELS.find((l) => l.n === n);
  if (!level) return null;
  const t = teachMessages[locale];
  return [`# ${t.title}: ${t.level(n)} · ${level.title[locale]}`, "", level.summary[locale], "",
    ...level.lessons.map((l) => planToMarkdown(planFor(l, locale), t).replace(/^# /, "---\n\n# "))].join("\n");
}
