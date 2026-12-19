/**
 * What the FLL table looks like: plain shapes (boxes, beams, cylinders) shared by the WebGL renderer and the
 * canvas fallback, plus the camera presets. Schematic models in LEGO-like colours, no bricks and no logos.
 */
import type { Camera, Face, RGB, V3 } from "../../ftc/sim/render3d.ts";
import { beam as beamFaces, box as boxFaces } from "../../ftc/sim/render3d.ts";
import { TABLE, regionAt, sampleAt } from "./field.ts";
import type { MissionState } from "./world.ts";
import type { Pose } from "./robot.ts";

export type Finish = "plastic" | "rubber" | "matte" | "metal" | "glow";
export type Prim =
  | { k: "box"; c: V3; half: V3; yaw: number; color: RGB; f: Finish }
  | { k: "beam"; a: V3; b: V3; t: number; color: RGB; f: Finish }
  | { k: "cyl"; a: V3; b: V3; r: number; color: RGB; f: Finish; phase: number };

export const WALL_RGB: RGB = [196, 160, 116];
const C: V3 = [TABLE.w / 2, TABLE.h / 2, 0];

/* ---------- table ---------- */

/** Border walls (outside the interior), the table top under the mat and the legs. */
export function tablePrims(): Prim[] {
  const { w, h, wall, wallT } = TABLE;
  const out: Prim[] = [
    { k: "box", c: [w / 2, -wallT / 2, wall / 2], half: [w / 2 + wallT, wallT / 2, wall / 2], yaw: 0, color: WALL_RGB, f: "matte" },
    { k: "box", c: [w / 2, h + wallT / 2, wall / 2], half: [w / 2 + wallT, wallT / 2, wall / 2], yaw: 0, color: WALL_RGB, f: "matte" },
    { k: "box", c: [-wallT / 2, h / 2, wall / 2], half: [wallT / 2, h / 2, wall / 2], yaw: 0, color: WALL_RGB, f: "matte" },
    { k: "box", c: [w + wallT / 2, h / 2, wall / 2], half: [wallT / 2, h / 2, wall / 2], yaw: 0, color: WALL_RGB, f: "matte" },
    { k: "box", c: [w / 2, h / 2, -0.012], half: [w / 2 + wallT, h / 2 + wallT, 0.012], yaw: 0, color: [150, 118, 84], f: "matte" },
    { k: "box", c: [w / 2, h / 2, -0.06], half: [w / 2 - 0.05, h / 2 - 0.05, 0.036], yaw: 0, color: [60, 44, 34], f: "matte" },
  ];
  for (const [x, y] of [[0.08, 0.08], [w - 0.08, 0.08], [0.08, h - 0.08], [w - 0.08, h - 0.08]] as const) {
    out.push({ k: "box", c: [x, y, -0.4], half: [0.035, 0.035, 0.32], yaw: 0, color: [46, 34, 28], f: "matte" });
  }
  return out;
}

/* ---------- missions ---------- */

const ease = (k: number) => k * k * (3 - 2 * k);

