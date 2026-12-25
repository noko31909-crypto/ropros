"use client";

import { useId, type ReactNode } from "react";
import { PROJECTS } from "@/lib/projects";
import type { Locale } from "@/lib/i18n/config";
import type { classMessages } from "@/lib/i18n/messages/classes";

export type T = (typeof classMessages)["en"];
export type RpcError = { code?: string; hint?: string | null } | null;

export const field = "mt-1 h-11 w-full rounded-xl border border-line bg-ink-900 px-3 text-fg focus:border-accent focus:outline-none";
export const card = "rounded-[28px] border border-line bg-ink-850 p-5 sm:p-6";

const TITLES = new Map(PROJECTS.map((p) => [p.slug, p.title]));
export const guideTitle = (slug: string, locale: Locale) => TITLES.get(slug)?.[locale] ?? slug;

export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm text-fg-muted">{label}</label>
      {children(id)}
      {hint && <p className="mt-1 text-xs text-fg-subtle">{hint}</p>}
    </div>
  );
}
