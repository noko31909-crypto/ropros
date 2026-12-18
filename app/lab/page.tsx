import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { SkillBoard } from "@/components/lab/skill-board";
import { SwitchSays } from "@/components/lab/switch-says";
import { getLocale } from "@/lib/i18n/server";
import { labMessages } from "@/lib/i18n/messages/lab";
import { LAB_SKILLS } from "@/content/lab/skills";

export async function generateMetadata(): Promise<Metadata> {
  const t = labMessages[await getLocale()];
  return { title: t.title, description: t.lead };
}

export default async function LabPage() {
  const locale = await getLocale();
  const t = labMessages[locale];
  const skills = LAB_SKILLS.map((s) => ({ id: s.id, title: s.title[locale], tagline: s.tagline[locale] }));
  return (
    <>
      <header className="relative overflow-hidden border-b border-line">
        <div className="pointer-events-none absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <div className="pointer-events-none absolute -top-40 right-0 h-96 w-[600px] max-w-full rounded-full bg-accent/10 blur-3xl" />
        <Container className="relative grid items-center gap-8 py-10 sm:py-16 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <h1 className="text-[2.4rem] font-semibold leading-tight tracking-tight text-fg sm:text-6xl">
              <span className="font-headline font-normal text-brand-gradient">{t.title}</span>
            </h1>
            <p className="mt-4 max-w-xl text-base text-fg-muted sm:text-lg">{t.lead}</p>
          </div>
          <SwitchSays pose="wave" alt={t.altWave} size="lg" className="lg:justify-end">{t.say.hello}</SwitchSays>
        </Container>
      </header>
      <Container className="py-10 sm:py-14">
        <h2 className="text-2xl font-semibold text-fg sm:text-3xl">{t.mapTitle}</h2>
        <p className="mt-2 text-fg-muted">{t.mapNote}</p>
        <div className="mt-8"><SkillBoard skills={skills} /></div>
      </Container>
    </>
  );
}
