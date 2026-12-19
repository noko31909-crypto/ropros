"use client";

import { useEffect } from "react";
import { LITE_KEY, liteFrom } from "@/lib/offline";

type Conn = { saveData?: boolean; effectiveType?: string };

/** Reads the learner's Lite mode choice (or Save-Data / 2G) once, before the page's own effects run. */
export function readLite(): boolean {
  let stored: string | null = null;
  try { stored = localStorage.getItem(LITE_KEY); } catch { /* storage blocked */ }
  return liteFrom(stored, (navigator as Navigator & { connection?: Conn }).connection);
}

export function applyLite(on: boolean) {
  if (on) document.documentElement.dataset.lite = "1";
  else delete document.documentElement.dataset.lite;
}

/** Registers the service worker in production and applies Lite mode. Placed first in <body> so it runs before page effects. */
export function OfflineBoot() {
  useEffect(() => {
    applyLite(readLite());
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => { /* offline support is optional */ });
  }, []);
  return null;
}
