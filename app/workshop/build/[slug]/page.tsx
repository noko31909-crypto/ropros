import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Info } from "lucide-react";
import { SignInGate } from "@/components/auth/sign-in-gate";
import { Container } from "@/components/ui/container";
import { BenchBuilder } from "@/components/workshop/bench/bench-builder";
import { getGuide } from "@/lib/guides";
import { getLocale } from "@/lib/i18n/server";
import { benchMessages } from "@/lib/i18n/messages/bench";
import { specialBuild } from "@/lib/workshop/bench/builds";
import { planBuild } from "@/lib/workshop/bench/plan";
import { benchInput, describeBuild } from "@/lib/workshop/bench/words";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [guide, locale] = [getGuide((await params).slug), await getLocale()], t = benchMessages[locale];
  if (!guide) return { title: t.list.title };
  const url = `/workshop/build/${guide.slug}`, title = t.title(guide.title[locale]);
  return { title, description: t.lead, alternates: { canonical: url }, openGraph: { type: "website", siteName: "ropros", url, title, description: t.lead }, twitter: { card: "summary_large_image", title, description: t.lead } };
}

export default async function BuildPage({ params }: Props) {
  const { slug } = await params, guide = getGuide(slug), special = specialBuild(slug);
  if (!guide) notFound();
  if (special) permanentRedirect(special);
  const locale = await getLocale(), t = benchMessages[locale], plan = planBuild(benchInput(guide)), words = describeBuild(guide, plan, locale), pi = words.way === "pi", main = guide.code[0]!;
  // The laptop shows the first real lines of the program, not its opening comment.
  const lines = main.source.split("\n"), first = Math.max(0, lines.findIndex((l) => /^\s*(#include|#define|const|from|import|int|void)\b/.test(l)));
  return (
    <Container className="pb-12 pt-6 sm:pt-8">
      <Link href="/workshop/build" className="-mt-2 mb-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover"><ArrowLeft className="h-4 w-4" aria-hidden />{t.all}</Link>
      <h1 className="text-balance text-3xl font-semibold tracking-tight text-fg sm:text-4xl">{guide.title[locale]}</h1>
      <p className="mt-2 max-w-3xl text-fg-muted">{t.lead}</p>
      <SignInGate kind="build" poster={`/workshop/builds/${slug}.webp`}>
      <BenchBuilder key={`${slug}:${locale}`} slug={slug} plan={plan} words={words}
        program={{ file: main.filename, code: lines.slice(first, first + 12), lines: guide.simulation.lines, baud: guide.simulation.baud, board: guide.board, pi }}
        source={{ files: guide.code.map((c) => ({ filename: c.filename, source: c.source })), lines: guide.simulation.lines, baud: pi ? null : guide.simulation.baud }} />
      </SignInGate>
      <div className="mt-6 max-w-3xl">
        <p className="flex items-start gap-2 text-sm leading-relaxed text-fg-subtle"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{t.honest}</p>
        <Link href={`/projects/${slug}`} className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover">{t.guide}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
      </div>
    </Container>
  );
}
