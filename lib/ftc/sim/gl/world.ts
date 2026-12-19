/**
 * Geometry for the WebGL practice arena: the BIOBUZZ field approximation, an original ropros hall around it
 * (bleachers, driver-station tables, scoreboards, light rigs, banners) and the default robot. No FIRST logos or sponsors.
 */
import {
  ALLIANCE_AREA_IN, APRILTAG_IDS, ARM_DROP_IN, CELL_IN, FIELD_IN, FLOWER_IN, GARDENS, HIVE_ARM_IN, HIVE_BASE, HIVE_FRAME_IN, IN, LOADING_ZONES,
  TILE_IN, WALL_H_IN, cellFrame, type Arena, type Hive,
} from "../arena.ts";
import type { RGB, V3 } from "../render3d.ts";
import type { DriveKind, Pose } from "../robot.ts";
import { placeOnPose, type RobotModel } from "../robot-model.ts";
import { meshFaces } from "../render3d.ts";
import { mul, rotZ, translate } from "./math.ts";
import { MAT, MeshBuilder, boundsOf, type Color, type Mat } from "./mesh.ts";
import { atlasRect, crowdSeats, rng } from "./textures.ts";

const F = FIELD_IN * IN;
const C = F / 2;
/** The hall: a dark room this far beyond the field on every side. */
export const HALL = 8.2;

export const PAL = {
  hallFloor: [24, 16, 32] as RGB, surround: [34, 31, 40] as RGB, hallWall: [36, 22, 52] as RGB, ceiling: [16, 10, 24] as RGB,
  foam: [128, 128, 134] as RGB, alu: [178, 182, 192] as RGB, aluDark: [92, 96, 108] as RGB, poly: [205, 220, 240] as RGB,
  red: [214, 44, 62] as RGB, blue: [40, 104, 226] as RGB, gold: [228, 180, 56] as RGB, green: [64, 160, 84] as RGB, black: [28, 28, 32] as RGB,
  white: [240, 240, 244] as RGB, chassis: [52, 26, 74] as RGB, accent: [167, 139, 250] as RGB, signal: [46, 230, 201] as RGB,
  rubber: [30, 30, 34] as RGB, bleacher: [58, 50, 70] as RGB, table: [44, 40, 50] as RGB, truss: [60, 62, 70] as RGB,
};

const tapeCol = (c: RGB, a = 1): Color => [c[0], c[1], c[2], a];

/** A quad centred on `c`, `right` and `up` as seen by its viewer (its normal points at the viewer). */
export function facingQuad(b: MeshBuilder, c: V3, right: V3, up: V3, w: number, h: number, col: Color, m: Mat, uv: [number, number, number, number] = [0, 0, 1, 1]) {
  const P = (sx: number, sy: number): V3 => [c[0] + right[0] * sx * w / 2 + up[0] * sy * h / 2, c[1] + right[1] * sx * w / 2 + up[1] * sy * h / 2, c[2] + right[2] * sx * w / 2 + up[2] * sy * h / 2];
  b.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), col, m, uv);
}

/** A flat ring with some thickness (FLOWER rings). */
function ringSolid(b: MeshBuilder, c: V3, ri: number, ro: number, h: number, seg: number, col: Color, m: Mat) {
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
    const P = (r: number, a: number, z: number): V3 => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), c[2] + z];
    b.quad(P(ri, a0, h), P(ro, a0, h), P(ro, a1, h), P(ri, a1, h), col, m);
    b.quad(P(ri, a1, 0), P(ro, a1, 0), P(ro, a0, 0), P(ri, a0, 0), col, m);
    b.quad(P(ro, a0, 0), P(ro, a1, 0), P(ro, a1, h), P(ro, a0, h), col, m);
    b.quad(P(ri, a1, 0), P(ri, a0, 0), P(ri, a0, h), P(ri, a1, h), col, m);
  }
}

/** Tape outline of a rectangle [x0, y0, x1, y1], `w` wide, inside the rectangle. */
function tapeRect(b: MeshBuilder, r: [number, number, number, number], w: number, col: Color, z = 0.0016) {
  const [x0, y0, x1, y1] = r;
  const strip = (a: [number, number], c: [number, number]) => b.quad([a[0], a[1], z], [c[0], a[1], z], [c[0], c[1], z], [a[0], c[1], z], col, MAT.tape);
  strip([x0, y0], [x1, y0 + w]); strip([x0, y1 - w], [x1, y1]); strip([x0, y0 + w], [x0 + w, y1 - w]); strip([x1 - w, y0 + w], [x1, y1 - w]);
}

