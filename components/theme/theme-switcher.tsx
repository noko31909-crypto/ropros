"use client";

import { useEffect, useState } from "react";
import { clsx } from "clsx";
import { Monitor, Moon, Sun } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { common } from "@/lib/i18n/messages/common";
import { THEMES, THEME_COOKIE, parseTheme, type Theme } from "@/lib/theme";

const ICON = { dark: Moon, light: Sun, system: Monitor } as const;

/** Dark / light / device theme. Writes the `theme` cookie and the <html data-theme> attribute; no reload. */
export function ThemeSwitcher({ className }: { className?: string }) {
  const t = useMessages(common).theme;
  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => { setTheme(parseTheme(document.documentElement.dataset.theme)); }, []);
  const pick = (v: Theme) => {
    setTheme(v);
    document.documentElement.dataset.theme = v;
    document.cookie = `${THEME_COOKIE}=${v}; path=/; max-age=31536000; samesite=lax${location.protocol === "https:" ? "; secure" : ""}`;
  };
  return (
    <div role="group" aria-label={t.label} className={clsx("inline-flex h-9 items-center rounded-lg border border-line bg-ink-900 p-0.5", className)}>
      {THEMES.map((v) => {
        const Icon = ICON[v];
        return (
          <button key={v} type="button" onClick={() => pick(v)} aria-pressed={theme === v} title={t[v]} aria-label={t[v]}
            className={clsx("inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors",
              theme === v ? "bg-ink-800 text-accent" : "text-fg-subtle hover:text-fg-muted")}>
            <Icon className="h-4 w-4" aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
