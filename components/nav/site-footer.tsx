import Link from "next/link";
import { buildFooter } from "@/lib/nav";
import { common } from "@/lib/i18n/messages/common";
import { getLocale } from "@/lib/i18n/server";
import { Logo } from "@/components/brand/logo";
import { Container } from "@/components/ui/container";
import { LiteToggle } from "@/components/offline/lite-toggle";
import { offlineMessages } from "@/lib/i18n/messages/offline";

export async function SiteFooter() {
  const locale = await getLocale();
  const t = common[locale];
  const o = offlineMessages[locale];
  return (
    <footer className="border-t border-line bg-ink-900/50 pb-20 lg:pb-0">
      <Container className="grid grid-cols-2 gap-x-6 gap-y-10 py-12 sm:py-16 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="col-span-2 md:col-span-1">
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-fg-muted">{t.footer.tagline}</p>
        </div>
        {buildFooter(t).map((col) => (
          <div key={col.title}>
            <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-fg-subtle">{col.title}</h2>
            <ul className="mt-3 space-y-0.5">
              {col.links.map((l) => (
                <li key={l.href + l.label}><Link href={l.href} className="inline-block py-1.5 text-sm text-fg-muted transition-colors hover:text-accent">{l.label}</Link></li>
              ))}
            </ul>
          </div>
        ))}
      </Container>
      <Container className="flex flex-col gap-2 border-t border-line py-6 text-xs text-fg-subtle sm:flex-row sm:justify-between">
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>© {new Date().getFullYear()} {t.footer.rights}</span>
          <Link href="/privacy" className="-my-2 inline-flex min-h-8 items-center hover:text-fg">{t.footer.privacy}</Link>
          <Link href="/terms" className="-my-2 inline-flex min-h-8 items-center hover:text-fg">{t.footer.terms}</Link>
          <Link href="/offline" className="-my-2 inline-flex min-h-8 items-center hover:text-fg">{o.title}</Link>
          <LiteToggle />
        </span>
        <span>{t.footer.safety}</span>
      </Container>
    </footer>
  );
}
