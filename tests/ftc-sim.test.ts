import { test } from "node:test";
import assert from "node:assert/strict";
import { compile } from "../lib/ftc/sim/lang.ts";
import { Simulation } from "../lib/ftc/sim/vm.ts";
import { DEFAULT_CONFIG, type DriveKind } from "../lib/ftc/sim/robot.ts";
import { SIM_EXAMPLES } from "../lib/ftc/sim/examples.ts";

const cfg = (drive: DriveKind = "tank") => ({ ...DEFAULT_CONFIG, drive });
function run(src: string, drive: DriveKind = "tank", limit = 30) {
  const c = compile(src, drive);
  if (!c.ok) throw new Error(`${c.error.code} line ${c.error.line}`);
  const sim = new Simulation(cfg(drive), c.program, limit);
  while (sim.status === "ready" || sim.status === "running") sim.advance(1000);
  return sim;
}

test("compile errors carry the line number and a code", () => {
  const cases: [string, string, number][] = [
    ["leftDrive.setPower(0.5)\nsleep(10);", "expected", 2],
    ["int x = 0.5;", "lossy", 1],
    ["\n\nfoo.setPower(1);", "unknownName", 3],
    ["leftDrive.spin(1);", "unknownMethod", 1],
    ["if (1) { }", "condition", 1],
    ["DcMotor m = hardwareMap.get(DcMotor.class, \"frontLeft\");", "unknownDevice", 1],
    ["int a = 1;\nint a = 2;", "redeclared", 2],
    ["x + 1;", "notStatement", 1],
    ["String s = \"open", "unterminated", 1],
    ["leftDrive.setTargetPosition(1.5);", "lossy", 1],
    ["sleep(1, 2);", "argCount", 1],
  ];
  for (const [src, code, line] of cases) {
    const r = compile(src, "tank");
    assert.equal(r.ok, false, src);
    if (!r.ok) { assert.equal(r.error.code, code, src); assert.equal(r.error.line, line, src); }
  }
});

test("every example compiles for its drive, and autonomous ones finish in time", () => {
  for (const ex of SIM_EXAMPLES) {
    const c = compile(ex.code, ex.drive);
    assert.ok(c.ok, `${ex.id}: ${!c.ok ? `${c.error.code} line ${c.error.line}` : ""}`);
    if (!ex.teleop && c.ok) assert.equal(new Simulation(cfg(ex.drive), c.program).runToEnd(), "done", ex.id);
  }
});

test("an endless loop stops at the time limit instead of hanging", () => {
  const sim = run("int n = 0;\nwhile (true) { n++; }", "tank", 2);
  assert.equal(sim.status, "timeup");
  assert.ok(sim.timeMs >= 2000 && sim.timeMs < 2100);
});

test("encoder ticks match distance / (π·d) · ticks per revolution", () => {
  const sim = run("leftDrive.setPower(0.5);\nrightDrive.setPower(0.5);\nsleep(1000);\ntelemetry.addData(\"t\", leftDrive.getCurrentPosition());\ntelemetry.update();");
  const start = 0.6, travelled = sim.robot.pose.y - start;
  const expected = (travelled / (Math.PI * 0.096)) * 537.7;
  const ticks = Number(sim.telemetry[0]!.split(": ")[1]);
  assert.ok(Math.abs(ticks - expected) / expected < 0.03, `${ticks} vs ${expected}`);
});

test("RUN_TO_POSITION drives about 60 cm", () => {
  const c = compile(SIM_EXAMPLES.find((e) => e.id === "encoder-drive")!.code, "tank");
  assert.ok(c.ok);
  if (!c.ok) return;
  const sim = new Simulation(cfg(), c.program);
  sim.runToEnd();
  assert.ok(Math.abs(sim.robot.pose.y - 0.6 - 0.6) < 0.03, String(sim.robot.pose.y));
});

test("IMU yaw is positive when the robot turns counter-clockwise", () => {
  const sim = run("leftDrive.setPower(-0.3);\nrightDrive.setPower(0.3);\nsleep(300);\ntelemetry.addData(\"yaw\", imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.DEGREES));\ntelemetry.update();");
  assert.ok(Number(sim.telemetry[0]!.split(": ")[1]) > 0);
});

