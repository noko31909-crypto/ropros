/**
 * A simplified practice arena modelled on the public 2026–27 BIOBUZZ Competition Manual (TU14, section 9).
 * Sizes are approximations of the manual's figures, start positions are approximate, and the physics are
 * simplified: no spin, no air drag, balls are spheres. Nothing here is official scoring.
 * World axes: x to the right seen from the audience, y away from the audience, z up; metres.
 */
import type { Simulation, WorldHook } from "./vm.ts";
import { FIELD_M, ROBOT_M, clip, type Pose } from "./robot.ts";

export const IN = 0.0254;
export const FIELD_IN = 144;
export const TILE_IN = 24;
export const TILE_COUNT = (FIELD_IN / TILE_IN) ** 2; // 36
export const WALL_H_IN = 12;
export const ALLIANCE_AREA_IN = { long: 97, deep: 54 };
export const LOADING_ZONE_IN = { long: 23, deep: 11 };
export const GARDEN_IN = { long: 23, deep: 2 };
export const HIVE_FRAME_IN = { wide: 49.46, deep: 38.95, pivot: 43.95, apex: 46 };
export const HIVE_ARM_IN = 42.91;
export const HIVE_SPACING_IN = 25.5;   // centre to centre of the two HIVES
/** A CELL is a pentagon tube along the arm: 20 in wide, 7.61 in walls, 14 in to the peak, 12.04 in deep; open on its outer end. */
export const CELL_IN = { wide: 20, wall: 7.61, tall: 14, long: 12.04, deep: 12, gap: 18.84 };
export const CELL_INNER_IN = CELL_IN.gap / 2;   // closed inner end of a CELL from the pivot, along the arm
export const ARM_DROP_IN = 2.6;                 // arm bar below the pivot axis (Figure 9-9: the pivot sits on a raised V)
export const CELL_FLOOR_IN = -1.5;              // CELL floor in the arm's frame, resting on the bar
export const HIVE_TILT_DEG = 30;
export const FLIP_THRESHOLD = 3;       // "simplified": the HIVE flips after this many balls in its upper CELL
export const FLOWER_IN = { top: 21.5, opening: 4, ring: 2.6, middle: 3.55, bottomHole: 2.79 };
export const POLLEN_D_IN = 2.8;
export const NECTAR_D_IN = 3.6;
export const BALL_COUNTS = { pollen: 40, red: 8, blue: 8 } as const;
export const APRILTAG_IDS = Array.from({ length: 16 }, (_, i) => 30 + i);
export const ROBOT_H_IN = 18;
export const INTAKE_CAPACITY = 3;      // "simplified"
export const LAUNCH_ANGLE_DEG = 62;
export const LAUNCH_HEIGHT_M = 0.42;
export const GRAVITY = 9.81;

const F = FIELD_IN * IN;
const C = F / 2;
/** The robot body's size on the field: half length (x, forward), half width (y) and height, in metres. */
export type Footprint = { halfX: number; halfY: number; height: number };
export const DEFAULT_FOOTPRINT: Footprint = { halfX: ROBOT_M / 2, halfY: ROBOT_M / 2, height: ROBOT_H_IN * IN };
const FLOWER_R = 3 * IN;
const STACK = 5;

export type Alliance = "red" | "blue";
export type BallKind = "pollen" | "red" | "blue";
export type Ball = { id: number; kind: BallKind; r: number; p: [number, number, number]; v: [number, number, number]; state: "free" | "held" | "gone" };
export type Cell = { side: 1 | -1; tags: number[] };
export type Hive = { alliance: Alliance; x: number; phi: number; target: number; count: number; scored: number; cells: [Cell, Cell] };
export type Flower = { x: number; y: number; stack: number; scored: number; wall: [number, number] };

export const START_POSES: Record<"auto" | "teleop", Pose> = {
  auto: { x: 0.45, y: 0.45, theta: 0 },
  teleop: { x: 0.45, y: C, theta: 0 },
};

