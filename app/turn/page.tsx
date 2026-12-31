import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { TurnMachine } from "@/components/turn/turn-machine";
import { getLocale } from "@/lib/i18n/server";
import { turnMessages } from "@/lib/i18n/messages/turn";
import { UNDERLINGS_URL } from "@/lib/underlings";

export async function generateMetadata(): Promise<Metadata> {
  const t = turnMessages[await getLocale()];
  const images = [{ url: "/turn/share.jpg", width: 1200, height: 630, alt: t.canvas }];
  return {
    title: t.metaTitle, description: t.metaDescription, alternates: { canonical: "/turn" },
    openGraph: { title: t.metaTitle, description: t.metaDescription, url: "/turn", images },
    twitter: { card: "summary_large_image", title: t.metaTitle, description: t.metaDescription, images: ["/turn/share.jpg"] },
  };
}

/** One gear machine that every visitor turns together. The total lives in the database (migration 0014). */
export default async function TurnPage() {
  const t = turnMessages[await getLocale()];
  const next = [
    { href: UNDERLINGS_URL, title: t.officeTitle, body: t.officeBody, cta: t.officeCta, image: "/turn/underlings.webp" },
    { href: "/projects/dc-motor-speed-controller", title: t.buildTitle, body: t.buildBody, cta: t.buildCta, image: "/workshop/builds/dc-motor-speed-controller.webp" },
    { href: "/projects", title: t.guidesTitle, body: t.guidesBody, cta: t.guidesCta, image: "/workshop/rover.jpg" },
  ];
  return (
    <Container className="pb-20 pt-4 sm:pt-14">
      <header className="mb-2 sm:mb-10">
        <h1 className="text-[2rem] font-semibold leading-tight tracking-tight text-fg sm:text-6xl">{t.title}</h1>
        <p className="mt-1.5 max-w-2xl leading-snug text-fg-muted sm:mt-4 sm:text-lg sm:leading-normal">{t.lead}</p>
      </header>
      <TurnMachine />
      <div className="mt-12 grid gap-3 sm:mt-16 sm:gap-4 lg:grid-cols-3">
        {next.map(({ href, title, body, cta, image }) => (
          <Link key={href} href={href} className="group flex flex-col overflow-hidden rounded-[28px] border border-line bg-ink-850 transition-colors hover:border-accent/50">
            {/* eslint-disable-next-line @next/next/no-img-element -- small static renders */}
            <img src={image} alt="" width={720} height={300} loading="lazy" className="aspect-[12/5] w-full object-cover" />
            <span className="flex flex-1 flex-col p-6 sm:p-7">
              <span className="text-xl font-semibold text-fg">{title}</span>
              <span className="mt-2 text-fg-muted">{body}</span>
              <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-semibold text-accent">{cta}<ArrowRight className="h-4 w-4" aria-hidden /></span>
            </span>
          </Link>
        ))}
      </div>
      <section aria-labelledby="turn-why" className="mt-16 max-w-3xl sm:mt-24">
        <h2 id="turn-why" className="text-[1.75rem] font-semibold leading-tight tracking-tight text-fg sm:text-4xl">{t.whyTitle}</h2>
        <div className="mt-4 space-y-3 text-fg-muted sm:text-lg">{t.why.map((line) => <p key={line}>{line}</p>)}</div>
      </section>
    </Container>
  );
}
