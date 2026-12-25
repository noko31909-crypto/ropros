import { test } from "node:test";
import assert from "node:assert/strict";
import { MAKER, isFullOnly } from "../lib/edition.ts";
import { GUIDE_CATALOG } from "../content/guides/catalog.ts";
import { LAB_SKILLS } from "../content/lab/skills.ts";

test("the default build is the full edition", () => assert.equal(MAKER, false));

test("only the FTC, FLL and FIRST sections are left out of the maker edition", () => {
  for (const p of ["/ftc", "/ftc/l1-sensors", "/fll/simulator", "/first/kazakhstan#x", "/team-hub/portfolio?team=1", "/teams", "/impact", "/api/admin/ftc-teams/sync"]) assert.ok(isFullOnly(p), p);
  for (const p of ["/", "/lab", "/projects/four-wheel-drive-rover", "/workshop/repair", "/finder", "/community", "/api/finder", "/connected", "/firstaid", "/classes", "/class", "/api/class/session"]) assert.ok(!isFullOnly(p), p);
});

test("guide cards and Switch Lab lessons, which both editions share, do not mention FTC or FIRST", () => {
  for (const x of [...GUIDE_CATALOG, ...LAB_SKILLS]) assert.doesNotMatch(JSON.stringify(x), /\b(FTC|FLL|FIRST)\b|24881/);
});
