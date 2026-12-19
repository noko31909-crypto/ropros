import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/impact/page-header";
import { CaseStudies, PartnerSchools, SchoolApplication } from "@/components/impact/schools";
import { assessMessages } from "@/lib/i18n/messages/assess";
import { getLocale } from "@/lib/i18n/server";
import { impactMessages } from "@/lib/i18n/messages/impact";

export async function generateMetadata(): Promise<Metadata> {
  const t = impactMessages[await getLocale()].schools;
  return { title: t.title, description: t.lead };
}

export default async function SchoolsPage() {
  const m = impactMessages[await getLocale()];
  const t = m.schools;
  const c = assessMessages[await getLocale()].cases;
  return (
    <>
      <PageHeader title={t.title} lead={t.lead} note={m.independent} />
      <Container className="py-10 sm:py-14">
        <section aria-labelledby="offer-title">
          <h2 id="offer-title" className="text-2xl font-semibold text-fg sm:text-3xl">{t.offerTitle}</h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {t.offers.map((o) => (
              <li key={o.href}>
                <Link href={o.href} className="group flex h-full flex-col rounded-[28px] border border-line bg-ink-850 p-5 hover:border-accent/40">
                  <span className="text-lg font-semibold text-fg group-hover:text-accent">{o.title}</span>
                  <span className="mt-1 text-sm text-fg-muted">{o.body}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 max-w-3xl text-sm text-fg-subtle">{t.noFunding}</p>
        </section>
        <section id="apply" aria-labelledby="apply-title" className="mt-16 scroll-mt-24">
          <h2 id="apply-title" className="text-2xl font-semibold text-fg sm:text-3xl">{t.formTitle}</h2>
          <div className="mt-6"><SchoolApplication /></div>
        </section>
        <section aria-labelledby="partners-title" className="mt-16">
          <h2 id="partners-title" className="text-2xl font-semibold text-fg sm:text-3xl">{t.partnersTitle}</h2>
          <div className="mt-6"><PartnerSchools /></div>
        </section>
        <section aria-labelledby="cases-title" className="mt-16">
          <h2 id="cases-title" className="text-2xl font-semibold text-fg sm:text-3xl">{c.title}</h2>
          <p className="mt-2 max-w-2xl text-fg-muted">{c.body}</p>
          <div className="mt-6"><CaseStudies /></div>
        </section>
      </Container>
    </>
  );
}
