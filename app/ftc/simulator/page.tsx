import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Info } from "lucide-react";
import { SignInGate } from "@/components/auth/sign-in-gate";
import { Container } from "@/components/ui/container";
import { FtcSimulator } from "@/components/ftc/simulator/simulator";
import { getLocale } from "@/lib/i18n/server";
import { simMessages } from "@/lib/i18n/messages/sim";

export async function generateMetadata(): Promise<Metadata> {
  const t = simMessages[await getLocale()];
  return { title: t.title, description: t.lead };
}

export default async function FtcSimulatorPage() {
  const t = simMessages[await getLocale()];
  return (
    <Container className="py-10 sm:py-14">
      <Link href="/ftc" className="inline-flex items-center gap-2 text-sm text-fg-muted hover:text-accent"><ArrowLeft className="h-4 w-4" aria-hidden />{t.back}</Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-fg sm:text-5xl">
        <span className="font-headline font-normal text-brand-gradient">{t.title}</span>
      </h1>
      <p className="mt-4 max-w-3xl text-fg-muted">{t.lead}</p>
      <p className="mt-4 flex max-w-3xl items-start gap-2 text-sm text-fg-subtle"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{t.honest}</p>
      <p className="mt-2 max-w-3xl pl-6 text-sm text-fg-subtle">{t.trademark}</p>
      <p className="mt-3 text-sm"><Link href="/ftc#level-3" className="text-accent hover:underline">{t.lessons}</Link></p>

      <SignInGate kind="simulator"><FtcSimulator /></SignInGate>

      <section aria-labelledby="sim-docs" className="mt-12 max-w-4xl">
        <h2 id="sim-docs" className="text-xl font-semibold text-fg">{t.docsTitle}</h2>
        <ul className="mt-4 space-y-2 text-sm text-fg-muted">
          {t.docs.map((d) => <li key={d} className="rounded-2xl border border-line bg-ink-850 px-4 py-3">{d}</li>)}
        </ul>
      </section>
    </Container>
  );
}
