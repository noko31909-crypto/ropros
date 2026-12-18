import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Award, Info } from "lucide-react";
import { Container } from "@/components/ui/container";
import { LevelCheck } from "@/components/ftc/level-check";
import { getLocale } from "@/lib/i18n/server";
import { ftcMessages } from "@/lib/i18n/messages/ftc";
import { ftcExtraMessages } from "@/lib/i18n/messages/ftc-extra";
import { FTC_LEVELS } from "@/content/ftc";

type Props = { params: Promise<{ level: string }> };

export function generateStaticParams() {
  return FTC_LEVELS.map((l) => ({ level: String(l.n) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { level } = await params;
  const t = ftcExtraMessages[await getLocale()].check;
  return { title: t.title(Number(level)), robots: { index: false } };
}

export default async function LevelCheckPage({ params }: Props) {
  const { level } = await params;
  const lv = FTC_LEVELS.find((l) => String(l.n) === level);
  if (!lv) notFound();
  const locale = await getLocale();
  const t = ftcExtraMessages[locale].check;
  const pool = lv.lessons.flatMap((l) => l.questions.map((q) => ({
    id: q.id, prompt: q.prompt[locale], options: q.options.map((o) => ({ text: o.text[locale], ok: Boolean(o.ok), why: o.why[locale] })),
  })));
  return (
    <Container className="max-w-3xl py-10 sm:py-14">
      <Link href={`/ftc#level-${lv.n}`} className="inline-flex items-center gap-2 text-sm text-fg-muted hover:text-accent"><ArrowLeft className="h-4 w-4" aria-hidden />{t.back}</Link>
      <p className="mt-6 font-mono text-sm text-accent">{lv.title[locale]}</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">{t.title(lv.n)}</h1>
      <p className="mt-3 text-fg-muted">{t.lead}</p>
      <p className="mt-3 flex items-start gap-2 text-sm text-fg-subtle"><Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />{ftcMessages[locale].independent}</p>
      <div className="mt-8"><LevelCheck level={lv.n} pool={pool} /></div>
      <Link href="/ftc/certificate" className="mt-8 inline-flex items-center gap-2 text-sm text-accent underline-offset-4 hover:underline"><Award className="h-4 w-4" aria-hidden />{t.certificate}</Link>
    </Container>
  );
}
