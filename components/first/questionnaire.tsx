"use client";

import { useState } from "react";
import Link from "next/link";
import { clsx } from "clsx";
import { ArrowRight, ExternalLink } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { firstMessages } from "@/lib/i18n/messages/first";
import { OFFICIAL } from "@/lib/ftc/official";
import { recommend, type Answers, type RecKey } from "@/lib/first/recommend";

const HREF: Record<RecKey, string> = {
  lab: "/lab", projects: "/projects?category=robotics", level1: "/ftc#level-1", level2: "/ftc#level-2", level3: "/ftc#level-3",
  search: OFFICIAL.teamSearch, getStarted: OFFICIAL.getStarted, clubKit: "/first/club-kit", help: "#help", level5: "/ftc#level-5",
};

/** Four questions, answered in the browser only; nothing is sent or stored. */
export function Questionnaire() {
  const t = useMessages(firstMessages);
  const [a, setA] = useState<Answers>({});
  const keys = ["who", "exp", "team", "goal"] as const;
  const done = keys.every((k) => a[k]);
  const recs = done ? recommend(a) : [];
  return (
    <div>
      <div className="grid gap-5 md:grid-cols-2">
        {keys.map((k) => (
          <fieldset key={k}>
            <legend className="font-semibold text-fg">{t.q[k].label}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {t.q[k].choices.map((c) => (
                <label key={c.id} className={clsx("inline-flex min-h-10 cursor-pointer items-center rounded-full border px-4 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent",
                  a[k] === c.id ? "border-accent bg-accent-soft text-fg" : "border-line text-fg-muted hover:text-fg")}>
                  <input type="radio" name={k} value={c.id} className="sr-only" checked={a[k] === c.id} onChange={() => setA((s) => ({ ...s, [k]: c.id }))} />
                  {c.label}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      {done && (
        <div className="mt-8" aria-live="polite">
          <h3 className="text-lg font-semibold text-fg">{t.recTitle}</h3>
          <ol className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {recs.map((r, i) => {
              const href = HREF[r];
              const external = href.startsWith("http");
              const body = (
                <>
                  <span className="font-mono text-xs text-accent">{i + 1}</span>
                  <span className="mt-1 flex items-center gap-1.5 font-semibold text-fg group-hover:text-accent">{t.rec[r].title}
                    {external ? <ExternalLink className="h-3.5 w-3.5" aria-hidden /> : <ArrowRight className="h-4 w-4" aria-hidden />}</span>
                  <span className="mt-1 text-sm text-fg-muted">{t.rec[r].body}</span>
                </>
              );
              const cls = "group flex h-full flex-col rounded-2xl border border-line bg-ink-900 p-4 hover:border-accent/40";
              return <li key={r}>{external ? <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{body}</a> : <Link href={href} className={cls}>{body}</Link>}</li>;
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
