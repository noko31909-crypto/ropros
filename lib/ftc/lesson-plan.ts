import type { FtcLesson } from "../../content/ftc/types.ts";
import type { Locale } from "../i18n/config.ts";
import type { TeachMessages } from "../i18n/messages/teach.ts";

export type PlanStep = { key: keyof TeachMessages["steps"]; title: string; minutes: number; intro: string; items: string[] };
export type PlanLink = { label: string; href: string; official: boolean };
export type LessonPlan = {
  id: string;
  level: number;
  title: string;
  summary: string;
  selfStudyMinutes: number;
  totalMinutes: number;
  objectives: string[];
  materials: string[];
  steps: PlanStep[];
  misconceptions: string[];
  questions: { prompt: string; answer: string; why: string }[];
  expected: string;
  differentiation: string[];
  links: PlanLink[];
  codeNote?: string;
};

/** Related Switch Lab skills and guides, already resolved to titles and paths by the caller. */
export type RelatedItem = { title: string; href: string };

const firstSentence = (p: string) => {
  const m = p.match(/^.+?[.!?](?=\s|$)/);
  return (m ? m[0] : p).trim();
};

/** Hardware the lesson itself talks about (English text), so the materials list never invents a kit. */
const HARDWARE: { key: keyof TeachMessages["material"]; re: RegExp }[] = [
  { key: "controlHub", re: /control hub|expansion hub/i },
  { key: "driverStation", re: /driver station|gamepad/i },
  { key: "motor", re: /\bmotors?\b/i },
  { key: "servo", re: /\bservos?\b/i },
  { key: "sensor", re: /\b(sensor|imu|encoder)s?\b/i },
];

/**
 * A teacher's plan for one FTC Academy lesson, built only from the lesson's own content.
 * Timing: warm-up 5, explanation ~40 % of the lesson time (5–20), a demonstration of 10 when the lesson
 * has code, a diagram or a calculator, the exercise ~half the lesson time (10–30), 2 min per quiz question (≥5)
 * and 5 for the extension or wrap-up. The total is always the sum of the steps.
 */
export function buildLessonPlan(lesson: FtcLesson, locale: Locale, t: TeachMessages, related: RelatedItem[] = []): LessonPlan {
  const en = [lesson.title.en, ...lesson.body.map((b) => b.en), ...lesson.objectives.map((o) => o.en), lesson.exercise.en].join(" ");
  const materials = [t.material.device, t.material.screen];
  if (lesson.code?.lang === "java") materials.push(t.material.androidStudio);
  for (const h of HARDWARE) if (h.re.test(en)) materials.push(t.material[h.key]);
  materials.push(t.material.notebook);

  const steps: PlanStep[] = [];
  const q0 = lesson.questions[0];
  steps.push({ key: "warmup", title: t.steps.warmup, minutes: 5, intro: t.detail.warmup, items: q0 ? [q0.prompt[locale]] : [] });
  steps.push({
    key: "explanation", title: t.steps.explanation, minutes: Math.min(20, Math.max(5, Math.round(lesson.minutes * 0.4))),
    intro: t.detail.explanation, items: lesson.body.map((b) => firstSentence(b[locale])),
  });
  const demo: string[] = [];
  if (lesson.code) demo.push(t.detail.demoCode(lesson.code.sdk));
  if (lesson.diagram) demo.push(t.detail.demoDiagram);
  if (lesson.tool) demo.push(t.detail.demoTool);
  if (demo.length) steps.push({ key: "demo", title: t.steps.demo, minutes: 10, intro: "", items: demo });
  steps.push({
    key: "exercise", title: t.steps.exercise, minutes: Math.min(30, Math.max(10, Math.round(lesson.minutes * 0.5))),
    intro: t.detail.exercise, items: [lesson.exercise[locale]],
  });
  steps.push({
    key: "check", title: t.steps.check, minutes: Math.max(5, lesson.questions.length * 2),
    intro: t.detail.check, items: lesson.questions.map((q) => q.prompt[locale]),
  });
  steps.push(related.length
    ? { key: "extension", title: t.steps.extension, minutes: 5, intro: t.detail.extension, items: related.map((r) => `${r.title} (${r.href})`) }
    : { key: "wrapup", title: t.steps.wrapup, minutes: 5, intro: t.detail.wrapup, items: [] });

  return {
    id: lesson.id,
    level: lesson.level,
    title: lesson.title[locale],
    summary: lesson.summary[locale],
    selfStudyMinutes: lesson.minutes,
    totalMinutes: steps.reduce((s, x) => s + x.minutes, 0),
    objectives: lesson.objectives.map((o) => o[locale]),
    materials,
    steps,
    misconceptions: lesson.mistakes.map((m) => m[locale]),
    questions: lesson.questions.map((q) => {
      const ok = q.options.find((o) => o.ok);
      return { prompt: q.prompt[locale], answer: ok?.text[locale] ?? "", why: ok?.why[locale] ?? "" };
    }),
    expected: lesson.expected[locale],
    differentiation: [...t.diff],
    links: lesson.docs.map((d) => ({ label: d.label, href: d.href, official: Boolean(d.official) })),
    codeNote: lesson.code ? t.codeNote : undefined,
  };
}

const li = (xs: readonly string[]) => xs.map((x) => `- ${x.replace(/\n+/g, " ")}`).join("\n");

/** The plan as a Markdown document (for download). */
export function planToMarkdown(p: LessonPlan, t: TeachMessages): string {
  const out: string[] = [
    `# ${p.title}`,
    "",
    `${t.level(p.level)} · ${t.classTime(p.totalMinutes)} · ${t.selfStudy(p.selfStudyMinutes)}`,
    "",
    p.summary,
    "",
    `## ${t.objectives}`, "", li(p.objectives), "",
    `## ${t.materials}`, "", li(p.materials), "",
    `## ${t.sequence}`, "",
  ];
  p.steps.forEach((s, i) => {
    out.push(`### ${i + 1}. ${s.title} (${t.minutes(s.minutes)})`, "");
    if (s.intro) out.push(s.intro, "");
    if (s.items.length) out.push(li(s.items), "");
  });
  out.push(`## ${t.misconceptions}`, "", li(p.misconceptions), "");
  out.push(`## ${t.assessment}`, "");
  p.questions.forEach((q, i) => out.push(`${i + 1}. ${q.prompt}`, `   - ${t.answer}: ${q.answer}`, `   - ${q.why}`));
  out.push("", `**${t.expected}:** ${p.expected}`, "");
  out.push(`## ${t.differentiation}`, "", li(p.differentiation), "");
  out.push(`## ${t.links}`, "", li(p.links.map((l) => `${l.label}${l.official ? ` (${t.official})` : ""}: ${l.href}`)), "");
  if (p.codeNote) out.push(`_${p.codeNote}_`, "");
  out.push(`_${t.note}_`, "", `_${t.mdNote}_`, "");
  return out.join("\n");
}
