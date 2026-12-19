import { test } from "node:test";
import assert from "node:assert/strict";
import { FTC_LESSONS, FTC_LEVELS } from "../content/ftc/index.ts";
import { LAB_SKILLS } from "../content/lab/skills.ts";
import { allGuideSlugs } from "../lib/guides.ts";
import { driveSpeed, encoderDistance, gearTrain } from "../lib/ftc/calc.ts";
import { recommend } from "../lib/first/recommend.ts";
import { LOCALES } from "../lib/i18n/config.ts";

const filled = (l: Record<string, string>, where: string) => {
  for (const loc of LOCALES) assert.ok(typeof l[loc] === "string" && l[loc].trim().length > 0, `${where}: missing ${loc}`);
};

test("every FTC Academy lesson is complete in three languages, with one right answer and real links", () => {
  const guides = new Set(allGuideSlugs());
  const lab = new Set(LAB_SKILLS.map((s) => s.id));
  const ids = new Set<string>();
  const qids = new Set<string>();
  assert.equal(FTC_LEVELS.length, 5);
  for (const level of FTC_LEVELS) {
    assert.ok(level.lessons.length >= 4, `level ${level.n} has too few lessons`);
    filled(level.title, `level ${level.n}`);
    for (const l of level.lessons) assert.equal(l.level, level.n, `${l.id} is filed under level ${level.n}`);
  }
  for (const l of FTC_LESSONS) {
    assert.match(l.id, new RegExp(`^l${l.level}-[a-z0-9-]{2,40}$`), "matches save_ftc_progress (0007)");
    assert.ok(!ids.has(l.id), `duplicate ${l.id}`); ids.add(l.id);
    filled(l.title, l.id); filled(l.summary, l.id); filled(l.exercise, l.id); filled(l.expected, l.id);
    assert.ok(l.minutes >= 5 && l.minutes <= 180, `${l.id}: minutes`);
    assert.ok(l.objectives.length >= 2 && l.body.length >= 2 && l.mistakes.length >= 2, `${l.id}: too thin`);
    for (const x of [...l.objectives, ...l.body, ...l.mistakes]) filled(x, l.id);
    assert.ok(l.questions.length >= 2, `${l.id}: needs a quiz`);
    for (const q of l.questions) {
      assert.ok(!qids.has(q.id), `duplicate question ${q.id}`); qids.add(q.id);
      filled(q.prompt, q.id);
      assert.equal(q.options.filter((o) => o.ok).length, 1, `${q.id}: exactly one right answer`);
      for (const o of q.options) { filled(o.text, q.id); filled(o.why, q.id); }
    }
    assert.ok(l.docs.length >= 1, `${l.id}: needs documentation`);
    for (const d of l.docs) assert.match(d.href, /^https:\/\//, `${l.id}: ${d.href}`);
    if (l.code) {
      assert.equal(l.code.status, "reviewed", "code is never presented as robot-tested");
      assert.ok(l.code.source.split("\n").length <= 80, `${l.id}: code too long`);
    }
    for (const g of l.related?.guides ?? []) assert.ok(guides.has(g), `${l.id}: unknown guide ${g}`);
    for (const s of l.related?.lab ?? []) assert.ok(lab.has(s), `${l.id}: unknown lab skill ${s}`);
  }
});

test("calculators follow their formulas and refuse bad input", () => {
  const g = gearTrain({ rpm: 312, torqueNm: 1, efficiency: 1, stages: [{ driving: 20, driven: 40 }, { driving: 15, driven: 45 }] });
  assert.ok(g.ok); if (g.ok) { assert.equal(g.value.ratio, 6); assert.equal(g.value.rpm, 52); assert.equal(g.value.torqueNm, 6); }
  assert.deepEqual(gearTrain({ rpm: 0, torqueNm: 1, efficiency: 1, stages: [{ driving: 1, driven: 1 }] }), { ok: false, error: "positive" });
  assert.deepEqual(gearTrain({ rpm: 1, torqueNm: 1, efficiency: 1.5, stages: [{ driving: 1, driven: 1 }] }), { ok: false, error: "range" });
  const d = driveSpeed({ wheelRpm: 60, wheelDiameterMm: 1000 / Math.PI, derate: 0.5, distanceM: 1 });
  assert.ok(d.ok); if (d.ok) { assert.ok(Math.abs(d.value.idealMs - 1) < 1e-9); assert.ok(Math.abs(d.value.seconds - 2) < 1e-9); }
  assert.equal(driveSpeed({ wheelRpm: Number.NaN, wheelDiameterMm: 1, derate: 1, distanceM: 1 }).ok, false);
  const e = encoderDistance({ ticksPerRev: 100, wheelDiameterMm: 100 / Math.PI, distanceMm: 250 });
  assert.ok(e.ok); if (e.ok) assert.equal(e.value.ticks, 250);
  assert.equal(encoderDistance({ ticksPerRev: -1, wheelDiameterMm: 10 }).ok, false);
});

test("the FIRST questionnaire always suggests a next step", () => {
  for (const who of ["student", "teacher", "parent", "member"]) for (const exp of ["none", "some", "lots"])
    for (const team of ["yes", "no", "unknown"]) for (const goal of ["learn", "join", "start", "club"]) {
      const r = recommend({ who, exp, team, goal });
      assert.ok(r.length >= 1 && r.length <= 5 && new Set(r).size === r.length);
    }
  assert.ok(recommend({ who: "teacher", exp: "none", team: "no", goal: "club" }).includes("clubKit"));
  assert.ok(recommend({ who: "student", exp: "some", team: "no", goal: "join" }).includes("help"));
});

test("arm torque and battery runtime calculators", async () => {
  const { armTorque, batteryRuntime } = await import("../lib/ftc/calc.ts");
  const a = armTorque({ massKg: 1, distanceM: 0.3, motorStallNm: 0.5, gearRatio: 10, safety: 2 });
  assert.ok(a.ok); if (a.ok) { assert.ok(Math.abs(a.value.requiredNm - 5.886) < 1e-9); assert.equal(a.value.availableNm, 5); assert.equal(a.value.ok, false); }
  assert.deepEqual(armTorque({ massKg: 1, distanceM: 1, motorStallNm: 1, gearRatio: 1, safety: 0.5 }), { ok: false, error: "range" });
  assert.equal(armTorque({ massKg: 0, distanceM: 1, motorStallNm: 1, gearRatio: 1, safety: 1 }).ok, false);
  const b = batteryRuntime({ capacityAh: 3, avgCurrentA: 9, usable: 0.5 });
  assert.ok(b.ok); if (b.ok) assert.ok(Math.abs(b.value.minutes - 10) < 1e-9);
  assert.deepEqual(batteryRuntime({ capacityAh: 3, avgCurrentA: 1, usable: 1.2 }), { ok: false, error: "range" });
});

test("every FTC lesson has a narrated video in every language and a poster", async () => {
  const { existsSync, statSync } = await import("node:fs");
  for (const l of FTC_LESSONS) {
    const poster = `public/ftc/videos/${l.id}.jpg`;
    assert.ok(existsSync(poster), `missing ${poster}`);
    for (const locale of LOCALES) {
      const file = `public/ftc/videos/${l.id}.${locale}.mp4`;
      assert.ok(existsSync(file), `missing ${file}`);
      assert.ok(statSync(file).size < 1_000_000, `${file} is over 1 MB`);
    }
  }
});

test("every FTC lesson becomes a teacher plan whose steps add up, in every language", async () => {
  const { buildLessonPlan, planToMarkdown } = await import("../lib/ftc/lesson-plan.ts");
  const { teachMessages } = await import("../lib/i18n/messages/teach.ts");
  for (const loc of LOCALES) {
    for (const l of FTC_LESSONS) {
      const p = buildLessonPlan(l, loc, teachMessages[loc]);
      assert.ok(p.objectives.length >= 2 && p.objectives.every((o) => o.trim()), `${l.id}/${loc}: objectives`);
      assert.ok(p.steps.length >= 3, `${l.id}: needs at least 3 timed steps`);
      assert.ok(p.steps.every((s) => s.minutes > 0), `${l.id}: every step has time`);
      assert.equal(p.totalMinutes, p.steps.reduce((s, x) => s + x.minutes, 0));
      assert.equal(new Set(p.steps.map((s) => s.key)).size, p.steps.length);
      assert.equal(p.questions.length, l.questions.length);
      assert.ok(p.questions.every((q) => q.answer), `${l.id}: every question has its answer`);
      assert.equal(p.materials.includes(teachMessages[loc].material.androidStudio), l.code?.lang === "java");
      const md = planToMarkdown(p, teachMessages[loc]);
      assert.ok(md.startsWith(`# ${p.title}`) && md.includes(teachMessages[loc].note));
    }
  }
  const withRelated = buildLessonPlan(FTC_LESSONS[0], "en", teachMessages.en, [{ title: "Motors", href: "/lab/motors" }]);
  assert.equal(withRelated.steps.at(-1)?.key, "extension");
});

test("the development timeline is newest first, with unique pull request numbers", async () => {
  const { TIMELINE } = await import("../content/timeline.ts");
  assert.ok(TIMELINE.length > 0);
  assert.equal(new Set(TIMELINE.map((e) => e.number)).size, TIMELINE.length);
  for (let i = 1; i < TIMELINE.length; i++) assert.ok(TIMELINE[i - 1].date >= TIMELINE[i].date, `timeline order at #${TIMELINE[i].number}`);
  assert.ok(TIMELINE.every((e) => /^\d{4}-\d{2}-\d{2}$/.test(e.date) && e.title.trim()));
});
