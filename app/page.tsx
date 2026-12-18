import Link from "next/link";
import { ArrowRight, Boxes, PackageSearch, Trophy, Users, type LucideIcon } from "lucide-react";
import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";
import { coverImage } from "@/lib/covers";
import { IntroVideo } from "@/components/home/intro-video";
import { PlatformPill, ProjectCard } from "@/components/cards/project-card";
import { WorkbenchSummary } from "@/components/workbench/workbench-summary";
import { getLocale } from "@/lib/i18n/server";
import { home } from "@/lib/i18n/messages/home";
import { components } from "@/lib/i18n/messages/components";
import { finder } from "@/lib/i18n/messages/finder";
import { trackMessages } from "@/lib/i18n/messages/tracks";
import { CATALOG_COUNTS, FEATURED, getProject } from "@/lib/projects";
import { TRACKS } from "@/lib/tracks";

function SectionHeading({ title, href, cta }: { title: string; href: string; cta: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <h2 className="text-2xl font-semibold leading-tight tracking-tight text-fg sm:text-3xl">{title}</h2>
      <Link href={href} className="-my-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover">
        {cta}<ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </div>
  );
}

function ToolCard({ href, icon: Icon, title, body, cta }: { href: string; icon: LucideIcon; title: string; body: string; cta: string }) {
  return (
    <Link href={href} className="group relative flex flex-col overflow-hidden rounded-card border border-line bg-ink-850 p-6 transition-colors hover:border-accent/40 sm:p-8">
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-accent/30 bg-accent-soft text-accent"><Icon className="h-5 w-5" aria-hidden /></span>
      <h3 className="mt-6 text-2xl font-semibold text-fg">{title}</h3>
      <p className="mt-3 max-w-md text-fg-muted">{body}</p>
      <span className="mt-auto inline-flex items-center gap-1.5 pt-6 text-sm font-semibold text-accent">
        {cta}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 motion-reduce:group-hover:translate-x-0" aria-hidden />
      </span>
    </Link>
  );
}

