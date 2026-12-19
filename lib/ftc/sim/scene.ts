/** Builds the low-poly BIOBUZZ practice arena for the software renderer. All geometry is our own approximation. */
import {
  ALLIANCE_AREA_IN, ARM_DROP_IN, Arena, CELL_IN, FIELD_IN, FLOWER_IN, GARDENS, HIVE_ARM_IN, HIVE_BASE, HIVE_FRAME_IN, IN, LOADING_ZONES,
  ROBOT_H_IN, TILE_IN, WALL_H_IN, cellFrame, type Ball, type Hive,
} from "./arena.ts";
import { beam, box, disc, meshFaces, ring, type Camera, type Face, type RGB, type Sprite, type V3 } from "./render3d.ts";
import type { DriveKind, Pose } from "./robot.ts";
import { placeOnPose, type RobotModel } from "./robot-model.ts";

const F = FIELD_IN * IN;
const C = F / 2;
export const COLORS = {
  tileA: [84, 82, 92] as RGB, tileB: [92, 90, 100] as RGB, wall: [190, 205, 230] as RGB, rail: [150, 150, 165] as RGB,
  red: [226, 54, 72] as RGB, blue: [48, 120, 236] as RGB, redDeep: [92, 28, 44] as RGB, blueDeep: [26, 46, 96] as RGB,
  frame: [70, 72, 84] as RGB, arm: [130, 132, 146] as RGB, gold: [222, 176, 60] as RGB, green: [70, 170, 90] as RGB, black: [30, 30, 34] as RGB,
  pollen: [250, 214, 60] as RGB, white: [236, 236, 240] as RGB, chassis: [46, 23, 66] as RGB, accent: [167, 139, 250] as RGB, signal: [46, 230, 201] as RGB,
  wheel: [24, 24, 28] as RGB, ground: [20, 10, 29] as RGB,
};

export function staticFaces(lite: boolean): Face[] {
  const out: Face[] = [];
  const n = FIELD_IN / TILE_IN, t = TILE_IN * IN;
  out.push({ pts: [[-2.2, -1.6, -0.002], [F + 2.2, -1.6, -0.002], [F + 2.2, F + 1.6, -0.002], [-2.2, F + 1.6, -0.002]], color: COLORS.ground, layer: 0, flat: true, edge: false });
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    out.push({ pts: [[i * t, j * t, 0], [(i + 1) * t, j * t, 0], [(i + 1) * t, (j + 1) * t, 0], [i * t, (j + 1) * t, 0]], color: (i + j) % 2 ? COLORS.tileA : COLORS.tileB, layer: 0 });
  }
  // Alliance areas outside the field: red on the left, blue on the right (seen from the audience).
  const al = ALLIANCE_AREA_IN.long * IN, ad = ALLIANCE_AREA_IN.deep * IN;
  out.push({ pts: [[-ad, C - al / 2, 0], [0, C - al / 2, 0], [0, C + al / 2, 0], [-ad, C + al / 2, 0]], color: COLORS.redDeep, layer: 0, flat: true });
  out.push({ pts: [[F, C - al / 2, 0], [F + ad, C - al / 2, 0], [F + ad, C + al / 2, 0], [F, C + al / 2, 0]], color: COLORS.blueDeep, layer: 0, flat: true });
  const zone = (r: [number, number, number, number], color: RGB, alpha: number) =>
    out.push({ pts: [[r[0], r[1], 0.002], [r[2], r[1], 0.002], [r[2], r[3], 0.002], [r[0], r[3], 0.002]], color, alpha, layer: 1, flat: true });
  zone(LOADING_ZONES.red, COLORS.red, 0.35); zone(LOADING_ZONES.blue, COLORS.blue, 0.35);
  zone(GARDENS.red, COLORS.red, 0.9); zone(GARDENS.blue, COLORS.blue, 0.9);
  // Perimeter: translucent walls with an aluminium top rail.
  const wh = WALL_H_IN * IN;
  const wall = (a: [number, number], b: [number, number]) => {
    out.push({ pts: [[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], wh], [a[0], a[1], wh]], color: COLORS.wall, alpha: 0.16, twoSided: true, edge: false });
    out.push(...beam([a[0], a[1], wh], [b[0], b[1], wh], 0.03, COLORS.rail, { edge: false }));
  };
  wall([0, 0], [F, 0]); wall([F, 0], [F, F]); wall([F, F], [0, F]); wall([0, F], [0, 0]);
  // HIVE frame: base rectangle, two A-frame supports and the pivot axle.
  const b = HIVE_BASE, bt = 1.5 * IN, z = bt / 2;
  out.push(...beam([b.x0, b.y0, z], [b.x1, b.y0, z], bt, COLORS.frame), ...beam([b.x1, b.y0, z], [b.x1, b.y1, z], bt, COLORS.frame));
  out.push(...beam([b.x1, b.y1, z], [b.x0, b.y1, z], bt, COLORS.frame), ...beam([b.x0, b.y1, z], [b.x0, b.y0, z], bt, COLORS.frame));
  const apex = HIVE_FRAME_IN.apex * IN, pivot = HIVE_FRAME_IN.pivot * IN;
  for (const x of [b.x0, b.x1]) {
    out.push(...beam([x, b.y0, 0], [x, C, apex], 2 * IN, COLORS.frame), ...beam([x, b.y1, 0], [x, C, apex], 2 * IN, COLORS.frame));
  }
  out.push(...beam([b.x0, C, pivot], [b.x1, C, pivot], 1.6 * IN, COLORS.arm));
  return out;
}