/** One mission model; `anim` 0…1 plays its action (lift, drop, flip, extend, raise, release). */
export function missionPrims(m: MissionState): Prim[] {
  const out: Prim[] = [];
  const k = ease(m.anim);
  const action = m.def.action;
  for (const b of m.def.blocks) {
    const [cx, cy] = b.c, [hx, hy] = b.half, h = b.h;
    const base = m.def.kind === "avoid" && m.touched ? ([110, 100, 110] as RGB) : b.color;
    out.push({ k: "box", c: [cx, cy, h / 2], half: [hx, hy, h / 2], yaw: 0, color: base, f: "plastic" });
    if (m.def.kind === "avoid") {
      out.push({ k: "box", c: [cx, cy, h + 0.012], half: [hx * 0.6, hy * 0.6, 0.012], yaw: 0, color: [240, 240, 236], f: "plastic" });
      continue;
    }
    const top = h;
    switch (action) {
      case "lift":
        out.push({ k: "box", c: [cx, cy, top + 0.012 + k * 0.07], half: [hx * 0.75, hy * 0.75, 0.01], yaw: k * 1.2, color: [44, 46, 54], f: "plastic" });
        out.push({ k: "beam", a: [cx - hx * 0.9, cy, top + 0.022 + k * 0.07], b: [cx + hx * 0.9, cy, top + 0.022 + k * 0.07], t: 0.008, color: [250, 200, 30], f: "plastic" });
        break;
      case "drop": {
        const a = k * (Math.PI / 2) * 0.95, L = 0.09;
        const p: V3 = [cx, cy - hy * 0.6, top];
        out.push({ k: "beam", a: p, b: [p[0], p[1] - Math.sin(a) * L, p[2] + Math.cos(a) * L], t: 0.016, color: [40, 120, 52], f: "plastic" });
        break;
      }
      case "flip": {
        const a = k * Math.PI * 0.5, L = 0.07;
        const p: V3 = [cx, cy, top];
        out.push({ k: "beam", a: p, b: [p[0], p[1] - Math.sin(a) * L, p[2] + Math.cos(a) * L], t: 0.006, color: [240, 240, 236], f: "plastic" });
        out.push({ k: "beam", a: [p[0] + 0.02, p[1] - Math.sin(a) * L * 0.75, p[2] + Math.cos(a) * L * 0.75], b: [p[0], p[1] - Math.sin(a) * L, p[2] + Math.cos(a) * L], t: 0.022, color: [214, 40, 52], f: "plastic" });
        break;
      }
      case "extend": {
        const L = 0.015 + k * 0.1;
        out.push({ k: "box", c: [cx, cy - hy - L / 2, 0.012], half: [hx * 0.35, L / 2, 0.012], yaw: 0, color: [240, 236, 220], f: "plastic" });
        break;
      }
      case "raise": {
        const z = top * 0.55 + k * 0.08;
        out.push({ k: "box", c: [cx, cy, z], half: [hx * 1.15, hy * 1.15, 0.007], yaw: 0, color: [240, 240, 236], f: "plastic" });
        out.push({ k: "beam", a: [cx - hx * 0.8, cy - hy * 0.8, z], b: [cx - hx * 0.8, cy - hy * 0.8, z + 0.05], t: 0.008, color: [40, 120, 52], f: "plastic" });
        out.push({ k: "beam", a: [cx + hx * 0.8, cy + hy * 0.5, z], b: [cx + hx * 0.8, cy + hy * 0.5, z + 0.07], t: 0.008, color: [40, 120, 52], f: "plastic" });
        break;
      }
      case "release": {
        if (!m.def.solid && m.anim <= 0) break;
        for (let i = 0; i < 3; i++) {
          const off = (i - 1) * 0.018;
          let p: V3;
          if (m.def.solid) {
            const d = k * 0.07, ang = -Math.PI / 2 + (i - 1) * 0.8;
            p = [cx + Math.cos(ang) * d + (1 - k) * off, cy + Math.sin(ang) * d, Math.max(0.01, top + 0.012 + Math.sin(k * Math.PI) * 0.04 - k * top)];
          } else p = [cx + off, cy, 0.14 - k * (0.13 - top)];
          out.push({ k: "box", c: p, half: [0.01, 0.01, 0.01], yaw: i + k * 3, color: [250, 200, 30], f: "plastic" });
        }
        break;
      }
    }
  }
  return out;
}

/* ---------- robot ---------- */

export const ROBOT_RGB = { frame: [74, 78, 88] as RGB, white: [236, 236, 230] as RGB, yellow: [250, 200, 30] as RGB, tyre: [24, 24, 26] as RGB, grey: [160, 164, 172] as RGB, light: [46, 230, 201] as RGB };

