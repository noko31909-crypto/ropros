import { test } from "node:test";
import assert from "node:assert/strict";
import { parse, tokenize, PyError } from "../lib/fll/sim/py.ts";
import { compile, compileProject, FllSim, MATCH_S, STEP_LIMIT, validFileName, type PyFile } from "../lib/fll/sim/run.ts";
import { FLL_EXAMPLES } from "../lib/fll/sim/examples.ts";
import { SpikeRobot, START_POSE, WHEEL_D, TRACK } from "../lib/fll/sim/robot.ts";
import { DOCKS, LAUNCH, LAUNCH_R, LINES, MAT, TABLE, fromFigure, canopyTile, regionAt, sampleAt } from "../lib/fll/sim/field.ts";
import { CHIPS, MISSIONS, sensorAt } from "../lib/fll/sim/missions.ts";
import { FllWorld } from "../lib/fll/sim/world.ts";

function run(src: string, limitS = MATCH_S) {
  const c = compile(src);
  if (!c.ok) throw new Error(`${c.error.code} line ${c.error.line}`);
  const sim = new FllSim(c.program, { timeLimitS: limitS });
  for (let i = 0; i < limitS * 20 + 50 && (sim.status === "ready" || sim.status === "running"); i++) sim.advance(50);
  return sim;
}
const errOf = (src: string) => {
  const c = compile(src);
  if (!c.ok) return c.error;
  const sim = run(src, 10);
  return sim.error;
};
const PRE = "from hub import port, motion_sensor\nimport motor_pair, motor, color_sensor, color, runloop\n";

/* ---------- parser ---------- */

test("tokenizer tracks indentation blocks", () => {
  const kinds = tokenize("if x:\n    y = 1\n    if z:\n        w = 2\nv = 3\n").map((t) => t.k);
  assert.equal(kinds.filter((k) => k === "indent").length, 2);
  assert.equal(kinds.filter((k) => k === "dedent").length, 2);
});

test("parser builds async defs, awaits, loops and branches", () => {
  const prog = parse(`${PRE}async def main():\n    for i in range(3):\n        if i == 0:\n            pass\n        elif i == 1:\n            continue\n        else:\n            break\n    while False:\n        await runloop.sleep_ms(1)\nrunloop.run(main())\n`);
  const def = prog.find((s) => s.s === "def");
  if (!def || def.s !== "def") throw new Error("no def");
  assert.ok(def.async);
  assert.equal(def.body[0]!.s, "for");
});

test("syntax errors carry line numbers", () => {
  const cases: [string, string, number][] = [
    ["x = (1 +\n", "unterminated", 1],
    ["if x\n  y = 1\n", "expected", 1],
    ["x = 1\n    y = 2\n", "indent", 2],
    ["if x:\ny = 1\n", "expectedIndent", 2],
    ["def f():\n    pass\nawait f()\n", "awaitOutside", 3],
    ["break\n", "loopOutside", 1],
    ["class A:\n    pass\n", "unsupported", 1],
    ["x = 'abc\n", "unterminated", 1],
  ];
  for (const [src, code, line] of cases) {
    try { parse(src); assert.fail(`no error for ${JSON.stringify(src)}`); }
    catch (e) { assert.ok(e instanceof PyError, String(e)); assert.equal(e.err.code, code, src); assert.equal(e.err.line, line, src); }
  }
});

/* ---------- interpreter ---------- */

test("arithmetic, ints and floats print like Python", () => {
  const sim = run("print(7 // 2, 7 / 2, 2 ** 3, -7 % 3, 1.0, 0.1 + 0.2)\nprint(f\"a{1+1}b\", str(3) + 'x', (1, 2), [1, 'a'], True and 0, not None)\nx, y = 3, 4\nprint(abs(-x), max(x, y), min([5, 2, 9]), round(2.567, 1), int(9.8), len(range(2, 10, 3)))\n");
  assert.deepEqual(sim.console, ["3 3.5 8 2 1.0 0.30000000000000004", "a2b 3x (1, 2) [1, 'a'] 0 True", "3 4 2 2.6 9 3"]);
});

