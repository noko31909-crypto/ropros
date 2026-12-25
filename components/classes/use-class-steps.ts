"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fitTicks } from "@/lib/classes/schemas";
import { hasClass, loadSession } from "./session";

type State = { status: "checking" | "off" } | { status: "on"; className: string; ticks: boolean[]; failed: boolean };

/**
 * The step ticks of a student whose class has this guide. They come from the class and go to the class, never from
 * local storage: on a shared school computer the ticks of the previous student must not become this student's progress.
 */
export function useClassSteps(slug: string, steps: number): { state: State; save: (ticks: boolean[]) => void } {
  const [state, setState] = useState<State>({ status: "checking" });
  const sending = useRef(false);
  const next = useRef<boolean[] | null>(null);

  useEffect(() => {
    if (!hasClass()) { setState({ status: "off" }); return; }
    let cancelled = false;
    setState({ status: "checking" });
    loadSession().then((s) => {
      if (cancelled) return;
      const g = s?.guides.find((x) => x.slug === slug);
      setState(s && g ? { status: "on", className: s.class, ticks: fitTicks(g.ticks, steps), failed: false } : { status: "off" });
    }, () => { if (!cancelled) setState({ status: "off" }); });
    return () => { cancelled = true; };
  }, [slug, steps]);

  const save = useCallback((ticks: boolean[]) => {
    setState((s) => (s.status === "on" ? { ...s, ticks, failed: false } : s));
    next.current = ticks;
    if (sending.current) return;   // the loop below picks up the latest ticks, so requests never overtake each other
    sending.current = true;
    void (async () => {
      while (next.current) {
        const body = JSON.stringify({ slug, ticks: next.current });
        next.current = null;
        let ok = false;
        try { ok = (await fetch("/api/class/steps", { method: "POST", headers: { "Content-Type": "application/json" }, body })).ok; } catch { /* offline */ }
        if (!ok && !next.current) setState((s) => (s.status === "on" ? { ...s, failed: true } : s));
      }
      sending.current = false;
    })();
  }, [slug]);

  return { state, save };
}
