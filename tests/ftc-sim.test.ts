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
