/** The table around the robot: walls, solid mission models, mission progress and practice points. */
import { TABLE, type XY } from "./field.ts";
import { ARM_REACH, ARM_TURN_DEG, MISSIONS, type Block, type MissionDef } from "./missions.ts";
import { LENGTH, WIDTH, type SpikeRobot } from "./robot.ts";

export type MissionState = { def: MissionDef; done: boolean; touched: boolean; armRef: number | null; anim: number };

/** The footprint as two circles along the robot's axis (rounded corners). */
const R = WIDTH / 2;
const OFFS = [-(LENGTH / 2 - R), LENGTH / 2 - R];
const FRONT = LENGTH / 2;

function closest(p: XY, b: Block): XY {
  return [Math.max(b.c[0] - b.half[0], Math.min(p[0], b.c[0] + b.half[0])), Math.max(b.c[1] - b.half[1], Math.min(p[1], b.c[1] + b.half[1]))];
}
/** Distance from a point to a block's footprint (0 inside). */
export function blockDist(p: XY, b: Block): number { const q = closest(p, b); return Math.hypot(p[0] - q[0], p[1] - q[1]); }

export class FllWorld {
  missions: MissionState[] = MISSIONS.map((def) => ({ def, done: false, touched: false, armRef: null, anim: 0 }));
  finished = false;

  get points(): number { return this.missions.filter((m) => m.done).length; }
  get active(): boolean { return this.missions.some((m) => (m.done ? m.anim < 1 : false)); }

  private circles(r: SpikeRobot): XY[] {
    const { x, y, theta } = r.pose, c = Math.cos(theta), s = Math.sin(theta);
    return OFFS.map((o) => [x + c * o, y + s * o] as XY);
  }

  step(robot: SpikeRobot, dt: number) {
    const solid = this.missions.filter((m) => m.def.solid);
    for (let it = 0; it < 3; it++) {
      for (const p of this.circles(robot)) {
        let dx = 0, dy = 0;
        if (p[0] < R) dx = R - p[0]; else if (p[0] > TABLE.w - R) dx = TABLE.w - R - p[0];
        if (p[1] < R) dy = R - p[1]; else if (p[1] > TABLE.h - R) dy = TABLE.h - R - p[1];
        for (const m of solid) for (const b of m.def.blocks) {
          const q = closest(p, b);
          let nx = p[0] - q[0], ny = p[1] - q[1];
          const d = Math.hypot(nx, ny);
          if (d >= R) continue;
          if (d < 1e-9) {
            const ex = b.half[0] - Math.abs(p[0] - b.c[0]), ey = b.half[1] - Math.abs(p[1] - b.c[1]);
            if (ex < ey) { nx = Math.sign(p[0] - b.c[0]) || 1; ny = 0; dx += nx * (ex + R); }
            else { nx = 0; ny = Math.sign(p[1] - b.c[1]) || 1; dy += ny * (ey + R); }
            continue;
          }
          dx += (nx / d) * (R - d); dy += (ny / d) * (R - d);
        }
        robot.pose.x += dx; robot.pose.y += dy;
      }
    }

    const { x, y, theta } = robot.pose, c = Math.cos(theta), s = Math.sin(theta);
    const front: XY = [x + c * FRONT, y + s * FRONT];
    const frontCircle: XY = [x + c * OFFS[1]!, y + s * OFFS[1]!];
    const arm = robot.motors[2]!.pos;
    for (const m of this.missions) {
      if (m.done) { m.anim = Math.min(1, m.anim + dt * 1.6); continue; }
      const blocks = m.def.blocks;
      const touching = m.def.solid && blocks.some((b) => this.circles(robot).some((p) => blockDist(p, b) < R + 0.004));
      if (touching) m.touched = true;
      if (m.def.kind === "push" && touching) {
        const frontHit = blocks.some((b) => {
          const q = closest(frontCircle, b);
          return blockDist(frontCircle, b) < R + 0.004 && (q[0] - x) * c + (q[1] - y) * s > LENGTH * 0.3;
        });
        if (frontHit) m.done = true;
      } else if (m.def.kind === "arm") {
        const at = blocks.some((b) => blockDist(front, b) <= ARM_REACH);
        if (!at) m.armRef = null;
        else if (m.armRef === null) m.armRef = arm;
        else if (Math.abs(arm - m.armRef) >= ARM_TURN_DEG) m.done = true;
      }
    }
  }

  /** Missions checked at the end of the run (the microhabitats must stay untouched). */
  finish() {
    if (this.finished) return;
    this.finished = true;
    for (const m of this.missions) if (m.def.kind === "avoid" && !m.touched) { m.done = true; m.anim = 1; }
  }
}
