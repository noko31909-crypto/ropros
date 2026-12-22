/**
 * Checks a running maker edition (NEXT_PUBLIC_EDITION=maker): follows every internal link in three languages and fails
 * when a page is broken, mentions FTC, FLL or FIRST, or links to a section only the full edition has.
 *   node --experimental-strip-types scripts/check-maker.ts http://localhost:3000
 */
import { FULL_ONLY, isFullOnly } from "../lib/edition.ts";

const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const BANNED = /\b(FTC|FLL|FIRST|BIOGLOW|BIOBUZZ|24881)\b|Quattuor/;
const problems: string[] = [];
const get = (path: string, lang: string) => fetch(base + path, { headers: { cookie: `lang=${lang}` }, redirect: "manual", signal: AbortSignal.timeout(30_000) });

for (let i = 0; ; i++) {
  try { await fetch(base); break; } catch (e) { if (i === 60) throw e; await new Promise((r) => setTimeout(r, 500)); }
}

/** What a reader or a search engine sees: text, titles, alt and description attributes, without scripts and styles. */
const visible = (html: string) => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, " ");

async function crawl(lang: string): Promise<number> {
  const seen = new Set<string>(["/", "/offline", "/about", "/sitemap.xml"]), queue = [...seen];
  let count = 0;
  const visit = async (path: string) => {
    const res = await get(path, lang);
    count++;
    if (res.status !== 200) { problems.push(`${lang} ${path}: ${res.status}`); return; }
    const html = visible(await res.text()), hit = BANNED.exec(html);
    if (hit) problems.push(`${lang} ${path}: …${html.slice(Math.max(0, hit.index - 60), hit.index + 40).replace(/\s+/g, " ")}…`);
    for (const [, href] of html.matchAll(/(?:href="|<loc>)([^"<]+)/g)) {
      const u = new URL(href!.replace(/&amp;/g, "&"), base);
      if (u.origin !== base) continue;
      if (isFullOnly(u.pathname)) { problems.push(`${lang} ${path} links to ${u.pathname}`); continue; }
      if (u.pathname.startsWith("/_next/") || /\.\w+$/.test(u.pathname) || seen.has(u.pathname)) continue;
      // Guides are the same pages in each language: all of them in English, a sample in the others.
      if (lang !== "en" && u.pathname.startsWith("/projects/") && [...seen].filter((x) => x.startsWith("/projects/")).length >= 20) continue;
      seen.add(u.pathname);
      queue.push(u.pathname);
    }
  };
  while (queue.length) await Promise.all(queue.splice(0, 6).map(visit));
  return count;
}

const counts: number[] = [];
for (const lang of ["en", "ru", "kk"]) counts.push(await crawl(lang));
for (const path of FULL_ONLY) {
  const { status } = await get(path, "en");
  if (status !== 404) problems.push(`${path}: ${status}, expected 404`);
}
console.log(`checked ${counts.join(" + ")} pages (en + ru + kk)`);
if (counts[0]! < 100) problems.push("too few pages were found");
for (const p of [...new Set(problems)].slice(0, 60)) console.log(`- ${p}`);
process.exit(problems.length ? 1 : 0);
