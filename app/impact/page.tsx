import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/impact/page-header";
import { ImpactDashboard } from "@/components/impact/impact-dashboard";
import { getLocale } from "@/lib/i18n/server";
import { impactMessages } from "@/lib/i18n/messages/impact";

export async function generateMetadata(): Promise<Metadata> {
  const t = impactMessages[await getLocale()].impact;
  return { title: t.title, description: t.lead };
}

export default async function ImpactPage() {
  const m = impactMessages[await getLocale()];
  const t = m.impact;
  const links: [string, string][] = [["/evidence", t.links.evidence], ["/schools", t.links.schools], ["/connect", t.links.connect]];
  return (
    <>
      <PageHeader title={t.title} lead={t.lead} note={m.independent} />
      <Container className="py-10 sm:py-14">
        <ImpactDashboard />
        <section aria-labelledby="impact-next" className="mt-12">
          <h2 id="impact-next" className="text-lg font-semibold text-fg">{t.next}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {links.map(([href, label]) => (
              <Link key={href} href={href} className="inline-flex min-h-11 items-center rounded-full border border-line px-4 text-sm font-semibold text-fg hover:border-accent/50">{label} →</Link>
            ))}
          </div>
        </section>
      </Container>
    </>
  );
}
