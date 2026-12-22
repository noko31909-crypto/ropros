import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, WifiOff } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SavedList } from "@/components/offline/saved-list";
import { getLocale } from "@/lib/i18n/server";
import { offlineMessages } from "@/lib/i18n/messages/offline";
import { editionMessages } from "@/lib/i18n/messages/edition";
import { MAKER } from "@/lib/edition";

export async function generateMetadata(): Promise<Metadata> {
  return { title: offlineMessages[await getLocale()].title, robots: { index: false } };
}

export default async function OfflinePage() {
  const locale = await getLocale();
  const t = offlineMessages[locale], e = editionMessages[locale].offline;
  const tips = MAKER ? t.tips.map((x, i) => (i === 1 ? e.tip : x)) : t.tips;
  return (
    <Container className="py-10 sm:py-14">
      <Link href={MAKER ? "/lab" : "/ftc"} className="-my-2 inline-flex min-h-10 items-center gap-1 text-sm text-fg-subtle hover:text-fg"><ChevronLeft className="h-4 w-4" aria-hidden />{MAKER ? e.back : t.back}</Link>
      <h1 className="mt-4 flex items-center gap-3 text-[2rem] font-semibold leading-tight text-fg sm:text-5xl"><WifiOff className="h-8 w-8 text-accent" aria-hidden />{t.title}</h1>
      <p className="mt-3 max-w-2xl text-lg text-fg-muted">{t.lead}</p>
      <section aria-labelledby="saved" className="mt-10">
        <h2 id="saved" className="text-xl font-semibold text-fg">{t.listTitle}</h2>
        <SavedList />
      </section>
      <section aria-labelledby="tips" className="mt-10 max-w-2xl rounded-[28px] border border-line bg-ink-850 p-5">
        <h2 id="tips" className="font-semibold text-fg">{t.tipsTitle}</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-fg-muted marker:text-accent">{tips.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>
    </Container>
  );
}
