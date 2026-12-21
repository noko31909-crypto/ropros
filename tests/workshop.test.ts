import { test } from "node:test";
import assert from "node:assert/strict";
import { BOARD_LEFT, BOARD_RIGHT, DRV_LEFT, DRV_RIGHT, GUIDE_SLUG, PART_IDS, PARTS, PIN, PINS, PLAN, blockedBy, extraWires, missingWires, nextPart, type PartId, type Wire } from "../lib/workshop/car.ts";
import { BUCK_FACTORY, FAULTS, FAULT_IDS, FORWARD, VBAT, drivesWell, measure, mix, solve, symptom } from "../lib/workshop/circuit.ts";
import { COURSE, startWorld, stepWorld } from "../lib/workshop/drive.ts";
import { MESH_IDS, buildMesh } from "../lib/workshop/meshes.ts";
import { FRESH, parseSaved } from "../lib/workshop/save.ts";
import { wirePath } from "../lib/workshop/stage.ts";
import { workshopMessages } from "../lib/i18n/messages/workshop.ts";
import { COMPONENTS } from "../lib/hardware/components.ts";
import guide from "../content/guides/esp32-wifi-robot-car.ts";

const ok = { wires: PLAN, buck: 5, on: true };
const key = (w: Pick<Wire, "from" | "to" | "color">) => `${[w.from, w.to].sort().join("|")}|${w.color}`;

test("the workshop's wires are exactly the guide's connections", () => {
  assert.equal(guide.slug, GUIDE_SLUG);
  assert.deepEqual(PLAN.map(key).sort(), guide.connections.map((c) => key(c as Wire)).sort());
});

test("every part is in the guide, and the whole guide is on the bench", () => {
  const inGuide = new Set<string>(guide.parts.map((p) => p.component));
  for (const id of PART_IDS) assert.ok(inGuide.has(PARTS[id].component), id);
  const used = new Set([...PART_IDS.map((id) => PARTS[id].component), "jumper-wires"]);
  assert.deepEqual([...inGuide].sort(), [...used].sort());
});

test("pins exist once, and the module pins follow the component library", () => {
  assert.equal(new Set(PINS.map((p) => p.id)).size, PINS.length);
  for (const w of PLAN) { assert.ok(PIN[w.from], w.from); assert.ok(PIN[w.to], w.to); }
  const drv = COMPONENTS.tb6612fng.pins;
  assert.deepEqual(drv.filter((p) => p.side === "left").map((p) => p.id), [...DRV_LEFT]);
  assert.deepEqual(drv.filter((p) => p.side === "right").map((p) => p.id), [...DRV_RIGHT]);
  assert.equal(BOARD_LEFT.length + BOARD_RIGHT.length, 30);
});

test("parts go on in the suggested order, never before what holds them", () => {
  const placed = new Set<PartId>();
  assert.equal(blockedBy("wheelL", placed), "motorL");
  for (let id = nextPart(placed); id; id = nextPart(placed)) { assert.equal(blockedBy(id, placed), null, id); placed.add(id); }
  assert.equal(placed.size, PART_IDS.length);
});

test("the guide's wiring drives; any missing signal or supply wire stops it", () => {
  assert.ok(drivesWell(ok));
  assert.equal(symptom(ok), "good");
  // The four GND wires make a loop between battery, buck, driver and board, so any one of them has a second path.
  const spare = PLAN.filter((w) => drivesWell({ ...ok, wires: PLAN.filter((x) => x !== w) })).map((w) => `${w.from}>${w.to}`);
  assert.deepEqual(spare.sort(), ["bat.->buck.IN-", "bat.->drv.GND", "buck.OUT->board.GND", "drv.GND2>board.GND2"]);
});

test("switch off means no power at all past the switch", () => {
  const s = solve({ ...ok, on: false }, FORWARD);
  assert.equal(s.board, "off");
  assert.equal(s.left, 0);
  assert.equal(s.volts["drv.VM"], null);
  assert.equal(s.volts["bat.+"], VBAT);
});

test("mistakes that would damage something cut the power and name the part", () => {
  const add = (from: string, to: string): Wire[] => [...PLAN, { from, to, color: "white" }];
  const bad = (wires: readonly Wire[], buck = 5) => { const s = solve({ wires, buck, on: true }, FORWARD); return [s.issue, s.victim, s.left]; };
  assert.deepEqual(bad(PLAN, BUCK_FACTORY), ["over5", "board", 0]);
  assert.deepEqual(bad(add("bat.+", "bat.-")), ["short", "battery", 0]);
  assert.deepEqual(bad(add("board.3V3", "board.5V")), ["over33", "board", 0]);
  assert.deepEqual(bad(add("buck.OUT+", "buck.OUT-")), ["short", "buck", 0]);
  assert.deepEqual(bad(add("board.GPIO4", "board.5V")), ["overGpio", "board", 0]);
  assert.deepEqual(bad(add("drv.AO1", "bat.-")), ["outShort", "driver", 0]);
  const reversed: Wire[] = [{ from: "bat.+", to: "buck.IN-", color: "red" }, { from: "bat.-", to: "buck.IN+", color: "black" }];
  assert.deepEqual(bad(reversed), ["reverse", "buck", 0]);
});