test("functions: defaults, keywords, globals, lambdas, recursion", () => {
  const sim = run("n = 0\ndef bump(k=1):\n    global n\n    n += k\ndef fact(x):\n    return 1 if x <= 1 else x * fact(x - 1)\nbump()\nbump(k=4)\nsq = lambda v: v * v\nprint(n, fact(5), sq(7))\n");
  assert.deepEqual(sim.console, ["5 120 49"]);
});

test("runtime errors carry line numbers", () => {
  assert.deepEqual(errOf("x = 1\nprint(y)\n"), { line: 2, code: "unknownName", args: ["y", ""] });
  assert.equal(errOf("print(1 / 0)\n")?.code, "divZero");
  assert.equal(errOf("print(1 + 'a')\n")?.code, "operands");
  assert.equal(errOf("import os\n")?.code, "unknownModule");
  assert.equal(errOf("motor_pair.pair(0, 0, 1)\n")?.args[1], "import");
  assert.equal(errOf(`${PRE}motor_pair.move(motor_pair.PAIR_1, 0)\n`)?.code, "notPaired");
  assert.equal(errOf(`${PRE}motor.run(port.D, 100)\n`)?.code, "noMotor");
  assert.equal(errOf(`${PRE}print(color_sensor.color(port.A))\n`)?.code, "noSensor");
  assert.equal(errOf(`${PRE}motor_pair.pair(motor_pair.PAIR_1, port.A, port.C)\n`)?.code, "pairPorts");
  assert.equal(errOf(`${PRE}async def main():\n    runloop.sleep_ms(10)\nrunloop.run(main())\n`)?.code, "missingAwait");
  assert.equal(errOf(`${PRE}async def main():\n    pass\nmain()\n`)?.code, "missingAwait");
  assert.equal(errOf("def f(n):\n    return f(n + 1)\nf(0)\n")?.code, "recursion");
  assert.equal(errOf("motor_pair = 1\nprint(motor_pair.x)\n")?.code, "unknownAttr");
  const e = errOf("x = 1\nmotor.stop(1, 2, 3)\n");
  assert.equal(e?.line, 2);
});

test("a busy loop is stopped by the step limit or the match timer, never hangs", () => {
  const sim = run("x = 0\nwhile True:\n    x += 1\n", MATCH_S);
  assert.ok(sim.status === "timeup" || (sim.status === "error" && sim.error?.code === "stepLimit"));
  assert.ok(sim.steps <= STEP_LIMIT + 1);
});

test("runloop.run runs tasks side by side", () => {
  const sim = run(`${PRE}async def a():\n    await runloop.sleep_ms(200)\n    print('a')\nasync def b():\n    await runloop.sleep_ms(100)\n    print('b')\nrunloop.run(a(), b())\nprint('both')\n`);
  assert.deepEqual(sim.console, ["b", "a", "both"]);
  assert.ok(sim.timeMs >= 200 && sim.timeMs < 260);
});

/* ---------- robot model ---------- */

test("wheels: 360 degrees on both motors drives one wheel circumference", () => {
  const sim = run(`${PRE}motor_pair.pair(motor_pair.PAIR_1, port.A, port.B)\nasync def main():\n    await motor_pair.move_for_degrees(motor_pair.PAIR_1, 360, 0, velocity=300)\nrunloop.run(main())\n`);
  assert.ok(Math.abs(sim.robot.pose.x - START_POSE.x - Math.PI * WHEEL_D) < 0.002, String(sim.robot.pose.x));
  assert.ok(Math.abs(sim.robot.pose.theta) < 1e-6);
});

test("tank spin turns about the centre and the gyro reads decidegrees, counter-clockwise positive", () => {
  const r = new SpikeRobot();
  const deg = (90 * Math.PI * TRACK) / (Math.PI * WHEEL_D);
  r.runDegrees(0, -deg, 200); r.runDegrees(1, deg, 200);
  for (let i = 0; i < 400; i++) r.step(0.005);
  assert.ok(Math.abs(r.yawDeci() - 900) <= 2, String(r.yawDeci()));
  assert.ok(Math.hypot(r.pose.x - START_POSE.x, r.pose.y - START_POSE.y) < 1e-6);
  r.resetYaw(0);
  assert.equal(r.yawDeci(), 0);
});

