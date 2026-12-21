import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Clock, Cpu, Gauge, Hammer, PlayCircle, Route, Trophy, Wallet } from "lucide-react";
import { Container } from "@/components/ui/container";
import { GuideBanner } from "@/components/guide/guide-banner";
import { GuideTabs } from "@/components/guide/guide-tabs";
import { GuideActions } from "@/components/guide/guide-actions";
import { ProgressActions } from "@/components/guide/progress-actions";
import { BuildLogs } from "@/components/community/build-logs";
import { WorkingBadge } from "@/components/community/working-badge";
import { GuideDiagram } from "@/components/guide/diagrams";
import { allGuideSlugs, getGuide, localizeGuide } from "@/lib/guides";
import { BOARD_LABEL, getProject } from "@/lib/projects";
import { getLocale } from "@/lib/i18n/server";
import { common } from "@/lib/i18n/messages/common";
import { guideMessages } from "@/lib/i18n/messages/guide";
import { trackMessages } from "@/lib/i18n/messages/tracks";
import { workshopMessages } from "@/lib/i18n/messages/workshop";
import { roverMessages } from "@/lib/i18n/messages/rover";
import { GUIDE_SLUG as REPAIR_GUIDE } from "@/lib/workshop/car";
import { ROVER_GUIDE } from "@/lib/workshop/rover/data";
import { tracksForGuide } from "@/lib/tracks";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { GuideJsonLd } from "@/components/seo/guide-jsonld";
import { siteUrl } from "@/lib/site";
import { coverImage } from "@/lib/covers";
import { guideVideo, hasGuideVideo } from "@/lib/guide-videos";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return allGuideSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [guide, locale] = [getGuide((await params).slug), await getLocale()];
  if (!guide) return { title: guideMessages[locale].notFound.title };
  const url = `/projects/${guide.slug}`;
  const [title, description] = [guide.title[locale], guide.summary[locale]];
  // The share picture comes from ./opengraph-image.tsx.
  return {
    title, description,
    alternates: { canonical: url },
    openGraph: { type: "article", siteName: "ropros", url, title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** How long the guide waits for the database before rendering without the progress buttons' project id. */
const PROJECT_ID_TIMEOUT_MS = 2000;

/**
 * DB id of the published project for this slug; null if Supabase is unreachable, slow or the row is missing.
 * The guide itself is static content, so a sleeping or slow database must never hold the page back.
 */
async function projectIdFor(slug: string): Promise<string | null> {
  const lookup = (async () => {
    try {
      const supabase = await createSupabaseServerClient();
      const { data } = await supabase.from("projects").select("id").eq("slug", slug).eq("is_published", true).maybeSingle<{ id: string }>();
      return data?.id ?? null;
    } catch {
      return null;
    }
  })();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), PROJECT_ID_TIMEOUT_MS); });
  try {
    return await Promise.race([lookup, timeout]);
  } finally {
    clearTimeout(timer);
  }
}