export function flowerFaces(f: { x: number; y: number; wall: [number, number] }, lite: boolean): Face[] {
  const out: Face[] = [];
  const seg = lite ? 6 : 8;
  const top = FLOWER_IN.top * IN, ro = FLOWER_IN.ring * IN, ri = (FLOWER_IN.opening / 2) * IN;
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2, px = f.x + Math.cos(a) * ri * 1.1, py = f.y + Math.sin(a) * ri * 1.1;
    out.push(...beam([px, py, 0], [px, py, top], 0.6 * IN, COLORS.green, { edge: false }));
  }
  out.push(...ring([f.x, f.y, top], ri, ro, seg, COLORS.gold));
  out.push(...ring([f.x, f.y, FLOWER_IN.middle * IN], ri * 0.9, ro * 0.9, seg, COLORS.black));
  out.push(...ring([f.x, f.y, 0.43 * IN], (FLOWER_IN.bottomHole / 2) * IN, ro, seg, COLORS.black));
  // Backstop above the top ring, on the wall side.
  const [wx, wy] = f.wall, sx = -wy, sy = wx, bx = f.x + wx * ro, by = f.y + wy * ro, w = ro;
  out.push({ pts: [[bx - sx * w, by - sy * w, top], [bx + sx * w, by + sy * w, top], [bx + sx * w, by + sy * w, top + 4 * IN], [bx - sx * w, by - sy * w, top + 4 * IN]], color: COLORS.gold, twoSided: true });
  return out;
}

function hiveFaces(h: Hive): Face[] {
  const out: Face[] = [];
  const col = h.alliance === "red" ? COLORS.red : COLORS.blue;
  const c = Math.cos(h.phi), s = Math.sin(h.phi), pz = HIVE_FRAME_IN.pivot * IN;
  const at = (ly: number, lz: number): V3 => [h.x, C + ly * c - lz * s, pz + ly * s + lz * c];
  const end = (HIVE_ARM_IN / 2) * IN, knee = 4 * IN, drop = -ARM_DROP_IN * IN;
  for (const sd of [-1, 1]) {
    out.push(...beam(at(0, 0), at(sd * knee, drop), 1.6 * IN, COLORS.arm));
    out.push(...beam(at(sd * knee, drop), at(sd * end, drop), 1.6 * IN, COLORS.arm));
  }
  const W = (CELL_IN.wide / 2) * IN, V1 = CELL_IN.wall * IN, V2 = CELL_IN.tall * IN, D = CELL_IN.long * IN;
  const pent: [number, number][] = [[-W, 0], [W, 0], [W, V1], [0, V2], [-W, V1]];
  for (const cell of h.cells) {
    const fr = cellFrame(h, cell.side);
    const P = (u: number, v: number, w: number): V3 => [fr.base[0] + u, fr.base[1] + fr.up[1] * v + fr.axis[1] * w, fr.base[2] + fr.up[2] * v + fr.axis[2] * w];
    out.push({ pts: [P(-W, 0, 0), P(W, 0, 0), P(W, 0, D), P(-W, 0, D)], color: [226, 226, 232], twoSided: true });
    for (let i = 1; i < pent.length; i++) {
      const [u0, v0] = pent[i]!, [u1, v1] = pent[(i + 1) % pent.length]!;
      out.push({ pts: [P(u0, v0, 0), P(u1, v1, 0), P(u1, v1, D), P(u0, v0, D)], color: col, alpha: 0.45, twoSided: true });
    }
    // Closed inner end (solid pentagon) and the open outer end drawn as a frame only.
    out.push({ pts: pent.map(([u, v]) => P(u, v, 0)), color: col, alpha: 0.6, twoSided: true });
    out.push({ pts: pent.map(([u, v]) => P(u, v, D)), color: col, alpha: 0.08, twoSided: true });
    // AprilTag cluster under the floor.
    const tw = 1.6 * IN, o = -0.004;
    cell.tags.forEach((_, i) => {
      const u = (i - 1.5) * 4.4 * IN, m = D / 2;
      out.push({ pts: [P(u - tw, o, m - tw), P(u + tw, o, m - tw), P(u + tw, o, m + tw), P(u - tw, o, m + tw)], color: COLORS.white, twoSided: true, edge: false });
      out.push({ pts: [P(u - tw * 0.55, o * 2, m - tw * 0.55), P(u + tw * 0.55, o * 2, m - tw * 0.55), P(u + tw * 0.55, o * 2, m + tw * 0.55), P(u - tw * 0.55, o * 2, m + tw * 0.55)], color: COLORS.black, twoSided: true, edge: false });
    });
  }
  return out;
}

