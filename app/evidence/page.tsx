import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/impact/page-header";
import { EvidenceForm, EvidenceList } from "@/components/impact/evidence";
import { getLocale } from "@/lib/i18n/server";
import { impactMessages } from "@/lib/i18n/messages/impact";

export async function generateMetadata(): Promise<Metadata> {
  const t = impactMessages[await getLocale()].evidence;
  return { title: t.title, description: t.lead };
}

export default async function EvidencePage() {
  const t = impactMessages[await getLocale()].evidence;
  return (
    <>
      <PageHeader title={t.title} lead={t.lead} note={t.judgesNote} />
      <Container className="py-10 sm:py-14">
        <EvidenceList />
        <section id="log" aria-labelledby="log-title" className="mt-16 scroll-mt-24">
          <h2 id="log-title" className="text-2xl font-semibold text-fg sm:text-3xl">{t.formTitle}</h2>
          <p className="mt-2 max-w-3xl text-fg-muted">{t.formLead}</p>
          <div className="mt-6"><EvidenceForm /></div>
        </section>
      </Container>
    </>
  );
}