test("int division truncates, as in Java", () => {
  const sim = run("int a = 7 / 2;\ndouble b = 7 / 2.0;\ntelemetry.addData(\"a\", a);\ntelemetry.addData(\"b\", b);\ntelemetry.update();");
  assert.deepEqual(sim.telemetry, ["a: 3", "b: 3.5"]);
});

test("a runtime error stops the robot and reports the line", () => {
  const sim = run("leftDrive.setPower(1);\nint z = 0;\nint q = 4 / z;");
  assert.equal(sim.status, "error");
  assert.equal(sim.error?.code, "divZero");
  assert.equal(sim.error?.line, 3);
  assert.equal(sim.robot.motors.leftDrive!.power, 0);
});

/* ---------- 3D practice arena ---------- */
import {
  Arena, BALL_COUNTS, CELL_IN, FIELD_IN, FLIP_THRESHOLD, FLOWER_IN, HIVE_BASE, HIVE_FRAME_IN, IN, LAUNCH_ANGLE_DEG, LAUNCH_HEIGHT_M, START_POSES, TILE_COUNT,
  analyticRange, cellFrame, launchSpeed, upSide,
} from "../lib/ftc/sim/arena.ts";
import { FIELD_M, ROBOT_M } from "../lib/ftc/sim/robot.ts";

function world(src: string, start = START_POSES.auto, drive: DriveKind = "tank", limit = 30) {
  const c = compile(src, drive);
  if (!c.ok) throw new Error(`${c.error.code} line ${c.error.line}`);
  const arena = new Arena(0);
  const sim = new Simulation(cfg(drive), c.program, limit, { start, world: arena });
  return { sim, arena };
}

test("arena geometry follows the manual's numbers", () => {
  assert.equal(FIELD_IN, 144);
  assert.ok(Math.abs(FIELD_M - 144 * IN) < 1e-9);
  assert.equal(TILE_COUNT, 36);
  assert.equal(HIVE_FRAME_IN.pivot, 43.95);
  assert.equal(FLOWER_IN.top, 21.5);
  const a = new Arena();
  assert.deepEqual([a.count("pollen"), a.count("red"), a.count("blue")], [BALL_COUNTS.pollen, BALL_COUNTS.red, BALL_COUNTS.blue]);
  assert.deepEqual([BALL_COUNTS.pollen, BALL_COUNTS.red, BALL_COUNTS.blue], [40, 8, 8]);
  assert.equal(a.flowers.reduce((n, f) => n + f.stack, 0), 20);
  assert.deepEqual(a.hives.flatMap((h) => h.cells.flatMap((c) => c.tags)).sort((x, y) => x - y), Array.from({ length: 16 }, (_, i) => 30 + i));
});

test("a launched ball lands where the analytic range says", () => {
  const arena = new Arena(1);
  const { sim } = { sim: new Simulation(cfg(), [], 30, { start: { x: 0.3, y: 0.3, theta: 0 }, world: arena }) };
  sim.launcherPower = 0.3;
  arena.fire(sim);
  const b = arena.balls.find((q) => q.state === "free" && q.p[2] > 0.3)!;
  const x0 = b.p[0];
  let t = 0;
  while (b.p[2] > b.r + 1e-6 && t < 3) { arena.stepBall(b, 0.0005); t += 0.0005; }
  const want = analyticRange(launchSpeed(0.3), (LAUNCH_ANGLE_DEG * Math.PI) / 180, LAUNCH_HEIGHT_M - b.r);
  assert.ok(Math.abs(b.p[0] - x0 - want) / want < 0.02, `range ${(b.p[0] - x0).toFixed(3)} vs ${want.toFixed(3)}`);
});

test("the robot cannot drive through the walls or into the HIVE", () => {
  const drive = "waitForStart();\nleftDrive.setPower(1);\nrightDrive.setPower(1);\nsleep(6000);";
  const toWall = world(drive, { x: 0.5, y: 0.45, theta: Math.PI });
  toWall.sim.runToEnd();
  assert.ok(toWall.sim.robot.pose.x >= ROBOT_M / 2 - 1e-9);
  const toHive = world(drive, { x: 0.45, y: 1.83, theta: 0 });
  toHive.sim.runToEnd();
  assert.ok(toHive.sim.robot.pose.x < HIVE_BASE.x0 - 0.2, `x ${toHive.sim.robot.pose.x}`);
});

