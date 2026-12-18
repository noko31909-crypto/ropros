import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { LAB_SKILLS, nextMastery } from "../content/lab/skills.ts";
import { allGuideSlugs } from "../lib/guides.ts";

test("every lab skill is complete in three languages, with one right answer per question and real guides to unlock", () => {
  const guides = new Set(allGuideSlugs());
  const ids = new Set<string>();
  for (const s of LAB_SKILLS) {
    assert.match(s.id, /^[a-z0-9-]{3,40}$/);
    assert.ok(!ids.has(s.id)); ids.add(s.id);
    assert.ok(s.lessons.length >= 2 && s.questions.length >= 3, s.id);
    const texts = [s.title, s.tagline, ...s.lessons.flatMap((l) => [l.title, l.body]), ...s.questions.flatMap((q) => [q.prompt, ...q.options.flatMap((o) => [o.text, o.why])])];
    for (const x of texts) for (const lang of ["en", "ru", "kk"] as const) assert.ok(x[lang].trim(), `${s.id}: missing ${lang}`);
    for (const q of s.questions) assert.equal(q.options.filter((o) => o.ok).length, 1, `${s.id}/${q.id}`);
    assert.equal(new Set(s.questions.map((q) => q.id)).size, s.questions.length, s.id);
    for (const g of s.unlocks) assert.ok(guides.has(g), `${s.id}: unknown guide ${g}`);
  }
  for (const s of LAB_SKILLS) for (const f of [`${s.id}.jpg`, `${s.id}.en.mp4`, `${s.id}.ru.mp4`, `${s.id}.kk.mp4`]) assert.ok(fs.existsSync(new URL(`../public/lab/videos/${f}`, import.meta.url)), `missing video file ${f}`);
  assert.ok(LAB_SKILLS.length <= 20, "save_lab_mastery stores at most 20 skills per maker");
});

test("mastery rises on right answers, falls on wrong ones and stays within 0–1", () => {
  assert.ok(nextMastery(0.5, true) > 0.5);
  assert.ok(nextMastery(0.5, false) < 0.5);
  assert.equal(nextMastery(1, true), 1);
  assert.equal(nextMastery(0, false), 0);
});
