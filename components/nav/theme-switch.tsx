"use client";

import { Moon, Sun } from "lucide-react";
import { useLocale } from "@/components/i18n/locale-provider";

export function ThemeSwitch() {
  const { locale } = useLocale();
  const label = { en: "Switch theme", ru: "Сменить тему", kk: "Тақырыпты ауыстыру" }[locale];
  function toggle() {
    const root = document.documentElement;
    const theme = root.dataset.theme === "graphite" ? "workshop" : "graphite";
    root.dataset.theme = theme;
    document.cookie = `theme=${theme}; path=/; max-age=31536000; samesite=lax`;
  }
  return (
    <button type="button" onClick={toggle} title={label} aria-label={label}
      className="grid size-11 place-items-center rounded-lg text-fg-muted hover:bg-ink-800">
      <Moon aria-hidden className="size-5 [[data-theme=graphite]_&]:hidden" />
      <Sun aria-hidden className="hidden size-5 [[data-theme=graphite]_&]:block" />
    </button>
  );
}
