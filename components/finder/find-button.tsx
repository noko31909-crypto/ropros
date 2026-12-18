"use client";

import { useEffect, useState } from "react";
import { clsx } from "clsx";
import { ArrowRight, Search } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { finder } from "@/lib/i18n/messages/finder";

/** Animated call-to-action: scanning bar and cycling status while loading. */
export function FindButton({ loading, disabled, onClick }: { loading: boolean; disabled?: boolean; onClick: () => void }) {
  const t = useMessages(finder);
  const PHASES = t.phases;
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (!loading) { setPhase(0); return; }
    const t = setInterval(() => setPhase((p) => (p + 1) % PHASES.length), 900);
    return () => clearInterval(t);
  }, [loading, PHASES.length]);

  const inert = disabled || loading;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={inert}
      aria-busy={loading}
      className={clsx(
        "group relative isolate inline-flex h-14 min-w-[17rem] items-center justify-center gap-3 overflow-hidden rounded-2xl px-7 text-base font-semibold transition-all duration-300",
        disabled && !loading
          ? "cursor-not-allowed bg-accent/35 text-ink-950/70"
          : "bg-accent text-ink-950 hover:bg-accent-hover",
        loading && "cursor-wait",
      )}
    >
      {/* light sweep (idle only) */}
      {/* scanning border while loading */}
      {loading && (
        <>
          <span aria-hidden className="absolute inset-0 -z-20 bg-accent opacity-90" />
          <span aria-hidden className="absolute inset-[2px] -z-10 rounded-[14px] bg-ink-900" />
          <span aria-hidden className="absolute inset-x-[2px] bottom-[2px] h-[3px] overflow-hidden rounded-b-[14px]">
            <span className="block h-full w-1/4 animate-scan bg-gradient-to-r from-transparent via-accent to-transparent" />
          </span>
        </>
      )}

      {loading ? (
        <>
          <span aria-hidden className="relative inline-flex h-5 w-5">
            <span className="absolute inset-0 animate-spin rounded-full border-2 border-accent/25 border-t-accent motion-reduce:animate-none" />
            <span className="absolute inset-[6px] animate-pulse rounded-full bg-signal motion-reduce:animate-none" />
          </span>
          <span key={phase} className="animate-fade-up text-fg">{PHASES[phase]}</span>
        </>
      ) : (
        <>
          <Search className="h-5 w-5 transition-transform duration-300 group-hover:scale-110" aria-hidden />
          {t.find}
          <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden />
        </>
      )}
      <span className="sr-only" aria-live="polite">{loading ? t.searching : ""}</span>
    </button>
  );
}