export type Chunk = { name: string; first: number; count: number; c: V3; r: number; shadow: boolean };
export type Crowd = { c: V3; r: number; inst: Float32Array };
export type StaticWorld = { opaque: Float32Array; chunks: Chunk[]; transparent: Float32Array; crowd: Crowd[]; person: Float32Array; shadowPoints: V3[] };

/** Everything that never moves. */
export function buildStatic(): StaticWorld {
  const chunks: Chunk[] = [];
  const all: number[] = [];
  const glass = new MeshBuilder();
  const chunk = (name: string, shadow: boolean, fn: (b: MeshBuilder) => void, cull = true) => {
    const b = new MeshBuilder();
    fn(b);
    const first = all.length / 16;
    for (const v of b.data) all.push(v);
    const bs = boundsOf(b.data);
    chunks.push({ name, first, count: b.count, c: bs.c, r: cull ? bs.r : 1e6, shadow });
  };

  chunk("hall", false, (b) => {
    const L = -HALL, R = F + HALL, H = 7.5;
    b.quad([L, L, -0.004], [R, L, -0.004], [R, R, -0.004], [L, R, -0.004], PAL.hallFloor, MAT.matte);
    b.quad([-0.7, -0.7, -0.002], [F + 0.7, -0.7, -0.002], [F + 0.7, F + 0.7, -0.002], [-0.7, F + 0.7, -0.002], PAL.surround, MAT.rubber);
    const wall = (a: [number, number], c: [number, number]) => b.quad([a[0], a[1], 0], [c[0], c[1], 0], [c[0], c[1], H], [a[0], a[1], H], PAL.hallWall, MAT.matte);
    wall([L, L], [R, L]); wall([R, L], [R, R]); wall([R, R], [L, R]); wall([L, R], [L, L]);
    b.quad([L, R, H], [R, R, H], [R, L, H], [L, L, H], PAL.ceiling, MAT.matte);
    // A low accent stripe along the walls.
    const stripe = (a: [number, number], c: [number, number]) => b.quad([a[0], a[1], 1.15], [c[0], c[1], 1.15], [c[0], c[1], 1.22], [a[0], a[1], 1.22], [120, 40, 160], MAT.glow);
    const e = 0.01;
    stripe([L + e, L + e], [R - e, L + e]); stripe([R - e, L + e], [R - e, R - e]); stripe([R - e, R - e], [L + e, R - e]); stripe([L + e, R - e], [L + e, L + e]);
  }, false);

  chunk("field", false, (b) => {
    const n = FIELD_IN / TILE_IN, t = TILE_IN * IN, r = rng(36);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const k = 0.95 + r() * 0.1;
      const col: RGB = [PAL.foam[0] * k, PAL.foam[1] * k, PAL.foam[2] * k];
      b.quad([i * t, j * t, 0], [(i + 1) * t, j * t, 0], [(i + 1) * t, (j + 1) * t, 0], [i * t, (j + 1) * t, 0], col, MAT.foam);
    }
    // Gaffer tape: loading zones outlined, gardens filled, alliance areas outlined on the hall floor.
    const w = 2 * IN;
    tapeRect(b, LOADING_ZONES.red, w, tapeCol(PAL.red)); tapeRect(b, LOADING_ZONES.blue, w, tapeCol(PAL.blue));
    const fillTape = (r4: [number, number, number, number], col: RGB) => b.quad([r4[0], r4[1], 0.0016], [r4[2], r4[1], 0.0016], [r4[2], r4[3], 0.0016], [r4[0], r4[3], 0.0016], col, MAT.tape);
    fillTape(GARDENS.red, PAL.red); fillTape(GARDENS.blue, PAL.blue);
    const al = ALLIANCE_AREA_IN.long * IN, ad = ALLIANCE_AREA_IN.deep * IN;
    tapeRect(b, [-ad, C - al / 2, -0.06, C + al / 2], w, tapeCol(PAL.red), 0.0005);
    tapeRect(b, [F + 0.06, C - al / 2, F + ad, C + al / 2], w, tapeCol(PAL.blue), 0.0005);
  });

  chunk("perimeter", true, (b) => {
    const wh = WALL_H_IN * IN, post = 1 * IN, step = TILE_IN * IN;
    const side = (a: [number, number], c: [number, number]) => {
      const len = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.round(len / step);
      const dx = (c[0] - a[0]) / len, dy = (c[1] - a[1]) / len;
      for (let i = 0; i <= n; i++) {
        const x = a[0] + dx * i * step, y = a[1] + dy * i * step;
        b.box([x, y, wh / 2], [post / 2, post / 2, wh / 2 + 0.01], PAL.alu, MAT.brushed);
      }
      b.beam([a[0], a[1], wh], [c[0], c[1], wh], post, PAL.alu, MAT.brushed);
      b.beam([a[0], a[1], post / 2], [c[0], c[1], post / 2], post, PAL.aluDark, MAT.brushed);
      for (let i = 0; i < n; i++) {
        const x0 = a[0] + dx * (i * step + post / 2), y0 = a[1] + dy * (i * step + post / 2);
        const x1 = a[0] + dx * ((i + 1) * step - post / 2), y1 = a[1] + dy * ((i + 1) * step - post / 2);
        glass.quad([x0, y0, post], [x1, y1, post], [x1, y1, wh - post / 2], [x0, y0, wh - post / 2], [PAL.poly[0], PAL.poly[1], PAL.poly[2], 0.14], MAT.poly);
      }
    };
    side([0, 0], [F, 0]); side([F, 0], [F, F]); side([F, F], [0, F]); side([0, F], [0, 0]);
  });

  chunk("hive-frame", true, (b) => {
    const h = HIVE_BASE, bt = 1.5 * IN, z = bt / 2, col = PAL.aluDark, m = MAT.metal;
    b.beam([h.x0, h.y0, z], [h.x1, h.y0, z], bt, col, m); b.beam([h.x1, h.y0, z], [h.x1, h.y1, z], bt, col, m);
    b.beam([h.x1, h.y1, z], [h.x0, h.y1, z], bt, col, m); b.beam([h.x0, h.y1, z], [h.x0, h.y0, z], bt, col, m);
    const apex = HIVE_FRAME_IN.apex * IN, pivot = HIVE_FRAME_IN.pivot * IN;
    for (const x of [h.x0, h.x1]) {
      b.beam([x, h.y0, 0], [x, C, apex], 2 * IN, col, m); b.beam([x, h.y1, 0], [x, C, apex], 2 * IN, col, m);
      b.beam([x, h.y0 + 0.25, 0.42], [x, h.y1 - 0.25, 0.42], 1 * IN, col, m);
    }
    b.cylinder([h.x0, C, pivot], [h.x1, C, pivot], 0.8 * IN, 12, PAL.alu, MAT.metal);
  });

  chunk("flowers", true, (b) => {
    const top = FLOWER_IN.top * IN, ro = FLOWER_IN.ring * IN, ri = (FLOWER_IN.opening / 2) * IN;
    for (const f of FLOWER_CENTRES) {
      for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2, px = f.x + Math.cos(a) * ri * 1.1, py = f.y + Math.sin(a) * ri * 1.1;
        b.cylinder([px, py, 0], [px, py, top], 0.3 * IN, 6, PAL.green, MAT.plastic);
      }
      ringSolid(b, [f.x, f.y, top - 0.3 * IN], ri, ro, 0.6 * IN, 16, PAL.gold, MAT.plastic);
      ringSolid(b, [f.x, f.y, FLOWER_IN.middle * IN], ri * 0.9, ro * 0.9, 0.4 * IN, 16, PAL.black, MAT.plastic);
      ringSolid(b, [f.x, f.y, 0], (FLOWER_IN.bottomHole / 2) * IN, ro, 0.43 * IN, 16, PAL.black, MAT.plastic);
      const [wx, wy] = f.wall, sx = -wy, sy = wx, bx = f.x + wx * ro, by = f.y + wy * ro;
      b.box([bx, by, top + 2 * IN], [Math.abs(sx) * ro + 0.003, Math.abs(sy) * ro + 0.003, 2 * IN], PAL.gold, MAT.plastic);
    }
  });

  for (const al of ["red", "blue"] as const) chunk(`station-${al}`, false, (b) => {
    const s = al === "red" ? -1 : 1, x = al === "red" ? -0.85 : F + 0.85, col = al === "red" ? PAL.red : PAL.blue;
    for (const dy of [-0.62, 0.62]) {
      const y = C + dy;
      b.box([x, y, 0.74], [0.3, 0.55, 0.02], PAL.table, MAT.painted);
      b.box([x + s * 0.28, y, 0.4], [0.012, 0.53, 0.32], col, MAT.painted);
      for (const lx of [-0.26, 0.26]) for (const ly of [-0.5, 0.5]) b.box([x + lx, y + ly, 0.37], [0.015, 0.015, 0.37], PAL.aluDark, MAT.metal);
      // Driver station: a tablet on a stand and two gamepads.
      b.box([x + s * 0.05, y, 0.84], [0.01, 0.12, 0.08], [20, 20, 24], MAT.glossy);
      facingQuad(b, [x + s * 0.0615, y, 0.84], [0, s, 0], [0, 0, 1], 0.21, 0.13, [60, 140, 170], MAT.glow);
      for (const gy of [-0.25, 0.25]) b.box([x - s * 0.12, y + gy, 0.775], [0.05, 0.08, 0.015], [32, 32, 36], MAT.plastic);
    }
  });

  for (const sd of [-1, 1] as const) chunk(`bleacher-${sd}`, false, (b) => {
    for (let i = 0; i < BLEACHER_ROWS; i++) {
      const y = sd < 0 ? -2.3 - i * 0.62 : F + 2.3 + i * 0.62, top = 0.28 + i * 0.36;
      b.box([C, y, top / 2], [BLEACHER_HALF, 0.31, top / 2], PAL.bleacher, MAT.painted);
      b.box([C, y - sd * 0.29, top + 0.012], [BLEACHER_HALF, 0.03, 0.012], PAL.alu, MAT.brushed);
    }
    const yr = sd < 0 ? -1.95 : F + 1.95;
    b.beam([C - BLEACHER_HALF, yr, 0.9], [C + BLEACHER_HALF, yr, 0.9], 0.03, PAL.alu, MAT.metal);
    for (let k = 0; k <= 8; k++) { const x = C - BLEACHER_HALF + (k / 8) * BLEACHER_HALF * 2; b.beam([x, yr, 0], [x, yr, 0.9], 0.03, PAL.alu, MAT.metal); }
    // Ad boards in front of the bleachers: ropros banners.
    const yb = sd < 0 ? -1.7 : F + 1.7;
    b.box([C, yb, 0.28], [BLEACHER_HALF, 0.025, 0.28], [24, 14, 32], MAT.matte);
    facingQuad(b, [C, yb - sd * 0.03, 0.3], [sd < 0 ? -1 : 1, 0, 0], [0, 0, 1], BLEACHER_HALF * 2, 0.5, PAL.white, MAT.banner, [0, 0, 4, 1]);
  });

  chunk("scoreboards", false, (b) => {
    for (const sd of [-1, 1] as const) {
      const x = sd > 0 ? F + 3.6 : -3.6, w = 2.6, h = 1.3, z = 1.68;
      b.box([x + sd * 0.12, C, z], [0.1, w / 2 + 0.12, h / 2 + 0.12], [18, 18, 22], MAT.plastic);
      facingQuad(b, [x - sd * 0.005, C, z], [0, sd > 0 ? -1 : 1, 0], [0, 0, 1], w, h, PAL.white, MAT.board);
      for (const dy of [-0.9, 0.9]) b.box([x + sd * 0.12, C + dy, (z - h / 2) / 2], [0.06, 0.06, (z - h / 2) / 2], PAL.truss, MAT.metal);
    }
  });

  chunk("rigs", false, (b) => {
    const z = 5.2, x0 = -1.6, x1 = F + 1.6;
    for (const yc of [C - 1.3, C + 1.3]) {
      const corners: [number, number][] = [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]];
      for (const [dy, dz] of corners) b.beam([x0, yc + dy, z + dz], [x1, yc + dy, z + dz], 0.035, PAL.truss, MAT.metal);
      const n = 14;
      for (let i = 0; i < n; i++) {
        const xa = x0 + ((x1 - x0) * i) / n, xb = x0 + ((x1 - x0) * (i + 1)) / n;
        for (const dy of [-0.15, 0.15]) b.beam([xa, yc + dy, z - 0.15], [xb, yc + dy, z + 0.15], 0.02, PAL.truss, MAT.metal);
        b.beam([xa, yc - 0.15, z - 0.15], [xb, yc + 0.15, z - 0.15], 0.02, PAL.truss, MAT.metal);
      }
      for (let i = 0; i < 6; i++) {
        const x = x0 + 0.6 + ((x1 - x0 - 1.2) * i) / 5;
        b.cylinder([x, yc, z - 0.2], [x, yc, z - 0.5], 0.12, 12, [26, 26, 30], MAT.metal, true);
        b.cylinder([x, yc, z - 0.505], [x, yc, z - 0.51], 0.1, 12, [255, 246, 228], MAT.glow, true);
      }
    }
    for (const yc of [C - 1.3, C + 1.3]) for (const x of [x0, x1]) b.beam([x, yc, 0], [x, yc, z + 0.15], 0.06, PAL.truss, MAT.metal);
  });

  chunk("banners", false, (b) => {
    const H = 3.6, w = 3.6, h = 0.9;
    for (const x of [C - 4.4, C, C + 4.4]) {
      facingQuad(b, [x, F + HALL - 0.02, H], [1, 0, 0], [0, 0, 1], w, h, PAL.white, MAT.banner);
      facingQuad(b, [x, -HALL + 0.02, H], [-1, 0, 0], [0, 0, 1], w, h, PAL.white, MAT.banner);
    }
    for (const y of [C - 4.4, C + 4.4]) {
      facingQuad(b, [F + HALL - 0.02, y, H], [0, -1, 0], [0, 0, 1], w, h, PAL.white, MAT.banner);
      facingQuad(b, [-HALL + 0.02, y, H], [0, 1, 0], [0, 0, 1], w, h, PAL.white, MAT.banner);
    }
  });

  // Crowd: one instance per seated person (x, y, z, scale, r, g, b, a).
  const crowd: Crowd[] = [];
  const tones: RGB[] = [[150, 52, 70], [52, 84, 160], [70, 64, 84], [96, 90, 104], [180, 150, 70], [60, 120, 110], [120, 70, 140], [40, 38, 48]];
  for (const sd of [-1, 1] as const) {
    const seats = crowdSeats(BLEACHER_ROWS, SEATS, sd < 0 ? 11 : 29);
    const inst = new Float32Array(seats.length * 8);
    seats.forEach((s, i) => {
      const y = sd < 0 ? -2.3 - s.row * 0.62 : F + 2.3 + s.row * 0.62;
      const x = C - BLEACHER_HALF + 0.35 + (s.seat / (SEATS - 1)) * (BLEACHER_HALF * 2 - 0.7);
      const t = tones[Math.floor(s.tone * tones.length)]!;
      inst.set([x, y, 0.28 + s.row * 0.36, s.size, t[0] / 255, t[1] / 255, t[2] / 255, 1], i * 8);
    });
    const y = sd < 0 ? -2.3 - 0.31 * (BLEACHER_ROWS - 1) : F + 2.3 + 0.31 * (BLEACHER_ROWS - 1);
    crowd.push({ c: [C, y, 1.2], r: BLEACHER_HALF + 1.6, inst });
  }

  const person = new MeshBuilder();
  person.box([0, 0, 0.3], [0.16, 0.1, 0.24], [255, 255, 255], MAT.matte);
  person.box([0, 0, 0.5], [0.2, 0.11, 0.05], [255, 255, 255], MAT.matte);
  person.sphere([0, 0, 0.63], 0.09, 10, [78, 58, 52, 0.2], MAT.matte);

  const shadowPoints: V3[] = [];
  for (const x of [-0.25, F + 0.25]) for (const y of [-0.25, F + 0.25]) for (const z of [0, 1.35]) shadowPoints.push([x, y, z]);

  return { opaque: new Float32Array(all), chunks, transparent: glass.toArray(), crowd, person: person.toArray(), shadowPoints };
}

