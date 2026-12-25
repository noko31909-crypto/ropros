import { test } from "node:test";
import assert from "node:assert/strict";
import { isCrossSiteRequest, isJsonRequest } from "../lib/request-guard.ts";
import { pageOnly } from "../lib/page-only.ts";

const req = (headers: Record<string, string>) => new Request("http://localhost/api/progress", { method: "POST", headers });

test("only an exact application/json content type counts as JSON", () => {
  assert.equal(isJsonRequest(req({ "content-type": "application/json" })), true);
  assert.equal(isJsonRequest(req({ "content-type": "application/json; charset=utf-8" })), true);
  assert.equal(isJsonRequest(req({ "content-type": "text/plain; x=application/json" })), false);
  assert.equal(isJsonRequest(req({ "content-type": "application/jsonp" })), false);
  assert.equal(isJsonRequest(req({})), false);
});

test("browser requests from other sites are refused, our own pages and non-browser clients are not", () => {
  assert.equal(isCrossSiteRequest(req({})), false);
  assert.equal(isCrossSiteRequest(req({ "sec-fetch-site": "same-origin" })), false);
  assert.equal(isCrossSiteRequest(req({ "sec-fetch-site": "same-site" })), true);
  assert.equal(isCrossSiteRequest(req({ "sec-fetch-site": "cross-site" })), true);
});

test("evidence CSV export quotes cells and neutralises spreadsheet formulas", async () => {
  const { toCsv } = await import("../lib/impact/csv.ts");
  assert.equal(toCsv([["=HYPERLINK(\"x\")", "+1", "-2", "@a", "ok \"q\"", 5, null]]), `"'=HYPERLINK(""x"")","'+1","'-2","'@a","ok ""q""","5",""`);
});

test("every page sends the baseline security headers", async () => {
  const { default: config } = await import("../next.config.ts");
  const rules = await config.headers!();
  const all = rules.find((r) => r.source === "/:path*");
  const h = new Map(all!.headers.map((x) => [x.key.toLowerCase(), x.value]));
  assert.equal(h.get("x-content-type-options"), "nosniff");
  assert.equal(h.get("x-frame-options"), "DENY");
  assert.equal(h.get("cross-origin-opener-policy"), "same-origin-allow-popups");
  assert.match(h.get("strict-transport-security") ?? "", /max-age=\d{8,}/);
  assert.match(h.get("permissions-policy") ?? "", /camera=\(\)/);
  assert.equal(config.poweredByHeader, false);
});

test("page statistics never receive the class code, a query or a sign-in code", () => {
  assert.equal(pageOnly("https://ropros.example/class#ABCD2345"), "https://ropros.example/class");
  assert.equal(pageOnly("https://ropros.example/?code=secret&next=%2Fx#t"), "https://ropros.example/");
});
