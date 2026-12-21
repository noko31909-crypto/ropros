import { test } from "node:test";
import assert from "node:assert/strict";
import { DRV_HOLES, KIT, KIT_PART, KIT_QTY, LOOSE, PARTS, PIN, PINS, POSTS, ROVER_GUIDE, STEPS, TASKS, TIMELINES, UNO_HOLES, UPPER_OUTLINE, WIRES, needsFor, progressOf, stepIndex } from "../lib/workshop/rover/data.ts";
import { MESH_IDS, buildMesh } from "../lib/workshop/rover/meshes.ts";
import { areaOf, triangulate, type P2 } from "../lib/workshop/rover/plate.ts";
import { ALL_TASKS, FRESH_ROVER, parseRover } from "../lib/workshop/rover/save.ts";
import { LAYOUTS, ROOM, Runner, TUNE, TUNE_RANGE, explored, moveRover, ping, sketch, startRover, withTune, type Tune } from "../lib/workshop/rover/sim.ts";
import { wirePath } from "../lib/workshop/rover/stage.ts";
import { roverMessages } from "../lib/i18n/messages/rover.ts";
import guide from "../content/guides/four-wheel-drive-rover.ts";

const key = (w: { from: string; to: string; color: string }) => `${w.from}|${w.to}|${w.color}`;
const code = guide.code[0]!.source;

test("the rover's wires are exactly the guide's connections", () => {
  assert.equal(guide.slug, ROVER_GUIDE);
  assert.equal(WIRES.length, 23);
  assert.deepEqual(WIRES.map(key).sort(), guide.connections.map((c) => key(c)).sort());
  assert.equal(new Set(PINS.map((p) => p.id)).size, PINS.length);
  for (const w of WIRES) assert.ok(PIN[w.from] && PIN[w.to], key(w));
});

test("the parts list covers the guide's parts, in the guide's numbers", () => {
  const rows = new Set(KIT.map((k) => KIT_PART[k]).filter(Boolean));
  assert.deepEqual([...rows].sort(), guide.parts.map((p) => p.component).sort());
  for (const p of guide.parts) {
    const row = KIT.find((k) => KIT_PART[k] === p.component)!;
    if (p.component === "robot-chassis-4wd") continue; // one kit, two decks
    if (p.component === "jumper-wires") assert.ok(KIT_QTY[row] <= p.qty); else assert.equal(KIT_QTY[row], p.qty, p.component);
  }
  for (const k of KIT) assert.ok(PARTS.some((p) => p.kit === k) || LOOSE.some((l) => l.kit === k), k);
});

test("every part and wire is put on once, by a task that exists", () => {
  assert.equal(new Set(PARTS.map((p) => p.id)).size, PARTS.length);
  for (const p of PARTS) { assert.ok(p.task < TASKS[p.step], p.id); if (p.off) assert.ok(stepIndex(p.off.step) >= stepIndex(p.step), p.id); }
  for (const w of WIRES) assert.ok(w.task < TASKS[w.step], key(w));
  for (const s of STEPS) {
    const line = TIMELINES[s];
    assert.equal(line.tasks.length, TASKS[s]);
    line.tasks.forEach((x, i) => { assert.ok(x.dur > 0.5, `${s} ${i}`); if (i) assert.ok(x.t0 >= line.tasks[i - 1]!.t0 + line.tasks[i - 1]!.dur, `${s} ${i}`); });
    for (const c of [...line.clips.values(), ...line.wires.values()]) assert.ok(c.t0 + c.dur <= line.total, `${s} ${c.id}`);
    if (TASKS[s] && s !== "motorWires") assert.ok(needsFor(s).length > 0, s);
  }
  // At the end of the power step everything that stays on the car is on it.
  for (const p of PARTS) if (!p.off) assert.equal(progressOf(p, TIMELINES.power.clips.get(p.id), "power", 999), 1, p.id);
});

test("standoffs and boards sit on the deck", () => {
  const inside = ([x, y]: P2) => UPPER_OUTLINE.reduce((on, [ax, ay], i) => { const [bx, by] = UPPER_OUTLINE[(i + 1) % UPPER_OUTLINE.length]!; return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !on : on; }, false);
  for (const p of [...POSTS, ...UNO_HOLES, ...DRV_HOLES]) assert.ok(inside(p), p.join());
});

test("plates with holes are cut without losing area", () => {
  const square: P2[] = [[0, 0], [10, 0], [10, 10], [0, 10]], hole: P2[] = [[4, 4], [4, 6], [6, 6], [6, 4]];
  const a = triangulate(square, [hole]).reduce((sum, t) => sum + Math.abs(areaOf(t)), 0);
  assert.ok(Math.abs(a - 96) < 1e-6, String(a));
});

test("every mesh and wire path is finite and light enough for a phone", () => {
  let tris = 0;
  for (const id of MESH_IDS) { const d = buildMesh(id); assert.ok(d.length > 0 && d.every(Number.isFinite), id); tris += d.length / 48; }
  assert.ok(tris < 60000, String(tris));
  for (const w of WIRES) assert.ok(wirePath(w).every((p) => p.every(Number.isFinite)), key(w));
});

