import type { DriveKind } from "./robot.ts";

export type SimExample = { id: string; drive: DriveKind; teleop?: true; lesson: string; code: string };

const TANK_HW = `DcMotor left = hardwareMap.get(DcMotor.class, "leftDrive");
DcMotor right = hardwareMap.get(DcMotor.class, "rightDrive");
IMU imu = hardwareMap.get(IMU.class, "imu");
`;

export const SIM_EXAMPLES: readonly SimExample[] = [
  {
    id: "encoder-drive", drive: "tank", lesson: "l3-encoders",
    code: `// Drive forward 60 cm with the encoders
${TANK_HW}double TICKS_PER_CM = 537.7 / (Math.PI * 9.6);
int target = (int) (60 * TICKS_PER_CM);

waitForStart();
left.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);
right.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);
left.setTargetPosition(target);
right.setTargetPosition(target);
left.setMode(DcMotor.RunMode.RUN_TO_POSITION);
right.setMode(DcMotor.RunMode.RUN_TO_POSITION);
left.setPower(0.5);
right.setPower(0.5);

while (opModeIsActive() && (left.isBusy() || right.isBusy())) {
  telemetry.addData("left ticks", left.getCurrentPosition());
  telemetry.addData("target", target);
  telemetry.update();
}
left.setPower(0);
right.setPower(0);
`,
  },
  {
    id: "imu-turn", drive: "tank", lesson: "l3-imu",
    code: `// Turn 90 degrees to the left with the IMU (yaw is positive counter-clockwise)
${TANK_HW}
waitForStart();
imu.resetYaw();
left.setPower(-0.3);
right.setPower(0.3);

while (opModeIsActive() && imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.DEGREES) < 90) {
  telemetry.addData("yaw", imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.DEGREES));
  telemetry.update();
}
left.setPower(0);
right.setPower(0);
// Look at the final yaw: the robot overshoots a little. Try the P-controller example.
`,
  },
  {
    id: "square", drive: "tank", lesson: "l3-autonomous",
    code: `// Drive a 60 cm square: encoders for the sides, the IMU for the corners
${TANK_HW}double TICKS_PER_CM = 537.7 / (Math.PI * 9.6);
int side = (int) (60 * TICKS_PER_CM);

waitForStart();
for (int i = 0; i < 4; i++) {
  left.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);
  right.setMode(DcMotor.RunMode.STOP_AND_RESET_ENCODER);
  left.setTargetPosition(side);
  right.setTargetPosition(side);
  left.setMode(DcMotor.RunMode.RUN_TO_POSITION);
  right.setMode(DcMotor.RunMode.RUN_TO_POSITION);
  left.setPower(0.5);
  right.setPower(0.5);
  while (opModeIsActive() && (left.isBusy() || right.isBusy())) {
    idle();
  }

  left.setMode(DcMotor.RunMode.RUN_USING_ENCODER);
  right.setMode(DcMotor.RunMode.RUN_USING_ENCODER);
  imu.resetYaw();
  left.setPower(-0.3);
  right.setPower(0.3);
  while (opModeIsActive() && imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.DEGREES) < 88) {
    idle();
  }
  left.setPower(0);
  right.setPower(0);
  telemetry.addData("side", i + 1);
  telemetry.update();
}
`,
  },
  {
    id: "p-turn", drive: "tank", lesson: "l3-pid",
    code: `// P-controller turn: power shrinks as the error shrinks
${TANK_HW}double kP = 0.02;
double target = 90;

waitForStart();
imu.resetYaw();
while (opModeIsActive()) {
  double error = target - imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.DEGREES);
  if (Math.abs(error) < 1) {
    break;
  }
  double turn = Range.clip(kP * error, -0.5, 0.5);
  left.setPower(-turn);
  right.setPower(turn);
  telemetry.addData("error", error);
  telemetry.addData("turn power", turn);
  telemetry.update();
}
left.setPower(0);
right.setPower(0);
`,
  },
  {
    id: "mecanum-strafe", drive: "mecanum", lesson: "l3-autonomous",
    code: `// Mecanum: strafe right for 1.5 s, using time only
waitForStart();
frontLeft.setPower(0.5);
frontRight.setPower(-0.5);
backLeft.setPower(-0.5);
backRight.setPower(0.5);
sleep(1500);
frontLeft.setPower(0);
frontRight.setPower(0);
backLeft.setPower(0);
backRight.setPower(0);
`,
  },
  {
    id: "auto-launch", drive: "tank", lesson: "l3-imu",
    code: `// Turn towards the red HIVE's upper CELL and launch the two preloaded POLLEN
${TANK_HW}
waitForStart();
imu.resetYaw();
left.setPower(-0.3);
right.setPower(0.3);
while (opModeIsActive() && imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.DEGREES) < 54) {
  idle();
}
left.setPower(0);
right.setPower(0);
sleep(500);

launcher.setPower(0.45);
launcher.fire();
sleep(800);
launcher.fire();
sleep(2000);
telemetry.addData("yaw", imu.getRobotYawPitchRollAngles().getYaw(AngleUnit.DEGREES));
telemetry.update();
`,
  },
  {
    id: "teleop-tank", drive: "tank", teleop: true, lesson: "l3-teleop",
    code: `// TeleOp arcade drive. Pushing a stick forward gives a NEGATIVE y, so flip it.
boolean intakeOn = false;
boolean lastA = false;
waitForStart();
while (opModeIsActive()) {
  double drive = -gamepad1.left_stick_y;
  double turn = Range.clip(gamepad1.right_stick_x + gamepad1.left_stick_x, -1, 1);
  double l = drive + turn;
  double r = drive - turn;
  double max = Math.max(1.0, Math.max(Math.abs(l), Math.abs(r)));
  leftDrive.setPower(l / max);
  rightDrive.setPower(r / max);

  // A toggles the intake: act only when the button goes from up to down
  if (gamepad1.a && !lastA) {
    intakeOn = !intakeOn;
  }
  lastA = gamepad1.a;
  if (intakeOn) {
    intake.setPower(1);
  } else {
    intake.setPower(0);
  }
  if (gamepad1.right_trigger > 0.5) {
    launcher.fire();
  }
  telemetry.addData("left power", l / max);
  telemetry.addData("right power", r / max);
  telemetry.update();
}
`,
  },
  {
    id: "teleop-mecanum", drive: "mecanum", teleop: true, lesson: "l3-teleop",
    code: `// TeleOp mecanum drive (robot-centric)
boolean intakeOn = false;
boolean lastA = false;
waitForStart();
while (opModeIsActive()) {
  double y = -gamepad1.left_stick_y;
  double x = gamepad1.left_stick_x;
  double rx = gamepad1.right_stick_x;
  double d = Math.max(Math.abs(y) + Math.abs(x) + Math.abs(rx), 1);
  frontLeft.setPower((y + x + rx) / d);
  backLeft.setPower((y - x + rx) / d);
  frontRight.setPower((y - x - rx) / d);
  backRight.setPower((y + x - rx) / d);

  if (gamepad1.a && !lastA) {
    intakeOn = !intakeOn;
  }
  lastA = gamepad1.a;
  if (intakeOn) {
    intake.setPower(1);
  } else {
    intake.setPower(0);
  }
  if (gamepad1.right_trigger > 0.5) {
    launcher.fire();
  }
}
`,
  },
];

/** The first simulator example for a lesson, if there is one. */
export const simExampleFor = (lesson: string) => SIM_EXAMPLES.find((e) => e.lesson === lesson)?.id;
