import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MAX_PAGES, NEVER_CACHE, STATIC_PREFIXES, SW_VERSION, assetUrls, classify, liteFrom } from "../lib/offline.ts";

const sw = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
const constant = (name: string) => {
  const m = new RegExp(`const ${name} = (.+);`).exec(sw);
  assert.ok(m, `public/sw.js defines ${name}`);
  return JSON.parse(m[1]!) as unknown;
};

test("public/sw.js uses the same cache rules as lib/offline.ts", () => {
  assert.deepEqual(constant("NEVER_CACHE"), NEVER_CACHE);
  assert.deepEqual(constant("STATIC_PREFIXES"), STATIC_PREFIXES);
  assert.equal(constant("SW_VERSION"), SW_VERSION);
  assert.equal(constant("MAX_PAGES"), MAX_PAGES);
});

test("the service worker never stores personal pages, API calls or other sites", () => {
  const o = "https://ropros.example";
  for (const p of ["/api/progress", "/profile", "/profile/edit", "/admin", "/team-hub", "/team-hub/portfolio?team=1", "/classes", "/class", "/shopping", "/makers/nabi", "/sw.js"]) {
    assert.equal(classify(o + p, o, "GET", true), "skip", p);
  }
  assert.equal(classify("https://x.supabase.co/rest/v1/users", o, "GET", false), "skip");
  assert.equal(classify(o + "/ftc/l1-sensors", o, "POST", true), "skip");
  assert.equal(classify(o + "/ftc/videos/l1-sensors.en.mp4", o, "GET", false), "skip", "videos only when saved");
  assert.equal(classify(o + "/ftc/videos/l1-sensors.jpg", o, "GET", false), "static");
  assert.equal(classify(o + "/_next/static/chunks/app.js", o, "GET", false), "static");
  assert.equal(classify(o + "/ftc/l1-sensors", o, "GET", true), "page");
  assert.equal(classify(o + "/profiles-are-not-profile", o, "GET", true), "page");
  assert.equal(classify(o + "/ftc/l1-sensors", o, "GET", false), "skip", "only navigations are stored as pages");
});

test("saved pages bring the scripts and styles they load", () => {
  const html = `<link href="/_next/static/css/a1.css"/><script src="/_next/static/chunks/main-9f.js" async></script><script src="/_next/static/chunks/main-9f.js"></script><img src="https://cdn.example/x.png">`;
  assert.deepEqual(assetUrls(html), ["/_next/static/css/a1.css", "/_next/static/chunks/main-9f.js"]);
});

test("Lite mode: the learner's choice wins, otherwise Save-Data or 2G turns it on", () => {
  assert.equal(liteFrom("1", { effectiveType: "4g" }), true);
  assert.equal(liteFrom("0", { saveData: true }), false);
  assert.equal(liteFrom(null, { saveData: true }), true);
  assert.equal(liteFrom(null, { effectiveType: "slow-2g" }), true);
  assert.equal(liteFrom(null, { effectiveType: "3g" }), false);
  assert.equal(liteFrom(null, undefined), false);
});

test("the CSP lets the site register its own service worker, and sw.js is never served stale", () => {
  assert.match(readFileSync(new URL("../proxy.ts", import.meta.url), "utf8"), /worker-src 'self'/);
  assert.match(readFileSync(new URL("../next.config.ts", import.meta.url), "utf8"), /source: "\/sw\.js".*no-cache/);
});
