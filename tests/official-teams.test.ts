import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { apiSeason, isRegionTeam, mergeTeams, parseRegionEvents, parseTeamPage } from "../lib/ftc/events-schema.ts";
import { SEASON } from "../lib/ftc/official.ts";

const fixture = (name: string): unknown => JSON.parse(readFileSync(new URL(`./fixtures/ftc-api/${name}`, import.meta.url), "utf8"));

test("a team page keeps the documented fields, trims text and drops malformed rows", () => {
  const page = parseTeamPage(fixture("teams-page.json"));
  assert.equal(page.pageTotal, 2);
  assert.equal(page.dropped, 2);
  assert.deepEqual(page.teams.map((t) => t.team_number), [99901, 99902, 99903]);
  const [one, two, three] = page.teams;
  if (!one || !two || !three) throw new Error("expected three teams");
  assert.deepEqual(one, {
    team_number: 99901, name_short: "Fixture One", name_full: "Fixture School & Fixture Club", city: "Almaty",
    state_prov: "Almaty", country: "Kazakhstan", rookie_year: 2024,
  });
  assert.equal(two.name_short, "Fixture Two");
  assert.equal(two.name_full, null);
  assert.equal(three.rookie_year, null, "an impossible rookie year is dropped");
  assert.ok(!("schoolName" in one), "unknown fields are not kept");
});

test("text is cut to the database column limits", () => {
  const long = "x".repeat(500);
  const [t] = parseTeamPage({ teams: [{ teamNumber: 1, nameShort: long, nameFull: long, city: long, stateProv: long, country: long }], pageTotal: 1 }).teams;
  if (!t) throw new Error("expected a team");
  assert.deepEqual([t.name_short?.length, t.name_full?.length, t.city?.length, t.state_prov?.length, t.country?.length], [120, 300, 80, 80, 80]);
});

test("a response that is not the documented shape throws", () => {
  assert.throws(() => parseTeamPage({ teams: "nope" }));
  assert.throws(() => parseRegionEvents({ events: 5 }, "KZ"));
  assert.equal(parseTeamPage({ teams: null }).teams.length, 0);
});

test("only Kazakhstan events and teams are kept", () => {
  assert.deepEqual(parseRegionEvents(fixture("events.json"), "KZ").map((e) => e.code), ["KZFIX1", "KZFIX2"]);
  const teams = parseTeamPage(fixture("teams-page.json")).teams;
  assert.deepEqual(teams.filter((t) => isRegionTeam(t, "KZ")).map((t) => t.team_number), [99901, 99902]);
});

test("teams from several sources are merged once per number, in order", () => {
  const a = { team_number: 5, name_short: "A", name_full: null, city: null, state_prov: null, country: null, rookie_year: null };
  const b = { ...a, team_number: 2, name_short: "B" };
  const merged = mergeTeams([[a, b], [{ ...a, name_short: "later" }]]);
  assert.deepEqual(merged.map((t) => `${t.team_number}:${t.name_short}`), ["2:B", "5:A"]);
});

test("the sync season comes from the season name", () => {
  assert.equal(apiSeason("2026-2027"), 2026);
  assert.equal(apiSeason(SEASON.name), Number(SEASON.name.slice(0, 4)));
});

/* ---------- Team Hub: find your team by name ---------- */
import { searchPattern } from "../lib/team/official-search.ts";

test("team search turns what was typed into a safe ilike pattern", () => {
  assert.equal(searchPattern("Quattuor"), "%Quattuor%");
  assert.equal(searchPattern("  quat   tuor "), "%quat tuor%");
  assert.equal(searchPattern("100%_\\"), "%100\\%\\_\\\\%");
  assert.equal(searchPattern("a*b"), "%a b%");
  assert.equal(searchPattern("x"), null);
  assert.equal(searchPattern("7"), "%7%");
  assert.equal(searchPattern(""), null);
  assert.equal(searchPattern("a".repeat(200))!.length, 62);
});