export default async function HomePage() {
  const locale = await getLocale();
  const t = home[locale];
  const lib = components[locale];
  const tm = trackMessages[locale];
  // The platforms a track uses, as the same neon pills the cards carry.
  const boardsOf = (guides: readonly string[]) => [...new Set(guides.flatMap((slug) => { const p = getProject(slug); return p ? [p.board] : []; }))];
  const platforms = [
    ["Arduino", "arduino", t.platforms.arduino],
    ["ESP32 / ESP8266", "esp32", t.platforms.esp32],
    ["Raspberry Pi", "pi", t.platforms.pi],
  ] as const;
  const hero = getProject("obstacle-avoiding-robot")!;
  const featured = FEATURED.filter((p) => p.slug !== hero.slug).slice(0, 6);

  return (
    <>
      <section>
        <Container>
          <div className="grid items-center gap-7 py-8 sm:py-12 lg:grid-cols-2 lg:gap-12">
            <div>
              <p className="text-sm font-medium text-accent">{t.eyebrow(CATALOG_COUNTS.builds, CATALOG_COUNTS.robotics)}</p>
              <h1 className="mt-4 text-[clamp(2rem,4vw,3.75rem)] font-bold leading-[1.06] tracking-[-0.035em]">
                {t.titleA}<br />{t.titleB}
              </h1>
              <p className="mt-4 max-w-lg leading-relaxed text-fg-muted sm:text-lg">{t.subtitle}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ButtonLink href="/projects?category=robotics" className="w-full justify-center sm:w-auto">{t.ctaRobotics}<ArrowRight className="size-4" aria-hidden /></ButtonLink>
                <ButtonLink href="/finder" variant="secondary" className="w-full justify-center sm:w-auto"><PackageSearch className="size-4" aria-hidden />{t.ctaFinder}</ButtonLink>
              </div>
            </div>
            <IntroVideo labels={t.video} image={coverImage(hero.slug)} title={hero.title[locale]} />
          </div>
        </Container>
      </section>

      <section className="border-y border-line bg-ink-900 py-8 sm:py-12">
        <Container>
          <SectionHeading title={t.featuredTitle} href="/projects?category=robotics" cta={t.featuredCta} />
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p) => <ProjectCard key={p.slug} project={p} locale={locale} />)}
          </div>
        </Container>
      </section>

      <section className="py-8 sm:py-12">
        <Container>
          <SectionHeading title={t.boardsTitle} href="/projects" cta={t.boardsCta} />
          <div className="mt-5 grid gap-3 md:grid-cols-3">
            {platforms.map(([label, board, note]) => (
              <Link key={board} href={`/projects?board=${board}`} className="group flex items-center gap-5 rounded-card border border-line bg-ink-850 p-5 transition-colors hover:border-accent/40 sm:p-6">
                <svg viewBox="0 0 80 54" className="w-20 shrink-0 text-accent" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  <rect x="5" y="3" width="70" height="48" rx="5" fill="var(--color-accent-soft)" />
                  {[9, 45].map(y => Array.from({ length: 12 }, (_, i) => <circle key={y+i} cx={13+i*5} cy={y} r="1" />))}
                  <rect x="1" y="17" width="15" height="13" rx="1" fill="var(--color-ink-850)" />
                  {board === "arduino" ? <><rect x="26" y="28" width="39" height="9" /><circle cx="33" cy="19" r="4" /><circle cx="43" cy="19" r="4" /></>
                    : board === "esp32" ? <><rect x="29" y="14" width="25" height="26" /><path d="M59 37V17h4v20h4V17h4" /></>
                    : <><rect x="29" y="18" width="18" height="18" /><path d="M58 15h20v11H58zM58 29h20v11H58z" /></>}
                </svg>
                <div>
                  <p className="font-semibold">{label}</p>
                  <p className="mt-1 text-sm text-fg-muted">{note}</p>
                </div>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      <section className="pb-10">
        <Container>
          {/* Only for makers who added parts: real counts from the finder, nothing otherwise. */}
          <WorkbenchSummary quiet className="mb-4 sm:mb-6" />
          <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
            <ToolCard href="/finder" icon={PackageSearch} title="Project Finder" body={t.finderBody} cta={t.open("Project Finder")} />
            <ToolCard href="/components" icon={Boxes} title={lib.title} body={lib.description} cta={finder[locale].emptyCta} />
          </div>
        </Container>
      </section>

      <section className="pb-10 sm:pb-14">
        <Container>
          <SectionHeading title={tm.homeTitle} href="/tracks" cta={tm.homeCta} />
          {/* A swipeable row on phones, a grid from tablets up. */}
          <div className="-mx-5 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:mt-10 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-5">
            {TRACKS.map((track) => (
              <Link key={track.slug} href={`/tracks#${track.slug}`}
                className="group flex w-[78%] shrink-0 snap-start flex-col rounded-card border border-line bg-ink-850 p-5 transition-colors hover:border-accent/40 sm:w-auto">
                <div className="flex flex-wrap gap-1.5">{boardsOf(track.guides).map((b) => <PlatformPill key={b} board={b} />)}</div>
                <h3 className="mt-4 text-lg font-semibold leading-snug text-fg transition-colors group-hover:text-accent">{track.title[locale]}</h3>
                <p className="mt-2 line-clamp-3 text-sm text-fg-muted">{track.summary[locale]}</p>
                <p className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-xs text-fg-muted">
                  <span>{tm.guides(track.guides.length)}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-accent"><Trophy className="h-3.5 w-3.5" aria-hidden />{tm.bonus(track.bonus)}</span>
                </p>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      <section className="pb-10 sm:pb-14">
        <Container>
          <div className="flex flex-col items-start justify-between gap-6 rounded-card border border-line bg-ink-850 p-6 sm:flex-row sm:items-center sm:p-8">
            <div>
              <Users className="h-6 w-6 text-fg-muted" aria-hidden />
              <h2 className="mt-4 text-2xl font-semibold text-fg">{t.communityTitle}</h2>
              <p className="mt-2 max-w-lg text-fg-muted">{t.communityBody}</p>
            </div>
            <ButtonLink href="/community">{t.communityCta}</ButtonLink>
          </div>
        </Container>
      </section>
    </>
  );
}