test("a HIVE flips after the threshold number of balls lands in its upper CELL", () => {
  const arena = new Arena(0);
  const sim = new Simulation(cfg(), [], 30, { start: START_POSES.auto, world: arena });
  const red = arena.hives[0];
  const side = upSide(red);
  const free = arena.balls.filter((b) => b.state === "free" && b.kind === "pollen").slice(0, FLIP_THRESHOLD);
  for (const [i, b] of free.entries()) {
    const f = cellFrame(red, side);
    // Just outside the opening, moving in through it.
    const w = CELL_IN.long * IN + 0.05, v = 0.12;
    b.p = [f.base[0] + (i - 1) * 0.06, f.base[1] + f.axis[1] * w + f.up[1] * v, f.base[2] + f.axis[2] * w + f.up[2] * v];
    b.v = [0, -f.axis[1] * 1.5, -f.axis[2] * 1.5];
    arena.wake();
    for (let k = 0; k < 400 && b.state === "free"; k++) arena.step(sim, 0.005);
    if (i < FLIP_THRESHOLD - 1) assert.equal(upSide(red), side);
  }
  assert.equal(arena.points.hive, FLIP_THRESHOLD);
  assert.equal(upSide(red), -side);
  for (let k = 0; k < 400; k++) arena.step(sim, 0.005);
  assert.ok(Math.abs(red.phi - red.target) < 1e-6 && Math.sign(red.phi) === -side);
});

test("the CELL tipped up sits on the arm and opens outwards, at the manual's heights", () => {
  const red = new Arena(0).hives[0];
  const up = cellFrame(red, upSide(red)), down = cellFrame(red, -upSide(red) as 1 | -1);
  const z = (f: typeof up, v: number, w: number) => (f.base[2] + f.up[2] * v + f.axis[2] * w) / IN;
  // Figure 9-10: opening from about 53.5 in to 65.6 in above the TILES; lowest point of the HIVE about 30.6 in.
  assert.ok(Math.abs(z(up, 0, CELL_IN.long * IN) - 53.5) < 1.5, `opening bottom ${z(up, 0, CELL_IN.long * IN)}`);
  assert.ok(Math.abs(z(up, CELL_IN.tall * IN, CELL_IN.long * IN) - 65.6) < 1.5, `opening top ${z(up, CELL_IN.tall * IN, CELL_IN.long * IN)}`);
  assert.ok(Math.abs(z(down, 0, CELL_IN.long * IN) - 30.6) < 2, `lowest ${z(down, 0, CELL_IN.long * IN)}`);
  assert.ok(up.axis[2] > 0.4 && down.axis[2] < -0.4, "upper opening faces up, lower one faces down");
  // Red starts with its upper CELL towards the audience, where the red robot starts.
  assert.equal(upSide(red), -1);
});

test("a ball hitting a CELL from the closed side bounces off and does not score", () => {
  const arena = new Arena(0);
  const sim = new Simulation(cfg(), [], 30, { start: START_POSES.auto, world: arena });
  const red = arena.hives[0], f = cellFrame(red, upSide(red));
  const b = arena.balls.find((q) => q.state === "free")!;
  const top = [f.base[0], f.base[1] + f.up[1] * 0.6 + f.axis[1] * 0.15, f.base[2] + f.up[2] * 0.6 + f.axis[2] * 0.15];
  b.p = [top[0]!, top[1]!, top[2]!]; b.v = [0, 0, -0.5];
  arena.wake();
  for (let k = 0; k < 600; k++) arena.step(sim, 0.005);
  assert.equal(arena.points.hive, 0);
});

