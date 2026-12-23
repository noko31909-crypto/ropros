import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Container } from "@/components/ui/container";
import { BuildPicker } from "@/components/workshop/bench/build-picker";
import { getLocale } from "@/lib/i18n/server";
import { benchMessages } from "@/lib/i18n/messages/bench";
import { buildCards } from "@/lib/workshop/bench/builds";

export async function generateMetadata(): Promise<Metadata> {
  const t = benchMessages[await getLocale()].list, images = [{ url: "/workshop/builds.jpg", width: 1600, height: 900 }];
  return { title: t.title, description: t.lead, alternates: { canonical: "/workshop/build" }, openGraph: { type: "website", siteName: "ropros", url: "/workshop/build", title: t.title, description: t.lead, images }, twitter: { card: "summary_large_image", title: t.title, description: t.lead, images } };
}

export default async function BuildsPage() {
  const locale = await getLocale(), t = benchMessages[locale];
  return (
    <Container className="pb-12 pt-6 sm:pt-8">
      <Link href="/workshop" className="-mt-2 mb-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover"><ArrowLeft className="h-4 w-4" aria-hidden />{t.back}</Link>
      <h1 className="text-3xl font-semibold tracking-tight text-fg sm:text-4xl"><span className="font-headline font-normal text-brand-gradient">{t.list.title}</span></h1>
      <p className="mt-2 max-w-3xl text-fg-muted">{t.list.lead}</p>
      <BuildPicker builds={buildCards(locale)} />
    </Container>
  );
}