const drive = (layout: number, tune: Tune, seconds: number) => {
  const w = startRover(), room = LAYOUTS[layout]!, run = new Runner(), lines: string[] = [];
  run.start(sketch(w, () => room, () => tune, (l) => lines.push(l)));
  for (let t = 0; t < seconds; t += 0.008) { run.advance(0.008); moveRover(w, room, 0.008); }
  return { w, room, lines };
};

test("the simulated sketch prints what the guide's sketch prints and stays on the floor", () => {
  for (const l of LAYOUTS.keys()) {
    const { w, room, lines } = drive(l, TUNE, 120);
    assert.equal(lines[0], guide.simulation.lines[0]);
    for (const x of lines.slice(1)) assert.match(x, /^(clear \d+ cm, pwm \d+|obstacle \d+ cm: stop|look L=\d+ R=\d+ -> (left|right))$/);
    assert.ok(lines.some((x) => x.startsWith("look")), `layout ${l}`);
    assert.ok(Math.abs(w.x) < ROOM.hx && Math.abs(w.y) < ROOM.hy);
    assert.ok(explored(w, room) > 0.3, `layout ${l}: ${explored(w, room)}`);
  }
});

test("a look to the side is about 45 degrees with the guide's TURN_MS", () => {
  const w = startRover();
  w.left = -255; w.right = 255;
  for (let t = 0; t < 0.35; t += 0.002) moveRover(w, [], 0.002);
  w.left = w.right = 0; w.brake = true;
  for (let t = 0; t < 0.1; t += 0.002) moveRover(w, [], 0.002);
  const deg = (w.yaw * 180) / Math.PI;
  assert.ok(deg > 40 && deg < 50, deg.toFixed(1));
});

test("the sensor measures from the nose, and tuning changes the drive", () => {
  const w = startRover();
  assert.ok(Math.abs(ping(w, []) - (ROOM.hx + 1100 - 124) / 10) <= 1);
  const early = drive(1, { ...TUNE, STOP_CM: 45 }, 20).lines.find((x) => x.startsWith("obstacle"))!, late = drive(1, { ...TUNE, STOP_CM: 10 }, 20).lines.find((x) => x.startsWith("obstacle"))!;
  assert.ok(Number(early.match(/\d+/)![0]) > Number(late.match(/\d+/)![0]));
});

test("the tuned sketch is the guide's sketch with other numbers", () => {
  assert.equal(withTune(code, TUNE), code);
  const t = withTune(code, { CRUISE: 180, STOP_CM: 30, SLOW_CM: 75, TURN_MS: 420 });
  assert.match(t, /const int CRUISE = 180, SLOW = 120, TURN = 255;\nconst int STOP_CM = 30, SLOW_CM = 75;\nconst int TURN_MS = 420;/);
  assert.equal(t.split("\n").length, code.split("\n").length);
  for (const k of Object.keys(TUNE) as (keyof Tune)[]) assert.ok(TUNE[k] >= TUNE_RANGE[k][0] && TUNE[k] <= TUNE_RANGE[k][1]);
});

test("saved progress keeps only what it knows", () => {
  assert.deepEqual(parseRover(null), FRESH_ROVER);
  assert.deepEqual(parseRover("{oops"), FRESH_ROVER);
  const s = parseRover(JSON.stringify({ step: "signals", done: ["motors:0", "motors:9", 4], kit: ["uno", "rocket"], tune: { CRUISE: 9999, STOP_CM: 30 }, goal: "yes" }));
  assert.deepEqual(s, { step: "signals", done: ["motors:0"], kit: ["uno"], tune: { ...TUNE, STOP_CM: 30 }, goal: false });
});

test("the builder speaks all three languages about every step, task and part", () => {
  assert.equal(ALL_TASKS.length, Object.values(TASKS).reduce((a, b) => a + b, 0));
  for (const l of ["en", "ru", "kk"] as const) {
    const t = roverMessages[l];
    for (const s of STEPS) {
      assert.equal(t.steps[s].tasks.length, TASKS[s], `${l} ${s}`);
      if (TASKS[s]) assert.ok(t.steps[s].check && t.steps[s].mistake, `${l} ${s}`);
      for (const n of needsFor(s)) assert.ok(t.needs[n.id], `${l} ${n.id}`);
    }
    for (const p of PINS) assert.ok(t.owners[p.owner], `${l} ${p.owner}`);
    // The wiring in the texts is the wiring on the car.
    for (const w of WIRES.filter((x) => x.step === "signals" && x.color !== "black")) {
      const line = t.steps.signals.tasks[w.task]!, a = PIN[w.from]!.label, b = PIN[w.to]!.label;
      const [part, board] = w.from.startsWith("board") ? [b, a] : [a, b];
      assert.match(line, new RegExp(`\\b${part}\\b[^,]*\\b${board}\\b`), `${l} ${key(w)}`);
    }
  }
});
