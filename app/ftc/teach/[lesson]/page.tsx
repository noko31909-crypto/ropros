import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, ChevronLeft, Clock, Download, ExternalLink, Info } from "lucide-react";
import { Container } from "@/components/ui/container";
import { PrintButton } from "@/components/first/print-button";
import { getLocale } from "@/lib/i18n/server";
import { teachMessages } from "@/lib/i18n/messages/teach";
import { FTC_LESSONS, ftcLesson } from "@/content/ftc";
import { planFor } from "@/lib/ftc/plan-data";

type Props = { params: Promise<{ lesson: string }> };

export function generateStaticParams() {
  return FTC_LESSONS.map((l) => ({ lesson: l.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = ftcLesson((await params).lesson);
  const locale = await getLocale();
  return l ? { title: `${l.title[locale]} · ${teachMessages[locale].title}`, description: l.summary[locale] } : {};
}

function H2({ id, children }: { id: string; children: string }) {
  return <h2 id={id} className="text-xl font-semibold text-fg sm:text-2xl print:text-black">{children}</h2>;
}

const box = "mt-8 break-inside-avoid rounded-[28px] border border-line bg-ink-850 p-5 sm:p-6 print:rounded-none print:border-0 print:bg-white print:p-0";
const list = "mt-3 list-disc space-y-1.5 pl-5 text-fg-muted marker:text-accent print:text-black";

export default async function TeachLessonPage({ params }: Props) {
  const lesson = ftcLesson((await params).lesson);
  if (!lesson) notFound();
  const locale = await getLocale();
  const t = teachMessages[locale];
  const p = planFor(lesson, locale);

  return (
    <Container className="py-8 sm:py-12 print:py-0">
      <Link href="/ftc/teach" className="-my-2 inline-flex min-h-10 items-center gap-1 text-sm text-fg-subtle hover:text-fg print:hidden">
        <ChevronLeft className="h-4 w-4" aria-hidden />{t.back}
      </Link>
      <article data-print-doc className="mt-4 max-w-3xl print:max-w-none print:text-black">
        <p className="font-mono text-sm text-accent print:text-black">{t.level(p.level)}</p>
        <h1 className="mt-1 text-[2rem] font-semibold leading-tight tracking-tight text-fg sm:text-5xl print:text-black">{p.title}</h1>
        <p className="mt-3 text-lg text-fg-muted print:text-black">{p.summary}</p>
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-fg-muted print:text-black">
          <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4" aria-hidden />{t.classTime(p.totalMinutes)}</span>
          <span>{t.selfStudy(p.selfStudyMinutes)}</span>
        </p>
        <div className="mt-6 flex flex-wrap gap-3 print:hidden">
          <PrintButton label={t.print} />
          <a href={`/ftc/teach/download/${p.id}.md?lang=${locale}`} download className="btn btn-secondary"><Download className="h-4 w-4 text-accent" aria-hidden />{t.downloadLesson}</a>
          <Link href={`/ftc/${p.id}`} className="btn btn-ghost"><BookOpen className="h-4 w-4" aria-hidden />{t.lessonPage}</Link>
        </div>
        <p className="mt-6 flex items-start gap-2 text-sm text-fg-subtle print:text-black"><Info className="mt-0.5 h-4 w-4 shrink-0 print:hidden" aria-hidden />{t.note}</p>

        <section aria-labelledby="plan-objectives" className={box}>
          <H2 id="plan-objectives">{t.objectives}</H2>
          <ul className={list}>{p.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
        </section>
        <section aria-labelledby="plan-materials" className={box}>
          <H2 id="plan-materials">{t.materials}</H2>
          <ul className={list}>{p.materials.map((m) => <li key={m}>{m}</li>)}</ul>
        </section>

        <section aria-labelledby="plan-sequence" className="mt-10">
          <H2 id="plan-sequence">{t.sequence}</H2>
          <ol className="mt-4 space-y-4">
            {p.steps.map((s, i) => (
              <li key={s.key} className="break-inside-avoid rounded-2xl border border-line p-4 print:border-black/30">
                <p className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold text-fg print:text-black">{i + 1}. {s.title}</span>
                  <span className="shrink-0 font-mono text-sm text-accent print:text-black">{t.minutes(s.minutes)}</span>
                </p>
                {s.intro && <p className="mt-2 text-sm text-fg-muted print:text-black">{s.intro}</p>}
                {s.items.length > 0 && <ul className={`${list} text-sm`}>{s.items.map((x, j) => <li key={j}>{x}</li>)}</ul>}
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="plan-mistakes" className={box}>
          <H2 id="plan-mistakes">{t.misconceptions}</H2>
          <ul className={list}>{p.misconceptions.map((m) => <li key={m}>{m}</li>)}</ul>
        </section>

        <section aria-labelledby="plan-assessment" className="mt-10">
          <H2 id="plan-assessment">{t.assessment}</H2>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-fg-muted print:text-black">
            {p.questions.map((q) => (
              <li key={q.prompt} className="break-inside-avoid">
                <span className="text-fg print:text-black">{q.prompt}</span>
                <span className="mt-1 block text-sm"><span className="font-semibold text-signal print:text-black">{t.answer}:</span> {q.answer}</span>
                <span className="mt-0.5 block text-sm text-fg-subtle print:text-black">{q.why}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-fg-muted print:text-black"><span className="font-semibold text-fg print:text-black">{t.expected}:</span> {p.expected}</p>
        </section>

        <section aria-labelledby="plan-diff" className={box}>
          <H2 id="plan-diff">{t.differentiation}</H2>
          <ul className={list}>{p.differentiation.map((d) => <li key={d}>{d}</li>)}</ul>
        </section>

        <section aria-labelledby="plan-links" className="mt-10">
          <H2 id="plan-links">{t.links}</H2>
          <ul className="mt-3 space-y-2 text-sm">
            {p.links.map((l) => (
              <li key={l.href}>
                <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent hover:text-accent-hover print:text-black">
                  {l.label}{l.official && <span className="ml-1 rounded-full border border-line px-2 py-0.5 text-xs text-fg-subtle print:text-black">{t.official}</span>}
                  <ExternalLink className="h-3.5 w-3.5 print:hidden" aria-hidden />
                </a>
                <span className="hidden print:block print:text-black">{l.href}</span>
              </li>
            ))}
          </ul>
          {p.codeNote && <p className="mt-4 text-sm text-fg-subtle print:text-black">{p.codeNote}</p>}
        </section>
      </article>
    </Container>
  );
}