test("intake and launcher bindings compile and the auto-launch example scores", () => {
  assert.equal(compile("intake.setPower(1);\nlauncher.setPower(0.5);\nlauncher.fire();", "tank").ok, true);
  const bad = compile("intake = 2;", "tank");
  assert.equal(bad.ok, false);
  const c = compile(SIM_EXAMPLES.find((e) => e.id === "auto-launch")!.code, "tank");
  if (!c.ok) throw new Error(c.error.code);
  const arena = new Arena();
  const sim = new Simulation(cfg(), c.program, 30, { start: START_POSES.auto, world: arena });
  assert.equal(sim.runToEnd(), "done");
  assert.equal(arena.points.hive, 2);
});

test("the intake picks up a ball in front of the robot, up to its capacity", () => {
  const { sim, arena } = world("waitForStart();\nintake.setPower(1);\nleftDrive.setPower(0.3);\nrightDrive.setPower(0.3);\nsleep(1500);", { x: 0.45, y: 0.45, theta: 0 });
  const balls = arena.balls.filter((b) => b.state === "free").slice(0, 4);
  balls.forEach((b, i) => { b.p = [0.8 + i * 0.12, 0.45, b.r]; b.v = [0, 0, 0]; });
  sim.runToEnd();
  assert.equal(arena.held.length, 3);
});

/* ---------- imported robot bodies (meshes) ---------- */
import { clusterDecimate, meshFaces, triangleCount, type Mesh } from "../lib/ftc/sim/render3d.ts";
import { prepareRobotModel } from "../lib/ftc/sim/robot-model.ts";

function grid(n: number, w: number, d: number, h: number): Mesh {
  // A closed-ish box surface made of an n×n grid on top and bottom, enough triangles to test the budget.
  const positions: number[] = [], indices: number[] = [];
  for (const z of [0, h]) {
    const base = positions.length / 3;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) positions.push((i / n) * w, (j / n) * d, z);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const a = base + i * (n + 1) + j, b = a + 1, c = a + n + 1, e = c + 1;
      indices.push(a, c, b, b, c, e);
    }
  }
  return { positions, indices, color: [200, 200, 200] };
}

test("an imported mesh gets metres, z up, a centred footprint and fits the triangle budget", () => {
  // 350 mm long (z, front), 300 mm wide (x), 400 mm tall (y): exported Y-up, glTF style.
  const src = grid(40, 300, 350, 400);
  for (let i = 0; i < src.positions.length; i += 3) { const p = src.positions as number[]; [p[i + 1], p[i + 2]] = [p[i + 2]!, p[i + 1]!]; }
  const m = prepareRobotModel(src, { units: "mm", up: "y", rotationDeg: 0, offset: [0, 0, 0] }, 1000);
  assert.ok(Math.abs(m.footprint.halfX - 0.175) < 1e-9 && Math.abs(m.footprint.halfY - 0.15) < 1e-9 && Math.abs(m.footprint.height - 0.4) < 1e-9);
  assert.ok(m.decimated && m.triangles <= 1000 && m.triangles > 0);
  const turned = prepareRobotModel(grid(4, 16, 12, 10), { units: "in", up: "z", rotationDeg: 90, offset: [5, 5, 5] });
  assert.ok(Math.abs(turned.footprint.halfX - 6 * 0.0254) < 1e-9 && Math.abs(turned.footprint.halfY - 8 * 0.0254) < 1e-9);
  assert.equal(meshFaces(m.mesh, (p) => p).length, m.triangles);
  assert.ok(triangleCount(clusterDecimate(grid(30, 1, 1, 1), 200)) <= 200);
});

test("a bigger robot body collides earlier with the walls and the HIVE", () => {
  const body = prepareRobotModel(grid(2, 700, 500, 450)).footprint; // 0.7 × 0.5 m
  const go = "waitForStart();\nleftDrive.setPower(1);\nrightDrive.setPower(1);\nsleep(6000);";
  const c = compile(go, "tank");
  if (!c.ok) throw new Error(c.error.code);
  const end = (b?: typeof body) => {
    const arena = new Arena(0, b);
    const sim = new Simulation(cfg(), c.program, 30, { start: { x: 0.45, y: 1.83, theta: 0 }, world: arena });
    sim.runToEnd();
    return sim.robot.pose.x;
  };
  assert.ok(end(body) < end() - 0.05);
  assert.ok(end(body) < HIVE_BASE.x0 - 1.1 * 0.35 + 1e-6);
});

