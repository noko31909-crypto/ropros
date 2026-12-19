import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Clock, Download, Info } from "lucide-react";
import { Container, PageHeader } from "@/components/ui/container";
import { getLocale } from "@/lib/i18n/server";
import { teachMessages } from "@/lib/i18n/messages/teach";
import { FTC_LEVELS } from "@/content/ftc";
import { planFor } from "@/lib/ftc/plan-data";

export async function generateMetadata(): Promise<Metadata> {
  const t = teachMessages[await getLocale()];
  return { title: t.title, description: t.lead };
}

export default async function TeachPage() {
  const locale = await getLocale();
  const t = teachMessages[locale];
  return (
    <>
      <PageHeader title={t.title} description={t.lead}>
        <p className="flex max-w-2xl items-start gap-2 text-sm text-fg-subtle"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{t.note}</p>
      </PageHeader>
      <Container className="py-10 sm:py-14">
        {FTC_LEVELS.map((level) => (
          <section key={level.n} aria-labelledby={`teach-level-${level.n}`} className="mt-12 first:mt-0">
            <p className="font-mono text-sm text-accent">{t.level(level.n)} · {t.plans(level.lessons.length)}</p>
            <h2 id={`teach-level-${level.n}`} className="mt-1 text-2xl font-semibold text-fg sm:text-3xl">{level.title[locale]}</h2>
            <a href={`/ftc/teach/download/level-${level.n}.md?lang=${locale}`} download className="btn btn-secondary btn-sm mt-4">
              <Download className="h-4 w-4 text-accent" aria-hidden />{t.downloadLevel}
            </a>
            <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {level.lessons.map((l, i) => {
                const plan = planFor(l, locale);
                return (
                  <li key={l.id}>
                    <Link href={`/ftc/teach/${l.id}`} className="group flex h-full flex-col rounded-[28px] border border-line bg-ink-850 p-5 transition-colors hover:border-accent/40">
                      <span className="font-mono text-xs text-fg-subtle">{level.n}.{i + 1}</span>
                      <span className="mt-2 text-lg font-semibold leading-snug text-fg group-hover:text-accent">{plan.title}</span>
                      <span className="mt-auto flex items-center justify-between pt-4 text-xs text-fg-muted">
                        <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" aria-hidden />{t.classTime(plan.totalMinutes)}</span>
                        <ArrowRight className="h-4 w-4 text-accent" aria-hidden />
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </Container>
    </>
  );
}
