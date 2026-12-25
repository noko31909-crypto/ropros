import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ClassCodeSchema, NicknameSchema, StudentKeySchema, TotalsRow, currentStep, fitTicks, totalsCsv } from "../lib/classes/schemas.ts";
import { classMessages } from "../lib/i18n/messages/classes.ts";

test("the CSV holds five totals and nothing else", () => {
  const row = { joined: 24, started: 20, finished_any: 12, finished_all: 5, teacher_confirmed: 9 };
  assert.equal(totalsCsv(row), `"joined","started","finished_any","finished_all","teacher_confirmed"\r\n"24","20","12","5","9"`);
  const extra = TotalsRow.parse({ ...row, nickname: "Tulpar", name: "7A" });
  assert.doesNotMatch(totalsCsv(extra), /Tulpar|7A/);
});

test("nicknames: contact details, markup and invisible characters are refused", () => {
  for (const ok of ["Tulpar", "Робот 7", "Ұшқыш", "a_b-c", "R2D2"]) assert.ok(NicknameSchema.safeParse(ok).success, ok);
  for (const bad of ["a", "x".repeat(21), "aru@mail.kz", "8 701 123 45", "<b>hi</b>", "ro\u202Ebot", "a\u200Bb", "t.me/robot"]) assert.ok(!NicknameSchema.safeParse(bad).success, bad);
});

test("codes and keys: any case, exact length, no look-alike characters", () => {
  assert.equal(ClassCodeSchema.parse(" abcd2345 "), "ABCD2345");
  assert.equal(StudentKeySchema.parse("abcdefgh2345"), "ABCDEFGH2345");
  for (const bad of ["ABCD234", "ABCD23456", "ABCDI234", "ABCD0234"]) assert.ok(!ClassCodeSchema.safeParse(bad).success, bad);
  assert.ok(!StudentKeySchema.safeParse("ABCD2345").success);
});

test("the current step is the first one without a tick", () => {
  assert.equal(currentStep([false, false]), 1);
  assert.equal(currentStep([true, false, true]), 2);
  assert.equal(currentStep([true, true]), 2);
  assert.deepEqual(fitTicks([true, true, true], 2), [true, true]);
  assert.deepEqual(fitTicks([true], 3), [true, false, false]);
});

test("every string exists in en, ru and kk, and none mentions FTC or FIRST", () => {
  const shape = (v: unknown, path = ""): string[] => (v && typeof v === "object" ? Object.entries(v).flatMap(([k, x]) => shape(x, `${path}.${k}`)) : [`${path}:${typeof v}`]);
  assert.deepEqual(shape(classMessages.ru), shape(classMessages.en));
  assert.deepEqual(shape(classMessages.kk), shape(classMessages.en));
  const flat = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(flat) : []);
  for (const m of Object.values(classMessages)) for (const s of flat(m)) { assert.ok(s.trim()); assert.doesNotMatch(s, /\b(FTC|FLL|FIRST)\b/); }
});

test("the dashboard copies are the migration, at most two functions each", () => {
  const read = (p: string) => readFileSync(new URL(`../supabase/${p}`, import.meta.url), "utf8");
  const parts = read("migrations/0013_classes.sql").split(/^-- dashboard copy: (\S+)\n/m).slice(1);
  assert.equal(parts.length / 2, 11);
  for (let i = 0; i < parts.length; i += 2) {
    const copy = read(`dashboard/${parts[i]}.sql`);
    assert.equal(copy.slice(copy.indexOf("\n\n") + 2).trim(), parts[i + 1]!.trim(), parts[i]);
    assert.ok((copy.match(/create or replace function/g) ?? []).length <= 2, parts[i]);
  }
});
