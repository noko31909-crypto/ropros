"use client";

import Link from "next/link";
import { clsx } from "clsx";
import { Check } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { labMessages } from "@/lib/i18n/messages/lab";
import { MASTERED } from "@/content/lab/skills";
import { useLabProgress } from "./use-lab-progress";

export type BoardSkill = { id: string; title: string; tagline: string };

/** The skill board: pads on a circuit trace, lit by mastery. */
export function SkillBoard({ skills, start = 0 }: { skills: BoardSkill[]; start?: number }) {
  const t = useMessages(labMessages);
  const { progress } = useLabProgress();
  return (
    <ol className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <span aria-hidden className="pointer-events-none absolute bottom-6 left-[27px] top-6 w-0.5 bg-gradient-to-b from-accent/60 via-[#a43ade]/50 to-[#d993ff]/30 sm:hidden" />
      {skills.map((s, i) => {
        const p = progress[s.id]?.p ?? 0;
        const pct = Math.round(p * 100);
        const lit = p >= MASTERED;
        const deg = Math.round(p * 360);
        return (
          <li key={s.id} className="relative">
            <Link href={`/lab/${s.id}`}
              className={clsx("group flex h-full items-start gap-4 rounded-[28px] border bg-ink-850 p-4 transition-colors hover:border-accent/50 sm:flex-col sm:p-6",
                lit ? "border-accent/50 shadow-[0_0_30px_-8px_rgba(167,139,250,.45)]" : "border-line")}>
              <span className="relative inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full"
                style={{ background: `conic-gradient(#a78bfa ${deg}deg, #26262e ${deg}deg)` }} aria-hidden>
                <span className={clsx("inline-flex h-11 w-11 items-center justify-center rounded-full font-mono text-sm font-semibold",
                  lit ? "bg-accent text-ink-950" : "bg-ink-900 text-fg")}>
                  {lit ? <Check className="h-5 w-5" /> : String(start + i + 1).padStart(2, "0")}
                </span>
              </span>
              <span className="min-w-0">
                <span className="block text-lg font-semibold leading-snug text-fg group-hover:text-accent">{s.title}</span>
                <span className="mt-1 block text-sm text-fg-muted">{s.tagline}</span>
                <span className="mt-3 block font-mono text-xs text-fg-subtle">{lit ? t.mastered : pct > 0 ? t.mastery(pct) : t.start}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
