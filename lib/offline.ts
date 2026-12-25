/**
 * Offline rules shared by the service worker (public/sw.js keeps an exact copy of these constants;
 * tests/offline.test.ts checks they match) and the "Save for offline" buttons.
 */
export const SW_VERSION = "v1";
export const CACHE_PAGES = `ropros-pages-${SW_VERSION}`;
export const CACHE_STATIC = `ropros-static-${SW_VERSION}`;
/** Saved lessons live in their own cache, kept across service worker updates. */
export const CACHE_SAVED = "ropros-saved";
export const OFFLINE_URL = "/offline";

/** Personal or live pages and endpoints: never stored, always from the network. */
export const NEVER_CACHE = ["/api/", "/auth/", "/profile", "/admin", "/team-hub", "/classes", "/class", "/shopping", "/makers/", "/sw.js"];
/** Fingerprinted or rarely changing files: served from the cache first. */
export const STATIC_PREFIXES = ["/_next/static/", "/switch/", "/switch.webp", "/fonts/", "/ftc/videos/", "/lab/videos/", "/intro/"];
/** Pages kept from normal browsing (newest first); saved lessons do not count. */
export const MAX_PAGES = 60;

export type CacheKind = "skip" | "static" | "page";

/** How the service worker treats a request. Only same-origin GETs are ever stored. */
export function classify(url: string, origin: string, method: string, isNavigation: boolean): CacheKind {
  if (method !== "GET") return "skip";
  let u: URL;
  try { u = new URL(url); } catch { return "skip"; }
  if (u.origin !== origin) return "skip";
  const p = u.pathname;
  if (NEVER_CACHE.some((x) => { const base = x.replace(/\/$/, ""); return p === base || p.startsWith(`${base}/`); })) return "skip";
  if (/\.mp4$/i.test(p)) return "skip"; // videos only when the learner saves them
  if (STATIC_PREFIXES.some((x) => p.startsWith(x))) return "static";
  return isNavigation ? "page" : "skip";
}

/** Same-origin script and style files a saved page needs to render, found in its HTML. */
export function assetUrls(html: string): string[] {
  return [...new Set(html.match(/\/_next\/static\/[A-Za-z0-9/_.~%-]+/g) ?? [])];
}

export type SavedEntry = { path: string; title: string; savedAt: string; files: string[]; bytes: number };
export const SAVED_INDEX_KEY = "ropros:offline";

export const LITE_KEY = "ropros:lite";
/** Lite mode: the learner's choice wins; otherwise on for Save-Data or a 2G connection. */
export function liteFrom(stored: string | null, conn?: { saveData?: boolean; effectiveType?: string }): boolean {
  if (stored === "1") return true;
  if (stored === "0") return false;
  return Boolean(conn?.saveData) || conn?.effectiveType === "2g" || conn?.effectiveType === "slow-2g";
}
