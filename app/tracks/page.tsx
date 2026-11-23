import type { Metadata } from "next";
import { Route } from "lucide-react";
import { Container, PageHeader } from "@/components/ui/container";
import { TrackList, type TrackView } from "@/components/tracks/track-list";
import { getLocale } from "@/lib/i18n/server";
import { trackMessages } from "@/lib/i18n/messages/tracks";
import { getProject } from "@/lib/projects";
import { coverImage } from "@/lib/covers";
import { TRACKS } from "@/lib/tracks";

export async function generateMetadata(): Promise<Metadata> {
  const t = trackMessages[await getLocale()];
  return { title: t.metaTitle, description: t.lead };
}

/** Every learning track in the page's language. The maker's own progress is loaded in the browser. */
export default async function TracksPage() {
  const locale = await getLocale();
  const t = trackMessages[locale];
  const tracks: TrackView[] = TRACKS.map((track) => {
    const steps = track.guides.flatMap((slug) => {
      const p = getProject(slug);
      return p ? [{ slug, title: p.title[locale], board: p.board, boardLabel: p.boardLabel, hours: p.hours, cover: p.cover, image: coverImage(slug) }] : [];
    });
    return {
      slug: track.slug, title: track.title[locale], summary: track.summary[locale], bonus: track.bonus, steps,
      hours: Math.round(steps.reduce((h, s) => h + s.hours, 0) * 10) / 10,
    };
  });

  return (
    <>
      <PageHeader eyebrowIcon={<Route className="h-5 w-5 text-accent" aria-hidden />} title={t.title} description={t.lead}>
        <ol className="grid max-w-4xl gap-3 text-sm text-fg-muted sm:grid-cols-3" aria-label={t.howTitle}>
          {t.how.map((line, i) => (
            <li key={line} className="flex gap-3 rounded-2xl border border-line bg-ink-900 p-4">
              <span className="font-mono text-accent" aria-hidden>{i + 1}</span>{line}
            </li>
          ))}
        </ol>
      </PageHeader>
      <Container className="py-10 sm:py-12"><TrackList tracks={tracks} /></Container>
    </>
  );
}