/** Box of the HIVE base frame on the floor (the robot cannot drive inside it). */
export const HIVE_BASE = { x0: C - (HIVE_FRAME_IN.wide / 2) * IN, x1: C + (HIVE_FRAME_IN.wide / 2) * IN, y0: C - (HIVE_FRAME_IN.deep / 2) * IN, y1: C + (HIVE_FRAME_IN.deep / 2) * IN };
const PIVOT_Z = HIVE_FRAME_IN.pivot * IN;

/** Flower centres: about 3 in from a wall, rotationally symmetric. */
export const FLOWER_SPOTS: [number, number, [number, number]][] = [
  [48 * IN, F - 3 * IN, [0, 1]], [F - 3 * IN, 96 * IN, [1, 0]], [96 * IN, 3 * IN, [0, -1]], [3 * IN, 48 * IN, [-1, 0]],
];
/** Loading zones and gardens as [x0, y0, x1, y1]. */
export const LOADING_ZONES: Record<Alliance, [number, number, number, number]> = {
  red: [0, 96 * IN, LOADING_ZONE_IN.deep * IN, 120 * IN],
  blue: [F - LOADING_ZONE_IN.deep * IN, 24 * IN, F, 48 * IN],
};
export const GARDENS: Record<Alliance, [number, number, number, number]> = {
  red: [0, 0, GARDEN_IN.long * IN, GARDEN_IN.deep * IN],
  blue: [F - GARDEN_IN.long * IN, F - GARDEN_IN.deep * IN, F, F],
};

/**
 * A CELL in world space. `base`: centre of its closed inner end at floor level; `axis`: along the arm, from the
 * closed end towards the opening (outwards); `up`: from the floor towards the peak; `cross`: x.
 * The CELL tipped up has its opening facing outwards and 30° up, so robots score from beyond its end of the HIVE.
 */
export function cellFrame(h: Hive, side: 1 | -1) {
  const c = Math.cos(h.phi), s = Math.sin(h.phi);
  const ly = side * CELL_INNER_IN * IN, lz = CELL_FLOOR_IN * IN;
  const base: [number, number, number] = [h.x, C + ly * c - lz * s, PIVOT_Z + ly * s + lz * c];
  const axis: [number, number, number] = [0, side * c, side * s];
  const up: [number, number, number] = [0, -s, c];
  return { base, axis, up, cross: [1, 0, 0] as [number, number, number] };
}
/** A point in a CELL's frame: u across (x), v up from the floor, w out from the closed end (metres). */
export function cellLocal(f: ReturnType<typeof cellFrame>, p: readonly number[]) {
  const d = [p[0]! - f.base[0], p[1]! - f.base[1], p[2]! - f.base[2]];
  return { u: d[0]!, v: d[1]! * f.up[1] + d[2]! * f.up[2], w: d[1]! * f.axis[1] + d[2]! * f.axis[2] };
}
/** Whether a CELL-frame point lies inside the pentagon tube, shrunk by `m` metres. */
export function insideCell(q: { u: number; v: number; w: number }, m = 0): boolean {
  const W = (CELL_IN.wide / 2) * IN - m, wall = CELL_IN.wall * IN, tall = CELL_IN.tall * IN;
  if (q.w < m || q.w > CELL_IN.long * IN || q.v < m || q.v > tall - m || Math.abs(q.u) > W) return false;
  return q.v <= wall || Math.abs(q.u) <= W * ((tall - m - q.v) / (tall - wall));
}
/** The side (+1 = away from the audience) whose CELL opens upwards. */
export const upSide = (h: Hive): 1 | -1 => (h.target >= 0 ? 1 : -1);

export type ArenaEvents = { scored: number; flips: number };

export class Arena implements WorldHook {
  balls: Ball[] = [];
  hives: [Hive, Hive];
  flowers: Flower[];
  held: number[] = [];
  points = { hive: 0, flower: 0 };
  events: ArenaEvents = { scored: 0, flips: 0 };
  robotV: [number, number] = [0, 0];
  private lastPose: Pose | null = null;
  private cooldown = 0;
  private pickCooldown = 0;
  private settle = 0;