export function robotFaces(pose: Pose, drive: DriveKind, alliance: "red" | "blue", intakeOn: boolean, spin: number): Face[] {
  const out: Face[] = [];
  const th = pose.theta, c = Math.cos(th), s = Math.sin(th);
  const at = (fx: number, ly: number, z: number): V3 => [pose.x + fx * c - ly * s, pose.y + fx * s + ly * c, z];
  const h = 9 * IN, top = ROBOT_H_IN * IN;
  const panel = alliance === "red" ? COLORS.red : COLORS.blue;
  out.push(...box(at(0, 0, 2.6 * IN), [h, h * 0.86, 1.6 * IN], COLORS.chassis, th));
  for (const side of [-1, 1]) out.push(...box(at(0, side * h * 0.93, 3.8 * IN), [h * 0.92, 0.35 * IN, 2.6 * IN], panel, th));
  const wheelX = drive === "tank" ? [-h * 0.55, h * 0.55] : [-h * 0.68, h * 0.68];
  for (const wx of wheelX) for (const side of [-1, 1]) out.push(...box(at(wx, side * h * 0.78, 2 * IN), [2 * IN, 0.8 * IN, 2 * IN], drive === "mecanum" ? [60, 60, 70] : COLORS.wheel, th));
  // Uprights, hopper and launcher.
  for (const fx of [-h * 0.6, h * 0.1]) for (const side of [-1, 1]) out.push(...beam(at(fx, side * h * 0.6, 4 * IN), at(fx, side * h * 0.6, top - 2 * IN), 1 * IN, COLORS.arm, { edge: false }));
  out.push(...box(at(-h * 0.25, 0, top - 1.5 * IN), [h * 0.5, h * 0.55, 1.5 * IN], [70, 40, 96], th));
  out.push(...box(at(h * 0.55, 0, top - 2.2 * IN), [h * 0.3, 2.2 * IN, 2.2 * IN], COLORS.accent, th));
  // Intake roller at the front; teal while it runs.
  const roll = intakeOn ? COLORS.signal : [90, 90, 104] as RGB;
  out.push(...box(at(h + 0.9 * IN, 0, 2.4 * IN + Math.sin(spin) * 0.002), [0.9 * IN, h * 0.7, 1.1 * IN], roll, th));
  // Front arrow on the top plate.
  out.push({ pts: [at(h * 0.95, 0, top + 0.002), at(h * 0.55, h * 0.25, top + 0.002), at(h * 0.55, -h * 0.25, top + 0.002)], color: [255, 249, 255], flat: true, edge: false });
  return out;
}

const KIND_COLOR: Record<Ball["kind"], RGB> = { pollen: COLORS.pollen, red: COLORS.red, blue: COLORS.blue };

/** Everything that moves: HIVES, robot, balls and their shadows. */
/** A team's own robot body (imported mesh), with a front arrow on top so the heading stays readable. */
export function modelFaces(model: RobotModel, pose: Pose): Face[] {
  const at = placeOnPose(pose);
  const { halfX, height } = model.footprint;
  return [
    ...meshFaces(model.mesh, at),
    { pts: [at([halfX * 0.95, 0, height + 0.01]), at([halfX * 0.5, halfX * 0.3, height + 0.01]), at([halfX * 0.5, -halfX * 0.3, height + 0.01])], color: [255, 249, 255], flat: true, edge: false },
  ];
}

export function dynamicScene(arena: Arena, pose: Pose, drive: DriveKind, alliance: "red" | "blue", intakeOn: boolean, spin: number, lite: boolean, model?: RobotModel | null): { faces: Face[]; sprites: Sprite[] } {
  const faces: Face[] = [];
  for (const h of arena.hives) faces.push(...hiveFaces(h));
  faces.push(...(model ? modelFaces(model, pose) : robotFaces(pose, drive, alliance, intakeOn, spin)));
  const { sprites, shadows } = sceneSprites(arena, pose, model);
  if (!lite) faces.push(...shadows);
  return { faces, sprites };
}


