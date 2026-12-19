import { CACHE_SAVED, SAVED_INDEX_KEY, assetUrls, type SavedEntry } from "@/lib/offline";

/** Browser-side storage for saved lessons: files in Cache Storage, a small index in localStorage. */
export const offlineSupported = () => typeof window !== "undefined" && "caches" in window && "serviceWorker" in navigator;

export function readIndex(): Record<string, SavedEntry> {
  try {
    const v = JSON.parse(localStorage.getItem(SAVED_INDEX_KEY) ?? "{}") as unknown;
    return v && typeof v === "object" ? (v as Record<string, SavedEntry>) : {};
  } catch { return {}; }
}
function writeIndex(i: Record<string, SavedEntry>) {
  try { localStorage.setItem(SAVED_INDEX_KEY, JSON.stringify(i)); } catch { /* storage full or blocked */ }
}

async function put(cache: Cache, url: string): Promise<{ bytes: number; text?: string }> {
  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok || res.type !== "basic") throw new Error(`fetch ${url} ${res.status}`);
  const isHtml = (res.headers.get("Content-Type") ?? "").includes("text/html");
  const body = await res.clone().blob();
  await cache.put(url, res);
  return { bytes: body.size, text: isHtml ? await body.text() : undefined };
}

export type SavePage = { path: string; title: string; files: string[] };

/** Saves pages, the scripts and styles they load, and extra files (posters, optional videos). */
export async function savePages(pages: SavePage[]): Promise<void> {
  const cache = await caches.open(CACHE_SAVED);
  const index = readIndex();
  for (const p of pages) {
    const page = await put(cache, p.path);
    const files = new Set(p.files);
    for (const a of assetUrls(page.text ?? "")) files.add(a);
    let bytes = page.bytes;
    for (const f of files) bytes += (await put(cache, f).catch(() => ({ bytes: 0 }))).bytes;
    index[p.path] = { path: p.path, title: p.title, savedAt: new Date().toISOString(), files: [...files], bytes };
  }
  writeIndex(index);
}

/** Removes a saved page and the files no other saved page needs. */
export async function removePage(path: string): Promise<void> {
  const cache = await caches.open(CACHE_SAVED);
  const index = readIndex();
  const entry = index[path];
  delete index[path];
  const stillUsed = new Set(Object.values(index).flatMap((e) => e.files));
  await cache.delete(path);
  for (const f of entry?.files ?? []) if (!stillUsed.has(f)) await cache.delete(f);
  writeIndex(index);
}

/** Entries whose page is really in the cache (storage can be cleared by the browser). */
export async function savedEntries(): Promise<SavedEntry[]> {
  const cache = await caches.open(CACHE_SAVED);
  const out: SavedEntry[] = [];
  for (const e of Object.values(readIndex())) if (await cache.match(e.path)) out.push(e);
  return out.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

/** Total size of files reached by HEAD requests, or null when the server does not say. */
export async function sizeOf(urls: string[]): Promise<number | null> {
  let total = 0;
  for (const u of urls) {
    const r = await fetch(u, { method: "HEAD" }).catch(() => null);
    const n = Number(r?.headers.get("Content-Length"));
    if (!r?.ok || !Number.isFinite(n) || n <= 0) return null;
    total += n;
  }
  return total;
}

export const mb = (bytes: number) => (bytes / 1_048_576).toFixed(bytes < 10_485_760 ? 1 : 0);