/** The practice robot at a pose; `armDeg` is the port C motor position, `wheels` the wheel angles in radians. */
export function robotPrims(pose: Pose, armDeg: number, wheels: [number, number]): Prim[] {
  const c = Math.cos(pose.theta), s = Math.sin(pose.theta);
  const P = (fx: number, ly: number, z: number): V3 => [pose.x + c * fx - s * ly, pose.y + s * fx + c * ly, z];
  const yaw = pose.theta, R = ROBOT_RGB;
  const out: Prim[] = [
    { k: "box", c: P(0, 0, 0.034), half: [0.088, 0.052, 0.01], yaw, color: R.frame, f: "matte" },
    { k: "beam", a: P(-0.1, 0.074, 0.03), b: P(0.1, 0.074, 0.03), t: 0.012, color: R.grey, f: "plastic" },
    { k: "beam", a: P(-0.1, -0.074, 0.03), b: P(0.1, -0.074, 0.03), t: 0.012, color: R.grey, f: "plastic" },
    { k: "beam", a: P(0.094, -0.08, 0.03), b: P(0.094, 0.08, 0.03), t: 0.012, color: R.grey, f: "plastic" },
    { k: "beam", a: P(-0.094, -0.08, 0.03), b: P(-0.094, 0.08, 0.03), t: 0.012, color: R.grey, f: "plastic" },
    { k: "box", c: P(-0.02, 0, 0.074), half: [0.05, 0.04, 0.03], yaw, color: R.white, f: "plastic" },
    { k: "box", c: P(-0.02, 0, 0.105), half: [0.022, 0.022, 0.0015], yaw, color: R.light, f: "glow" },
    { k: "box", c: P(-0.065, 0, 0.1), half: [0.004, 0.012, 0.004], yaw, color: R.yellow, f: "plastic" },
    { k: "box", c: P(0, 0.043, 0.03), half: [0.038, 0.011, 0.02], yaw, color: R.white, f: "plastic" },
    { k: "box", c: P(0, -0.043, 0.03), half: [0.038, 0.011, 0.02], yaw, color: R.white, f: "plastic" },
    { k: "box", c: P(-0.08, 0, 0.012), half: [0.01, 0.01, 0.01], yaw, color: R.grey, f: "metal" },
    { k: "box", c: P(0.075, 0, 0.016), half: [0.012, 0.012, 0.011], yaw, color: [30, 30, 34], f: "plastic" },
    { k: "box", c: P(0.058, 0, 0.068), half: [0.018, 0.022, 0.02], yaw, color: R.white, f: "plastic" },
  ];
  ([[0.064, wheels[0]], [-0.064, wheels[1]]] as const).forEach(([ly, ph]) => {
    const side = Math.sign(ly);
    out.push({ k: "cyl", a: P(0, ly - side * 0.008, 0.028), b: P(0, ly + side * 0.008, 0.028), r: 0.028, color: R.tyre, f: "rubber", phase: ph });
    const tip = P(Math.cos(ph) * 0.02, ly + side * 0.0085, 0.028 + Math.sin(ph) * 0.02);
    out.push({ k: "beam", a: P(0, ly + side * 0.0085, 0.028), b: tip, t: 0.006, color: R.grey, f: "plastic" });
  });
  const phi = ((-35 + armDeg) * Math.PI) / 180, L = 0.085;
  const pivot = P(0.07, 0, 0.075);
  const tip: V3 = [pivot[0] + c * Math.cos(phi) * L, pivot[1] + s * Math.cos(phi) * L, pivot[2] + Math.sin(phi) * L];
  out.push({ k: "beam", a: P(0.07, -0.03, 0.075), b: P(0.07, 0.03, 0.075), t: 0.01, color: R.yellow, f: "plastic" });
  out.push({ k: "beam", a: pivot, b: tip, t: 0.012, color: R.yellow, f: "plastic" });
  const cross: V3 = [-s * 0.04, c * 0.04, 0];
  out.push({ k: "beam", a: [tip[0] - cross[0], tip[1] - cross[1], tip[2]], b: [tip[0] + cross[0], tip[1] + cross[1], tip[2]], t: 0.012, color: R.yellow, f: "plastic" });
  return out;
}

