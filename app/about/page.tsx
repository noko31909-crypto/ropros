import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { Container, PageHeader } from "@/components/ui/container";
import { getLocale } from "@/lib/i18n/server";
import { aboutMessages } from "@/lib/i18n/messages/about";
import { ISSUES_URL, REPO_URL, contactEmail } from "@/lib/legal";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { editionMessages } from "@/lib/i18n/messages/edition";
import { MAKER } from "@/lib/edition";
import { TIMELINE, type TimelineEntry } from "@/content/timeline";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = MAKER ? { ...aboutMessages[locale], ...editionMessages[locale].about } : aboutMessages[locale];
  return { title: t.title, description: t.lead };
}

function Block({ id, title, body, children }: { id: string; title: string; body: readonly string[]; children?: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-24 border-t border-line py-8 first:border-t-0 first:pt-0">
      <h2 id={`${id}-h`} className="text-xl font-semibold text-fg sm:text-2xl">{title}</h2>
      {body.map((p) => <p key={p} className="mt-3 max-w-3xl leading-relaxed text-fg-muted">{p}</p>)}
      {children}
    </section>
  );
}

const more = "mt-4 inline-flex min-h-10 items-center gap-1 text-sm font-semibold text-accent hover:text-accent-hover";

function byMonth(entries: readonly TimelineEntry[]): [string, TimelineEntry[]][] {
  const groups = new Map<string, TimelineEntry[]>();
  for (const e of entries) {
    const k = e.date.slice(0, 7);
    groups.set(k, [...(groups.get(k) ?? []), e]);
  }
  return [...groups.entries()];
}

export default async function AboutPage() {
  const locale = await getLocale();
  const t = MAKER ? { ...aboutMessages[locale], ...editionMessages[locale].about } : aboutMessages[locale];
  const month = new Intl.DateTimeFormat(LOCALE_TAG[locale], { month: "long", year: "numeric", timeZone: "UTC" });
  const email = contactEmail();
  return (
    <>
      <PageHeader title={t.title}>
        <p className="max-w-2xl font-headline text-2xl text-brand-gradient sm:text-3xl">{t.lead}</p>
      </PageHeader>
      <Container className="py-12 sm:py-16">
        <Block id="mission" {...t.mission} />
        <Block id="who" {...t.who} />
        {!MAKER && <Block id="independence" {...t.independence} />}
        <Block id="data" {...t.data}>
          <Link href="/privacy" className={more}>{t.privacyLink}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </Block>
        {!MAKER && <Block id="numbers" {...t.numbers}>
          <Link href="/impact" className={more}>{t.impactLink}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </Block>}
        <Block id="development" {...t.dev}>
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={more}>{t.repoLink}<ExternalLink className="h-4 w-4" aria-hidden /></a>
        </Block>
        <Block id="ai-assisted" {...t.ai} />
        {/* The timeline lists the shared repository's changes, most of them about FTC. */}
        {!MAKER && <section id="timeline" aria-labelledby="timeline-h" className="scroll-mt-24 border-t border-line py-8">
          <h2 id="timeline-h" className="text-xl font-semibold text-fg sm:text-2xl">{t.timelineTitle}</h2>
          <p className="mt-3 max-w-3xl leading-relaxed text-fg-muted">{t.timelineLead}</p>
          <p className="mt-2 font-mono text-xs text-fg-subtle">{t.timelineCount(TIMELINE.length)}</p>
          <ol className="mt-6 space-y-8">
            {byMonth(TIMELINE).map(([ym, items]) => (
              <li key={ym}>
                <h3 className="font-mono text-sm uppercase tracking-wide text-accent">{month.format(new Date(`${ym}-01T00:00:00Z`))}</h3>
                <ol className="mt-3 space-y-2 border-l border-line pl-4">
                  {items.map((e) => (
                    <li key={e.number} className="text-sm">
                      <time dateTime={e.date} className="mr-3 font-mono text-xs text-fg-subtle">{e.date}</time>
                      <a href={`${REPO_URL}/pull/${e.number}`} target="_blank" rel="noopener noreferrer" lang="en" className="text-fg-muted hover:text-accent">
                        {e.title} <span className="font-mono text-xs text-fg-subtle">#{e.number}</span>
                      </a>
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ol>
        </section>}
        <section id="contact" aria-labelledby="contact-h" className="scroll-mt-24 border-t border-line py-8">
          <h2 id="contact-h" className="text-xl font-semibold text-fg sm:text-2xl">{t.contactTitle}</h2>
          {email ? (
            <p className="mt-3 text-fg-muted">{t.contactEmail}{" "}<a href={`mailto:${email}`} className="font-semibold text-accent hover:text-accent-hover">{email}</a></p>
          ) : (
            <p className="mt-3 text-fg-muted">{t.contactIssues}{" "}<a href={ISSUES_URL} target="_blank" rel="noopener noreferrer" className="break-all font-mono text-sm text-accent hover:text-accent-hover">{ISSUES_URL.replace(/^https:\/\//, "")}</a></p>
          )}
        </section>
      </Container>
    </>
  );
}
