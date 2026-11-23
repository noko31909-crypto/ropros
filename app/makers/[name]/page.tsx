import type { Metadata } from "next";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { Container } from "@/components/ui/container";
import { Avatar } from "@/components/auth/avatar";
import { MakerBuilds, OwnPageNote } from "@/components/makers/maker-builds";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getLocale } from "@/lib/i18n/server";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { common, LEVEL_FLOORS } from "@/lib/i18n/messages/common";
import { profile as profileMessages } from "@/lib/i18n/messages/profile";
import { makerMessages } from "@/lib/i18n/messages/makers";
import { isMakerName } from "@/lib/makers";

const Maker = z.object({
  id: z.uuid(),
  name: z.string().refine(isMakerName),
  level: z.number().int().min(1),
  xp: z.number().int().nonnegative(),
  joined_at: z.string(),
  builds: z.number().int().nonnegative(),
  working: z.number().int().nonnegative(),
});

/**
 * A maker's public card from maker_profile(): name, level, XP, join date and counts of visible builds. No email;
 * banned makers and hidden posts are left out by the database. Cached for the request (metadata and page share it).
 */
const findMaker = cache(async (name: string) => {
  if (!isMakerName(name)) return null;
  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("maker_profile", { p_name: name });
    if (error || !Array.isArray(data)) return null;
    const parsed = Maker.safeParse(data[0]);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;   // database unreachable: the page is a 404, never an error screen
  }
});

type Props = { params: Promise<{ name: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const maker = await findMaker((await params).name);
  if (!maker) return { robots: { index: false } };
  const t = makerMessages[await getLocale()];
  // Maker pages are public but not indexed: people share them, search engines do not need them.
  return { title: `@${maker.name}`, description: t.metaDescription(maker.name), robots: { index: false, follow: true } };
}

export default async function MakerPage({ params }: Props) {
  const { name } = await params;
  const maker = await findMaker(name);
  if (!maker) notFound();
  if (maker.name !== name) redirect(`/makers/${maker.name}`);   // one address per maker, whatever the case typed

  const locale = await getLocale();
  const t = makerMessages[locale];
  const levelIdx = Math.min(maker.level, LEVEL_FLOORS.length) - 1;
  const levelTitle = common[locale].levels[levelIdx] ?? "";
  const joined = new Date(maker.joined_at);
  const since = Number.isNaN(joined.getTime()) ? null
    : new Intl.DateTimeFormat(LOCALE_TAG[locale], { day: "numeric", month: "long", year: "numeric" }).format(joined);
  const stats: [string, number][] = [[t.xp, maker.xp], [t.builds, maker.builds], [t.working, maker.working]];

  return (
    <>
      <header className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <div className="pointer-events-none absolute -top-32 left-1/2 h-72 w-[600px] max-w-full -translate-x-1/2 rounded-full bg-accent/10 blur-3xl" />
        <Container className="relative py-10 sm:py-20">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
            <div className="flex min-w-0 items-center gap-5">
              <Avatar name={maker.name} size="lg" level={levelIdx + 1} />
              <div className="min-w-0">
                <h1 className="truncate text-3xl font-semibold tracking-tight text-fg sm:text-4xl">@{maker.name}</h1>
                <p className="mt-1 font-mono text-sm text-signal">{profileMessages[locale].levelLine(levelIdx + 1, levelTitle)}</p>
                {since && <p className="mt-1 text-sm text-fg-muted">{t.since(since)}</p>}
              </div>
            </div>
            <dl className="grid grid-cols-3 gap-2 sm:gap-3 lg:ml-auto lg:w-[28rem]">
              {stats.map(([label, value]) => (
                <div key={label} className="flex flex-col-reverse justify-end rounded-2xl border border-line bg-ink-900 px-3 py-3 sm:px-4">
                  <dt className="mt-1 text-xs leading-snug text-fg-subtle">{label}</dt>
                  <dd className="font-mono text-xl font-semibold tabular-nums text-fg sm:text-2xl">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <OwnPageNote makerId={maker.id} />
        </Container>
      </header>
      <Container className="py-10 sm:py-12">
        <h2 className="text-xl font-semibold text-fg sm:text-2xl">{t.buildsTitle}</h2>
        <MakerBuilds makerId={maker.id} />
      </Container>
    </>
  );
}