  /** `preload`: POLLEN the red robot starts holding, taken from the red loading zone. */
  readonly body: Footprint;
  private readonly radius: number;     // collision circle of the body against the HIVE and the FLOWERS
  private readonly reach: number;      // circle that keeps every corner inside the walls

  constructor(preload = 2, body: Footprint = DEFAULT_FOOTPRINT) {
    this.body = body;
    this.radius = 1.1 * Math.max(body.halfX, body.halfY);
    this.reach = Math.max(body.halfX, body.halfY);
    const t = (HIVE_TILT_DEG * Math.PI) / 180;
    const half = (HIVE_SPACING_IN / 2) * IN;
    this.hives = [
      { alliance: "red", x: C - half, phi: -t, target: -t, count: 0, scored: 0, cells: [{ side: 1, tags: [30, 31, 32, 33] }, { side: -1, tags: [34, 35, 36, 37] }] },
      { alliance: "blue", x: C + half, phi: t, target: t, count: 0, scored: 0, cells: [{ side: -1, tags: [38, 39, 40, 41] }, { side: 1, tags: [42, 43, 44, 45] }] },
    ];
    this.flowers = FLOWER_SPOTS.map(([x, y, wall]) => ({ x, y, stack: STACK, scored: 0, wall }));
    let id = 0;
    const add = (kind: BallKind, x: number, y: number) => {
      const r = ((kind === "pollen" ? POLLEN_D_IN : NECTAR_D_IN) / 2) * IN;
      this.balls.push({ id: id++, kind, r, p: [x, y, r], v: [0, 0, 0], state: "free" });
    };
    // 10 POLLEN + 4 NECTAR in each loading zone (approximate), mirrored by a half turn for blue.
    const mirror = (x: number, y: number): [number, number] => [F - x, F - y];
    for (const al of ["red", "blue"] as const) {
      const place = (x: number, y: number) => (al === "red" ? [x, y] : mirror(x, y)) as [number, number];
      for (let i = 0; i < 14; i++) {
        const col = i % 2, row = Math.floor(i / 2);
        const [x, y] = place((2.6 + col * 4.6) * IN, (97.8 + row * 3.2) * IN);
        add(i < 10 ? "pollen" : al, x, y);
      }
      for (let i = 0; i < 4; i++) {
        const [x, y] = place((30 + (i % 2) * 5) * IN, (128 + Math.floor(i / 2) * 5) * IN);
        add(al, x, y);
      }
    }
    for (let i = 0; i < Math.min(preload, INTAKE_CAPACITY); i++) { this.balls[i]!.state = "held"; this.held.push(i); }
    // The other 20 POLLEN start stacked in the FLOWERS (5 each) and are counted in `stack`.
    for (let i = 0; i < this.flowers.length * STACK; i++) this.balls.push({ id: id++, kind: "pollen", r: (POLLEN_D_IN / 2) * IN, p: [0, 0, -1], v: [0, 0, 0], state: "gone" });
  }

  /** Balls that exist on the field or in the robot, plus the ones stacked in the FLOWERS (40 / 8 / 8). */
  count(kind: BallKind): number { return this.balls.filter((b) => b.kind === kind).length; }
  get total(): number { return this.points.hive + this.points.flower; }
  /** True while something still moves, so the view knows it must redraw. */
  get active(): boolean { return this.settle > 0 || this.hives.some((h) => Math.abs(h.phi - h.target) > 1e-4); }

  /** Makes the balls move again after something placed or pushed them. */
  wake(): void { this.settle = 3; }

  fire(sim: Simulation): void {
    if (this.cooldown > 0 || this.held.length === 0) return;
    const b = this.balls[this.held.shift()!]!;
    const { x, y, theta } = sim.robot.pose;
    const speed = launchSpeed(sim.launcherPower);
    const a = (LAUNCH_ANGLE_DEG * Math.PI) / 180;
    const fx = Math.cos(theta), fy = Math.sin(theta);
    b.p = [x + fx * (this.body.halfX - 0.04), y + fy * (this.body.halfX - 0.04), Math.min(LAUNCH_HEIGHT_M, this.body.height)];
    b.v = [fx * speed * Math.cos(a) + this.robotV[0], fy * speed * Math.cos(a) + this.robotV[1], speed * Math.sin(a)];
    b.state = "free";
    this.cooldown = 0.3;
    this.settle = 3;
  }

