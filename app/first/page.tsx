import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Info } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Questionnaire } from "@/components/first/questionnaire";
import { Journey } from "@/components/first/journey";
import { HelpRequest } from "@/components/first/help-request";
import { getLocale } from "@/lib/i18n/server";
import { firstMessages } from "@/lib/i18n/messages/first";
import { fllMessages } from "@/lib/i18n/messages/fll";
import { OFFICIAL } from "@/lib/ftc/official";

export async function generateMetadata(): Promise<Metadata> {
  const t = firstMessages[await getLocale()];
  return { title: t.title, description: t.lead };
}

function Ext({ href, children }: { href: string; children: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
      {children}<ExternalLink className="h-3.5 w-3.5 text-accent" aria-hidden />
    </a>
  );
}

export default async function FirstJourneyPage() {
  const locale = await getLocale();
  const t = firstMessages[locale], fll = fllMessages[locale];
  return (
    <>
      <header className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <Container className="relative py-10 sm:py-16">
          <h1 className="max-w-3xl text-[2.2rem] font-semibold leading-tight tracking-tight text-fg sm:text-6xl">
            <span className="font-headline font-normal text-brand-gradient">{t.title}</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base text-fg-muted sm:text-lg">{t.lead}</p>
          <p className="mt-6 flex max-w-2xl items-start gap-2 text-sm text-fg-subtle"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{t.independent}</p>
        </Container>
      </header>

      <Container className="py-10 sm:py-14">
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {t.steps.map((s, i) => {
            const href = t.stepLinks[i] ?? "/ftc";
            return (
              <li key={s.title}>
                <Link href={href} className="group flex h-full flex-col rounded-[28px] border border-line bg-ink-850 p-5 hover:border-accent/40">
                  <span className="font-mono text-sm text-accent">{String(i + 1).padStart(2, "0")}</span>
                  <span className="mt-2 text-lg font-semibold text-fg group-hover:text-accent">{s.title}</span>
                  <span className="mt-1 text-sm text-fg-muted">{s.body}</span>
                </Link>
              </li>
            );
          })}
        </ol>
        <Link href="/fll/simulator" className="group mt-3 flex flex-col rounded-[28px] border border-line bg-ink-850 p-5 hover:border-accent/40 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <span>
            <span className="text-lg font-semibold text-fg group-hover:text-accent">{fll.firstCard}</span>
            <span className="mt-1 block text-sm text-fg-muted">{fll.firstCardBody}</span>
          </span>
          <span aria-hidden className="mt-3 font-semibold text-accent sm:mt-0">→</span>
        </Link>

        <section aria-labelledby="quiz" className="mt-16">
          <h2 id="quiz" className="text-2xl font-semibold text-fg sm:text-3xl">{t.quizTitle}</h2>
          <p className="mt-2 text-fg-muted">{t.quizLead}</p>
          <div className="mt-6"><Questionnaire /></div>
        </section>

        <section id="find-team" aria-labelledby="find-title" className="mt-16 scroll-mt-24 rounded-[28px] border border-line bg-ink-850 p-6 sm:p-8">
          <h2 id="find-title" className="text-2xl font-semibold text-fg">{t.findTitle}</h2>
          <p className="mt-2 max-w-2xl text-fg-muted">{t.findBody}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Ext href={OFFICIAL.teamSearch}>{t.findSearch}</Ext>
            <Ext href={OFFICIAL.events}>{t.findEvents}</Ext>
            <Ext href={OFFICIAL.getStarted}>{t.findStart}</Ext>
            <Ext href={OFFICIAL.volunteer}>{t.findVolunteer}</Ext>
          </div>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:gap-6">
            <Link href="/first/kazakhstan" className="inline-flex font-semibold text-accent hover:text-accent-hover">{t.findKz} →</Link>
            <Link href="/first/club-kit" className="inline-flex font-semibold text-accent hover:text-accent-hover">{t.rec.clubKit.title} →</Link>
          </div>
        </section>

        <section id="journey" aria-labelledby="journey-title" className="mt-16 scroll-mt-24">
          <h2 id="journey-title" className="text-2xl font-semibold text-fg sm:text-3xl">{t.journeyTitle}</h2>
          <p className="mt-2 max-w-3xl text-fg-muted">{t.journeyLead}</p>
          <div className="mt-6"><Journey /></div>
        </section>

        <section id="help" aria-labelledby="help-title" className="mt-16 scroll-mt-24">
          <h2 id="help-title" className="text-2xl font-semibold text-fg sm:text-3xl">{t.helpTitle}</h2>
          <p className="mt-2 max-w-3xl text-fg-muted">{t.helpLead}</p>
          <div className="mt-6"><HelpRequest /></div>
        </section>
      </Container>
    </>
  );
}
