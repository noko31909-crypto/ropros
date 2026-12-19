import { ftcLesson } from "@/content/ftc";
import { isLocale } from "@/lib/i18n/config";
import { getLocale } from "@/lib/i18n/server";
import { lessonMarkdown, levelMarkdown } from "@/lib/ftc/plan-data";

/** Markdown downloads: /ftc/teach/download/<lesson-id>.md or /ftc/teach/download/level-<n>.md, in ?lang= or the site language. */
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const file = (await params).file;
  const lang = new URL(req.url).searchParams.get("lang");
  const locale = isLocale(lang) ? lang : await getLocale();
  const m = /^(?:level-([1-5])|(l[1-5]-[a-z0-9-]{2,40}))\.md$/.exec(file);
  let body: string | null = null;
  if (m?.[1]) body = levelMarkdown(Number(m[1]), locale);
  else if (m?.[2]) { const lesson = ftcLesson(m[2]); body = lesson ? lessonMarkdown(lesson, locale) : null; }
  if (!body) return new Response("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  return new Response(body, {
    headers: {
      "content-type": "text/markdown; charset=utf-8",
      "content-disposition": `attachment; filename="ropros-${file.replace(/\.md$/, "")}-${locale}.md"`,
      "x-content-type-options": "nosniff",
    },
  });
}