const FLOWER_CENTRES = [
  { x: 48 * IN, y: F - 3 * IN, wall: [0, 1] as [number, number] }, { x: F - 3 * IN, y: 96 * IN, wall: [1, 0] as [number, number] },
  { x: 96 * IN, y: 3 * IN, wall: [0, -1] as [number, number] }, { x: 3 * IN, y: 48 * IN, wall: [-1, 0] as [number, number] },
];
const BLEACHER_ROWS = 5, BLEACHER_HALF = 4.2, SEATS = 15;

/* ---------- moving parts ---------- */

/** Wheel and mechanism angles (radians) that the renderer integrates from the robot's motion. */
export type RobotAnim = { wheels: [number, number, number, number]; intake: number; flywheel: number };

/** The HIVES: tilting arm, translucent CELLS with opaque floors, and illustrative tag decals underneath. */
export function buildHives(arena: Arena, opaque: MeshBuilder, glass: MeshBuilder) {
  for (const h of arena.hives) hive(h, opaque, glass);
}

function hive(h: Hive, b: MeshBuilder, glass: MeshBuilder) {
  const col = h.alliance === "red" ? PAL.red : PAL.blue;
  const c = Math.cos(h.phi), s = Math.sin(h.phi), pz = HIVE_FRAME_IN.pivot * IN;
  const at = (ly: number, lz: number): V3 => [h.x, C + ly * c - lz * s, pz + ly * s + lz * c];
  // Arm: a raised V at the pivot (Figure 9-9), then a straight bar under each CELL out to its open end.
  const end = (HIVE_ARM_IN / 2) * IN, knee = 4 * IN, drop = -ARM_DROP_IN * IN;
  for (const sd of [-1, 1]) {
    b.beam(at(0, 0), at(sd * knee, drop), 1.6 * IN, PAL.alu, MAT.metal);
    b.beam(at(sd * knee, drop), at(sd * end, drop), 1.6 * IN, PAL.alu, MAT.metal);
  }
  b.box(at(0, 0), [1.4 * IN, 1.4 * IN, 1.4 * IN], PAL.aluDark, MAT.metal);
  const W = (CELL_IN.wide / 2) * IN, V1 = CELL_IN.wall * IN, V2 = CELL_IN.tall * IN, D = CELL_IN.long * IN;
  // Pentagon outline (u across, v up), anticlockwise seen from the opening.
  const pent: [number, number][] = [[-W, 0], [W, 0], [W, V1], [0, V2], [-W, V1]];
  for (const cell of h.cells) {
    const fr = cellFrame(h, cell.side);
    const P = (u: number, v: number, w: number): V3 => [fr.base[0] + u, fr.base[1] + fr.up[1] * v + fr.axis[1] * w, fr.base[2] + fr.up[2] * v + fr.axis[2] * w];
    const tint: Color = [col[0], col[1], col[2], 0.42];
    // Floor: light top, dark underside carrying the tags.
    b.quad(P(-W, 0, 0), P(W, 0, 0), P(W, 0, D), P(-W, 0, D), [226, 226, 232], MAT.plastic);
    b.quad(P(-W, -0.006, D), P(W, -0.006, D), P(W, -0.006, 0), P(-W, -0.006, 0), [40, 40, 46], MAT.plastic);
    // Clear side walls and roof along the tube.
    for (let i = 1; i < pent.length; i++) {
      const [u0, v0] = pent[i]!, [u1, v1] = pent[(i + 1) % pent.length]!;
      glass.quad(P(u0, v0, 0), P(u1, v1, 0), P(u1, v1, D), P(u0, v0, D), tint, MAT.poly);
    }
    // Closed inner end; the outer end is the opening.
    glass.quad(P(-W, 0, 0), P(W, 0, 0), P(W, V1, 0), P(-W, V1, 0), tint, MAT.poly);
    glass.tri(P(-W, V1, 0), P(W, V1, 0), P(0, V2, 0), tint, MAT.poly);
    // Alliance-coloured pentagon frames at both ends, as in Figure 9-11.
    const rim = 0.7 * IN;
    for (const w of [0, D]) for (let i = 0; i < pent.length; i++) {
      const [u0, v0] = pent[i]!, [u1, v1] = pent[(i + 1) % pent.length]!;
      b.beam(P(u0, v0, w), P(u1, v1, w), rim, col, MAT.plastic);
    }
    for (const [u, v] of pent) b.beam(P(u, v, 0), P(u, v, D), 0.35 * IN, col, MAT.plastic);
    // Illustrative AprilTag decals under the floor, readable from below.
    const tw = 1.7 * IN;
    const right = cross(fr.axis, fr.up);
    cell.tags.forEach((id, i) => {
      const u = (i - 1.5) * 4.6 * IN;
      const ctr = P(u, -0.008, D / 2);
      facingQuad(b, ctr, right, fr.axis, tw * 2, tw * 2, PAL.white, MAT.tag, atlasRect(Math.max(0, APRILTAG_IDS.indexOf(id))));
    });
  }
}
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The default ropros practice robot: chassis plates, mecanum (or tank) wheels, intake roller, launcher and bumpers. */
export function buildRobot(b: MeshBuilder, pose: Pose, drive: DriveKind, alliance: "red" | "blue", intakeOn: boolean, anim: RobotAnim) {
  b.xf = mul(translate(pose.x, pose.y, 0), rotZ(pose.theta));
  const H = 0.2286, team = alliance === "red" ? PAL.red : PAL.blue;
  // Bumpers front and back, so the wheels stay visible.
  const bz = 0.075, bh = 0.05, bt = 0.035;
  for (const sx of [-1, 1]) {
    b.box([sx * (H - bt), 0, bz], [bt, H, bh], team, MAT.painted);
    facingQuad(b, [sx * (H + 0.0006), 0, bz], [0, sx, 0], [0, 0, 1], H * 1.7, bh * 1.6, team, MAT.bumper, alliance === "red" ? [0, 0, 1, 0.5] : [0, 0.5, 1, 1]);
  }
  // Chassis: base plate, side plates, cross channels, control hub, battery.
  b.box([0, 0, 0.034], [0.17, 0.158, 0.004], PAL.chassis, MAT.painted);
  for (const sy of [-1, 1]) b.box([0, sy * 0.163, 0.08], [0.19, 0.004, 0.048], PAL.alu, MAT.brushed);
  for (const sx of [-1, 1]) b.box([sx * 0.155, 0, 0.11], [0.012, 0.16, 0.012], PAL.aluDark, MAT.brushed);
  b.box([-0.06, 0.06, 0.052], [0.055, 0.04, 0.014], [24, 24, 28], MAT.plastic);
  b.box([-0.06, 0.06, 0.068], [0.008, 0.008, 0.003], PAL.signal, MAT.glow);
  b.box([0.03, -0.07, 0.058], [0.06, 0.035, 0.022], [230, 186, 40], MAT.plastic);
  // Wheels: FL, FR, BL, BR.
  const wx = 0.11, wy = 0.193, wr = 0.048, ww = 0.019;
  ([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).forEach(([sx, sy], i) => {
    const c: V3 = [sx * wx, sy * wy, wr], ang = anim.wheels[i]!;
    if (drive === "mecanum") mecanumWheel(b, c, wr, ww, ang, sx * sy);
    else {
      b.cylinder([c[0], c[1] - ww, c[2]], [c[0], c[1] + ww, c[2]], wr, 18, PAL.rubber, MAT.rubber, true, ang, [60, 60, 66]);
      for (let k = 0; k < 4; k++) {
        const a = ang + (k * Math.PI) / 2, dx = Math.cos(a) * wr * 0.8, dz = Math.sin(a) * wr * 0.8;
        b.beam([c[0], c[1] + sy * (ww + 0.002), c[2]], [c[0] + dx, c[1] + sy * (ww + 0.002), c[2] + dz], 0.008, PAL.alu, MAT.metal);
      }
    }
  });
  // Uprights and the hopper on top.
  for (const x of [-0.17, -0.02]) for (const sy of [-1, 1]) b.beam([x, sy * 0.13, 0.12], [x, sy * 0.13, 0.42], 0.025, PAL.alu, MAT.brushed);
  b.box([-0.095, 0, 0.405], [0.105, 0.14, 0.004], PAL.chassis, MAT.painted);
  for (const sy of [-1, 1]) b.box([-0.095, sy * 0.14, 0.432], [0.105, 0.004, 0.026], [86, 46, 120], MAT.plastic);
  b.box([-0.2, 0, 0.432], [0.004, 0.14, 0.026], [86, 46, 120], MAT.plastic);
  // Launcher: side plates, flywheel and hood, aimed up and forward.
  for (const sy of [-1, 1]) b.box([0.08, sy * 0.06, 0.38], [0.075, 0.004, 0.07], PAL.accent, MAT.painted);
  const fw: V3 = [0.09, 0, 0.39];
  b.cylinder([fw[0], -0.045, fw[2]], [fw[0], 0.045, fw[2]], 0.046, 18, PAL.rubber, MAT.rubber, true, anim.flywheel, [70, 70, 78]);
  for (let k = 0; k < 3; k++) {
    const a = anim.flywheel + (k * Math.PI * 2) / 3;
    b.beam([fw[0], 0.047, fw[2]], [fw[0] + Math.cos(a) * 0.04, 0.047, fw[2] + Math.sin(a) * 0.04], 0.008, PAL.signal, MAT.glow);
  }
  for (let k = 0; k < 4; k++) {
    const a0 = Math.PI * (0.35 + k * 0.15), a1 = Math.PI * (0.5 + k * 0.15), r = 0.066;
    const p = (a: number, y: number): V3 => [fw[0] + Math.cos(a) * r, y, fw[2] + Math.sin(a) * r];
    b.quad(p(a0, -0.055), p(a1, -0.055), p(a1, 0.055), p(a0, 0.055), [44, 44, 52], MAT.plastic);
  }
  b.poly([[0.21, 0, 0.462], [0.15, 0.04, 0.462], [0.15, -0.04, 0.462]], PAL.white, MAT.glow);
  b.box([0.16, 0, 0.458], [0.045, 0.05, 0.003], [40, 40, 48], MAT.plastic);
  // Intake: roller with flaps over the front bumper.
  const ix = H + 0.012, iz = 0.165, run = intakeOn ? PAL.signal : PAL.aluDark;
  for (const sy of [-1, 1]) b.beam([0.13, sy * 0.15, 0.13], [ix, sy * 0.15, iz], 0.02, PAL.alu, MAT.brushed);
  b.cylinder([ix, -0.15, iz], [ix, 0.15, iz], 0.014, 10, run, intakeOn ? MAT.glow : MAT.metal, true);
  for (let k = 0; k < 6; k++) {
    const a = anim.intake + (k * Math.PI) / 3, dx = Math.cos(a), dz = Math.sin(a);
    b.quad([ix + dx * 0.014, -0.14, iz + dz * 0.014], [ix + dx * 0.014, 0.14, iz + dz * 0.014], [ix + dx * 0.04, 0.14, iz + dz * 0.04], [ix + dx * 0.04, -0.14, iz + dz * 0.04], [36, 36, 42], MAT.rubber);
  }
  b.xf = null;
}

/** A mecanum wheel: hub, side discs and nine rollers at 45°; `diag` (+1 / −1) picks the roller direction. */
function mecanumWheel(b: MeshBuilder, c: V3, r: number, w: number, ang: number, diag: number) {
  b.cylinder([c[0], c[1] - w * 0.9, c[2]], [c[0], c[1] + w * 0.9, c[2]], r * 0.55, 12, [54, 54, 60], MAT.metal, true, ang);
  for (const s of [-1, 1]) b.cylinder([c[0], c[1] + s * w * 0.95, c[2]], [c[0], c[1] + s * w * 1.05, c[2]], r * 0.86, 14, PAL.alu, MAT.metal, true, ang);
  const n = 9, rr = r * 0.22, R = r - rr, len = w * 1.9, k = Math.SQRT1_2;
  for (let i = 0; i < n; i++) {
    const a = -ang + (i / n) * Math.PI * 2;
    const rad: V3 = [Math.cos(a), 0, Math.sin(a)], tan: V3 = [-Math.sin(a), 0, Math.cos(a)];
    const ax: V3 = [tan[0] * k * diag, k, tan[2] * k * diag];
    const m: V3 = [c[0] + rad[0] * R, c[1], c[2] + rad[2] * R];
    b.cylinder([m[0] - ax[0] * len / 2, m[1] - ax[1] * len / 2, m[2] - ax[2] * len / 2], [m[0] + ax[0] * len / 2, m[1] + ax[1] * len / 2, m[2] + ax[2] * len / 2], rr, 6, PAL.rubber, MAT.rubber, true);
  }
}

/** A team's imported robot body (mesh from CAD) with the heading arrow on top. */
export function buildModel(b: MeshBuilder, model: RobotModel, pose: Pose) {
  const at = placeOnPose(pose), { halfX, height } = model.footprint;
  for (const f of meshFaces(model.mesh, at)) b.poly(f.pts, [f.color[0], f.color[1], f.color[2]], MAT.plastic);
  b.poly([at([halfX * 0.95, 0, height + 0.01]), at([halfX * 0.5, halfX * 0.3, height + 0.01]), at([halfX * 0.5, -halfX * 0.3, height + 0.01])], PAL.white, MAT.glow);
}
