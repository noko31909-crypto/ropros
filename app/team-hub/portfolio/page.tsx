import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { PortfolioDraft } from "@/components/team/portfolio";
import { getLocale } from "@/lib/i18n/server";
import { portfolioMessages } from "@/lib/i18n/messages/portfolio";

export async function generateMetadata(): Promise<Metadata> {
  const t = portfolioMessages[await getLocale()];
  return { title: t.title, description: t.lead, robots: { index: false } };
}

export default async function PortfolioPage() {
  const t = portfolioMessages[await getLocale()];
  return (
    <Container className="py-10 sm:py-14 print:py-0">
      <header className="mb-8 print:hidden">
        <h1 className="text-[2.2rem] font-semibold leading-tight tracking-tight text-fg sm:text-5xl">{t.title}</h1>
        <p className="mt-3 max-w-2xl text-fg-muted sm:text-lg">{t.lead}</p>
      </header>
      <PortfolioDraft />
    </Container>
  );
}
