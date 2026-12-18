import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/impact/page-header";
import { TeamHub } from "@/components/team/team-hub";
import { getLocale } from "@/lib/i18n/server";
import { teamMessages } from "@/lib/i18n/messages/team";

export async function generateMetadata(): Promise<Metadata> {
  const t = teamMessages[await getLocale()];
  return { title: t.title, description: t.lead };
}

export default async function TeamHubPage() {
  const t = teamMessages[await getLocale()];
  return (
    <>
      <PageHeader title={t.title} lead={t.lead} note={t.independent} />
      <Container className="py-10 sm:py-14"><TeamHub /></Container>
    </>
  );
}
