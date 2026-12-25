/* ropros service worker: pages network-first with an offline fallback, static files cache-first,
   saved lessons from their own cache. Constants must match lib/offline.ts (tests/offline.test.ts). */
const SW_VERSION = "v1";
const CACHE_PAGES = `ropros-pages-${SW_VERSION}`;
const CACHE_STATIC = `ropros-static-${SW_VERSION}`;
const CACHE_SAVED = "ropros-saved";
const OFFLINE_URL = "/offline";
const NEVER_CACHE = ["/api/", "/auth/", "/profile", "/admin", "/team-hub", "/classes", "/class", "/shopping", "/makers/", "/sw.js"];
const STATIC_PREFIXES = ["/_next/static/", "/switch/", "/switch.webp", "/fonts/", "/ftc/videos/", "/lab/videos/", "/intro/"];
const MAX_PAGES = 60;

function classify(url, origin, method, isNavigation) {
  if (method !== "GET") return "skip";
  let u;
  try { u = new URL(url); } catch { return "skip"; }
  if (u.origin !== origin) return "skip";
  const p = u.pathname;
  if (NEVER_CACHE.some((x) => { const base = x.replace(/\/$/, ""); return p === base || p.startsWith(`${base}/`); })) return "skip";
  if (/\.mp4$/i.test(p)) return "skip";
  if (STATIC_PREFIXES.some((x) => p.startsWith(x))) return "static";
  return isNavigation ? "page" : "skip";
}

function assetUrls(html) {
  return [...new Set(html.match(/\/_next\/static\/[A-Za-z0-9/_.~%-]+/g) || [])];
}

async function precacheOffline() {
  const res = await fetch(OFFLINE_URL, { credentials: "same-origin" });
  if (!res.ok) return;
  const html = await res.clone().text();
  await (await caches.open(CACHE_PAGES)).put(OFFLINE_URL, res);
  const st = await caches.open(CACHE_STATIC);
  await Promise.all(assetUrls(html).map((u) => st.add(u).catch(() => {})));
}

self.addEventListener("install", (e) => {
  e.waitUntil(precacheOffline().catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const keep = new Set([CACHE_PAGES, CACHE_STATIC, CACHE_SAVED]);
    for (const k of await caches.keys()) if (k.startsWith("ropros-") && !keep.has(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function trimPages() {
  const c = await caches.open(CACHE_PAGES);
  const keys = (await c.keys()).filter((r) => new URL(r.url).pathname !== OFFLINE_URL);
  for (const r of keys.slice(0, Math.max(0, keys.length - MAX_PAGES))) await c.delete(r);
}

/** A saved video answered with the byte range the player asked for. */
async function rangeResponse(req, res) {
  const range = req.headers.get("range");
  if (!range) return res;
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const start = m && m[1] ? Number(m[1]) : 0;
  const end = m && m[2] ? Math.min(Number(m[2]), buf.byteLength - 1) : buf.byteLength - 1;
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: { "Content-Type": res.headers.get("Content-Type") || "video/mp4", "Content-Range": `bytes ${start}-${end}/${buf.byteLength}`, "Content-Length": String(end - start + 1), "Accept-Ranges": "bytes" },
  });
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const kind = classify(req.url, self.location.origin, req.method, req.mode === "navigate");
  const path = req.method === "GET" ? new URL(req.url).pathname : "";

  if (kind === "skip") {
    // Videos the learner saved are played from the saved cache; everything else goes straight to the network.
    if (req.method === "GET" && /\.mp4$/i.test(path) && new URL(req.url).origin === self.location.origin) {
      e.respondWith((async () => {
        const hit = await (await caches.open(CACHE_SAVED)).match(path);
        return hit ? rangeResponse(req, hit) : fetch(req);
      })());
    }
    return;
  }

  if (kind === "static") {
    e.respondWith((async () => {
      const hit = (await caches.match(req, { ignoreSearch: false })) || (await (await caches.open(CACHE_SAVED)).match(path));
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok && res.type === "basic") (await caches.open(CACHE_STATIC)).put(req, res.clone()).catch(() => {});
      return res;
    })());
    return;
  }

  // Pages: network first, then a saved or earlier copy, then the offline page.
  e.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res.ok && res.type === "basic" && !res.redirected) {
        const c = await caches.open(CACHE_PAGES);
        c.put(path, res.clone()).then(trimPages).catch(() => {});
      }
      return res;
    } catch {
      const saved = await (await caches.open(CACHE_SAVED)).match(path);
      if (saved) return saved;
      const seen = await (await caches.open(CACHE_PAGES)).match(path);
      if (seen) return seen;
      return (await (await caches.open(CACHE_PAGES)).match(OFFLINE_URL)) || new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } });
    }
  })());
});
