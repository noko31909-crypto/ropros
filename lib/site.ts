import "server-only";
import { z } from "zod";
import { MAKER, isFullOnly } from "@/lib/edition";

const Origin = z.url({ protocol: /^https?$/ });

/**
 * Absolute origin of the site, for the sitemap, canonical links and share images. SITE_URL wins (set it when a custom
 * domain is live); on Vercel the production domain comes from VERCEL_PROJECT_PRODUCTION_URL; locally it is localhost.
 */
export function siteUrl(): URL {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  for (const candidate of [process.env.SITE_URL, vercel ? `https://${vercel}` : undefined]) {
    const parsed = Origin.safeParse(candidate?.trim());
    if (parsed.success) return new URL(new URL(parsed.data).origin);
  }
  return new URL("http://localhost:3000");
}

/** Public pages worth indexing (guides are added from the guide list). */
const PAGES = ["/", "/ftc", "/ftc/tools", "/ftc/simulator", "/fll/simulator", "/ftc/teach", "/team-hub", "/first", "/first/club-kit", "/first/kazakhstan", "/teams", "/impact", "/evidence", "/schools", "/connect", "/lab", "/projects", "/workshop", "/workshop/repair", "/workshop/build", "/turn", "/tracks", "/classes", "/components", "/finder", "/community", "/serial", "/mcp", "/about", "/privacy", "/terms"];
export const INDEXED_PAGES = MAKER ? PAGES.filter((p) => !isFullOnly(p)) : PAGES;
