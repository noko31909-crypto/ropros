import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { TRACKS, trackBySlug, tracksForGuide, tracksSeedSql } from "../lib/tracks.ts";
import { allGuideSlugs, getGuide } from "../lib/guides.ts";

test("every track is well formed: slug, bonus, three languages, 3 to 10 different guides", () => {
  const slugs = new Set<string>();
  for (const t of TRACKS) {
    assert.match(t.slug, /^[a-z0-9-]{3,64}$/, t.slug);
    assert.ok(!slugs.has(t.slug), `duplicate track ${t.slug}`);
    slugs.add(t.slug);
    assert.ok(Number.isInteger(t.bonus) && t.bonus >= 50 && t.bonus <= 1000, `${t.slug}: bonus ${t.bonus}`);
    for (const lang of ["en", "ru", "kk"] as const) {
      assert.ok(t.title[lang].trim().length > 0 && t.title[lang].length <= 60, `${t.slug}: title ${lang}`);
      assert.ok(t.summary[lang].trim().length > 0 && t.summary[lang].length <= 220, `${t.slug}: summary ${lang}`);
    }
    assert.ok(t.guides.length >= 3 && t.guides.length <= 10, `${t.slug}: ${t.guides.length} guides`);
    assert.equal(new Set(t.guides).size, t.guides.length, `${t.slug}: a guide is listed twice`);
  }
});

test("every guide in a track exists", () => {
  const known = new Set(allGuideSlugs());
  for (const t of TRACKS) for (const g of t.guides) assert.ok(known.has(g) && getGuide(g), `${t.slug}: unknown guide ${g}`);
});

test("a guide knows its tracks and its place in them", () => {
  const first = TRACKS[0]!;
  assert.equal(trackBySlug(first.slug), first);
  assert.equal(trackBySlug("no-such-track"), undefined);
  assert.deepEqual(tracksForGuide(first.guides[1]!).find((x) => x.track === first)?.step, 2);
  assert.deepEqual(tracksForGuide("no-such-guide"), []);
});

test("the tracks seed for the database is up to date (run scripts/tracks-seed.ts)", () => {
  const file = fs.readFileSync(new URL("../supabase/dashboard/10e_tracks_seed.sql", import.meta.url), "utf8");
  assert.equal(file, tracksSeedSql());
});

test("the tracks seed keeps the SQL editor rules: comments without quotes or semicolons, one dollar tag", () => {
  const sql = tracksSeedSql();
  for (const line of sql.split("\n").filter((l) => l.trim().startsWith("--"))) assert.doesNotMatch(line, /['";]/, line);
  assert.equal(sql.match(/\$tracks_check\$/g)?.length, 2);
  assert.ok(!/'/.test(TRACKS.map((t) => t.slug + t.guides.join("")).join("")), "slugs need no quoting");
});
