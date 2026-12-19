import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarClock, ChevronLeft, ChevronRight, Clock, ExternalLink, Gamepad2, ShieldCheck, TriangleAlert } from "lucide-react";
import { Container } from "@/components/ui/container";
import { FtcQuiz } from "@/components/ftc/quiz";
import { FtcCalculator } from "@/components/ftc/calculators";
import { FtcCodeBlock } from "@/components/ftc/code";
import { SaveOffline } from "@/components/offline/save-offline";
import { getLocale } from "@/lib/i18n/server";
import { ftcMessages } from "@/lib/i18n/messages/ftc";
import { labMessages } from "@/lib/i18n/messages/lab";
import { FTC_LESSONS, FTC_LEVELS, ftcLesson } from "@/content/ftc";
import { labSkill } from "@/content/lab/skills";
import { getProject } from "@/lib/projects";
import { simExampleFor } from "@/lib/ftc/sim/examples";
import { simMessages } from "@/lib/i18n/messages/sim";
import { buttonClass } from "@/components/ui/button";

type Props = { params: Promise<{ lesson: string }> };

export function generateStaticParams() {
  return FTC_LESSONS.map((l) => ({ lesson: l.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const l = ftcLesson((await params).lesson);
  const locale = await getLocale();
  return l ? { title: `${l.title[locale]} · ${ftcMessages[locale].title}`, description: l.summary[locale] } : {};
}

function H2({ id, children }: { id: string; children: string }) {
  return <h2 id={id} className="text-xl font-semibold text-fg sm:text-2xl">{children}</h2>;
}

export default async function FtcLessonPage({ params }: Props) {
  const lesson = ftcLesson((await params).lesson);
  if (!lesson) notFound();
  const locale = await getLocale();
  const t = ftcMessages[locale];
  const level = FTC_LEVELS.find((l) => l.n === lesson.level)!;
  const idx = FTC_LESSONS.indexOf(lesson);
  const prev = FTC_LESSONS[idx - 1];
  const next = FTC_LESSONS[idx + 1];
  const questions = lesson.questions.map((q) => ({
    id: q.id, prompt: q.prompt[locale], options: q.options.map((o) => ({ text: o.text[locale], ok: Boolean(o.ok), why: o.why[locale] })),
  }));
  const lab = (lesson.related?.lab ?? []).flatMap((id) => { const s = labSkill(id); return s ? [{ href: `/lab/${s.id}`, title: s.title[locale] }] : []; });
  const guides = (lesson.related?.guides ?? []).flatMap((slug) => { const p = getProject(slug); return p ? [{ href: `/projects/${slug}`, title: p.title[locale] }] : []; });

  return (
    <Container className="py-8 sm:py-12">
      <Link href={`/ftc#level-${lesson.level}`} className="-my-2 inline-flex min-h-10 items-center gap-1 text-sm text-fg-subtle hover:text-fg">
        <ChevronLeft className="h-4 w-4" aria-hidden />{t.back} · {t.level(lesson.level)}: {level.title[locale]}
      </Link>
      <article className="mt-4 max-w-3xl">
        <h1 className="text-[2rem] font-semibold leading-tight tracking-tight text-fg sm:text-5xl">{lesson.title[locale]}</h1>
        <p className="mt-3 text-lg text-fg-muted">{lesson.summary[locale]}</p>
        <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-fg-muted">
          <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4" aria-hidden />{t.minutes(lesson.minutes)}</span>
          {lesson.season && <span className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-0.5"><CalendarClock className="h-4 w-4 text-accent" aria-hidden />{t.season(lesson.season)}</span>}
        </p>

        <section aria-labelledby="objectives" className="mt-8 rounded-[28px] border border-line bg-ink-850 p-5 sm:p-6">
          <H2 id="objectives">{t.objectives}</H2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-fg-muted marker:text-accent">{lesson.objectives.map((o, i) => <li key={i}>{o[locale]}</li>)}</ul>
        </section>

        <section id="video" aria-labelledby="video-title" className="mt-10 scroll-mt-24">
          <H2 id="video-title">{t.video}</H2>
          <p className="mt-1 text-sm text-fg-muted">{t.videoNote}</p>
          <video controls playsInline preload="none" poster={`/ftc/videos/${lesson.id}.jpg`} src={`/ftc/videos/${lesson.id}.${locale}.mp4`}
            className="mt-4 aspect-video w-full max-w-4xl rounded-[28px] border border-line bg-ink-900" aria-label={`${t.video}: ${lesson.title[locale]}`} />
          <div className="mt-4"><SaveOffline items={[{ path: `/ftc/${lesson.id}`, title: lesson.title[locale], posters: [`/ftc/videos/${lesson.id}.jpg`], videos: [`/ftc/videos/${lesson.id}.${locale}.mp4`] }]} /></div>
        </section>

        <section aria-labelledby="explanation" className="mt-10">
          <H2 id="explanation">{t.explanation}</H2>
          <div className="mt-3 space-y-4 leading-relaxed text-fg-muted">{lesson.body.map((p, i) => <p key={i}>{p[locale]}</p>)}</div>
        </section>

        {lesson.diagram && (
          <section aria-labelledby="diagram" className="mt-10">
            <H2 id="diagram">{t.diagram}</H2>
            <pre className="mt-3 overflow-x-auto rounded-2xl border border-line bg-ink-900 p-4 font-mono text-xs leading-relaxed text-fg sm:text-sm">{lesson.diagram}</pre>
          </section>
        )}

        {lesson.code && (
          <section aria-labelledby="code" className="mt-10">
            <H2 id="code">{t.code}</H2>
            <p className="mt-2 flex items-start gap-2 text-sm text-fg-muted"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-signal" aria-hidden />{t.codeStatus(lesson.code.sdk)}</p>
            <div className="mt-3"><FtcCodeBlock source={lesson.code.source} lang={lesson.code.lang} /></div>
          </section>
        )}

        {simExampleFor(lesson.id) && (
          <p className="mt-6"><Link href={`/ftc/simulator?example=${simExampleFor(lesson.id)}`} className={buttonClass("secondary")}><Gamepad2 aria-hidden />{simMessages[locale].tryIt}</Link></p>
        )}

        {lesson.tool && (
          <section id="tool" aria-label={t.toolsTitle} className="mt-10 scroll-mt-24"><FtcCalculator tool={lesson.tool} /></section>
        )}

        <section aria-labelledby="mistakes" className="mt-10">
          <H2 id="mistakes">{t.mistakes}</H2>
          <ul className="mt-3 space-y-2">{lesson.mistakes.map((m, i) => (
            <li key={i} className="flex items-start gap-2 text-fg-muted"><TriangleAlert className="mt-1 h-4 w-4 shrink-0 text-accent" aria-hidden />{m[locale]}</li>
          ))}</ul>
        </section>

        <section aria-labelledby="exercise" className="mt-10 grid gap-4 sm:grid-cols-2">
          <div className="rounded-[28px] border border-line bg-ink-850 p-5"><H2 id="exercise">{t.exercise}</H2><p className="mt-2 text-fg-muted">{lesson.exercise[locale]}</p></div>
          <div className="rounded-[28px] border border-line bg-ink-850 p-5"><h2 className="text-xl font-semibold text-fg sm:text-2xl">{t.expected}</h2><p className="mt-2 text-fg-muted">{lesson.expected[locale]}</p></div>
        </section>

        <section aria-labelledby="quiz" className="mt-10">
          <H2 id="quiz">{t.quiz}</H2>
          <div className="mt-4"><FtcQuiz lesson={lesson.id} questions={questions} /></div>
        </section>

        <section aria-labelledby="docs" className="mt-10">
          <H2 id="docs">{t.docs}</H2>
          <ul className="mt-3 space-y-2">{lesson.docs.map((d) => (
            <li key={d.href}>
              <a href={d.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-accent hover:text-accent-hover">
                {d.label}<ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </a>
              {d.official && <span className="ml-2 rounded-full border border-signal/40 px-2 py-0.5 text-xs text-signal">{t.official}</span>}
            </li>
          ))}</ul>
        </section>

        {(lab.length > 0 || guides.length > 0) && (
          <section aria-labelledby="related" className="mt-10">
            <H2 id="related">{t.related}</H2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {lab.map((r) => <li key={r.href}><Link href={r.href} className="btn btn-secondary">{labMessages[locale].title}: {r.title}</Link></li>)}
              {guides.map((r) => <li key={r.href}><Link href={r.href} className="btn btn-secondary">{r.title}</Link></li>)}
            </ul>
            {guides.length > 0 && <p className="mt-3 text-sm text-fg-subtle">{t.relatedNote}</p>}
          </section>
        )}

        <nav aria-label={t.title} className="mt-14 flex flex-wrap justify-between gap-3 border-t border-line pt-6">
          {prev ? <Link href={`/ftc/${prev.id}`} className="inline-flex min-h-11 items-center gap-1 text-fg-muted hover:text-fg"><ChevronLeft className="h-4 w-4" aria-hidden />{t.prev}: {prev.title[locale]}</Link> : <span />}
          {next && <Link href={`/ftc/${next.id}`} className="inline-flex min-h-11 items-center gap-1 font-semibold text-accent hover:text-accent-hover">{t.next}: {next.title[locale]}<ChevronRight className="h-4 w-4" aria-hidden /></Link>}
        </nav>
      </article>
    </Container>
  );
}
