import Link from "next/link";
import { clsx } from "clsx";
import { ArrowRight, Bot, Boxes, Cpu, PackageSearch, Radio, Trophy, Users, type LucideIcon } from "lucide-react";
import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";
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
import { LAB_SKILLS } from "@/content/lab/skills";
import { labMessages } from "@/lib/i18n/messages/lab";
import { roverMessages } from "@/lib/i18n/messages/rover";
import { turnMessages } from "@/lib/i18n/messages/turn";
import { Compass, GraduationCap, Hammer, PlayCircle, School } from "lucide-react";
import { PathwayStats } from "@/components/first/pathway-stats";
import { firstMessages } from "@/lib/i18n/messages/first";
import { common } from "@/lib/i18n/messages/common";
import { editionMessages } from "@/lib/i18n/messages/edition";
import { MAKER } from "@/lib/edition";
import { UNDERLINGS_URL } from "@/lib/underlings";

function SectionHeading({ title, href, cta }: { title: string; href: string; cta: string }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <h2 className="text-[1.75rem] font-semibold leading-tight tracking-tight text-fg sm:text-4xl">{title}</h2>
      <Link href={href} className="-my-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover">
        {cta}<ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </div>
  );
}

function ToolCard({ href, icon: Icon, title, body, cta }: { href: string; icon: LucideIcon; title: string; body: string; cta: string }) {
  return (
    <Link href={href} className="group relative flex flex-col overflow-hidden rounded-[28px] border border-line bg-ink-850 p-6 transition-colors hover:border-accent/40 sm:p-8">
      <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent/10 opacity-60 blur-3xl transition-opacity group-hover:opacity-100" />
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
  const t = MAKER ? { ...home[locale], ...editionMessages[locale].home } : home[locale];
  const lib = components[locale];
  const tm = trackMessages[locale];
  const lm = labMessages[locale];
  const fm = firstMessages[locale].home;
  const wm = roverMessages[locale].promo;
  const turn = turnMessages[locale];
  // The platforms a track uses, as the same neon pills the cards carry.
  const boardsOf = (guides: readonly string[]) => [...new Set(guides.flatMap((slug) => { const p = getProject(slug); return p ? [p.board] : []; }))];
  // Icons carry the platform colours of the card pills (Arduino teal, ESP32 orange, Raspberry Pi pink).
  const platforms: [string, string, string, LucideIcon, string][] = [
    ["Arduino", "/projects?board=arduino", t.platforms.arduino, Cpu, "text-signal"],
    ["ESP32", "/projects?board=esp32", t.platforms.esp32, Radio, "text-accent"],
    ["Raspberry Pi", "/projects?board=pi", t.platforms.pi, Boxes, "text-[#ff7dbb]"],
    [t.platforms.robotics, "/projects?category=robotics", t.platforms.roboticsNote, Bot, "text-fg-muted"],
  ];

  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl" />
        <Container>
          {/* People who come from the videos look for the machine in them first. */}
          <Link href="/turn" className="relative mt-4 flex min-h-12 items-center gap-3 rounded-full border border-line bg-ink-900 py-1.5 pl-3 pr-5 text-sm leading-snug text-fg transition-colors hover:border-accent/50 sm:mt-6 sm:w-fit">
            {/* eslint-disable-next-line @next/next/no-img-element -- small static render */}
            <img src="/turn/duck.webp" alt="" width={36} height={38} className="h-9 w-9 shrink-0 object-contain" />
            <span className="min-w-0 flex-1">{turn.bar}</span>
            <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-accent">{turn.barCta}<ArrowRight className="h-4 w-4" aria-hidden /></span>
          </Link>
          <div className={clsx(MAKER ? "py-10" : "pb-24 pt-10", "relative grid grid-cols-[minmax(0,1fr)] items-center gap-10 sm:gap-14 sm:py-32 lg:grid-cols-[1.15fr_1fr]")}>
            <div className="animate-fade-up">
              <p className="inline-flex items-center gap-2 rounded-full border border-line bg-ink-900 px-3 py-1 font-mono text-xs text-fg-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />{t.eyebrow(CATALOG_COUNTS.builds, CATALOG_COUNTS.robotics)}
              </p>
              <h1 className="mt-6 text-[2.4rem] font-semibold leading-[1.04] tracking-[-0.035em] text-fg sm:text-7xl">
                {t.titleA}<br /><span className="font-headline font-normal tracking-normal text-brand-gradient">{t.titleB}</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-fg-muted sm:mt-6 sm:text-lg">{t.subtitle}</p>
              <div className="mt-8 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:flex-wrap">
                <ButtonLink href="/lab" size="lg">{t.ctaLab}<ArrowRight className="h-4 w-4" aria-hidden /></ButtonLink>
                {MAKER
                  ? <ButtonLink href="/workshop" variant="secondary" size="lg"><Hammer className="h-4 w-4 text-accent" aria-hidden />{wm.cta}</ButtonLink>
                  : <ButtonLink href="/ftc" variant="secondary" size="lg"><Trophy className="h-4 w-4 text-accent" aria-hidden />{t.ctaFtc}</ButtonLink>}
                <ButtonLink href="/finder" variant="secondary" size="lg"><PackageSearch className="h-4 w-4 text-accent" aria-hidden />{t.ctaFinder}</ButtonLink>
              </div>
            </div>
            <div className="group/film relative">
              {MAKER ? (
                <Link href="/workshop" className="block overflow-hidden rounded-[28px] border border-line transition-colors hover:border-accent/50">
                  {/* eslint-disable-next-line @next/next/no-img-element -- static render of the 3D scene */}
                  <img src="/workshop/rover.jpg" alt={wm.alt} width={1600} height={900} className="aspect-[4/3] w-full object-cover" />
                </Link>
              ) : <IntroVideo labels={t.video} />}
              {/* Switch hops in front. The maker edition uses the pixel art, which carries no team number. */}
              {/* eslint-disable-next-line @next/next/no-img-element -- small static asset */}
              <img src={MAKER ? "/switch/px-cheer.webp" : "/switch.webp"} alt={t.mascotAlt} width={MAKER ? 135 : 710} height={MAKER ? 126 : 720}
                className={clsx(MAKER ? "-bottom-10 [image-rendering:pixelated] sm:-bottom-14" : "-bottom-20 sm:-bottom-28", "pointer-events-none absolute -left-6 w-28 animate-switch-bob drop-shadow-[0_18px_30px_rgba(167,139,250,.35)] transition-opacity group-has-[.film-full]/film:opacity-0 motion-reduce:animate-none sm:-left-12 sm:w-44")} />
              <p className={clsx(MAKER ? "-bottom-9 sm:-bottom-10" : "-bottom-12 sm:-bottom-14", "absolute left-24 rounded-full border border-accent/40 bg-ink-900/90 px-3 py-1 font-mono text-xs text-accent backdrop-blur transition-opacity group-has-[.film-full]/film:opacity-0 sm:left-36")}>{t.mascotLine}</p>
            </div>
          </div>
        </Container>
      </section>

      <section className="pt-14 sm:pt-20" aria-labelledby="underlings-title">
        <Container>
          <Link href={UNDERLINGS_URL} className="group grid items-center overflow-hidden rounded-[28px] border border-line bg-ink-850 transition-colors hover:border-accent/50 lg:grid-cols-[1.35fr_1fr]">
            {/* eslint-disable-next-line @next/next/no-img-element -- static render of the 3D scene */}
            <img src="/turn/underlings-wide.webp" alt={turn.officeAlt} width={864} height={486} loading="lazy" className="aspect-video h-full w-full object-cover" />
            <div className="p-6 sm:p-10">
              <h2 id="underlings-title" className="text-[1.75rem] font-semibold leading-tight tracking-tight text-fg sm:text-4xl">{turn.officeTitle}</h2>
              <p className="mt-3 text-fg-muted">{turn.officeBody}</p>
              <span className="btn btn-primary mt-6">{turn.officeCta}<ArrowRight className="h-4 w-4" aria-hidden /></span>
            </div>
          </Link>
        </Container>
      </section>

      {!MAKER && <section className="pt-14 sm:pt-20" aria-labelledby="workshop-title">
        <Container>
          <Link href="/workshop" className="group grid items-center overflow-hidden rounded-[28px] border border-line bg-ink-850 transition-colors hover:border-accent/50 lg:grid-cols-[1.35fr_1fr]">
            {/* eslint-disable-next-line @next/next/no-img-element -- static render of the 3D scene */}
            <img src="/workshop/rover.jpg" alt={wm.alt} width={1600} height={900} loading="lazy" className="aspect-video h-full w-full object-cover" />
            <div className="p-6 sm:p-10">
              <h2 id="workshop-title" className="text-[1.75rem] font-semibold leading-tight tracking-tight text-fg sm:text-4xl">{wm.title}</h2>
              <p className="mt-3 text-fg-muted">{wm.body}</p>
              <span className="btn btn-primary mt-6">{wm.cta}<ArrowRight className="h-4 w-4" aria-hidden /></span>
            </div>
          </Link>
        </Container>
      </section>}

      {!MAKER && <section className="pt-14 sm:pt-20" aria-labelledby="pathway-title">
        <Container>
          <h2 id="pathway-title" className="text-[1.75rem] font-semibold leading-tight tracking-tight text-fg sm:text-4xl">{fm.title}</h2>
          <p className="mt-2 max-w-2xl text-fg-muted">{fm.lead}</p>
          <div className="mt-8 grid gap-3 sm:gap-4 lg:grid-cols-3">
            <ToolCard href="/ftc" icon={GraduationCap} title={fm.academy.title} body={fm.academy.body} cta={t.ctaFtc} />
            <ToolCard href="/first" icon={Compass} title={fm.journey.title} body={fm.journey.body} cta={fm.journey.title} />
            <ToolCard href="/first/club-kit" icon={School} title={fm.schools.title} body={fm.schools.body} cta={fm.schools.title} />
          </div>
          <div className="mt-12 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-xl font-semibold text-fg">{fm.statsTitle}</h3>
            <Link href="/impact" className="text-sm font-semibold text-accent hover:text-accent-hover">{common[locale].nav.impact} →</Link>
          </div>
          <div className="mt-4"><PathwayStats /></div>
        </Container>
      </section>}

      <section className="pt-14 sm:pt-20">
        <Container>
          <SectionHeading title={lm.videosTitle} href="/lab" cta={lm.videosCta} />
          <div className="-mx-5 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-4">
            {LAB_SKILLS.map((s) => (
              <a key={s.id} href={`/lab/${s.id}#video`} aria-label={lm.watch(s.title[locale])}
                className="group relative w-[78%] shrink-0 snap-start overflow-hidden rounded-[28px] border border-line bg-ink-850 transition-colors hover:border-accent/50 sm:w-auto">
                {/* eslint-disable-next-line @next/next/no-img-element -- static poster */}
                <img src={`/lab/videos/${s.id}.jpg`} alt="" loading="lazy" className="aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100" />
                <PlayCircle className="absolute left-1/2 top-[28%] h-12 w-12 -translate-x-1/2 text-fg drop-shadow-[0_4px_16px_rgba(0,0,0,.6)] transition-colors group-hover:text-accent" aria-hidden />
                <span className="block p-4 text-base font-semibold text-fg group-hover:text-accent">{s.title[locale]}</span>
              </a>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-14 sm:py-28">
        <Container>
          <SectionHeading title={t.boardsTitle} href="/projects" cta={t.boardsCta} />
          <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4 lg:grid-cols-4">
            {platforms.map(([label, href, note, Icon, tone]) => (
              <Link key={href} href={href} className="group rounded-[28px] border border-line bg-ink-850 p-5 transition-colors hover:border-accent/40 sm:p-6">
                <Icon className={`h-6 w-6 ${tone}`} aria-hidden />
                <p className="mt-5 text-base font-semibold text-fg sm:mt-6 sm:text-lg">{label}</p>
                <p className="mt-1 text-sm text-fg-muted">{note}</p>
              </Link>
            ))}
          </div>
        </Container>
      </section>

      <section className="border-y border-line bg-ink-900 py-14 sm:py-28">
        <Container>
          <SectionHeading title={t.featuredTitle} href="/projects?category=robotics" cta={t.featuredCta} />
          {/* A fixed grid (one aspect ratio) so the six cards end level, unlike the hub's masonry. */}
          <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-6 lg:grid-cols-3">
            {FEATURED.slice(0, 6).map((p) => <ProjectCard key={p.slug} project={p} locale={locale} />)}
          </div>
        </Container>
      </section>

      <section className="pt-14 sm:pt-28">
        <Container>
          <SectionHeading title={tm.homeTitle} href="/tracks" cta={tm.homeCta} />
          {/* A swipeable row on phones, a grid from tablets up. */}
          <div className="-mx-5 mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:mt-10 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-5">
            {TRACKS.map((track) => (
              <Link key={track.slug} href={`/tracks#${track.slug}`}
                className="group flex w-[78%] shrink-0 snap-start flex-col rounded-[28px] border border-line bg-ink-850 p-5 transition-colors hover:border-accent/40 sm:w-auto">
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

      <section className="py-14 sm:py-28">
        <Container>
          {/* Only for makers who added parts: real counts from the finder, nothing otherwise. */}
          <WorkbenchSummary quiet className="mb-4 sm:mb-6" />
          <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
            <ToolCard href="/finder" icon={PackageSearch} title="Project Finder" body={t.finderBody} cta={t.open("Project Finder")} />
            <ToolCard href="/components" icon={Boxes} title={lib.title} body={lib.description} cta={finder[locale].emptyCta} />
          </div>
        </Container>
      </section>

      <section className="pb-14 sm:pb-28">
        <Container>
          <div className="flex flex-col items-start justify-between gap-6 rounded-[28px] border border-line bg-gradient-to-br from-ink-850 to-ink-900 p-6 sm:flex-row sm:items-center sm:p-8">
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
