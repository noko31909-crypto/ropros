import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Award, Calculator, Clock, FlaskConical, Gamepad2, Info, ListChecks, NotebookPen, PlayCircle, Printer } from "lucide-react";
import { Container } from "@/components/ui/container";
import { AcademyProgress, LessonTick } from "@/components/ftc/lesson-ticks";
import { SaveOffline } from "@/components/offline/save-offline";
import { offlineMessages } from "@/lib/i18n/messages/offline";
import { BeforeAfter } from "@/components/ftc/before-after";
import { getLocale } from "@/lib/i18n/server";
import { ftcMessages } from "@/lib/i18n/messages/ftc";
import { ftcExtraMessages } from "@/lib/i18n/messages/ftc-extra";
import { teachMessages } from "@/lib/i18n/messages/teach";
import { FTC_LESSONS, FTC_LEVELS } from "@/content/ftc";
import { simMessages } from "@/lib/i18n/messages/sim";

export async function generateMetadata(): Promise<Metadata> {
  const t = ftcMessages[await getLocale()];
  return { title: t.title, description: t.lead };
}

export default async function FtcAcademyPage() {
  const locale = await getLocale();
  const t = ftcMessages[locale];
  const sim = simMessages[locale];
  const x = ftcExtraMessages[locale];
  const o = offlineMessages[locale];
  const tt = teachMessages[locale];
  return (
    <>
      <header className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <Container className="relative py-10 sm:py-16">
          <p className="font-mono text-sm text-accent">{t.eyebrow}</p>
          <h1 className="mt-3 text-[2.4rem] font-semibold leading-tight tracking-tight text-fg sm:text-6xl">
            <span className="font-headline font-normal text-brand-gradient">{t.title}</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base text-fg-muted sm:text-lg">{t.lead}</p>
          <div className="mt-6 flex flex-wrap items-center gap-4"><AcademyProgress lessons={FTC_LESSONS.map((l) => l.id)} />
            <Link href="/ftc/certificate" className="inline-flex items-center gap-2 text-sm text-accent underline-offset-4 hover:underline"><Award className="h-4 w-4" aria-hidden />{x.check.certificate}</Link>
          </div>
          <p className="mt-6 flex max-w-2xl items-start gap-2 text-sm text-fg-subtle"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{t.independent}</p>
        </Container>
      </header>

      <Container className="py-10 sm:py-14">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link href="/lab" className="group flex gap-4 rounded-[28px] border border-line bg-ink-850 p-5 hover:border-accent/40">
            <FlaskConical className="h-6 w-6 shrink-0 text-accent" aria-hidden />
            <span><span className="block font-semibold text-fg group-hover:text-accent">{t.labTitle}</span><span className="mt-1 block text-sm text-fg-muted">{t.labBody}</span></span>
          </Link>
          <Link href="/ftc/tools" className="group flex gap-4 rounded-[28px] border border-line bg-ink-850 p-5 hover:border-accent/40">
            <Calculator className="h-6 w-6 shrink-0 text-accent" aria-hidden />
            <span><span className="block font-semibold text-fg group-hover:text-accent">{t.toolsTitle}</span><span className="mt-1 block text-sm text-fg-muted">{t.toolsBody}</span></span>
          </Link>
          <Link href="/ftc/teach" className="group flex gap-4 rounded-[28px] border border-line bg-ink-850 p-5 hover:border-accent/40">
            <NotebookPen className="h-6 w-6 shrink-0 text-accent" aria-hidden />
            <span><span className="block font-semibold text-fg group-hover:text-accent">{tt.cardTitle}</span><span className="mt-1 block text-sm text-fg-muted">{tt.cardBody}</span></span>
          </Link>
          <Link href="/ftc/simulator" className="group flex gap-4 rounded-[28px] border border-line bg-ink-850 p-5 hover:border-accent/40">
            <Gamepad2 className="h-6 w-6 shrink-0 text-accent" aria-hidden />
            <span><span className="block font-semibold text-fg group-hover:text-accent">{sim.title}</span><span className="mt-1 block text-sm text-fg-muted">{sim.cardBody}</span></span>
          </Link>
        </div>

        {FTC_LEVELS.map((level) => (
          <section key={level.n} id={`level-${level.n}`} aria-labelledby={`level-${level.n}-title`} className="mt-14 scroll-mt-24">
            <p className="font-mono text-sm text-accent">{t.level(level.n)} · {t.lessons(level.lessons.length)}</p>
            <h2 id={`level-${level.n}-title`} className="mt-1 text-2xl font-semibold text-fg sm:text-3xl">{level.title[locale]}</h2>
            <p className="mt-2 max-w-2xl text-fg-muted">{level.summary[locale]}</p>
            <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {level.lessons.map((l, i) => (
                <li key={l.id}>
                  <Link href={`/ftc/${l.id}`} className="group flex h-full flex-col rounded-[28px] border border-line bg-ink-850 p-5 transition-colors hover:border-accent/40">
                    <span className="flex items-center justify-between gap-2 font-mono text-xs text-fg-subtle">
                      <span>{level.n}.{i + 1}</span><LessonTick lesson={l.id} />
                    </span>
                    <span className="mt-3 text-lg font-semibold leading-snug text-fg group-hover:text-accent">{l.title[locale]}</span>
                    <span className="mt-2 line-clamp-3 text-sm text-fg-muted">{l.summary[locale]}</span>
                    <span className="mt-auto flex items-center justify-between pt-4 text-xs text-fg-muted">
                      <span className="inline-flex items-center gap-3"><span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden />{t.minutes(l.minutes)}</span><span className="inline-flex items-center gap-1"><PlayCircle className="h-3.5 w-3.5 text-accent" aria-hidden />{t.videoChip}</span></span>
                      <ArrowRight className="h-4 w-4 text-accent transition-transform group-hover:translate-x-1 motion-reduce:group-hover:translate-x-0" aria-hidden />
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link href={`/ftc/check/${level.n}`} className="btn btn-secondary">
                <ListChecks className="h-4 w-4 text-accent" aria-hidden />{x.check.cta}
              </Link>
              <BeforeAfter level={level.n} />
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
              <Link href={`/ftc/print/${level.n}`} className="btn btn-ghost btn-sm"><Printer className="text-accent" aria-hidden />{o.printLevel}</Link>
              <SaveOffline level items={level.lessons.map((l) => ({ path: `/ftc/${l.id}`, title: l.title[locale], posters: [`/ftc/videos/${l.id}.jpg`], videos: [`/ftc/videos/${l.id}.${locale}.mp4`] }))} />
            </div>
          </section>
        ))}
      </Container>
    </>
  );
}
