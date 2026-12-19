/**
 * A SPIKE Prime style practice robot: two drive wheels (ports A left, B right), a front attachment motor (port C),
 * a downward colour sensor at the front (port E) and the hub's gyro. Idealised: no wheel slip on the mat,
 * motors reach their speed quickly, encoders count in degrees.
 */
export const WHEEL_D = 0.056;
export const TRACK = 0.112;
export const LENGTH = 0.2, WIDTH = 0.16;
export const SENSOR_FWD = 0.075;
export const MAX_DPS = 1050;
const ACCEL = 5000;

export const PORTS = ["A", "B", "C", "D", "E", "F"] as const;
export const MOTOR_PORTS = [0, 1, 2];
export const SENSOR_PORT = 4;

export type Pose = { x: number; y: number; theta: number };
type Goal = { kind: "deg"; until: number; dir: number } | { kind: "time"; left: number };
export type Motor = { pos: number; speed: number; target: number; goal: Goal | null };

export const START_POSE: Pose = { x: 0.34, y: 0.17, theta: 0 };

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const clip = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export class SpikeRobot {
  pose: Pose;
  motors: Motor[] = [0, 1, 2].map(() => ({ pos: 0, speed: 0, target: 0, goal: null }));
  /** Each motor's offset for relative_position (reset_relative_position). */
  relZero = [0, 0, 0];
  private yawZero: number;

  constructor(start: Pose = START_POSE) {
    this.pose = { ...start };
    this.yawZero = start.theta;
  }

  /** Runs a motor at a velocity in degrees per second, optionally until a goal. */
  run(port: number, dps: number, goal: Goal | null = null) {
    const m = this.motors[port]!;
    m.target = clip(dps, -MAX_DPS, MAX_DPS);
    m.goal = goal;
  }
  /** Brake: the motor stops at once (SPIKE brakes by default). */
  stop(port: number) { const m = this.motors[port]!; m.target = 0; m.speed = 0; m.goal = null; }
  busy(port: number) { const m = this.motors[port]!; return m.goal !== null; }

  /** Starts a move of `deg` degrees (sign from deg × velocity). */
  runDegrees(port: number, deg: number, dps: number) {
    const dir = Math.sign(deg) * Math.sign(dps) || 0;
    const m = this.motors[port]!;
    if (dir === 0 || deg === 0) { this.stop(port); return; }
    this.run(port, Math.abs(dps) * dir, { kind: "deg", until: m.pos + Math.abs(deg) * dir, dir });
  }
  runTime(port: number, ms: number, dps: number) { this.run(port, dps, { kind: "time", left: Math.max(0, ms) }); }
  runTo(port: number, pos: number, dps: number) {
    const m = this.motors[port]!;
    const d = pos - m.pos;
    if (Math.abs(d) < 0.5) { this.stop(port); return; }
    this.runDegrees(port, d, Math.abs(dps));
  }

  relative(port: number) { return Math.round(this.motors[port]!.pos - this.relZero[port]!); }
  resetRelative(port: number, pos: number) { this.relZero[port] = this.motors[port]!.pos - pos; }
  absolute(port: number) { const a = Math.round(this.motors[port]!.pos) % 360; return ((a + 540) % 360) - 180; }

  /** Gyro yaw in decidegrees, counter-clockwise positive, -1800…1800. */
  yawDeci() { return Math.round((wrap(this.pose.theta - this.yawZero) * 1800) / Math.PI); }
  resetYaw(deci: number) { this.yawZero = this.pose.theta - (deci * Math.PI) / 1800; }

  /** Colour sensor position on the mat. */
  sensorXY(): [number, number] {
    return [this.pose.x + Math.cos(this.pose.theta) * SENSOR_FWD, this.pose.y + Math.sin(this.pose.theta) * SENSOR_FWD];
  }

  step(dt: number) {
    const before = this.motors.map((m) => m.pos);
    for (const m of this.motors) {
      const g = m.goal;
      const dv = m.target - m.speed, lim = ACCEL * dt;
      m.speed += clip(dv, -lim, lim);
      m.pos += m.speed * dt;
      if (g?.kind === "deg" && (g.dir > 0 ? m.pos >= g.until : m.pos <= g.until)) { m.pos = g.until; m.speed = 0; m.target = 0; m.goal = null; }
      else if (g?.kind === "time") { g.left -= dt * 1000; if (g.left <= 0) { m.target = 0; m.speed = 0; m.goal = null; } }
    }
    const circ = Math.PI * WHEEL_D;
    const dl = ((this.motors[0]!.pos - before[0]!) / 360) * circ;
    const dr = ((this.motors[1]!.pos - before[1]!) / 360) * circ;
    const ds = (dl + dr) / 2, dth = (dr - dl) / TRACK;
    const mid = this.pose.theta + dth / 2;
    this.pose.x += ds * Math.cos(mid);
    this.pose.y += ds * Math.sin(mid);
    this.pose.theta = wrap(this.pose.theta + dth);
  }

  get moving() { return this.motors.some((m) => Math.abs(m.speed) > 1e-3 || Math.abs(m.target) > 1e-3); }
}
