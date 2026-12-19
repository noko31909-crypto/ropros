import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/impact/page-header";
import { TeamList } from "@/components/teams/team-list";
import { getLocale } from "@/lib/i18n/server";
import { officialTeamsMessages } from "@/lib/i18n/messages/official-teams";
import { KAZAKHSTAN } from "@/lib/ftc/official";

export async function generateMetadata(): Promise<Metadata> {
  const t = officialTeamsMessages[await getLocale()].page;
  return { title: t.title, description: t.lead, alternates: { canonical: "/teams" } };
}

/** /teams: Kazakhstan's official FTC teams, copied from the FTC Events API by moderators (0012). */
export default async function TeamsPage() {
  const t = officialTeamsMessages[await getLocale()].page;
  return (
    <>
      <PageHeader title={t.title} lead={t.lead} note={t.independent} />
      <Container className="py-10 sm:py-14">
        <TeamList />
        <div className="mt-12 grid gap-3 text-sm sm:grid-cols-2">
          <p className="rounded-[28px] border border-line bg-ink-850 p-5 text-fg-muted">
            {t.yourTeam}{" "}<Link href="/team-hub" className="font-semibold text-accent hover:text-accent-hover">{t.teamHub}</Link>
          </p>
          <ul className="space-y-2 rounded-[28px] border border-line bg-ink-850 p-5">
            <li><Link href="/first/kazakhstan" className="text-accent hover:text-accent-hover">{t.kzGuide}</Link></li>
            <li>
              <a href={KAZAKHSTAN.events} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-accent hover:text-accent-hover">
                {t.official}<ExternalLink className="h-3 w-3 shrink-0" aria-hidden />
              </a>
            </li>
          </ul>
        </div>
      </Container>
    </>
  );
}
