import type { MetadataRoute } from "next";
import { allGuideSlugs } from "@/lib/guides";
import { LAB_SKILLS } from "@/content/lab/skills";
import { FTC_LESSONS } from "@/content/ftc";
import { INDEXED_PAGES, siteUrl } from "@/lib/site";
import { MAKER } from "@/lib/edition";
import { generatedSlugs } from "@/lib/workshop/bench/builds";

/** /sitemap.xml: the public pages and every guide. The language is a cookie, so each page has one URL. */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const lessons = MAKER ? [] : FTC_LESSONS;
  return [
    ...INDEXED_PAGES.map((path) => ({ url: new URL(path, base).toString(), changeFrequency: "weekly" as const, priority: path === "/" ? 1 : 0.6 })),
    ...lessons.map((l) => ({ url: new URL(`/ftc/${l.id}`, base).toString(), changeFrequency: "monthly" as const, priority: 0.7 })),
    ...lessons.map((l) => ({ url: new URL(`/ftc/teach/${l.id}`, base).toString(), changeFrequency: "monthly" as const, priority: 0.5 })),
    ...LAB_SKILLS.map((s) => ({ url: new URL(`/lab/${s.id}`, base).toString(), changeFrequency: "monthly" as const, priority: 0.7 })),
    ...allGuideSlugs().map((slug) => ({ url: new URL(`/projects/${slug}`, base).toString(), changeFrequency: "monthly" as const, priority: 0.8 })),
    ...generatedSlugs().map((slug) => ({ url: new URL(`/workshop/build/${slug}`, base).toString(), changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
