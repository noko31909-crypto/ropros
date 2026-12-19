import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Container } from "@/components/ui/container";
import { PrintButton } from "@/components/first/print-button";
import { getLocale } from "@/lib/i18n/server";
import { offlineMessages } from "@/lib/i18n/messages/offline";
import { ftcMessages } from "@/lib/i18n/messages/ftc";
import { FTC_LEVELS } from "@/content/ftc";

type Props = { params: Promise<{ level: string }> };

export function generateStaticParams() {
  return FTC_LEVELS.map((l) => ({ level: String(l.n) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const n = Number((await params).level);
  return { title: offlineMessages[await getLocale()].printTitle(n), robots: { index: false } };
}

function H({ children }: { children: string }) {
  return <h3 className="mt-5 text-sm font-semibold uppercase tracking-wide text-fg-subtle print:text-[11pt]">{children}</h3>;
}

/** A whole level on clean pages for printing or "Save as PDF": text, diagrams and code, no videos. */
export default async function PrintLevelPage({ params }: Props) {
  const n = (await params).level;
  const level = FTC_LEVELS.find((l) => String(l.n) === n);
  if (!level) notFound();
  const locale = await getLocale();
  const t = offlineMessages[locale];
  const abc = "ABCDEFGH";
  return (
    <Container className="py-8 sm:py-12">
      <div data-print-doc data-print-pack className="max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link href={`/ftc#level-${level.n}`} className="-my-2 inline-flex min-h-10 items-center gap-1 text-sm text-fg-subtle hover:text-fg"><ChevronLeft className="h-4 w-4" aria-hidden />{t.back}</Link>
          <PrintButton label={t.printButton} />
        </div>
        <header className="mt-6">
          <p className="font-mono text-sm text-accent">{t.printTitle(level.n)}</p>
          <h1 className="mt-2 text-3xl font-semibold text-fg sm:text-4xl">{level.title[locale]}</h1>
          <p className="mt-3 text-fg-muted">{level.summary[locale]}</p>
          <p className="mt-3 text-xs text-fg-subtle">{t.printNote}</p>
        </header>
        {level.lessons.map((l, li) => (
          <article key={l.id} className="mt-12 break-before-page border-t border-line pt-8 print:mt-0 print:border-0 print:pt-0">
            <p className="font-mono text-xs text-fg-subtle">{level.n}.{li + 1} · {ftcMessages[locale].minutes(l.minutes)}</p>
            <h2 className="mt-1 text-2xl font-semibold text-fg">{l.title[locale]}</h2>
            <p className="mt-2 text-fg-muted">{l.summary[locale]}</p>
            <H>{t.printObjectives}</H>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-fg-muted">{l.objectives.map((o, i) => <li key={i}>{o[locale]}</li>)}</ul>
            <div className="mt-4 space-y-3 leading-relaxed text-fg-muted">{l.body.map((p, i) => <p key={i}>{p[locale]}</p>)}</div>
            {l.diagram && <pre className="mt-4 whitespace-pre-wrap break-words rounded-xl border border-line bg-ink-900 p-3 font-mono text-xs text-fg">{l.diagram}</pre>}
            {l.code && <pre className="mt-4 whitespace-pre-wrap break-words rounded-xl border border-line bg-ink-900 p-3 font-mono text-xs text-fg">{l.code.source}</pre>}
            <H>{t.printMistakes}</H>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-fg-muted">{l.mistakes.map((m, i) => <li key={i}>{m[locale]}</li>)}</ul>
            <H>{t.printExercise}</H>
            <p className="mt-2 text-fg-muted">{l.exercise[locale]}</p>
            <H>{t.printExpected}</H>
            <p className="mt-2 text-fg-muted">{l.expected[locale]}</p>
            <H>{t.printQuiz}</H>
            <ol className="mt-2 list-decimal space-y-3 pl-5 text-fg-muted">
              {l.questions.map((q) => (
                <li key={q.id}>{q.prompt[locale]}
                  <ul className="mt-1 space-y-0.5">{q.options.map((o, i) => <li key={i}>{abc[i]}. {o.text[locale]}</li>)}</ul>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-sm text-fg-subtle">{t.printAnswers}: {l.questions.map((q, i) => `${i + 1}${abc[q.options.findIndex((o) => o.ok)]}`).join(" · ")}</p>
            <H>{t.printDocs}</H>
            <ul className="mt-2 space-y-0.5 text-sm text-fg-muted">{l.docs.map((d) => <li key={d.href}>{d.label}: {d.href}</li>)}</ul>
          </article>
        ))}
      </div>
    </Container>
  );
}