test("motor helpers: relative position, run_for_time and run_to_relative_position", () => {
  const sim = run(`${PRE}async def main():\n    motor.reset_relative_position(port.C, 0)\n    await motor.run_for_degrees(port.C, 90, 300)\n    print(motor.relative_position(port.C))\n    await motor.run_to_relative_position(port.C, 0, 300)\n    print(motor.relative_position(port.C))\n    await motor.run_for_time(port.C, 500, 200)\n    print(motor.relative_position(port.C) > 50)\nrunloop.run(main())\n`);
  assert.deepEqual(sim.console, ["90", "0", "True"]);
});

test("walls stop the robot", () => {
  const sim = run(`${PRE}motor_pair.pair(motor_pair.PAIR_1, port.A, port.B)\nasync def main():\n    await motor_pair.move_for_degrees(motor_pair.PAIR_1, -2000, 0, velocity=600)\nrunloop.run(main())\n`);
  assert.ok(sim.robot.pose.x >= 0.079, String(sim.robot.pose.x));
});

/* ---------- field and missions ---------- */

test("table and mat dimensions follow the rulebook", () => {
  assert.equal(TABLE.w, 2.362); assert.equal(TABLE.h, 1.143);
  assert.ok(Math.abs(MAT.x1 - MAT.x0 - 2.0) < 1e-9);
  assert.ok(Math.abs(MAT.x0 - (TABLE.w - MAT.x1)) < 1e-9);
  assert.deepEqual(fromFigure(38, 718), [MAT.x0, 0]);
  assert.ok(LAUNCH_R > 0.4 && LAUNCH_R < 0.55);
});

test("colour sensor regions: launch area, lines, storage strips, forest", () => {
  assert.equal(regionAt(0.1, 0.5), "table");
  assert.equal(sampleAt(LAUNCH.left[0] + 0.1, 0.1).color, 10);
  assert.equal(regionAt(LAUNCH.left[0] + LAUNCH_R - 0.005, 0.0), "arcRed");
  assert.equal(regionAt(LAUNCH.right[0] - LAUNCH_R + 0.005, 0.0), "arcBlue");
  const [a, b] = [LINES[0]![1]!, LINES[0]![2]!];
  assert.equal(sampleAt((a[0] + b[0]) / 2, a[1]).color, 0);
  assert.equal(sampleAt((a[0] + b[0]) / 2, a[1] + 0.018).color, 10);
  assert.equal(regionAt(DOCKS.farm[0], DOCKS.farm[1]), "dock");
  assert.equal(regionAt(0.5, 0.4), "forest");
  const px = canopyTile(16);
  assert.equal(px.length, 16 * 16 * 4);
  assert.ok(px.every((v, i) => i % 4 !== 3 || v === 255));
});

test("all 15 missions are on the table and do not overlap the launch areas", () => {
  assert.deepEqual(MISSIONS.map((m) => m.id), Array.from({ length: 15 }, (_, i) => i + 1));
  for (const m of MISSIONS) for (const b of m.blocks) {
    assert.ok(b.c[0] - b.half[0] > MAT.x0 && b.c[0] + b.half[0] < MAT.x1, `mission ${m.id} x`);
    assert.ok(b.c[1] - b.half[1] > 0 && b.c[1] + b.half[1] < TABLE.h, `mission ${m.id} y`);
    for (const c of Object.values(LAUNCH)) assert.ok(Math.hypot(b.c[0] - c[0], b.c[1] - c[1]) > LAUNCH_R, `mission ${m.id} in launch area`);
  }
  assert.equal(MISSIONS.filter((m) => m.dock).length, 3);
  for (const ch of CHIPS) assert.equal(sensorAt(ch.c[0], ch.c[1]).color, 9);
});

test("microhabitats count only at the end and only if untouched", () => {
  const w = new FllWorld();
  assert.equal(w.points, 0);
  w.finish();
  assert.equal(w.points, 1);
  const w2 = new FllWorld();
  w2.missions.find((m) => m.def.id === 10)!.touched = true;
  w2.finish();
  assert.equal(w2.points, 0);
});