/* ---------- CAD import ---------- */
import { MeshImportError, decimateMesh, detectFormat, importMeshFile, parseMesh, suggestUnits } from "../lib/ftc/sim/mesh-import.ts";
import { bounds } from "../lib/ftc/sim/render3d.ts";

const CUBE: [number, number, number][][] = (() => {
  const c = (x: number, y: number, z: number): [number, number, number] => [x * 400, y * 300, z * 200];
  const q = (a: [number, number, number], b: [number, number, number], d: [number, number, number], e: [number, number, number]) => [[a, b, d], [a, d, e]];
  return [
    ...q(c(0, 0, 0), c(1, 0, 0), c(1, 1, 0), c(0, 1, 0)), ...q(c(0, 0, 1), c(1, 0, 1), c(1, 1, 1), c(0, 1, 1)),
    ...q(c(0, 0, 0), c(1, 0, 0), c(1, 0, 1), c(0, 0, 1)), ...q(c(0, 1, 0), c(1, 1, 0), c(1, 1, 1), c(0, 1, 1)),
    ...q(c(0, 0, 0), c(0, 1, 0), c(0, 1, 1), c(0, 0, 1)), ...q(c(1, 0, 0), c(1, 1, 0), c(1, 1, 1), c(1, 0, 1)),
  ] as [number, number, number][][];
})();
function binaryStl(tris: [number, number, number][][]): ArrayBuffer {
  const b = new ArrayBuffer(84 + tris.length * 50), dv = new DataView(b);
  dv.setUint32(80, tris.length, true);
  tris.forEach((t, i) => t.forEach((v, j) => v.forEach((x, k) => dv.setFloat32(84 + i * 50 + 12 + j * 12 + k * 4, x, true))));
  return b;
}
const text = (s: string) => new TextEncoder().encode(s).buffer as ArrayBuffer;
function glbTriangle(extra: Record<string, unknown> = {}): ArrayBuffer {
  const bin = new Float32Array([0, 0, 0, 1, 0, 0, 0, 2, 0]);
  const json = JSON.stringify({
    asset: { version: "2.0" }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, translation: [0, 0, 3] }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorFactor: [1, 0, 0, 1] } }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 3, type: "VEC3" }],
    bufferViews: [{ buffer: 0, byteLength: 36 }], buffers: [{ byteLength: 36 }], ...extra,
  });
  const jb = new TextEncoder().encode(json + " ".repeat((4 - (json.length % 4)) % 4));
  const out = new ArrayBuffer(12 + 8 + jb.length + 8 + 36), dv = new DataView(out);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.byteLength, true);
  dv.setUint32(12, jb.length, true); dv.setUint32(16, 0x4e4f534a, true); new Uint8Array(out, 20, jb.length).set(jb);
  const o = 20 + jb.length;
  dv.setUint32(o, 36, true); dv.setUint32(o + 4, 0x004e4942, true); new Uint8Array(out, o + 8, 36).set(new Uint8Array(bin.buffer));
  return out;
}
const code = (fn: () => unknown) => { try { fn(); return "ok"; } catch (e) { return e instanceof MeshImportError ? e.code : `crash ${String(e)}`; } };

test("import: binary STL cube has 12 triangles and its bounds", () => {
  const b = binaryStl(CUBE);
  assert.equal(detectFormat("bot.stl", b), "stl");
  const m = parseMesh(b, "stl");
  assert.equal(triangleCount(m), 12);
  assert.deepEqual(bounds(m), { min: [0, 0, 0], max: [400, 300, 200] });
  assert.equal(suggestUnits(m), "mm");
  const fp = prepareRobotModel(m, { units: suggestUnits(m), up: "z", rotationDeg: 0, offset: [0, 0, 0] }).footprint;
  assert.ok(Math.abs(fp.halfX - 0.2) < 1e-6 && Math.abs(fp.halfY - 0.15) < 1e-6 && Math.abs(fp.height - 0.2) < 1e-6);
});