  step(sim: Simulation, dt: number): void {
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.pickCooldown = Math.max(0, this.pickCooldown - dt);
    const robot = sim.robot;
    this.blockRobot(robot);
    const p = robot.pose;
    if (this.lastPose && dt > 0) this.robotV = [(p.x - this.lastPose.x) / dt, (p.y - this.lastPose.y) / dt];
    this.lastPose = { ...p };
    const robotMoving = Math.hypot(this.robotV[0], this.robotV[1]) > 1e-3;
    if (robotMoving) this.settle = Math.max(this.settle, 0.5);
    this.stepHives(dt);
    this.retrievePollen(sim);
    if (this.settle <= 0 && !robotMoving) return;
    this.settle = Math.max(0, this.settle - dt);
    let anyMoving = false;
    for (const b of this.balls) {
      if (b.state !== "free") continue;
      if (this.stepBall(b, dt)) anyMoving = true;
      this.robotContact(b, sim);
    }
    this.collideBalls();
    if (anyMoving) this.settle = Math.max(this.settle, 0.2);
  }

  /** Pushes the chassis out of the HIVE base and the FLOWERS. */
  blockRobot(robot: { pose: Pose; bumped: boolean }): void {
    let { x, y } = robot.pose;
    const b = HIVE_BASE, ROBOT_R = this.radius, H = this.reach;
    const nx = clip(x, b.x0, b.x1), ny = clip(y, b.y0, b.y1);
    const dx = x - nx, dy = y - ny, d = Math.hypot(dx, dy);
    if (d < ROBOT_R) {
      robot.bumped = true;
      if (d > 1e-9) { x = nx + (dx / d) * ROBOT_R; y = ny + (dy / d) * ROBOT_R; }
      else {
        const opts: [number, number, number][] = [[x - b.x0, b.x0 - ROBOT_R, y], [b.x1 - x, b.x1 + ROBOT_R, y], [y - b.y0, x, b.y0 - ROBOT_R], [b.y1 - y, x, b.y1 + ROBOT_R]];
        const o = opts.sort((u, v) => u[0] - v[0])[0]!;
        x = o[1]; y = o[2];
      }
    }
    for (const f of this.flowers) {
      const fx = x - f.x, fy = y - f.y, fd = Math.hypot(fx, fy), min = ROBOT_R + FLOWER_R;
      if (fd < min && fd > 1e-9) { robot.bumped = true; x = f.x + (fx / fd) * min; y = f.y + (fy / fd) * min; }
    }
    x = clip(x, H, F - H); y = clip(y, H, F - H);
    robot.pose = { ...robot.pose, x, y };
  }

  private stepHives(dt: number) {
    for (const h of this.hives) {
      const d = h.target - h.phi, max = 2.2 * dt;
      h.phi += Math.abs(d) <= max ? d : Math.sign(d) * max;
    }
  }

  private retrievePollen(sim: Simulation) {
    if (sim.intakePower <= 0.1 || this.held.length >= INTAKE_CAPACITY || this.pickCooldown > 0) return;
    const { x, y, theta } = sim.robot.pose;
    const ix = x + Math.cos(theta) * this.body.halfX, iy = y + Math.sin(theta) * this.body.halfX;
    for (const f of this.flowers) {
      if (f.stack <= 0 || Math.hypot(ix - f.x, iy - f.y) > 0.2) continue;
      const b = this.balls.find((q) => q.state === "gone" && q.kind === "pollen" && q.p[2] < 0);
      if (!b) return;
      f.stack--; b.state = "held"; b.p = [x, y, 0.3]; this.held.push(b.id); this.pickCooldown = 0.4;
      return;
    }
  }

