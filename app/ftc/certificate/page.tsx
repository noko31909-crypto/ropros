import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Container } from "@/components/ui/container";
import { CompletionRecord } from "@/components/ftc/certificate";
import { getLocale } from "@/lib/i18n/server";
import { ftcExtraMessages } from "@/lib/i18n/messages/ftc-extra";
import { FTC_LEVELS } from "@/content/ftc";

export async function generateMetadata(): Promise<Metadata> {
  const t = ftcExtraMessages[await getLocale()].cert;
  return { title: t.title, description: t.lead, robots: { index: false } };
}

export default async function CertificatePage() {
  const locale = await getLocale();
  const x = ftcExtraMessages[locale];
  return (
    <Container className="max-w-3xl py-10 sm:py-14">
      <Link href="/ftc" className="inline-flex items-center gap-2 text-sm text-fg-muted hover:text-accent print:hidden"><ArrowLeft className="h-4 w-4" aria-hidden />{x.tools.openAcademy}</Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-fg sm:text-4xl print:hidden">{x.cert.title}</h1>
      <p className="mt-3 text-fg-muted print:hidden">{x.cert.lead}</p>
      <div className="mt-8"><CompletionRecord levels={FTC_LEVELS.map((l) => ({ n: l.n, title: l.title[locale] }))} /></div>
    </Container>
  );
}