export default async function GuidePage({ params }: Props) {
  const { slug } = await params;
  const source = getGuide(slug);
  if (!source) notFound();

  const locale = await getLocale();
  const t = guideMessages[locale];
  const c = common[locale];
  const guide = localizeGuide(source, locale);
  const projectId = await projectIdFor(guide.slug);
  const tm = trackMessages[locale];
  const inTracks = tracksForGuide(guide.slug);

  const meta = [
    { icon: Cpu, label: guide.board },
    { icon: Gauge, label: c.difficulty[guide.difficulty] },
    { icon: Clock, label: t.buildHours(guide.hours) },
    { icon: Wallet, label: `≈ $${guide.costUsd}` },
  ];
  // The crumb is what the guide is: robotics builds file under Robotics, everything else under its board.
  const card = getProject(guide.slug);
  const board = card?.board ?? (guide.platform === "raspberry_pi" ? "pi" : guide.platform);
  const category = card?.robotics
    ? { href: "/projects?category=robotics", label: t.robotics }
    : { href: `/projects?board=${board}`, label: BOARD_LABEL[board] };

  const base = siteUrl();
  const abs = (path: string) => new URL(path, base).toString();

  return (
    <>
      <GuideJsonLd guide={guide} url={abs(`/projects/${guide.slug}`)} image={coverImage(guide.slug)}
        crumbs={[{ name: "ropros", url: abs("/") }, { name: t.hub, url: abs("/projects") }, { name: category.label, url: abs(category.href) }, { name: guide.title, url: abs(`/projects/${guide.slug}`) }]} />
      <header className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <Container className="relative grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.05fr_1fr] lg:gap-14">
          <div className="animate-fade-up motion-reduce:animate-none">
            <nav aria-label={t.breadcrumb} className="-my-2 flex items-center gap-1 text-sm text-fg-subtle">
              <Link href="/projects" className="inline-flex min-h-10 items-center hover:text-fg">{t.hub}</Link>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden />
              <Link href={category.href} className="inline-flex min-h-10 items-center hover:text-fg">{category.label}</Link>
            </nav>
            <h1 className="mt-5 max-w-3xl text-balance text-[2.1rem] font-semibold leading-tight tracking-[-0.03em] text-fg sm:text-5xl">{guide.title}</h1>
            <p className="mt-4 max-w-2xl text-lg text-fg-muted">{guide.summary}</p>
            <ul className="mt-7 flex flex-wrap gap-2">
              {meta.map(({ icon: Icon, label }) => (
                <li key={label} className="inline-flex items-center gap-2 rounded-full border border-line bg-ink-900 px-3 py-1.5 text-sm text-fg-muted">
                  <Icon className="h-4 w-4 text-fg-subtle" aria-hidden />{label}
                </li>
              ))}
              <li className="inline-flex items-center gap-2 rounded-full border border-line bg-ink-900 px-3 py-1.5 text-sm text-fg-muted">
                <Trophy className="h-4 w-4 text-accent" aria-hidden />{t.xpReward(guide.xpReward)}
              </li>
              {projectId && <WorkingBadge projectId={projectId} />}
              {inTracks.map(({ track, step }) => (
                <li key={track.slug}>
                  <Link href={`/tracks#${track.slug}`} aria-label={tm.chipAria(track.title[locale], step, track.guides.length)}
                    className="inline-flex items-center gap-2 rounded-full border border-line bg-ink-900 px-3 py-1.5 text-sm text-fg-muted transition-colors hover:border-accent/40 hover:text-fg">
                    <Route className="h-4 w-4 text-accent" aria-hidden />{tm.chip(track.title[locale], step, track.guides.length)}
                  </Link>
                </li>
              ))}
            </ul>
            <GuideActions slug={guide.slug}>
              {guide.slug === ROVER_GUIDE && <Link href="/workshop" className="btn btn-secondary"><Hammer className="h-4 w-4 text-accent" aria-hidden />{roverMessages[locale].promo.guide}</Link>}
              {guide.slug === REPAIR_GUIDE && <Link href="/workshop/repair" className="btn btn-secondary"><Hammer className="h-4 w-4 text-accent" aria-hidden />{workshopMessages[locale].promo.guide}</Link>}
            </GuideActions>
          </div>
          <GuideBanner guide={guide} welcome={t.welcome} steps={t.stepsCount(guide.steps.length)} parts={t.partsCount(guide.parts.length)} />
        </Container>
      </header>
      <Container>
        {hasGuideVideo(guide.slug) && (() => {
          const v = guideVideo(guide.slug, locale);
          return (
            <section id="video" aria-labelledby="video-title" className="pt-10">
              <h2 id="video-title" className="inline-flex items-center gap-2 text-2xl font-semibold tracking-tight text-fg">
                <PlayCircle className="h-6 w-6 text-accent" aria-hidden />{t.video.title}
              </h2>
              <p className="mt-1 max-w-3xl text-sm text-fg-muted">{t.video.note}</p>
              <video controls playsInline preload="none" poster={v.poster} aria-label={t.video.aria(guide.title)}
                className="mt-4 aspect-video w-full max-w-4xl rounded-[28px] border border-line bg-ink-900">
                <source src={v.mp4} type="video/mp4" />
                <track kind="captions" src={v.vtt} srcLang={locale} label={t.video.captions} />
              </video>
            </section>
          );
        })()}
        <GuideTabs
          guide={guide}
          diagram={<GuideDiagram guide={source} label={t.diagram.aria(guide.title)} captions={t.diagram.captions} />}
          progress={<ProgressActions projectId={projectId} simulation={guide.simulation} />}
          serialBaud={source.platform === "raspberry_pi" && source.boardComponent !== "raspberry-pi-pico" ? null : guide.simulation.baud}
        />
        {/* Build logs need the guide's database row: hidden when the database is unreachable. */}
        {projectId && <BuildLogs projectId={projectId} slug={guide.slug} title={guide.title} />}
      </Container>
    </>
  );
}