/** Balls to draw as spheres (free, held in the hopper, stacked in the FLOWERS, scored in a CELL), plus soft floor shadows. */
export function sceneSprites(arena: Arena, pose: Pose, model?: RobotModel | null): { sprites: Sprite[]; shadows: Face[] } {
  const sprites: Sprite[] = [], shadows: Face[] = [];
  for (const b of arena.balls) {
    if (b.state !== "free") continue;
    sprites.push({ p: b.p, r: b.r, color: KIND_COLOR[b.kind] });
    shadows.push(disc([b.p[0], b.p[1], 0.003], b.r * 0.9, 6, [10, 6, 14], { alpha: 0.35, layer: 1, flat: true, edge: false }));
  }
  // Balls held by the robot sit in the hopper.
  const c = Math.cos(pose.theta), s = Math.sin(pose.theta);
  arena.held.forEach((id, i) => {
    const b = arena.balls[id]!;
    const fx = -0.05 - i * 0.075 + 0.075;
    sprites.push({ p: [pose.x + fx * c, pose.y + fx * s, (model ? model.footprint.height : ROBOT_H_IN * IN) + b.r], r: b.r, color: KIND_COLOR[b.kind] });
  });
  // Pollen stacked inside the FLOWERS.
  arena.flowers.forEach((f) => {
    const r = 1.4 * IN;
    for (let i = 0; i < Math.min(f.stack, 6); i++) sprites.push({ p: [f.x, f.y, 0.9 * IN + r + i * 2 * r], r, color: COLORS.pollen });
  });
  // Balls that scored in a CELL sit at its closed end (drawn up to 3 per CELL).
  for (const h of arena.hives) {
    const fr = cellFrame(h, h.target >= 0 ? 1 : -1);
    const r = 1.6 * IN;
    for (let i = 0; i < Math.min(h.count, 3); i++) sprites.push({ p: [fr.base[0] + (i - 1) * 2.2 * r, fr.base[1] + (fr.axis[1] + fr.up[1]) * r, fr.base[2] + (fr.axis[2] + fr.up[2]) * r], r, color: COLORS.pollen });
  }
  return { sprites, shadows };
}

export type CameraMode = "driverRed" | "driverBlue" | "overhead" | "follow" | "orbit" | "broadcast";
export const CAMERA_MODES: CameraMode[] = ["driverRed", "driverBlue", "broadcast", "overhead", "follow", "orbit"];
export type Orbit = { yaw: number; pitch: number; dist: number };

/**
 * The camera for a mode. `t` (seconds) drives the slow broadcast sweep; `still` (reduced motion) keeps it fixed on the field.
 */
export function cameraFor(mode: CameraMode, pose: Pose, orbit: Orbit, t = 0, still = false): Camera {
  const fov = (55 * Math.PI) / 180;
  switch (mode) {
    case "driverRed": return { eye: [-1.55, C, 2.15], target: [C * 1.1, C, 0.35], fov };
    case "driverBlue": return { eye: [F + 1.55, C, 2.15], target: [C * 0.9, C, 0.35], fov };
    case "overhead": return { eye: [C, C, 4.2], target: [C, C, 0], fov, up: [0, 1, 0] };
    case "follow": {
      const c = Math.cos(pose.theta), s = Math.sin(pose.theta);
      return { eye: [pose.x - c * 1.6, pose.y - s * 1.6, 1.3], target: [pose.x + c * 1.0, pose.y + s * 1.0, 0.3], fov };
    }
    case "orbit": {
      const cp = Math.cos(orbit.pitch);
      return { eye: [C + Math.cos(orbit.yaw) * cp * orbit.dist, C + Math.sin(orbit.yaw) * cp * orbit.dist, Math.sin(orbit.pitch) * orbit.dist], target: [C, C, 0.4], fov };
    }
    case "broadcast": {
      if (still) return { eye: [C, -2.9, 2.6], target: [C, C * 0.9, 0.2], fov: (42 * Math.PI) / 180 };
      const k = 0.6, sway = Math.sin(t * 0.09) * 1.5;
      return { eye: [C + sway, -2.9, 2.5 + Math.sin(t * 0.05) * 0.2], target: [C + (pose.x - C) * k, C + (pose.y - C) * k * 0.7, 0.25], fov: (42 * Math.PI) / 180 };
    }
  }
}
