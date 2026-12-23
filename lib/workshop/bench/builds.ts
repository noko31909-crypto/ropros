/** Which guides open in the generated 3D builder and what the card of each build shows. */
import { PROJECTS } from "@/lib/projects";
import type { Board } from "@/lib/project-meta";
import type { Locale } from "@/lib/i18n/config";
import { GUIDE_SLUG as REPAIR_GUIDE } from "@/lib/workshop/car";
import { ROVER_GUIDE } from "@/lib/workshop/rover/data";

/** These two have a hand-made scene of their own. */
const SPECIAL: Readonly<Record<string, string>> = { [ROVER_GUIDE]: "/workshop", [REPAIR_GUIDE]: "/workshop/repair" };
export const specialBuild = (slug: string): string | undefined => (Object.hasOwn(SPECIAL, slug) ? SPECIAL[slug] : undefined);
export const buildHref = (slug: string) => specialBuild(slug) ?? `/workshop/build/${slug}`;
export const buildImage = (slug: string) => `/workshop/builds/${slug}.webp`;

export type BuildCard = { slug: string; href: string; title: string; search: string; board: Board; image: string; special: boolean };
export const buildCards = (locale: Locale): BuildCard[] => PROJECTS.map((p) => ({ slug: p.slug, href: buildHref(p.slug), title: p.title[locale], search: `${p.title[locale]} ${p.title.en}`.toLowerCase(), board: p.board, image: buildImage(p.slug), special: specialBuild(p.slug) !== undefined }));
export const BUILD_COUNT = PROJECTS.length;
/** Every generated build, for the sitemap. */
export const generatedSlugs = (): string[] => PROJECTS.filter((p) => !specialBuild(p.slug)).map((p) => p.slug);