test("import: ASCII STL and OBJ quads, inch units", () => {
  const ascii = "solid t\n" + CUBE.map((t) => `facet normal 0 0 0\nouter loop\n${t.map((v) => `vertex ${v.map((x) => x / 25.4).join(" ")}`).join("\n")}\nendloop\nendfacet`).join("\n") + "\nendsolid t\n";
  const a = parseMesh(text(ascii), "stl");
  assert.equal(triangleCount(a), 12);
  assert.equal(suggestUnits(a), "in");
  const obj = parseMesh(text("# quad\nv 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nf 1/1/1 2/2/2 3/3/3 4/4/4\nf -4 -3 -2\n"), "obj");
  assert.equal(triangleCount(obj), 3);
  assert.deepEqual(bounds(obj), { min: [0, 0, 0], max: [1, 1, 0] });
  assert.equal(suggestUnits(obj), "m");
});

test("import: minimal GLB triangle with node transform and base colour", () => {
  const b = glbTriangle();
  assert.equal(detectFormat("robot.bin", b), "glb");
  const m = parseMesh(b, "glb");
  assert.equal(triangleCount(m), 1);
  assert.deepEqual(bounds(m), { min: [0, 0, 3], max: [1, 2, 3] });
  assert.deepEqual(m.colors?.[0], [255, 0, 0]);
  assert.equal(code(() => parseMesh(glbTriangle({ extensionsRequired: ["KHR_draco_mesh_compression"] }), "glb")), "compressed");
});

test("import: malformed input is an error, not a crash", () => {
  assert.equal(code(() => parseMesh(text("solid x\nendsolid x"), "stl")), "empty");
  assert.equal(code(() => parseMesh(text("hello"), "stl")), "malformed");
  assert.equal(code(() => parseMesh(text("v 0 0 0\nf 1 2 3\n"), "obj")), "malformed");
  assert.equal(code(() => parseMesh(text("v 0 0\n"), "obj")), "malformed");
  assert.equal(code(() => parseMesh(new ArrayBuffer(0), "obj")), "empty");
  assert.equal(code(() => parseMesh(glbTriangle().slice(0, 30), "glb")), "malformed");
  assert.equal(code(() => parseMesh(text("glTF garbage here"), "glb")), "malformed");
  assert.equal(code(() => parseMesh(text("v NaN 0 0\nv 1 0 0\nv 0 1 0\nf 1 2 3\n"), "obj")), "empty");
  const bad = binaryStl(CUBE); new DataView(bad).setUint32(80, 3_000_000, true);
  assert.notEqual(code(() => parseMesh(bad, "stl")), "ok");
  assert.equal(detectFormat("bot.step", new ArrayBuffer(4)), "step");
});

test("import: big meshes are decimated to the target and STEP is refused", async () => {
  const tris: [number, number, number][][] = [];
  for (let i = 0; i < 100; i++) for (let j = 0; j < 100; j++) {
    const z = (x: number, y: number) => 50 * Math.sin(x / 10) * Math.cos(y / 10);
    tris.push([[i * 4, j * 4, z(i, j)], [i * 4 + 4, j * 4, z(i + 1, j)], [i * 4, j * 4 + 4, z(i, j + 1)]]);
    tris.push([[i * 4 + 4, j * 4, z(i + 1, j)], [i * 4 + 4, j * 4 + 4, z(i + 1, j + 1)], [i * 4, j * 4 + 4, z(i, j + 1)]]);
  }
  const m = parseMesh(binaryStl(tris), "stl");
  let last = 0;
  const d = await decimateMesh(m, 1500, (f) => { last = f; }, 5000);
  assert.ok(triangleCount(d) <= 1500 && triangleCount(d) > 100, String(triangleCount(d)));
  assert.equal(last, 1);
  const bb = bounds(d);
  assert.ok(bb.max[0] > 350 && bb.min[0] < 50);
  await assert.rejects(importMeshFile("robot.step", text("ISO-10303-21;")), (e: unknown) => e instanceof MeshImportError && e.code === "step");
  const imp = await importMeshFile("cube.stl", binaryStl(CUBE));
  assert.equal(imp.sourceTriangles, 12);
  assert.equal(imp.units, "mm");
});
