import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ExternalLink, Info, ListOrdered } from "lucide-react";
import { Container } from "@/components/ui/container";
import { getLocale } from "@/lib/i18n/server";
import { kzMessages } from "@/lib/i18n/messages/kz";
import { officialTeamsMessages } from "@/lib/i18n/messages/official-teams";
import { KAZAKHSTAN, OFFICIAL } from "@/lib/ftc/official";

const SOURCES: Record<string, string> = {
  ypp: OFFICIAL.ypp,
  partner: KAZAKHSTAN.partner,
  getStarted: OFFICIAL.getStarted,
  manual: OFFICIAL.manual,
  events: KAZAKHSTAN.events,
  cost: OFFICIAL.cost,
};

export async function generateMetadata(): Promise<Metadata> {
  const t = kzMessages[await getLocale()];
  return { title: t.title, description: t.lead, alternates: { canonical: "/first/kazakhstan" } };
}

export default async function KazakhstanPage() {
  const locale = await getLocale();
  const t = kzMessages[locale];
  const teams = officialTeamsMessages[locale].page;
  return (
    <Container className="py-8 sm:py-12">
      <Link href="/first" className="-my-2 inline-flex min-h-10 items-center gap-1 text-sm text-fg-subtle hover:text-fg">
        <ChevronLeft className="h-4 w-4" aria-hidden />{t.back}
      </Link>
      <article className="mt-4 max-w-3xl">
        <h1 className="font-headline text-[2rem] leading-tight tracking-tight text-fg sm:text-5xl">{t.title}</h1>
        <p className="mt-3 text-lg text-fg-muted">{t.lead}</p>
        <p role="note" className="mt-6 flex gap-3 rounded-2xl border border-accent/40 bg-accent-soft p-4 text-sm text-fg">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden />{t.banner}
        </p>
        <Link href="/teams" className="mt-4 flex items-start gap-3 rounded-2xl border border-line bg-ink-850 p-4 hover:border-accent/40">
          <ListOrdered className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
          <span><span className="font-semibold text-fg">{teams.title}</span><span className="block text-sm text-fg-muted">{teams.attribution}</span></span>
        </Link>
        <ol className="mt-10 space-y-6">
          {t.steps.map((s, i) => {
            const href = SOURCES[s.source];
            return (
              <li key={s.title} className="rounded-[28px] border border-line bg-ink-850 p-6">
                <h2 className="flex items-baseline gap-3 text-xl font-semibold text-fg">
                  <span className="font-mono text-sm text-accent" aria-hidden>{String(i + 1).padStart(2, "0")}</span>{s.title}
                </h2>
                <p className="mt-2 text-fg-muted">{s.body}</p>
                {href && (
                  <p className="mt-3 text-sm text-fg-subtle">
                    {t.sourceLabel}:{" "}
                    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-accent hover:text-accent-hover">
                      {href.replace(/^https:\/\//, "")}<ExternalLink className="h-3 w-3 shrink-0" aria-hidden />
                    </a>
                  </p>
                )}
              </li>
            );
          })}
        </ol>
        <section aria-labelledby="kz-unknown" className="mt-10">
          <h2 id="kz-unknown" className="text-xl font-semibold text-fg">{t.unknownTitle}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-fg-muted marker:text-accent">{t.unknown.map((u) => <li key={u}>{u}</li>)}</ul>
        </section>
        <section aria-labelledby="kz-links" className="mt-10">
          <h2 id="kz-links" className="text-xl font-semibold text-fg">{t.links}</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {[KAZAKHSTAN.partner, KAZAKHSTAN.events, KAZAKHSTAN.championship, OFFICIAL.manual, OFFICIAL.getStarted].map((u) => (
              <li key={u}><a href={u} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-accent hover:text-accent-hover">{u}<ExternalLink className="h-3 w-3 shrink-0" aria-hidden /></a></li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-fg-subtle">{t.checked(KAZAKHSTAN.checkedOn)}</p>
        </section>
      </article>
    </Container>
  );
}
