import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/impact/page-header";
import { MentorList, MentorProfileForm, MentorshipRequestForm } from "@/components/impact/connect";
import { getLocale } from "@/lib/i18n/server";
import { impactMessages } from "@/lib/i18n/messages/impact";

export async function generateMetadata(): Promise<Metadata> {
  const t = impactMessages[await getLocale()].connect;
  return { title: t.title, description: t.lead };
}

export default async function ConnectPage() {
  const m = impactMessages[await getLocale()];
  const t = m.connect;
  return (
    <>
      <PageHeader title={t.title} lead={t.lead} note={m.independent} />
      <Container className="py-10 sm:py-14">
        <section aria-labelledby="safety-title" className="rounded-[28px] border border-line bg-ink-850 p-6 sm:p-8">
          <h2 id="safety-title" className="flex items-center gap-2 text-xl font-semibold text-fg"><ShieldCheck className="h-5 w-5 text-signal" aria-hidden />{t.safetyTitle}</h2>
          <ul className="mt-3 max-w-3xl list-disc space-y-1 pl-5 text-sm text-fg-muted">
            {t.safety.map((s) => <li key={s}>{s}</li>)}
          </ul>
        </section>
        <section aria-labelledby="mentors-title" className="mt-16">
          <h2 id="mentors-title" className="text-2xl font-semibold text-fg sm:text-3xl">{t.mentorsTitle}</h2>
          <div className="mt-6"><MentorList /></div>
        </section>
        <section id="request" aria-labelledby="request-title" className="mt-16 scroll-mt-24">
          <h2 id="request-title" className="text-2xl font-semibold text-fg sm:text-3xl">{t.requestTitle}</h2>
          <p className="mt-2 max-w-3xl text-fg-muted">{t.requestLead}</p>
          <div className="mt-6"><MentorshipRequestForm /></div>
        </section>
        <section id="mentor" aria-labelledby="become-title" className="mt-16 scroll-mt-24">
          <h2 id="become-title" className="text-2xl font-semibold text-fg sm:text-3xl">{t.becomeTitle}</h2>
          <p className="mt-2 max-w-3xl text-fg-muted">{t.becomeLead}</p>
          <div className="mt-6"><MentorProfileForm /></div>
        </section>
      </Container>
    </>
  );
}