  /** Integrates one ball; returns whether it is still moving. */
  stepBall(b: Ball, dt: number): boolean {
    const [p, v] = [b.p, b.v];
    v[2] -= GRAVITY * dt;
    p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt;
    if (p[2] <= b.r) {
      p[2] = b.r;
      v[2] = v[2] < -0.4 ? -v[2] * 0.3 : 0;
      const sp = Math.hypot(v[0], v[1]);
      if (sp > 0) { const k = Math.max(0, sp - 0.9 * dt) / sp; v[0] *= k; v[1] *= k; }
    }
    for (const ax of [0, 1] as const) {
      if (p[ax] < b.r) { p[ax] = b.r; v[ax] = Math.abs(v[ax]) * 0.5; }
      if (p[ax] > F - b.r) { p[ax] = F - b.r; v[ax] = -Math.abs(v[ax]) * 0.5; }
    }
    this.ballVsHive(b, dt);
    this.ballVsFlowers(b);
    return Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]) > 1e-3 || p[2] > b.r + 1e-4;
  }

  private ballVsHive(b: Ball, dt: number) {
    const [p, v] = [b.p, b.v];
    const prev = [p[0] - v[0] * dt, p[1] - v[1] * dt, p[2] - v[2] * dt];
    for (const h of this.hives) {
      const settled = Math.abs(h.phi - h.target) < 1e-3;
      for (const side of [1, -1] as const) {
        const f = cellFrame(h, side);
        const q = cellLocal(f, p);
        if (!insideCell(q, b.r * 0.5)) continue;
        const from = cellLocal(f, prev);
        // Scores only through the opening of the CELL that faces up; anything else bounces off the tube.
        if (settled && side === upSide(h) && from.w > CELL_IN.long * IN - b.r) {
          b.state = "gone"; b.p = [h.x, 0, 1]; b.v = [0, 0, 0];
          h.count++; h.scored++; this.points.hive++; this.events.scored++;
          if (h.count >= FLIP_THRESHOLD) { h.count = 0; h.target = -h.target; this.events.flips++; }
          return;
        }
        p[0] = prev[0]!; p[1] = prev[1]!; p[2] = prev[2]!;
        v[0] *= -0.3; v[1] *= -0.3; v[2] *= -0.3;
        return;
      }
    }
    // Low HIVE base bars: a ball rolling into them is pushed back out.
    const hb = HIVE_BASE;
    if (p[2] < 0.08 && p[0] > hb.x0 && p[0] < hb.x1 && p[1] > hb.y0 && p[1] < hb.y1) {
      const opts = [p[0] - hb.x0, hb.x1 - p[0], p[1] - hb.y0, hb.y1 - p[1]];
      const i = opts.indexOf(Math.min(...opts));
      if (i === 0) { p[0] = hb.x0 - b.r; v[0] = -Math.abs(v[0]) * 0.4; }
      if (i === 1) { p[0] = hb.x1 + b.r; v[0] = Math.abs(v[0]) * 0.4; }
      if (i === 2) { p[1] = hb.y0 - b.r; v[1] = -Math.abs(v[1]) * 0.4; }
      if (i === 3) { p[1] = hb.y1 + b.r; v[1] = Math.abs(v[1]) * 0.4; }
    }
  }

  private ballVsFlowers(b: Ball) {
    const [p, v] = [b.p, b.v];
    const top = FLOWER_IN.top * IN;
    for (const f of this.flowers) {
      const dx = p[0] - f.x, dy = p[1] - f.y, d = Math.hypot(dx, dy);
      if (v[2] < 0 && Math.abs(p[2] - top) < 0.04 && d < (FLOWER_IN.opening / 2) * IN) {
        b.state = "gone"; b.p = [0, 0, -1]; b.v = [0, 0, 0];
        if (b.kind === "pollen") f.stack++; else b.p = [0, 0, -2];
        f.scored++; this.points.flower++; this.events.scored++;
        return;
      }
      const min = FLOWER_R + b.r;
      if (p[2] < top && d < min && d > 1e-9) {
        p[0] = f.x + (dx / d) * min; p[1] = f.y + (dy / d) * min;
        const vn = (v[0] * dx + v[1] * dy) / d;
        if (vn < 0) { v[0] -= 1.5 * vn * (dx / d); v[1] -= 1.5 * vn * (dy / d); }
      }
    }
  }

  private robotContact(b: Ball, sim: Simulation) {
    if (b.p[2] - b.r > this.body.height) return;
    const { x, y, theta } = sim.robot.pose;
    const c = Math.cos(theta), s = Math.sin(theta);
    const dx = b.p[0] - x, dy = b.p[1] - y;
    const lx = dx * c + dy * s, ly = -dx * s + dy * c;
    const ex = this.body.halfX + b.r, ey = this.body.halfY + b.r;
    if (Math.abs(lx) >= ex || Math.abs(ly) >= ey) return;
    if (lx > 0 && Math.abs(ly) < Math.min(0.17, this.body.halfY * 0.8) && sim.intakePower > 0.1 && this.held.length < INTAKE_CAPACITY) {
      b.state = "held"; b.v = [0, 0, 0]; this.held.push(b.id);
      return;
    }
    const px = ex - Math.abs(lx), py = ey - Math.abs(ly);
    let nlx = lx, nly = ly;
    if (px < py) nlx = Math.sign(lx || 1) * ex; else nly = Math.sign(ly || 1) * ey;
    b.p[0] = x + nlx * c - nly * s; b.p[1] = y + nlx * s + nly * c;
    const nx = px < py ? Math.sign(lx || 1) * c : -Math.sign(ly || 1) * s;
    const ny = px < py ? Math.sign(lx || 1) * s : Math.sign(ly || 1) * c;
    const push = Math.max(0, this.robotV[0] * nx + this.robotV[1] * ny);
    const vn = b.v[0] * nx + b.v[1] * ny;
    const want = Math.max(push * 1.15, -vn * 0.3);
    if (vn < want) { b.v[0] += (want - vn) * nx; b.v[1] += (want - vn) * ny; }
    this.settle = Math.max(this.settle, 0.5);
  }

  private collideBalls() {
    const free = this.balls.filter((b) => b.state === "free");
    for (let i = 0; i < free.length; i++) {
      const a = free[i]!;
      for (let j = i + 1; j < free.length; j++) {
        const b = free[j]!;
        const dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1], dz = b.p[2] - a.p[2];
        const min = a.r + b.r;
        if (Math.abs(dx) >= min || Math.abs(dy) >= min || Math.abs(dz) >= min) continue;
        const d = Math.hypot(dx, dy, dz);
        if (d >= min || d < 1e-9) continue;
        const nx = dx / d, ny = dy / d, nz = dz / d, push = (min - d) / 2;
        a.p[0] -= nx * push; a.p[1] -= ny * push; a.p[2] -= nz * push;
        b.p[0] += nx * push; b.p[1] += ny * push; b.p[2] += nz * push;
        const rv = (b.v[0] - a.v[0]) * nx + (b.v[1] - a.v[1]) * ny + (b.v[2] - a.v[2]) * nz;
        if (rv < 0) {
          const j2 = (-(1 + 0.4) * rv) / 2;
          a.v[0] -= j2 * nx; a.v[1] -= j2 * ny; a.v[2] -= j2 * nz;
          b.v[0] += j2 * nx; b.v[1] += j2 * ny; b.v[2] += j2 * nz;
        }
      }
    }
  }
}

/** Launch speed in m/s for a launcher power in [0, 1]. */
export const launchSpeed = (power: number) => 3 + 5.5 * clip(power, 0, 1);

/** Range on the floor of a projectile launched from height h at speed v and angle a (radians), no drag. */
export function analyticRange(v: number, a: number, h: number, g = GRAVITY): number {
  const vx = v * Math.cos(a), vz = v * Math.sin(a);
  return (vx / g) * (vz + Math.sqrt(vz * vz + 2 * g * h));
}

export { FIELD_M };