test("the multimeter reads what a real one would", () => {
  assert.equal(measure(ok, "bat.+", "bat.-"), VBAT);
  assert.equal(measure(ok, "buck.OUT+", "buck.OUT-"), 5);
  assert.equal(measure(ok, "board.3V3", "board.GND"), 3.3);
  assert.equal(measure(ok, "board.GND", "board.5V"), -5);
  assert.equal(measure(ok, "drv.STBY", "drv.GND"), 3.3);
  assert.equal(measure({ ...ok, wires: FAULTS.stby.wires }, "drv.STBY", "drv.GND"), null);
  // The module's factory setting is higher than a 7.4 V pack can give.
  assert.ok(Math.abs(measure({ ...ok, buck: BUCK_FACTORY }, "buck.OUT+", "buck.OUT-")! - 6.1) < 1e-9);
});

test("each broken car shows its symptom and is fixed only by its own repair", () => {
  for (const id of FAULT_IDS) {
    const f = FAULTS[id];
    assert.equal(symptom({ ...f, on: true }), f.symptom, id);
    assert.ok(!drivesWell({ ...f, on: true }), id);
    const gaps = missingWires(f.wires).length + extraWires(f.wires).length;
    assert.ok(id === "buck" ? gaps === 0 : gaps > 0, id);
  }
  // The two silent cars look alike; the meter tells them apart.
  assert.equal(measure({ ...FAULTS.vm, on: true }, "drv.VM", "drv.GND"), null);
  assert.equal(measure({ ...FAULTS.stby, on: true }, "drv.VM", "drv.GND"), VBAT);
  // Wired to the wrong contact: the board wakes up when the switch is off.
  assert.equal(solve({ ...FAULTS.switch, on: false }).board, "on");
});

test("steering mixes like the sketch", () => {
  assert.deepEqual(mix(0, 1), { left: 1, right: 1 });
  assert.deepEqual(mix(1, 0), { left: 1, right: -1 });
  assert.deepEqual(mix(1, 1), { left: 1, right: 0 });
});

test("missing and extra wires are found in either direction, and any GND of a board counts", () => {
  assert.equal(missingWires(PLAN).length, 0);
  assert.equal(missingWires(PLAN.map((w) => ({ ...w, from: w.to, to: w.from }))).length, 0);
  const other = PLAN.map((w) => (w.to === "board.GND" ? { ...w, to: "board.GND2" } : w));
  assert.equal(missingWires(other).length, 0);
  assert.equal(extraWires(other).length, 0);
  assert.equal(missingWires([]).length, PLAN.length);
});

test("saved progress keeps only what makes sense", () => {
  assert.deepEqual(parseSaved(null), FRESH);
  assert.deepEqual(parseSaved("{oops"), FRESH);
  const full = { ...FRESH, stage: "wires" as const, placed: [...PART_IDS], wires: [...PLAN], buck: 5, best: 31.4, fixed: ["swap" as const] };
  assert.deepEqual(parseSaved(JSON.stringify(full)), full);
  const odd = parseSaved(JSON.stringify({ stage: "drive", placed: ["wheelL", "deck"], wires: [{ from: "__proto__", to: "bat.+" }], buck: 900, best: -1, fixed: ["x"] }));
  assert.deepEqual(odd, { ...FRESH, placed: ["deck"] });
  assert.deepEqual(parseSaved(JSON.stringify({ ...full, wires: [{ from: "toString", to: "bat.+" }, { from: "bat.+", to: "bat.+" }] })).wires, []);
});

test("the car can finish the course, and cannot leave the floor", () => {
  const w = startWorld();
  let i = 1, seen = 0;
  for (let n = 0; n < 60 * 90 && !w.finished; n++) {
    const p = COURSE.path[(i + 1) % COURSE.path.length]!;
    if (Math.hypot(p[0] - w.x, p[1] - w.y) < 170) i++;
    const err = Math.atan2(p[1] - w.y, p[0] - w.x) - w.yaw, e = Math.atan2(Math.sin(err), Math.cos(err));
    const m = mix(Math.max(-0.8, Math.min(0.8, -e * 1.1)), 0.75);
    if (stepWorld(w, m.left, m.right, 1 / 60)) seen++;
  }
  assert.ok(w.finished, `stopped at gate ${w.gate} (${w.x.toFixed(0)}, ${w.y.toFixed(0)})`);
  assert.equal(seen, COURSE.gates.length);
  assert.ok(w.time > 8 && w.time < 60, String(w.time));
  for (let n = 0; n < 600; n++) stepWorld(w, 1, 1, 1 / 60);
  assert.ok(Math.abs(w.x) <= 1600 && Math.abs(w.y) <= 1100);
});

test("every mesh is finite and light enough for a phone", () => {
  let tris = 0;
  for (const id of MESH_IDS) { const d = buildMesh(id); assert.ok(d.length > 0 && d.every(Number.isFinite), id); tris += d.length / 48; }
  assert.ok(tris < 40000, String(tris));
  for (const [i, w] of PLAN.entries()) assert.ok(wirePath(PIN[w.from]!.p, PIN[w.to]!.p, PIN[w.from]!.part, PIN[w.to]!.part, i).every((p) => p.every(Number.isFinite)));
});

test("the page speaks all three languages about every part, wire, fault and outcome", () => {
  for (const l of ["en", "ru", "kk"] as const) {
    const t = workshopMessages[l];
    for (const id of PART_IDS) assert.ok(t.parts[id].name && t.parts[id].why, `${l} ${id}`);
    assert.equal(t.wires.length, PLAN.length, l);
    for (const f of FAULT_IDS) assert.ok(t.faults[f].story && t.faults[f].hint && t.faults[f].answer && t.faults[f].lesson, `${l} ${f}`);
  }
});
