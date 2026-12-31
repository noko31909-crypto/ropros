import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GOAL, HELPERS, PAIRS, PINION_R, WHEEL_R, angleStep, flag, helperSpeed, nextHelper, shaft, shaftAngle, wheelTurns, yearsLeft } from "../lib/turn/machine.ts";
import { TurnStats, TurnStore } from "../lib/turn/schema.ts";
import { turnMessages } from "../lib/i18n/messages/turn.ts";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("ten pairs of 9 on 90 teeth need 10 billion turns", () => {
  assert.equal(GOAL, 10_000_000_000);
  assert.equal(wheelTurns(GOAL, PAIRS), 1);
  assert.equal(wheelTurns(48_213, 4), 4.8213);
  assert.ok(Math.abs(shaftAngle(2.5, 1) + Math.PI / 2) < 1e-9, "wheel 1 turns against the crank, a tenth as far");
  assert.ok(Math.abs(shaftAngle(25, 2) - Math.PI / 2) < 1e-9, "wheel 2 turns with the crank again");
});

test("neighbouring wheels mesh and the ring stays open at the bottom", () => {
  for (let k = 0; k < PAIRS; k++) {
    const a = shaft(k), b = shaft(k + 1);
    assert.ok(Math.abs(Math.hypot(a.x - b.x, a.y - b.y) - (WHEEL_R + PINION_R)) < 1e-9, `pair ${k + 1}`);
  }
  assert.ok(Math.abs(WHEEL_R / PINION_R - 90 / 9) < 1e-9);
  assert.ok(shaft(0).x < 0 && shaft(0).y > 0 && shaft(PAIRS).x > 0 && shaft(PAIRS).y > 0, "crank lower left, last wheel lower right");
});

test("the pointer angle never jumps across the seam", () => {
  assert.ok(Math.abs(angleStep(3.1, -3.1) - (2 * Math.PI - 6.2)) < 1e-9);
  assert.ok(Math.abs(angleStep(-3.1, 3.1) + (2 * Math.PI - 6.2)) < 1e-9);
  assert.equal(angleStep(1, 1), 0);
});

test("ducks are earned in order", () => {
  assert.equal(helperSpeed(0), 0);
  for (const h of HELPERS) { assert.equal(helperSpeed(h.at), h.perSecond); assert.ok(helperSpeed(h.at - 1) < h.perSecond); }
  assert.equal(nextHelper(0), HELPERS[0]);
  assert.equal(nextHelper(1e9), undefined);
});

test("the year of the bell follows today's speed and stays silent without data", () => {
  assert.equal(yearsLeft(0, 5, 3600), undefined);
  assert.equal(yearsLeft(0, 5000, 60), undefined);
  assert.ok(Math.abs(yearsLeft(0, 100_000, 43_200)! - GOAL / 200_000 / 365.25) < 1e-6);
  assert.equal(yearsLeft(GOAL + 5, 1000, 3600), 0);
});

test("flags and answers of the database", () => {
  assert.equal(flag("KZ"), "🇰🇿");
  assert.equal(flag("XX"), "🌍");
  assert.equal(flag("<b"), "🌍");
  assert.ok(TurnStats.safeParse({ total: 25, today: 25, countries: [{ c: "KZ", n: 25 }], counted: 25 }).success);
  for (const bad of [{ total: -1, today: 0, countries: [] }, { total: 1.5, today: 0, countries: [] }, { total: 1, today: 0, countries: [{ c: "kz<", n: 1 }] }, null]) assert.ok(!TurnStats.safeParse(bad).success);
  assert.ok(!TurnStore.safeParse({ mine: 5, unsent: 1e6 }).success);
});

test("every string exists in en, ru and kk", () => {
  const shape = (v: unknown, path = ""): string[] => (v && typeof v === "object" ? Object.entries(v).flatMap(([k, x]) => shape(x, `${path}.${k}`)) : [`${path}:${typeof v}`]);
  assert.deepEqual(shape(turnMessages.ru), shape(turnMessages.en));
  assert.deepEqual(shape(turnMessages.kk), shape(turnMessages.en));
});

test("the dashboard copies are the migration, and its comments suit the SQL editor", () => {
  const sql = read("supabase/migrations/0014_turn_machine.sql");
  const parts = sql.split(/^-- dashboard copy: (\S+)\n/m).slice(1);
  assert.equal(parts.length / 2, 2);
  for (let i = 0; i < parts.length; i += 2) {
    const copy = read(`supabase/dashboard/${parts[i]}.sql`);
    assert.equal(copy.slice(copy.indexOf("\n\n") + 2).trim(), parts[i + 1]!.trim(), parts[i]);
  }
  for (const line of sql.split("\n").filter((l) => l.trim().startsWith("--"))) assert.doesNotMatch(line, /['";]/, line);
});
