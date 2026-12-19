import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Gamepad2, Info } from "lucide-react";
import { Container } from "@/components/ui/container";
import { FtcCalculator } from "@/components/ftc/calculators";
import { FTC_TOOLS } from "@/lib/ftc/tools";
import { getLocale } from "@/lib/i18n/server";
import { ftcExtraMessages } from "@/lib/i18n/messages/ftc-extra";
import { simMessages } from "@/lib/i18n/messages/sim";

export async function generateMetadata(): Promise<Metadata> {
  const t = ftcExtraMessages[await getLocale()].tools;
  return { title: t.title, description: t.lead };
}

export default async function FtcToolsPage() {
  const locale = await getLocale();
  const t = ftcExtraMessages[locale].tools;
  const sim = simMessages[locale];
  return (
    <Container className="py-10 sm:py-14">
      <Link href="/ftc" className="inline-flex items-center gap-2 text-sm text-fg-muted hover:text-accent"><ArrowLeft className="h-4 w-4" aria-hidden />{t.openAcademy}</Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-fg sm:text-5xl">
        <span className="font-headline font-normal text-brand-gradient">{t.title}</span>
      </h1>
      <p className="mt-4 max-w-2xl text-fg-muted">{t.lead}</p>
      <p className="mt-4 flex max-w-2xl items-start gap-2 text-sm text-fg-subtle"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{t.rules}</p>
      <p className="mt-4 text-sm"><Link href="/ftc/simulator" className="inline-flex items-center gap-2 text-accent hover:underline"><Gamepad2 className="h-4 w-4" aria-hidden />{sim.title}: {sim.cardBody}</Link></p>
      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {FTC_TOOLS.map((tool) => <div key={tool} id={tool} className="scroll-mt-24"><FtcCalculator tool={tool} /></div>)}
      </div>
    </Container>
  );
}
