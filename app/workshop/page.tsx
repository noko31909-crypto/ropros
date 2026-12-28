import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Info, Wrench } from "lucide-react";
import { SignInGate } from "@/components/auth/sign-in-gate";
import { Container } from "@/components/ui/container";
import { RoverBuilder } from "@/components/workshop/rover/rover-builder";
import guide from "@/content/guides/four-wheel-drive-rover";
import { getLocale } from "@/lib/i18n/server";
import { benchMessages } from "@/lib/i18n/messages/bench";
import { roverMessages } from "@/lib/i18n/messages/rover";
import { COMPONENTS } from "@/lib/hardware/components";
import { isComponentId } from "@/lib/hardware/ids";
import { BUILD_COUNT } from "@/lib/workshop/bench/builds";
import { KIT, KIT_PART, ROVER_GUIDE, type KitId } from "@/lib/workshop/rover/data";

export async function generateMetadata(): Promise<Metadata> {
  const t = roverMessages[await getLocale()];
  const images = [{ url: "/workshop/rover.jpg", width: 1600, height: 900 }];
  return { title: t.title, description: t.lead, alternates: { canonical: "/workshop" }, openGraph: { type: "website", siteName: "ropros", url: "/workshop", title: t.title, description: t.lead, images }, twitter: { card: "summary_large_image", title: t.title, description: t.lead, images } };
}

/** Parts-catalog id of each row, for the "on your workbench" ticks. */
const catalog: Partial<Record<KitId, string>> = Object.fromEntries(KIT.flatMap((k) => {
  const c = KIT_PART[k], part = c && isComponentId(c) ? COMPONENTS[c].finderPartId : undefined;
  return part ? [[k, part]] : [];
}));

export default async function WorkshopPage() {
  const locale = await getLocale(), t = roverMessages[locale], builds = benchMessages[locale].promo;
  return (
    <Container className="pb-12 pt-6 sm:pt-8">
      <h1 className="text-3xl font-semibold tracking-tight text-fg sm:text-4xl"><span className="font-headline font-normal text-brand-gradient">{t.title}</span></h1>
      <p className="mt-2 max-w-3xl text-fg-muted">{t.lead}</p>
      <SignInGate kind="build" poster="/workshop/rover.jpg"><RoverBuilder catalog={catalog} source={guide.code[0]!.source} /></SignInGate>
      <Link href="/workshop/build" className="group mt-8 grid items-center overflow-hidden rounded-[28px] border border-line bg-ink-850 transition-colors hover:border-accent/50 lg:grid-cols-[1.35fr_1fr]">
        {/* eslint-disable-next-line @next/next/no-img-element -- static render of the 3D scenes */}
        <img src="/workshop/builds.jpg" alt="" width={1600} height={900} loading="lazy" className="aspect-video h-full w-full object-cover" />
        <span className="block p-6 sm:p-10">
          <span className="block text-2xl font-semibold leading-tight tracking-tight text-fg sm:text-3xl">{builds.title}</span>
          <span className="mt-3 block text-fg-muted">{builds.body(BUILD_COUNT)}</span>
          <span className="btn btn-primary mt-6">{builds.cta}<ArrowRight className="h-4 w-4" aria-hidden /></span>
        </span>
      </Link>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_25rem]">
        <Link href="/workshop/repair" className="group grid items-center overflow-hidden rounded-[28px] border border-line bg-ink-850 transition-colors hover:border-accent/50 sm:grid-cols-[17rem_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element -- static render of the 3D scene */}
          <img src="/workshop/car.jpg" alt="" width={1600} height={900} loading="lazy" className="aspect-video h-full w-full object-cover" />
          <span className="block p-5 sm:p-6">
            <span className="flex items-center gap-2 text-lg font-semibold text-fg"><Wrench className="h-4 w-4 text-accent" aria-hidden />{t.repair.title}</span>
            <span className="mt-1.5 block text-sm leading-relaxed text-fg-muted">{t.repair.body}</span>
            <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-accent">{t.repair.cta}<ArrowRight className="h-4 w-4" aria-hidden /></span>
          </span>
        </Link>
        <div className="self-center">
          <p className="flex items-start gap-2 text-sm leading-relaxed text-fg-subtle"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{t.honest}</p>
          <Link href={`/projects/${ROVER_GUIDE}`} className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover">{t.guide}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
        </div>
      </div>
    </Container>
  );
}
