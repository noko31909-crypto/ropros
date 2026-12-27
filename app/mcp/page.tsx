import type { Metadata } from "next";
import { Plug } from "lucide-react";
import { CopyUrl } from "@/components/mcp/copy-url";
import { Container, PageHeader } from "@/components/ui/container";
import { mcpMessages } from "@/lib/i18n/messages/mcp";
import { getLocale } from "@/lib/i18n/server";
import { siteUrl } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const t = mcpMessages[await getLocale()];
  return { title: t.title, description: t.lead };
}

const CARD = "rounded-[28px] border border-line bg-ink-850 p-6 sm:p-8";

export default async function McpPage() {
  const t = mcpMessages[await getLocale()];
  return (
    <>
      <PageHeader eyebrowIcon={<Plug className="h-5 w-5 text-accent" aria-hidden />} title={t.title} description={t.lead} />
      <Container className="grid gap-6 py-10 sm:py-12 lg:grid-cols-2">
        <section className={CARD}>
          <h2 className="text-xl font-semibold text-fg">{t.connectTitle}</h2>
          <ol className="mt-4 list-decimal space-y-3 pl-5 text-fg-muted marker:text-fg-subtle">{t.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          <div className="mt-6"><CopyUrl url={new URL("/api/mcp", siteUrl()).toString()} /></div>
          <p className="mt-4 text-sm text-fg-subtle">{t.plans}</p>
        </section>
        <section className={CARD}>
          <h2 className="text-xl font-semibold text-fg">{t.askTitle}</h2>
          <ul className="mt-4 space-y-3">{t.asks.map((a) => <li key={a} className="rounded-2xl border border-line bg-ink-900 px-4 py-3 text-fg">{a}</li>)}</ul>
        </section>
        <section className={`${CARD} lg:col-span-2`}>
          <h2 className="text-xl font-semibold text-fg">{t.goodTitle}</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-fg-muted">{t.good.map((g) => <li key={g}>{g}</li>)}</ul>
        </section>
      </Container>
    </>
  );
}
