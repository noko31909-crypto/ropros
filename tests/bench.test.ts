import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { allGuideSlugs, getGuide } from "../lib/guides.ts";
import { LOCALES } from "../lib/i18n/config.ts";
import { netsOf, planBuild, timelineOf } from "../lib/workshop/bench/plan.ts";
import { STRIDE } from "../lib/ftc/sim/gl/mesh.ts";
import { buildPart } from "../lib/workshop/bench/meshes.ts";
import { FRESH_BENCH, packBench, parseBench } from "../lib/workshop/bench/save.ts";
import { pathOf } from "../lib/workshop/bench/stage.ts";
import { benchInput, describeBuild } from "../lib/workshop/bench/words.ts";

const builds = allGuideSlugs().map((slug) => { const guide = getGuide(slug)!, input = benchInput(guide); return { slug, guide, input, plan: planBuild(input) }; });

test("every guide's build connects exactly the pins the guide connects", () => {
  for (const { slug, input, plan } of builds) {
    const want = netsOf(input, null), got = netsOf(input, plan), pins = [...want.keys()];
    for (const a of pins) for (const b of pins) if (a < b) assert.equal(got.get(a) === got.get(b), want.get(a) === want.get(b), `${slug}: ${a} and ${b}`);
    assert.deepEqual(plan.wires.flatMap((w) => (w.link === null ? [] : [w.link])).sort((a, b) => a - b), input.connections.map((_, i) => i), slug);
  }
});

test("no hole is used twice, nothing overlaps and everything is on the mat", () => {
  for (const { slug, plan } of builds) {
    const legs = plan.items.flatMap((i) => (i.seat ? Object.values(i.seat.pins).flat() : []));
    const holes = [...legs, ...plan.wires.flatMap((w) => [w.a, w.b]).flatMap((e) => (e.at.startsWith("hole.") ? [e.at.slice(5)] : e.at.startsWith("rail.") ? [`${e.at}${e.p[0].toFixed(1)}`] : []))];
    assert.equal(new Set(holes).size, holes.length, slug);
    for (const h of holes) if (!h.startsWith("rail")) assert.ok(Number(h.slice(1)) >= 1 && Number(h.slice(1)) <= plan.bread!, `${slug}: ${h}`);
    const loose = plan.items.filter((i) => !i.on);
    for (const a of loose) {
      assert.ok(Math.abs(a.p[0]) + a.w / 2 <= 290 && Math.abs(a.p[1]) + a.h / 2 <= 200, `${slug}: ${a.id} is off the mat`);
      for (const b of loose) if (a.id < b.id) assert.ok(Math.abs(a.p[0] - b.p[0]) >= (a.w + b.w) / 2 || Math.abs(a.p[1] - b.p[1]) >= (a.h + b.h) / 2, `${slug}: ${a.id} and ${b.id}`);
    }
  }
});

test("every part and wire is put on once, by the task that names it", () => {
  for (const { slug, plan } of builds) {
    const items = plan.steps.flatMap((s) => s.tasks.flatMap((k) => k.items)), wires = plan.steps.flatMap((s) => s.tasks.flatMap((k) => k.wires));
    assert.deepEqual([...items].sort(), plan.items.map((i) => i.id).sort(), slug);
    assert.deepEqual([...wires].sort((a, b) => a - b), plan.wires.map((_, i) => i), slug);
    assert.deepEqual(plan.groups.flatMap((g) => g.items).sort(), plan.items.map((i) => i.id).sort(), slug);
    plan.steps.forEach((s, i) => { const line = timelineOf(plan, i); assert.equal(line.tasks.length, s.tasks.length); assert.ok(line.tasks.every((c) => c.t0 >= 0 && c.t0 + c.dur <= line.total)); });
    plan.wires.forEach((w, i) => { for (const p of pathOf(plan, w, i)) assert.ok(p.every(Number.isFinite) && p[2] > 0, `${slug}: wire ${i}`); });
  }
});

test("every part has a model that is finite and light enough for a phone", () => {
  for (const id of new Set(builds.flatMap((b) => b.plan.items.map((i) => i.mesh)))) {
    const mesh = buildPart(id, () => [0, 0, 1, 1], {});
    assert.ok(mesh.length > 0 && mesh.every(Number.isFinite), id);
    assert.ok(mesh.length / STRIDE / 3 < 15000, id);
  }
});

test("the words cover every step in three languages", () => {
  for (const { slug, guide, plan } of builds) for (const l of LOCALES) {
    const w = describeBuild(guide, plan, l), all = JSON.stringify(w);
    assert.equal(w.steps.length, plan.steps.length);
    w.steps.forEach((s, i) => { assert.equal(s.tasks.length, plan.steps[i]!.tasks.length); assert.ok(s.title && s.short && s.intro); });
    assert.equal(w.wires.length, plan.wires.length); assert.equal(w.rows.length, plan.groups.length);
    assert.ok(!/undefined|NaN|\[object|\bnull\b/.test(all), `${slug} ${l}`);
    // A pin the guide names is named in the task or the wire row.
    plan.wires.forEach((x, i) => { if (x.link === null) return; const c = guide.connections[x.link]!, row = w.wires[i]!; for (const [end, text, at] of [[c.from, row.a, x.a.at], [c.to, row.b, x.b.at]] as const) if (!at.startsWith("rail.")) assert.ok(text.includes(end.slice(end.indexOf(".") + 1).replace(/-$/, "−")), `${slug}: ${end} in ${text}`); });
  }
});

test("every project has a picture of its build", () => {
  for (const { slug } of builds) assert.ok(existsSync(new URL(`../public/workshop/builds/${slug}.webp`, import.meta.url)), slug);
});

test("saved progress keeps only what the plan knows", () => {
  const tasks = [0, 2, 1], kit = ["board", "led|"], s = { step: 2, done: ["1:0", "2:0"], kit: ["led|"] };
  const raw = packBench(null, "blink", s);
  assert.deepEqual(parseBench(raw, "blink", tasks, kit), s);
  assert.deepEqual(parseBench(raw, "other", tasks, kit), FRESH_BENCH);
  assert.deepEqual(parseBench("not json", "blink", tasks, kit), FRESH_BENCH);
  assert.deepEqual(parseBench(raw, "constructor", tasks, kit), FRESH_BENCH);
  assert.deepEqual(parseBench(JSON.stringify({ blink: { step: 9, done: ["1:7", "1:1", 4], kit: ["x"] } }), "blink", tasks, kit), { step: 0, done: ["1:1"], kit: [] });
  let many: string | null = null;
  for (let i = 0; i < 60; i++) many = packBench(many, `g${i}`, s);
  assert.equal(Object.keys(JSON.parse(many!) as object).length, 40);
  assert.deepEqual(parseBench(many, "g59", tasks, kit), s);
});
