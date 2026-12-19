/** Idealised robot physics for the practice simulator. Not the FTC SDK. */
export type DriveKind = "tank" | "mecanum";
export type RunMode = "RUN_WITHOUT_ENCODER" | "RUN_USING_ENCODER" | "RUN_TO_POSITION" | "STOP_AND_RESET_ENCODER";

export type RobotConfig = {
  drive: DriveKind;
  wheelDiameterMm: number;
  ticksPerRev: number;
  maxRpm: number;
  trackWidthM: number;
  wheelBaseM: number;
};

export const DEFAULT_CONFIG: RobotConfig = { drive: "tank", wheelDiameterMm: 96, ticksPerRev: 537.7, maxRpm: 312, trackWidthM: 0.36, wheelBaseM: 0.32 };

export const FIELD_M = 144 * 0.0254; // 144 in: a 6 × 6 tile field
export const ROBOT_M = 0.45;
export const MOTOR_TAU_S = 0.06;    // how fast a wheel reaches its commanded speed
export const BRAKE_TAU_S = 0.03;    // zero power brakes faster than the motor accelerates
export const RUN_TO_TOLERANCE = 10; // ticks

export const DEVICES: Record<DriveKind, readonly string[]> = {
  tank: ["leftDrive", "rightDrive"],
  mecanum: ["frontLeft", "frontRight", "backLeft", "backRight"],
};

export type Motor = { power: number; mode: RunMode; target: number; reversed: boolean; ticks: number; speed: number };
export type Pose = { x: number; y: number; theta: number };

const newMotor = (): Motor => ({ power: 0, mode: "RUN_WITHOUT_ENCODER", target: 0, reversed: false, ticks: 0, speed: 0 });
const START: Pose = { x: FIELD_M / 2, y: 0.6, theta: Math.PI / 2 };

export class Robot {
  readonly cfg: RobotConfig;
  motors: Record<string, Motor> = {};
  pose: Pose = { ...START };
  yawZero = START.theta;
  bumped = false;

  constructor(cfg: RobotConfig, start: Pose = START) {
    this.cfg = cfg;
    this.pose = { ...start };
    this.yawZero = start.theta;
    for (const d of DEVICES[cfg.drive]) this.motors[d] = newMotor();
  }

  /** Wheel surface speed in m/s at full power. */
  get maxWheelMs(): number { return (this.cfg.maxRpm / 60) * Math.PI * (this.cfg.wheelDiameterMm / 1000); }
  get ticksPerM(): number { return this.cfg.ticksPerRev / (Math.PI * (this.cfg.wheelDiameterMm / 1000)); }

  /** IMU yaw in degrees, counter-clockwise positive, in (-180, 180]. */
  yawDeg(): number { return wrapDeg(((this.pose.theta - this.yawZero) * 180) / Math.PI); }
  resetYaw(): void { this.yawZero = this.pose.theta; }

  isBusy(m: Motor): boolean { return m.mode === "RUN_TO_POSITION" && m.power !== 0 && Math.abs(m.target - m.ticks) > RUN_TO_TOLERANCE; }

  stopAll(): void { for (const m of Object.values(this.motors)) { m.power = 0; } }

  private command(m: Motor): number {
    const p = clip(m.power, -1, 1);
    if (m.mode === "STOP_AND_RESET_ENCODER") { m.ticks = 0; return 0; }
    if (m.mode !== "RUN_TO_POSITION") return p;
    const err = m.target - m.ticks;
    if (Math.abs(err) <= RUN_TO_TOLERANCE / 2) return 0;
    const slow = Math.abs(err) / (this.cfg.ticksPerRev * 0.5);
    return Math.sign(err) * Math.min(Math.abs(p), Math.max(slow, 0.04));
  }

  step(dt: number): void {
    const v: Record<string, number> = {};
    for (const [name, m] of Object.entries(this.motors)) {
      const cmd = this.command(m);
      m.speed += (cmd - m.speed) * Math.min(1, dt / (cmd === 0 ? BRAKE_TAU_S : MOTOR_TAU_S));
      m.ticks += m.speed * (this.cfg.maxRpm / 60) * this.cfg.ticksPerRev * dt;
      v[name] = (m.reversed ? -1 : 1) * m.speed * this.maxWheelMs;
    }
    let fwd: number, right: number, omega: number;
    if (this.cfg.drive === "tank") {
      const l = v.leftDrive ?? 0, r = v.rightDrive ?? 0;
      fwd = (l + r) / 2; right = 0; omega = (r - l) / this.cfg.trackWidthM;
    } else {
      const fl = v.frontLeft ?? 0, fr = v.frontRight ?? 0, bl = v.backLeft ?? 0, br = v.backRight ?? 0;
      const kk = (this.cfg.trackWidthM + this.cfg.wheelBaseM) / 2;
      fwd = (fl + fr + bl + br) / 4; right = (fl - fr - bl + br) / 4; omega = (-fl + fr - bl + br) / (4 * kk);
    }
    const p = this.pose, c = Math.cos(p.theta), s = Math.sin(p.theta);
    let x = p.x + (fwd * c + right * s) * dt;
    let y = p.y + (fwd * s - right * c) * dt;
    const h = ROBOT_M / 2;
    this.bumped = x < h || y < h || x > FIELD_M - h || y > FIELD_M - h;
    x = clip(x, h, FIELD_M - h); y = clip(y, h, FIELD_M - h);
    this.pose = { x, y, theta: p.theta + omega * dt };
  }
}

export const clip = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export function wrapDeg(d: number): number {
  let r = d % 360;
  if (r > 180) r -= 360;
  if (r <= -180) r += 360;
  return r;
}
