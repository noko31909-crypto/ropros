import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Info } from "lucide-react";
import { SignInGate } from "@/components/auth/sign-in-gate";
import { Container } from "@/components/ui/container";
import { Workshop } from "@/components/workshop/workshop";
import { getLocale } from "@/lib/i18n/server";
import { workshopMessages } from "@/lib/i18n/messages/workshop";
import { COMPONENTS } from "@/lib/hardware/components";
import { isComponentId } from "@/lib/hardware/ids";
import { GUIDE_SLUG, PARTS, PART_IDS } from "@/lib/workshop/car";

export async function generateMetadata(): Promise<Metadata> {
  const t = workshopMessages[await getLocale()];
  const images = [{ url: "/workshop/car.jpg", width: 1600, height: 900 }];
  return { title: t.title, description: t.lead, alternates: { canonical: "/workshop/repair" }, openGraph: { type: "website", siteName: "ropros", url: "/workshop/repair", title: t.title, description: t.lead, images }, twitter: { card: "summary_large_image", title: t.title, description: t.lead, images } };
}

/** Parts-catalog id of each component on the bench, for the "you own it" ticks. */
const catalog = Object.fromEntries(PART_IDS.flatMap((id) => {
  const c = PARTS[id].component, part = isComponentId(c) ? COMPONENTS[c].finderPartId : undefined;
  return part ? [[c, part]] : [];
}));

export default async function RepairPage() {
  const t = workshopMessages[await getLocale()];
  return (
    <Container className="pb-12 pt-6 sm:pt-8">
      <Link href="/workshop" className="-mt-2 mb-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover"><ArrowLeft className="h-4 w-4" aria-hidden />{t.back}</Link>
      <h1 className="text-3xl font-semibold tracking-tight text-fg sm:text-5xl"><span className="font-headline font-normal text-brand-gradient">{t.title}</span></h1>
      <p className="mt-3 max-w-3xl text-fg-muted">{t.lead}</p>
      <SignInGate kind="build" poster="/workshop/car.jpg"><Workshop catalog={catalog} /></SignInGate>
      <p className="mt-6 flex max-w-3xl items-start gap-2 text-sm text-fg-subtle"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{t.honest}</p>
      <Link href={`/projects/${GUIDE_SLUG}`} className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover">{t.guideLink}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
    </Container>
  );
}
