import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { ProjectCard } from "@/components/cards/project-card";
import { ButtonLink } from "@/components/ui/button";
import { HubFilters, HubSearch, HubProvider } from "@/components/cards/hub-controls";
import { getLocale } from "@/lib/i18n/server";
import { projects as msgs } from "@/lib/i18n/messages/projects";
import { PROJECTS, filterProjects, isBoard, isDifficulty } from "@/lib/projects";

export async function generateMetadata(): Promise<Metadata> {
  return { title: msgs[await getLocale()].metaTitle };
}

type SP = Record<string, string | string[] | undefined>;
const PAGE = 24;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const locale = await getLocale();
  const t = msgs[locale];
  const board = one(sp.board);
  const difficulty = one(sp.difficulty);
  const q = (one(sp.q) ?? "").slice(0, 100);
  const all = filterProjects(PROJECTS, {
    q,
    board: isBoard(board) ? board : undefined,
    difficulty: isDifficulty(difficulty) ? difficulty : undefined,
    robotics: one(sp.category) === "robotics",
  }, locale);
  // 24 cards at a time: a link (no client JS) asks for the next batch and keeps the filters in the URL.
  const shown = Math.min(all.length, Math.max(PAGE, Number.parseInt(one(sp.show) ?? "", 10) || PAGE));
  const list = all.slice(0, shown);
  const moreQuery = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (k !== "show" && typeof v === "string" ? [[k, v]] : [])));
  moreQuery.set("show", String(shown + PAGE));

  return (
    <Suspense>
      <HubProvider>
        <Container>
          <div className="grid items-center gap-5 border-b border-line py-6 sm:py-9 lg:grid-cols-2">
            <div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.title}</h1>
              <p className="mt-2 max-w-xl text-sm text-fg-muted">{t.description}</p>
            </div>
            <HubSearch />
          </div>
          <div className="grid gap-5 py-5 sm:py-8 lg:grid-cols-[210px_minmax(0,1fr)] lg:gap-8">
            <HubFilters />
            <div>
              <p role="status" className="mb-4 text-sm text-fg-muted"><span className="font-semibold text-fg">{t.results(all.length)}</span></p>
              {list.length ? (
                <>
                  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                    {list.map((p) => <ProjectCard key={p.slug} project={p} locale={locale} />)}
                  </div>
                  {shown < all.length && (
                    <div className="mt-4 flex flex-col items-center gap-3 sm:mt-6">
                      <ButtonLink href={`/projects?${moreQuery}`} variant="secondary" className="w-full justify-center sm:w-auto">{t.more}</ButtonLink>
                      <p className="text-xs text-fg-subtle">{t.shown(shown, all.length)}</p>
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-2xl border border-dashed border-ink-700 p-10 text-center text-fg-muted">
                  <p>{t.empty}</p>
                  <Link href="/projects" className="mt-4 inline-block text-sm font-semibold text-accent hover:text-accent-hover">{t.reset}</Link>
                </div>
              )}
            </div>
          </div>
        </Container>
      </HubProvider>
    </Suspense>
  );
}