test("an arm mission needs the attachment to turn at the model", () => {
  const nine = MISSIONS.find((m) => m.id === 9)!.blocks[0]!;
  const start = { x: nine.c[0], y: nine.c[1] - nine.half[1] - 0.13, theta: Math.PI / 2 };
  const near = run(`${PRE}async def main():\n    await motor.run_for_degrees(port.C, 120, 400)\nrunloop.run(main())\n`, 10);
  assert.ok(!near.world.missions.find((m) => m.def.id === 9)!.done);
  const c = compile(`${PRE}async def main():\n    await motor.run_for_degrees(port.C, 120, 400)\nrunloop.run(main())\n`);
  assert.ok(c.ok);
  const sim = new FllSim(c.ok ? c.program : [], { timeLimitS: 10, start });
  while (sim.status === "ready" || sim.status === "running") sim.advance(50);
  assert.ok(sim.world.missions.find((m) => m.def.id === 9)!.done);
});

test("every example finishes and completes its practice mission", () => {
  for (const ex of FLL_EXAMPLES) {
    assert.equal(ex.status, "reviewed");
    const sim = runProject(ex.files);
    assert.ok(!ex.files.some((f) => /sleep/.test(f.code)), `${ex.id} uses sleep`);
    assert.equal(sim.status, "done", `${ex.id}: ${JSON.stringify(sim.error)}`);
    const done = sim.world.missions.filter((m) => m.done && m.def.kind !== "avoid").map((m) => m.def.id);
    assert.ok(done.length >= 1, ex.id);
    assert.ok(done.includes(ex.mission), `${ex.id}: ${done.join(",")}`);
    assert.ok(sim.timeMs < MATCH_S * 1000);
  }
});

test("the interpreter never uses eval or Function", async () => {
  const { readFileSync } = await import("node:fs");
  for (const f of ["py.ts", "run.ts", "world.ts", "robot.ts", "field.ts"]) {
    const src = readFileSync(new URL(`../lib/fll/sim/${f}`, import.meta.url), "utf8");
    assert.ok(!/\beval\s*\(|new Function\s*\(/.test(src), f);
  }
});

function runProject(files: PyFile[], limitS = MATCH_S) {
  const c = compileProject(files);
  if (!c.ok) throw new Error(`${c.error.code} file ${c.error.file} line ${c.error.line}`);
  const sim = new FllSim(c.program, { timeLimitS: limitS, files: c.files });
  while (sim.status === "ready" || sim.status === "running") sim.advance(50);
  return sim;
}

test("project files import each other, each in its own namespace", () => {
  const sim = runProject([
    { name: "main", code: "import helpers\nfrom helpers import twice\nX = 5\nprint(twice(4), helpers.X, X)\n" },
    { name: "helpers", code: "X = 1\ndef twice(n):\n    return n * 2 + X - 1\n" },
  ], 5);
  assert.equal(sim.status, "done", JSON.stringify(sim.error));
  assert.deepEqual(sim.console, ["8 1 5"]);
});

test("a module runs once, closures see the enclosing function", () => {
  const sim = runProject([
    { name: "main", code: "import a\nimport a\ndef outer(k):\n    f = lambda x: x + k\n    return f(1)\nprint(outer(10))\n" },
    { name: "a", code: "print('loaded')\n" },
  ], 5);
  assert.deepEqual(sim.console, ["loaded", "11"]);
});

test("errors name the file they come from", () => {
  const parse = compileProject([{ name: "main", code: "import b\n" }, { name: "b", code: "x = = 1\n" }]);
  assert.ok(!parse.ok && parse.error.file === 1 && parse.error.line === 1);
  const rt = runProject([{ name: "main", code: "import b\nb.f()\n" }, { name: "b", code: "def f():\n    return y\n" }], 5);
  assert.equal(rt.error?.code, "unknownName");
  assert.equal(rt.error?.file, 1);
  assert.equal(rt.error?.line, 2);
  const circ = runProject([{ name: "main", code: "import b\n" }, { name: "b", code: "import c\n" }, { name: "c", code: "import b\n" }], 5);
  assert.equal(circ.error?.code, "unsupported");
});

test("file names are identifiers that do not shadow built-in modules", () => {
  for (const ok of ["drive", "arm_tools", "_x2"]) assert.ok(validFileName(ok), ok);
  for (const bad of ["main", "motor", "runloop", "2go", "Drive", "a-b", "", "x".repeat(25)]) assert.ok(!validFileName(bad), bad);
});