/* ---------- cameras ---------- */

export type FllCameraMode = "broadcast" | "driver" | "overhead" | "follow" | "orbit";
export const FLL_CAMERA_MODES: FllCameraMode[] = ["broadcast", "driver", "overhead", "follow", "orbit"];
export type Orbit = { yaw: number; pitch: number; dist: number };
export const ORBIT0: Orbit = { yaw: -1.9, pitch: 0.7, dist: 2.7 };

export function fllCamera(mode: FllCameraMode, pose: Pose, orbit: Orbit, t = 0, still = false): Camera {
  const fov = (50 * Math.PI) / 180;
  switch (mode) {
    case "driver": return { eye: [0.55, -0.85, 0.85], target: [1.05, 0.5, 0], fov };
    case "overhead": return { eye: [C[0], C[1], 2.55], target: [C[0], C[1], 0], fov, up: [0, 1, 0] };
    case "follow": {
      const c = Math.cos(pose.theta), s = Math.sin(pose.theta);
      return { eye: [pose.x - c * 0.55, pose.y - s * 0.55, 0.42], target: [pose.x + c * 0.4, pose.y + s * 0.4, 0.02], fov: (60 * Math.PI) / 180 };
    }
    case "orbit": {
      const cp = Math.cos(orbit.pitch);
      return { eye: [C[0] + Math.cos(orbit.yaw) * cp * orbit.dist, C[1] + Math.sin(orbit.yaw) * cp * orbit.dist, Math.sin(orbit.pitch) * orbit.dist], target: [C[0], C[1], 0.05], fov };
    }
    case "broadcast": {
      const f = (44 * Math.PI) / 180;
      if (still) return { eye: [C[0], -1.35, 1.45], target: [C[0], 0.52, 0], fov: f };
      const sway = Math.sin(t * 0.1) * 0.45;
      return { eye: [C[0] + sway, -1.35, 1.42 + Math.sin(t * 0.06) * 0.06], target: [C[0] + (pose.x - C[0]) * 0.35, 0.5 + (pose.y - C[1]) * 0.25, 0], fov: f };
    }
  }
}

/* ---------- canvas fallback ---------- */

/** The mat as floor faces (run-length merged cells of the sensor regions). */
export function matFaces(lite: boolean): Face[] {
  const cols = lite ? 60 : 118, rows = lite ? 29 : 57;
  const dx = TABLE.w / cols, dy = TABLE.h / rows;
  const out: Face[] = [];
  for (let j = 0; j < rows; j++) {
    const y0 = j * dy, y1 = y0 + dy;
    let start = 0, cur = regionAt(dx / 2, y0 + dy / 2);
    for (let i = 1; i <= cols; i++) {
      const r = i < cols ? regionAt((i + 0.5) * dx, y0 + dy / 2) : null;
      if (r !== cur) {
        const x0 = start * dx, x1 = i * dx, col = sampleAt((start + 0.5) * dx, y0 + dy / 2).rgb;
        out.push({ pts: [[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]], color: col, layer: 0, flat: true, edge: false });
        start = i; if (r) cur = r;
      }
    }
  }
  return out;
}

/** Converts shape primitives to faces for the canvas renderer. */
export function primFaces(prims: Prim[]): Face[] {
  const out: Face[] = [];
  for (const p of prims) {
    if (p.k === "box") out.push(...boxFaces(p.c, p.half, p.color, p.yaw));
    else if (p.k === "beam") out.push(...beamFaces(p.a, p.b, p.t, p.color));
    else out.push(...beamFaces(p.a, p.b, p.r * 1.8, p.color));
  }
  // Faces at or under the mat plane (table top, apron, legs) are painted first, before the mat.
  for (const f of out) if (f.pts.every((q) => q[2] <= 0.0001)) f.layer = 0;
  return out;
}
