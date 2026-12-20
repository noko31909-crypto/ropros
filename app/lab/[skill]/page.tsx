import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronLeft } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SaveOffline } from "@/components/offline/save-offline";
import { Practice } from "@/components/lab/practice";
import { SwitchSays } from "@/components/lab/switch-says";
import { LabWidgetView } from "@/components/lab/widgets";
import { getLocale } from "@/lib/i18n/server";
import { labMessages } from "@/lib/i18n/messages/lab";
import { LAB_SKILLS, labSkill } from "@/content/lab/skills";
import { getProject } from "@/lib/projects";

type Props = { params: Promise<{ skill: string }> };

export function generateStaticParams() {
  return LAB_SKILLS.map((s) => ({ skill: s.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = labSkill((await params).skill);
  const locale = await getLocale();
  return s ? { title: `${s.title[locale]} · ${labMessages[locale].title}`, description: s.tagline[locale] } : {};
}

export default async function LabSkillPage({ params }: Props) {
  const skill = labSkill((await params).skill);
  if (!skill) notFound();
  const locale = await getLocale();
  const t = labMessages[locale];
  const n = LAB_SKILLS.indexOf(skill) + 1;
  const questions = skill.questions.map((q) => ({
    id: q.id, prompt: q.prompt[locale], code: q.code,
    options: q.options.map((o) => ({ text: o.text[locale], ok: Boolean(o.ok), why: o.why[locale] })),
  }));
  const unlocks = skill.unlocks.flatMap((slug) => { const p = getProject(slug); return p ? [{ slug, title: p.title[locale] }] : []; });

  return (
    <Container className="py-8 sm:py-12">
      <Link href="/lab" className="-my-2 inline-flex min-h-10 items-center gap-1 text-sm text-fg-subtle hover:text-fg">
        <ChevronLeft className="h-4 w-4" aria-hidden />{t.back}
      </Link>
      <div className="mt-4 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="font-mono text-sm text-accent">{String(n).padStart(2, "0")} / {String(LAB_SKILLS.length).padStart(2, "0")}</p>
          <h1 className="mt-2 text-[2rem] font-semibold leading-tight tracking-tight text-fg sm:text-5xl">{skill.title[locale]}</h1>
          <p className="mt-3 max-w-2xl text-lg text-fg-muted">{skill.tagline[locale]}</p>
        </div>
        <SwitchSays pose="think" alt={t.altThink} className="max-w-md">{t.say.skill}</SwitchSays>
      </div>

      <section id="video" aria-labelledby="video-title" className="mt-10 scroll-mt-24">
        <h2 id="video-title" className="text-xl font-semibold text-fg">{t.video}</h2>
        <p className="mt-1 text-sm text-fg-muted">{t.videoNote}</p>
        <video controls playsInline preload="none" poster={`/lab/videos/${skill.id}.jpg`} src={`/lab/videos/${skill.id}.${locale}.mp4`}
          className="mt-4 aspect-video w-full max-w-4xl rounded-[28px] border border-line bg-ink-900" aria-label={`${t.video}: ${skill.title[locale]}`} />
        <div className="mt-4"><SaveOffline items={[{ path: `/lab/${skill.id}`, title: skill.title[locale], posters: [`/lab/videos/${skill.id}.jpg`], videos: [`/lab/videos/${skill.id}.${locale}.mp4`] }]} /></div>
      </section>

      <section aria-labelledby="lessons" className="mt-10">
        <h2 id="lessons" className="sr-only">{t.lessons}</h2>
        <ol className="grid gap-4 lg:grid-cols-3">
          {skill.lessons.map((ls, i) => (
            <li key={ls.id} className={ls.widget ? "lg:col-span-3" : undefined}>
              <article className="h-full rounded-[28px] border border-line bg-ink-850 p-5 sm:p-6">
                <p className="font-mono text-xs text-fg-subtle">{t.lessonOf(i + 1, skill.lessons.length)}</p>
                <h3 className="mt-2 text-xl font-semibold text-fg">{ls.title[locale]}</h3>
                <p className="mt-2 leading-relaxed text-fg-muted">{ls.body[locale]}</p>
                {ls.link && (
                  <Link href={ls.link.href} className="mt-3 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-accent hover:text-accent-hover">
                    {ls.link.label[locale]}<ArrowRight className="h-4 w-4" aria-hidden />
                  </Link>
                )}
                {ls.widget && <LabWidgetView kind={ls.widget} />}
              </article>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-10"><Practice skill={skill.id} questions={questions} unlocks={unlocks} /></div>
    </Container>
  );
}
