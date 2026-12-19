import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ExternalLink, NotebookPen } from "lucide-react";
import { Container } from "@/components/ui/container";
import { PrintButton } from "@/components/first/print-button";
import { getLocale } from "@/lib/i18n/server";
import { firstMessages } from "@/lib/i18n/messages/first";
import { teachMessages } from "@/lib/i18n/messages/teach";
import { OFFICIAL } from "@/lib/ftc/official";

export async function generateMetadata(): Promise<Metadata> {
  const t = firstMessages[await getLocale()];
  return { title: t.kit.title, description: t.kit.lead };
}

export default async function ClubKitPage() {
  const locale = await getLocale();
  const t = firstMessages[locale];
  const tt = teachMessages[locale];
  return (
    <Container className="py-8 sm:py-12 print:py-0">
      <Link href="/first" className="-my-2 inline-flex min-h-10 items-center gap-1 text-sm text-fg-subtle hover:text-fg print:hidden">
        <ChevronLeft className="h-4 w-4" aria-hidden />{t.title}
      </Link>
      <article className="mt-4 max-w-3xl print:max-w-none print:text-black">
        <h1 className="text-[2rem] font-semibold leading-tight tracking-tight text-fg sm:text-5xl print:text-black">{t.kit.title}</h1>
        <p className="mt-3 text-lg text-fg-muted print:text-black">{t.kit.lead}</p>
        <div className="mt-6 flex flex-wrap gap-3"><PrintButton label={t.kit.print} />
          <Link href="/ftc/teach" className="btn btn-secondary print:hidden"><NotebookPen className="h-4 w-4 text-accent" aria-hidden />{tt.cardTitle}</Link>
        </div>
        {t.kit.sections.map((s) => (
          <section key={s.title} className="mt-10 break-inside-avoid">
            <h2 className="text-xl font-semibold text-fg sm:text-2xl print:text-black">{s.title}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-fg-muted marker:text-accent print:text-black">{s.items.map((it) => <li key={it}>{it}</li>)}</ul>
          </section>
        ))}
        <p className="mt-10 text-sm text-fg-subtle print:text-black">{t.independent}</p>
        <ul className="mt-3 space-y-1 text-sm">
          {[OFFICIAL.getStarted, OFFICIAL.teamSearch, OFFICIAL.manual].map((u) => (
            <li key={u}><a href={u} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent print:text-black">{u}<ExternalLink className="h-3 w-3 print:hidden" aria-hidden /></a></li>
          ))}
        </ul>
      </article>
    </Container>
  );
}
