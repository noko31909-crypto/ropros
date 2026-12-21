/** The rover's parts as meshes, in millimetres and each part's own frame (data.ts says where they go). */
import type { V3 } from "../../ftc/sim/render3d.ts";
import { mul, rotX, rotY, rotZ, translate, type M4 } from "../../ftc/sim/gl/math.ts";
import type { Color, Mat } from "../../ftc/sim/gl/mesh.ts";
import { C, chip, led, legs, smd } from "../details.ts";
import { M, Shape, bezier, circle, rounded } from "../shapes.ts";
import { AXLE_X, BAT_AT, DECK_T, DRV_HOLES, HOLE, LOWER_OUTLINE, MOTOR_Y, POSTS, SW_AT, UNO_HOLES, UPPER_OUTLINE, WHEEL_R, type MeshId } from "./data.ts";
import { fillet, plate, type P2 } from "./plate.ts";

/** Atlas layout in pixels (2048 × 2048): [x, y, w, h]. */
export const ATLAS = 2048;
export const ART = {
  uno: [0, 0, 1372, 1068], driver: [1384, 0, 656, 656], deck: [1384, 668, 656, 200], usb: [1384, 880, 300, 180], sensor: [0, 1080, 900, 400],
  battery: [0, 1490, 1050, 340], carton: [1060, 1490, 700, 420], books: [1060, 1080, 700, 200], can: [1060, 1290, 900, 190], keys: [0, 1840, 1040, 200],
} as const satisfies Record<string, readonly [number, number, number, number]>;
type Uv = [number, number, number, number];
const uv = (k: keyof typeof ART): Uv => { const [x, y, w, h] = ART[k]; return [x / ATLAS, y / ATLAS, (x + w) / ATLAS, (y + h) / ATLAS]; };

const ACRYLIC: Color = [206, 218, 240, 0.2], EDGE: Color = [238, 244, 255, 0.78];
const CLEAR: Mat = [0, 0.09, 0, 0];
const K = { ...C, pcbBlue: [14, 98, 138], heatsink: [38, 39, 46], terminal: [36, 108, 214], cardboard: [206, 164, 112], cardboardDark: [178, 136, 88], xt: [246, 196, 36], foam: [202, 200, 216], grey: [96, 98, 112] } as const satisfies Record<string, Color>;
const ring = (r: number, x: number, y: number, n = 14): P2[] => circle(r, x, y, n) as P2[];
const slot = (x: number, y: number, w: number, h: number): P2[] => rounded(w, h, Math.min(w, h) / 2 - 0.01, x, y, 4) as P2[];
const box = (x: number, y: number, w: number, h: number): P2[] => rounded(w, h, 0.5, x, y, 2) as P2[];
/** Maps a board drawn flat (x right, y up, z towards you) to one standing up and facing +x. */
const STANDING: M4 = (() => { const m = new Float32Array(16); m[1] = 1; m[6] = 1; m[8] = 1; m[15] = 1; return m; })();

/* ---------- chassis ---------- */

const TABS: P2[][] = [1, -1].flatMap((fx) => [1, -1].flatMap((ly) => [-10.8, 10.8].map((d) => box(fx * (AXLE_X - 19.6), ly * (MOTOR_Y + d), 10.4, 3.4))));
function lower(s: Shape) {
  const holes: P2[][] = [
    ...POSTS.map(([x, y]) => ring(1.7, x, y)), ...TABS, ring(1.7, 101, 14), ring(1.7, 101, -14),
    ...[-14, 14].flatMap((x) => [23, -23].map((y) => slot(BAT_AT[0] + x, y, 13, 3.4))), slot(0, 0, 40, 9), slot(-84, 0, 6, 34), slot(84, 0, 6, 26),
    ...[44, -44].flatMap((y) => [slot(0, y, 26, 3.6)]), ...[[-60, 0], [60, 0]].map(([x, y]) => ring(4.5, x!, y!, 18)), ...[30, -30].map((y) => slot(-100, y * 0.75, 3.6, 12)),
  ];
  plate(s, fillet(LOWER_OUTLINE, 8), holes, 0, DECK_T, ACRYLIC, EDGE, CLEAR);
}
function upper(s: Shape) {
  const holes: P2[][] = [
    ...POSTS.map(([x, y]) => ring(1.7, x, y)), ...DRV_HOLES.map(([x, y]) => ring(1.7, x, y)), ...UNO_HOLES.map(([x, y]) => ring(1.7, x, y)),
    rounded(HOLE.w, HOLE.h, 9, HOLE.x, HOLE.y, 6) as P2[], ring(1.6, SW_AT[0], SW_AT[1] + 9.6), ring(1.6, SW_AT[0], SW_AT[1] - 9.6),
    ...[36, -36].flatMap((y) => [slot(38, y, 30, 3.6), slot(-55, y, 40, 3.6)]), slot(68, 0, 6, 40), slot(-101.5, 0, 3.6, 36), slot(-10, -62, 24, 3.6), ...[26, -26].map((y) => slot(80, y, 16, 3.6)),
  ];
  plate(s, fillet(UPPER_OUTLINE, 8), holes, 0, DECK_T, ACRYLIC, EDGE, CLEAR);
  s.decal(80, 0, DECK_T + 0.05, 9, 29.5, [206, 218, 240, 0], [0, 0, 0, 0], [0, 0.1, 0, 0]);
}
/** T-shaped motor bracket: stands on the deck with its tab through the slot. Built upright in the xz plane. */
function bracket(s: Shape) {
  s.xf = mul(translate(0, DECK_T / 2, 0), rotX(Math.PI / 2));
  const o: P2[] = [[-5, -1.5], [5, -1.5], [5, 3], [8.5, 3], [8.5, 27.5], [-8.5, 27.5], [-8.5, 3], [-5, 3]];
  plate(s, fillet(o, 1.4, 3), [ring(1.7, 0, WHEEL_R - 18 - 8.5), ring(1.7, 0, WHEEL_R - 18 + 8.5), ring(3.4, 0, WHEEL_R - 18, 16)], 0, DECK_T, [206, 218, 240, 0.3], EDGE, CLEAR);
  s.xf = null;
}

function motor(s: Shape, side: 1 | -1) {
  const stand = (z0: number, z1: number, x0: number, x1: number, h: number, col: Color, r = 3) => { s.xf = rotX(Math.PI / 2); s.slab(rounded(x1 - x0, h, r, (x0 + x1) / 2, 0, 4), z0, z1, col, M.plastic, 0.8); s.xf = null; };
  stand(-9.3, -0.25, -11, 25, 22.4, K.yellow); stand(0.25, 9.3, -11, 25, 22.4, K.yellow); stand(-0.3, 0.3, -10.4, 24.4, 21.4, K.yellowDark);
  stand(-8, 8, 24, 31, 19, K.yellowDark, 2);
  s.xf = rotX(Math.PI / 2);
  for (const z of [1, -1]) {
    for (const [x, y] of [[-7.5, 7.6], [-7.5, -7.6], [10, 8.6], [10, -8.6]] as const) s.turn(x, y, z > 0 ? [[2.4, 9.2], [2.4, 10], [1, 10], [0, 9.6]] : [[0, -9.6], [1, -10], [2.4, -10], [2.4, -9.2]], 12, K.yellowDark, M.plastic);
    s.turn(0, 0, z > 0 ? [[5.4, 9.2], [5.4, 10.6], [0, 10.6]] : [[0, -10.6], [5.4, -10.6], [5.4, -9.2]], 22, K.yellowDark, M.plastic);
    for (const d of [8.5, -8.5]) s.turn(19.6, d, z > 0 ? [[1.7, 9.32], [0, 9.34]] : [[0, -9.34], [1.7, -9.32]], 12, K.slot, M.matte);
  }
  s.xf = rotY(Math.PI / 2);
  s.turn(0, 0, [[9.6, 30], [10, 31], [10, 52], [9.4, 53.4], [4, 53.4], [4, 55.6], [0, 55.6]], 30, K.can, M.brushed, false);
  s.turn(0, 0, [[10.1, 47], [10.4, 47.6], [10.4, 51], [10.1, 51.6]], 30, K.dark, M.matte);
  s.xf = null;
  s.block(53.4, 0, -9, 3.4, 15, 18, K.white, M.plastic, 1, 0.4);
  // Shaft with its two flats, one end into the wheel.
  s.cylinder([0, -20, 0], [0, 20, 0], 2.7, 18, K.white, M.plastic);
  for (const z of [4, -4]) {
    s.box([55.3, side * 9.4, z], [1.6, 3, 0.35], K.gold, M.gold, true);
    s.sphere([55.5, side * 11.8, z], 1.25, 12, K.steel, M.steel);
  }
}

function wheel(s: Shape) {
  s.xf = rotX(-Math.PI / 2);
  const R = WHEEL_R, w = 13;
  s.turn(0, 0, [[24.4, -w], [28.4, -w], [30.4, -w + 1.4], [R - 1.8, -w + 3.6], [R - 1.8, w - 3.6], [30.4, w - 1.4], [28.4, w], [24.4, w]], 64, K.tyre, M.rubber, true);
  // Off-road tread: slanted centre lugs and shoulder blocks that wrap over the edge.
  const N = 26, lug = (t: number, z: number, hw: number, hz: number, skew: number, r1 = R) => {
    const p = (r: number, u: number, v: number): V3 => { const a = t + (u + v * skew) / R; return [Math.cos(a) * r, Math.sin(a) * r, z + v]; };
    const r0 = R - 2.2, a = p(r1, -hw, -hz), b = p(r1, hw, -hz), c = p(r1, hw, hz), d = p(r1, -hw, hz), A = p(r0, -hw - 0.4, -hz - 0.4), B = p(r0, hw + 0.4, -hz - 0.4), D = p(r0, hw + 0.4, hz + 0.4), E = p(r0, -hw - 0.4, hz + 0.4);
    s.quad(a, b, c, d, K.tyre, M.rubber); s.quad(A, B, b, a, K.tyre, M.rubber); s.quad(B, D, c, b, K.tyre, M.rubber); s.quad(D, E, d, c, K.tyre, M.rubber); s.quad(E, A, a, d, K.tyre, M.rubber);
  };
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2, h = Math.PI / N;
    lug(t, 3, 2.3, 2.6, 0.5); lug(t + h, -3, 2.3, 2.6, -0.5); lug(t + h, 9.3, 2.6, 2.7, 0, R - 0.3); lug(t, -9.3, 2.6, 2.7, 0, R - 0.3);
    for (const z of [1, -1]) { // sidewall ribs
      const a = t + h * 0.5, p = (r: number, u: number): V3 => [Math.cos(a + u) * r, Math.sin(a + u) * r, z * (w + 0.35)];
      const q = [p(26, -0.02), p(29.4, -0.02), p(29.4, 0.02), p(26, 0.02)] as const; if (z > 0) s.quad(q[0], q[1], q[2], q[3], K.tyre, M.rubber); else s.quad(q[3], q[2], q[1], q[0], K.tyre, M.rubber);
    }
  }
  const Y = K.yellow;
  s.turn(0, 0, [[22.2, w - 0.6], [23, w + 0.2], [25, w + 0.2], [25.4, w - 0.6], [25.4, -w + 0.6], [25, -w - 0.2], [23, -w - 0.2], [22.2, -w + 0.6], [21.6, 0], [22.2, w - 0.6]], 56, Y, M.plastic);
  // Six spokes, thicker at the hub, set back from the face.
  for (let i = 0; i < 6; i++) {
    const keep: M4 = s.xf!; s.xf = mul(keep, rotZ((i / 6) * Math.PI * 2));
    s.slab([[5, -3.6], [14, -2.3], [22.4, -4.4], [22.4, 4.4], [14, 2.3], [5, 3.6]], w - 8, w - 1.6, Y, M.plastic, 0.9);
    s.slab([[5, -1.2], [22, -1.2], [22, 1.2], [5, 1.2]], -w + 3, w - 8, K.yellowDark, M.plastic, 0.1);
    s.xf = keep;
  }
  s.turn(0, 0, [[0, -w - 4], [5.2, -w - 4], [6, -w - 3], [6.6, -w + 3], [7.4, w - 3], [6.8, w - 1], [3.4, w - 1], [3.4, w - 3], [0, w - 3]], 28, Y, M.plastic);
  s.turn(0, 0, [[2.6, w - 3], [2.6, w - 1.4], [1, w - 1.4], [0, w - 1.8]], 14, K.steel, M.steel);
  s.xf = null;
}

/* ---------- fasteners ---------- */

const hex = (r: number): P2[] => Array.from({ length: 6 }, (_, i): P2 => [Math.cos((i / 6) * Math.PI * 2) * r, Math.sin((i / 6) * Math.PI * 2) * r]);
function thread(s: Shape, z0: number, z1: number) { const p: P2[] = []; for (let z = z0; z <= z1; z += 0.5) p.push([1.45, z], [1.2, z + 0.25]); s.turn(0, 0, p, 10, K.steel, M.steel); }
/** Pan head at z ≥ 0, thread below. */
function screwOf(s: Shape, len: number) {
  s.turn(0, 0, [[0, 0], [2.8, 0], [2.8, 1], [2.3, 1.7], [1.2, 2], [0, 2]], 18, K.steel, M.steel);
  s.box([0, 0, 2.02], [1.5, 0.28, 0.05], K.slot, M.matte); s.box([0, 0, 2.02], [0.28, 1.5, 0.05], K.slot, M.matte);
  thread(s, -len, 0);
}
function nut(s: Shape) { s.slab(hex(3.1), 0, 2.4, K.steel, M.steel, 0.5); s.turn(0, 0, [[1.5, 2.42], [0, 2.44]], 12, K.slot, M.matte); }
function post(s: Shape, h: number) { s.slab(hex(2.95), 0, h, K.brass, M.gold, 0.4); s.turn(0, 0, [[1.4, h + 0.02], [0, h + 0.03]], 12, K.slot, M.matte); if (h > 10) for (const z of [h * 0.12, h * 0.88]) s.turn(0, 0, [[3, z - 0.3], [2.7, z], [3, z + 0.3]], 6, K.brass, M.gold); }

/* ---------- electronics ---------- */

function capacitor(s: Shape, x: number, y: number, z: number, r: number, h: number, col: Color = [44, 46, 60]) {
  s.turn(x, y, [[r + 0.3, z], [r + 0.3, z + 0.9], [r - 0.15, z + 1.2], [r, z + 1.6], [r, z + h - 0.6], [r - 0.5, z + h]], 22, col, M.gloss);
  s.turn(x, y, [[r - 0.5, z + h], [0, z + h]], 22, K.can, M.brushed); s.box([x, y, z + h + 0.03], [r * 0.7, 0.12, 0.03], K.grey, M.matte); s.box([x, y, z + h + 0.03], [0.12, r * 0.7, 0.03], K.grey, M.matte);
}
/** Female header strip: black housing with a square hole over each contact. */
function socket(s: Shape, n: number, x0: number, y: number, z: number) {
  s.block(x0 + (n - 1) * 1.27, y, z, n * 2.54, 2.5, 8.5, K.black, M.plastic, 0.2, 0.2);
  for (let i = 0; i < n; i++) { s.box([x0 + i * 2.54, y, z + 8.52], [0.62, 0.62, 0.03], [92, 92, 100], M.matte); s.box([x0 + i * 2.54, y, z + 8.56], [0.34, 0.34, 0.02], K.gold, M.gold); }
}
const PCB = 6, TOPZ = 7.6;
function uno(s: Shape) {
  const o: P2[] = [[-34.29, -26.67], [31.75, -26.67], [34.29, -24.1], [34.29, 9.9], [31.75, 12.4], [31.75, 24.1], [29.2, 26.67], [-34.29, 26.67]];
  const at = (bx: number, by: number): P2 => [bx - 34.29, by - 26.67];
  s.slab(fillet(o, 1, 2), PCB, TOPZ, K.pcbBlue, M.pcb, 0.15);
  s.decal(0, 0, TOPZ + 0.02, 68.58, 53.34, K.pcbBlue, uv("uno"), [0, 0.36, 0, 1]);
  const usb = at(2.4, 38.3); // USB type B, barrel jack
  s.block(usb[0], usb[1], TOPZ, 16.2, 12, 10.8, K.steel, M.brushed, 0.6, 0.5); s.box([usb[0] - 8.12, usb[1], TOPZ + 5.6], [0.06, 4.3, 3.9], K.slot, M.matte); s.box([usb[0] - 8.2, usb[1], TOPZ + 5.4], [0.06, 2.7, 1.6], K.white, M.plastic);
  const jack = at(5.4, 7.6);
  s.block(jack[0], jack[1], TOPZ, 13.6, 9, 10.8, K.black, M.plastic, 0.6, 0.5); s.xf = mul(translate(jack[0], jack[1], TOPZ + 5.8), rotY(-Math.PI / 2)); s.turn(0, 0, [[4.4, 6.6], [4.4, 7.4], [3.1, 7.4], [3.1, 6.9], [1, 6.9], [1, 7.2], [0, 7.2]], 20, K.dark, M.plastic); s.xf = null;
  const at328 = at(47.6, 13.6);
  s.block(at328[0], at328[1], TOPZ, 37, 9.6, 3, [34, 34, 38], M.matte, 0.4, 0.2); s.block(at328[0], at328[1], TOPZ + 3, 35.4, 6.6, 3.4, K.black, M.plastic, 0.4, 0.5);
  s.turn(at328[0] - 16.8, at328[1], [[1.1, TOPZ + 6.42], [0, TOPZ + 6.44]], 14, K.grey, M.matte);
  for (let i = 0; i < 14; i++) for (const k of [-1, 1]) { s.box([at328[0] + (i - 6.5) * 2.54, at328[1] + k * 3.9, TOPZ + 4], [0.6, 0.5, 1.4], K.steel, M.steel); }
  const u2 = at(21.4, 39.6); chip(s, u2[0], u2[1], TOPZ, 5, 5, 1); legs(s, u2[0], u2[1], TOPZ, 8, 0.6, 2.7, "x"); legs(s, u2[0], u2[1], TOPZ, 8, 0.6, 2.7, "y");
  for (const [bx, by] of [[19.4, 15.4], [19.4, 6.6]] as const) { const [x, y] = at(bx, by); s.block(x, y, TOPZ, 7, 7, 0.8, K.black, M.plastic, 0.6, 0.1); s.turn(x, y, [[3.1, TOPZ + 0.8], [3.1, TOPZ + 5.6], [2.7, TOPZ + 6], [0, TOPZ + 6]], 24, K.can, M.brushed); }
  const reg = at(20.6, 23.6); s.block(reg[0], reg[1], TOPZ, 6.4, 3.4, 1.7, K.black, M.plastic, 0.3, 0.2); for (const d of [-2.2, 0, 2.2]) s.box([reg[0] + d, reg[1] - 2.5, TOPZ + 0.4], [0.4, 0.9, 0.2], K.steel, M.steel); s.box([reg[0], reg[1] + 2.4, TOPZ + 0.4], [1.6, 0.9, 0.2], K.steel, M.steel);
  const rst = at(7.6, 48.6); s.block(rst[0], rst[1], TOPZ, 6, 5, 2.2, K.steel, M.brushed, 0.4, 0.3); s.turn(rst[0], rst[1], [[1.6, TOPZ + 2.2], [1.6, TOPZ + 3.4], [0, TOPZ + 3.4]], 16, [196, 60, 54], M.plastic);
  const xt = at(15, 47); s.block(xt[0], xt[1] - 3, TOPZ, 9, 3.4, 2.6, K.steel, M.steel, 1.6, 0.6);
  for (const [bx, by, c] of [[27.4, 43.4, [255, 210, 60]], [27.4, 38.8, [255, 210, 60]], [27.4, 35.8, [255, 210, 60]], [60.6, 38.8, [90, 230, 110]]] as [number, number, Color][]) { const [x, y] = at(bx, by); led(s, x, y, TOPZ, c); }
  for (const [bx, by, t] of [[30.6, 43.4, 0], [30.6, 38.8, 0], [30.6, 35.8, 0], [57.4, 38.8, 0], [13, 27, 1], [15, 27, 1], [26.6, 26, 1], [28.4, 26, 1], [36, 22.4, 0], [40, 22.4, 0], [44, 22.4, 0], [29.4, 13, 1], [31.4, 13, 1]] as const) { const [x, y] = at(bx, by); smd(s, x, y, TOPZ, t ? [118, 92, 66] : K.black, !!t); }
  for (const [cx, cy] of [at(64.6, 27.9), at(20.2, 45.7)] as P2[]) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = cx + (j - 0.5) * 2.54, y = cy + (i - 1) * 2.54 * (cx > 0 ? 1 : 0.72); s.block(x, y, TOPZ, 2.4, cx > 0 ? 2.4 : 1.76, 2.4, K.black, M.plastic, 0.2, 0.2); s.box([x, y, TOPZ + 4.6], [0.32, 0.32, 3.6], K.gold, M.gold); }
  const d10 = at(18.796, 50.8), d8 = at(45.72, 50.8), pw = at(27.94, 2.54), an = at(50.8, 2.54);
  socket(s, 10, d10[0], d10[1], TOPZ); socket(s, 8, d8[0], d8[1], TOPZ); socket(s, 8, pw[0], pw[1], TOPZ); socket(s, 6, an[0], an[1], TOPZ);
}
/** Where the Uno's LEDs sit (local): ON, L, TX, RX. */
export const UNO_LED: Record<"on" | "l" | "tx" | "rx", V3> = { on: [26.31, 12.13, 8.8], l: [-6.89, 16.73, 8.8], tx: [-6.89, 12.13, 8.8], rx: [-6.89, 9.13, 8.8] };

/** Screw terminal of `n` ways facing local −y (openings), 5.08 mm pitch. */
function terminal(s: Shape, n: number, m: M4) {
  const keep = s.xf; s.xf = m;
  const w = n * 5.08;
  s.slab(rounded(w, 7.6, 0.4, 0, 0, 2), 0, 7, K.terminal, M.plastic, 0.2); s.slab(rounded(w, 5.6, 0.4, 0, 0.9, 2), 7, 10, K.terminal, M.plastic, 0.4);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 5.08;
    s.turn(x, 0.9, [[2, 10.02], [2, 10.3], [1.8, 10.5], [0, 10.5]], 16, K.steel, M.steel); s.box([x, 0.9, 10.52], [1.6, 0.28, 0.04], K.slot, M.matte);
    s.box([x, -3.82, 3.2], [1.7, 0.05, 1.9], K.slot, M.matte); s.box([x, -3.9, 2], [1.4, 0.05, 0.5], K.steel, M.steel);
    if (i) s.box([x - 2.54, -3.84, 5], [0.12, 0.06, 4.6], [22, 74, 158], M.matte);
  }
  s.xf = keep;
}
function driver(s: Shape) {
  s.slab(rounded(43, 43, 1, 0, 0, 3), PCB, TOPZ, K.red, M.pcb, 0.15);
  s.decal(0, 0, TOPZ + 0.02, 43, 43, K.red, uv("driver"), [0, 0.36, 0, 1]);
  // Finned heatsink with the driver chip bolted to it.
  s.block(13.4, 0, TOPZ, 4, 23, 25, K.heatsink, M.matte, 0.3, 0.3); for (let i = 0; i < 7; i++) s.block(17.6, -10.6 + i * 3.53, TOPZ, 6.4, 1.3, 25, K.heatsink, M.matte, 0.3, 0.3);
  s.block(9.2, 0, TOPZ + 5, 4.6, 19.6, 14.6, K.black, M.plastic, 0.4, 0.4); s.block(11, 0, TOPZ + 5, 1.4, 19.8, 17.4, K.steel, M.brushed, 0.3, 0.2);
  s.xf = mul(translate(6.9, 0, TOPZ + 20.6), rotY(-Math.PI / 2)); s.turn(0, 0, [[2.6, -3.4], [2.6, -2.2], [2, -1.6], [0, -1.6]], 16, K.steel, M.steel); s.xf = null;
  for (let i = 0; i < 15; i++) { const y = (i - 7) * 1.27, o = i % 2 ? 2.4 : 0; s.box([8.6 - o / 2, y, TOPZ + 4.6], [0.5 + o / 2, 0.32, 0.3], K.steel, M.steel); s.box([8.2 - o, y, TOPZ + 2.4], [0.3, 0.32, 2.4], K.steel, M.steel); }
  const top = translate(0, 17.4, TOPZ), bot = translate(0, -17.4, TOPZ);
  terminal(s, 2, mul(top, rotZ(Math.PI))); terminal(s, 2, bot); terminal(s, 3, mul(translate(-17.4, 9.6, TOPZ), rotZ(-Math.PI / 2)));
  capacitor(s, -7.6, -8.4, TOPZ, 4, 10.6); capacitor(s, -1.6, 9.2, TOPZ, 4, 10.6);
  s.block(-8.8, 3.4, TOPZ, 6.4, 5.8, 2.2, K.black, M.plastic, 0.3, 0.3); s.box([-4.8, 3.4, TOPZ + 0.5], [1.4, 2.6, 0.3], K.steel, M.steel); for (const d of [-2, 0, 2]) s.box([-12.6, 3.4 + d, TOPZ + 0.4], [0.9, 0.4, 0.2], K.steel, M.steel);
  for (const y of [-12.4, 12.8]) for (let i = 0; i < 4; i++) { s.block(3 + i * 3.4 - 3.4, y, TOPZ, 2.1, 3.6, 1.7, K.black, M.plastic, 0.2, 0.2); s.box([3 + i * 3.4 - 3.4, y + 1.1, TOPZ + 1.72], [1.06, 0.3, 0.03], K.white, M.matte); }
  led(s, -12.6, -3, TOPZ, [255, 70, 60]); smd(s, -9.8, -2.6, TOPZ); smd(s, 1.8, -5.6, TOPZ, K.black, true); smd(s, 1.8, -2, TOPZ, K.black, true);
  // Six control pins, plus the second pin behind ENA and ENB that the jumpers bridge.
  const pinAt = (x: number, y: number) => { s.block(x, y, TOPZ, 2.5, 2.5, 2.4, K.black, M.plastic, 0.2, 0.2); s.box([x, y, TOPZ + 5], [0.32, 0.32, 4], K.gold, M.gold); };
  for (let i = 0; i < 6; i++) pinAt(-18, -1.8 - 2.54 * i);
  pinAt(-20.54, -1.8); pinAt(-20.54, -14.5);
  for (const x of [-11.2, -13.74]) pinAt(x, 9.6); s.block(-12.47, 9.6, TOPZ + 2.5, 5, 2.4, 6, [30, 34, 60], M.plastic, 0.3, 0.3);
}
/** The power LED on the driver (local). */
export const DRV_LED: V3 = [-12.6, -3, 9];
function jumper(s: Shape) { s.block(0, 0, 0, 5, 2.4, 6, [30, 34, 60], M.plastic, 0.3, 0.4); s.box([0, 0, 6.02], [1.6, 0.5, 0.05], K.gold, M.gold); }

function sensor(s: Shape) {
  s.xf = STANDING;
  plate(s, fillet([[-22.5, -10], [22.5, -10], [22.5, 10], [-22.5, 10]], 1, 3), [[-20.4, -8], [20.4, -8], [-20.4, 8], [20.4, 8]].map(([x, y]) => ring(1.1, x!, y!, 12)), 0, 1.6, [24, 84, 172], [40, 110, 200], M.pcb);
  s.decal(0, 0, 1.64, 45, 20, [24, 84, 172], uv("sensor"), [0, 0.36, 0, 1]);
  for (const x of [-13, 13]) {
    s.turn(x, 0, [[8.2, 1.6], [8.2, 12.6], [7.9, 13.6], [7.2, 13.8], [7, 12.9]], 36, K.can, M.brushed);
    s.turn(x, 0, [[7, 12.9], [0, 12.9]], 30, [66, 68, 78], M.matte);
    for (let i = -4; i <= 4; i++) { const w = Math.sqrt(Math.max(0, 46 - (i * 1.5) ** 2)); s.box([x + i * 1.5, 0, 13], [0.16, w, 0.08], K.can, M.steel); s.box([x, i * 1.5, 13.05], [w, 0.16, 0.08], K.can, M.steel); }
  }
  s.block(0, -4.6, 1.6, 9.6, 3.6, 3.4, K.steel, M.steel, 1.7, 0.7); // crystal
  chip(s, 0, 2.2, 1.6, 5, 4, 1.2);
  // Back side: driver chips. The right-angle header points up.
  for (const x of [-12, 0, 12]) { s.box([x, 0, -0.7], [3.6, 2, 0.7], K.black, M.plastic, true); }
  s.block(0, 8.6, -2.5, 10.2, 2.5, 2.5, K.black, M.plastic, 0.2, 0.2);
  for (let i = 0; i < 4; i++) s.box([(i - 1.5) * 2.54, 13.2, -0.6], [0.32, 4, 0.32], K.gold, M.gold, true);
  s.xf = null;
}
function sensorBracket(s: Shape) {
  plate(s, fillet([[-8, -20], [6.6, -20], [6.6, 20], [-8, 20]], 2.4), [ring(1.8, -2, 14), ring(1.8, -2, -14)], 0, 1.4, K.can, K.steel, M.brushed);
  const keep = s.xf; s.xf = mul(translate(5.6, 0, 0), STANDING);
  plate(s, fillet([[-20, 0], [20, 0], [22.5, 8], [22.5, 26.6], [12, 26.6], [9, 20], [-9, 20], [-12, 26.6], [-22.5, 26.6], [-22.5, 8]], 2), [ring(6, -13, 14, 24), ring(6, 13, 14, 24)], 0, 1.4, K.can, K.steel, M.brushed);
  s.xf = keep;
  for (const [y, z] of [[-20.4, 9], [20.4, 9], [-20.4, 25], [20.4, 25]] as const) { s.xf = mul(translate(9.7, y, z), rotY(Math.PI / 2)); s.turn(0, 0, [[1.9, 0], [1.9, 0.8], [1.2, 1.3], [0, 1.3]], 12, K.steel, M.steel); }
  s.xf = keep;
}
function battery(s: Shape) {
  s.slab(rounded(105, 34, 4, 0, 0, 6), 0.4, 18, K.lipo, M.gloss, 2.4);
  s.decal(0, 0, 18.05, 97, 29, K.lipo, uv("battery"));
  for (const x of [-52.6, 52.6]) s.block(x, 0, 1.6, 2, 29, 14.6, K.cream, M.plastic, 1, 0.7);
  for (const [y, c] of [[7, K.redWire], [-7, K.blackWire]] as const) s.tube(bezier([-52, y * 0.8, 11], [-55, y * 0.8, 11.5], [-56, y * 0.62, 10], [-58, y * 0.62, 10], 6), 1.9, 12, c, M.cable);
  s.block(-61.4, 0, 5.6, 8.6, 17, 8.8, K.xt, M.plastic, 1.4, 0.8);
  s.tube(bezier([-52, 12, 13], [-58, 13, 14], [-60, 14, 18], [-52, 12, 20], 8), 0.6, 6, K.white, M.cable); s.block(-48, 11.4, 18.2, 8, 7.4, 4, K.white, M.plastic, 0.5, 0.4);
}
function strap(s: Shape) {
  const c: Color = [40, 40, 52];
  s.block(0, 0, 18, 13, 39, 1.3, c, M.matte, 0.6, 0.3); for (const y of [-19.2, 19.2]) s.block(0, y, 1, 13, 1.3, 17.6, c, M.matte, 0.5, 0.2);
  for (const y of [-21.2, 21.2]) s.block(0, y, -3.8, 13, 4.6, 5, c, M.matte, 0.5, 0.2); s.block(0, 0, -5, 13, 45, 1.3, c, M.matte, 0.6, 0.3);
  s.block(0, 9, 19.3, 13, 17, 1, K.violet, M.matte, 0.6, 0.3);
}
function sliding(s: Shape) {
  s.block(0, 0, 0, 13, 23, 9, K.steel, M.brushed, 1.2, 0.7); s.block(0, 0, 8.6, 7, 15, 0.9, K.black, M.matte, 1, 0.1);
  for (const y of [-9.6, 9.6]) { s.turn(0, y, [[2.5, 9], [2.5, 9.8], [1.8, 10.4], [0, 10.4]], 16, K.steel, M.steel); s.box([0, y, 10.42], [1.4, 0.25, 0.04], K.slot, M.matte); }
  for (const y of [-6, 0, 6]) { s.box([8.2, y, 3.4], [1.9, 0.9, 0.35], K.gold, M.gold, true); s.box([9.4, y, 4.8], [0.35, 0.9, 1.6], K.gold, M.gold, true); }
}

/* ---------- helpers on the bench ---------- */

function iron(s: Shape) {
  s.turn(0, 0, [[0, 0], [0.5, 1], [2.1, 14], [2.1, 26], [3, 27], [3, 58], [5, 59], [5, 63]], 20, K.can, M.steel);
  s.turn(0, 0, [[5, 63], [8, 66], [8, 70], [6.4, 74], [6.8, 130], [6, 138], [3, 140], [0, 141]], 24, K.violet, M.plastic, true); s.tube(bezier([0, 0, 138], [0, 0, 180], [40, 30, 210], [90, 40, 200], 12), 1.9, 8, K.dark, M.cable);
  s.turn(0, 0, [[6.62, 78], [6.9, 80], [7, 100], [6.8, 102]], 24, K.dark, M.rubber);
}
function screwdriver(s: Shape) {
  s.turn(0, 0, [[0, 0], [1.2, 0.8], [2, 5], [2, 62], [3.4, 63], [3.4, 66]], 14, K.steel, M.steel);
  s.turn(0, 0, [[3.4, 66], [7, 69], [7.6, 74], [6.4, 80], [8, 92], [8.4, 118], [7, 126], [4, 128], [0, 128]], 6, K.violet, M.plastic);
  s.turn(0, 0, [[6.9, 82], [8.5, 92], [8.8, 112], [8.2, 116]], 6, K.dark, M.rubber);
}
function bundle(s: Shape) {
  const cols: Color[] = [[222, 44, 52], [30, 30, 36], [246, 206, 50], [56, 186, 96], [24, 190, 214], [240, 110, 180], [150, 90, 220], [62, 128, 246], [246, 140, 40], [150, 152, 164]];
  cols.forEach((c, i) => {
    const y = (i - 4.5) * 2.6, pts = Array.from({ length: 15 }, (_, k): V3 => [-38 + k * 5.4, y + Math.sin(k * 0.45) * 2.4, 1.4 + Math.sin(k / 14 * Math.PI) * 3]);
    s.tube(pts, 0.95, 8, c, M.cable); for (const [q, d] of [[pts[0]!, -1], [pts[14]!, 1]] as const) { s.block(q[0] + d * 6, q[1], 0.2, 13, 2.4, 2.4, K.black, M.plastic, 0.3, 0.3); if (d < 0) s.box([q[0] - 15.4, q[1], 1.4], [3.2, 0.32, 0.32], K.gold, M.gold, true); }
  });
}
/** Red and black silicone wire, coiled and tied. */
function coil(s: Shape) {
  for (const [c, x, z] of [[K.redWire, -16, 0], [K.blackWire, 16, 0]] as [Color, number, number][]) {
    const pts = Array.from({ length: 74 }, (_, i): V3 => { const a = (i / 73) * Math.PI * 6 + 0.4, r = 13 + Math.sin(a * 0.31) * 1.6; return [x + Math.cos(a) * r, Math.sin(a) * r, 1.6 + z + (i / 73) * 6]; });
    s.tube([...pts, [x + 16, -14, 4], [x + 13, -24, 1.6]], 1.4, 8, c, M.cable); s.block(x - 13, 0, 0.6, 5, 4, 9, K.dark, M.plastic, 1, 0.6);
  }
}
function cable(s: Shape) {
  const pts = Array.from({ length: 80 }, (_, i): V3 => { const a = (i / 79) * Math.PI * 5; return [Math.cos(a) * 24, Math.sin(a) * 17, 2.4 + (i / 79) * 9]; });
  s.tube([[40, 14, 3], [32, 6, 2.4], ...pts, [-36, -6, 8], [-42, -16, 4]], 2.1, 9, [48, 48, 58], M.cable);
  s.block(47, 20, 0, 24, 12, 11, K.dark, M.plastic, 2.4, 1.4); s.block(60, 20, 1.5, 9, 8.4, 8.4, K.steel, M.brushed, 0.8, 0.4); s.block(-44, -26, 0, 12, 20, 7, K.dark, M.plastic, 2, 1.2); s.block(-44, -40, 1.4, 12, 12, 4.4, K.steel, M.brushed, 0.4, 0.3);
}
function usbPlug(s: Shape) { s.xf = rotY(Math.PI / 2); s.slab(rounded(8.4, 8.4, 0.8, 0, 0, 2), -2, 8, K.steel, M.brushed, 0.4); s.slab(rounded(13, 13, 2.4, 0, 0, 4), -26, -2, K.dark, M.plastic, 1.4); s.turn(0, 0, [[2.6, -38], [3.6, -27], [4.4, -26]], 14, K.dark, M.rubber); s.xf = null; }
function laptop(s: Shape) {
  s.slab(rounded(300, 205, 9, 0, 0, 6), 0, 12, [198, 199, 210], M.brushed, 1.6); s.decal(0, 28, 12.05, 262, 100, [198, 199, 210], uv("keys"), [0.4, 0.5, 0, 1]);
  s.slab(rounded(88, 54, 4, 0, -62, 4), 11.9, 12.2, [178, 179, 192], M.brushed, 0.1);
  s.xf = mul(translate(0, 103, 11), rotX(1.9 - Math.PI / 2 + Math.PI / 2 - 0.42)); // the lid leans back
  s.slab(rounded(300, 196, 9, 0, 98, 6), -5, 0, [198, 199, 210], M.brushed, 1.4); s.slab(rounded(292, 188, 6, 0, 98, 5), 0, 0.6, K.black, M.gloss, 0.2);
  s.quad([-140, 9, 0.7], [140, 9, 0.7], [140, 184, 0.7], [-140, 184, 0.7], [255, 255, 255], [0, 0.2, 0.95, 2]);
  s.xf = null;
}
function stand(s: Shape) { s.slab(rounded(64, 46, 5, 0, 0, 5), 0, 15.6, K.foam, M.matte, 1.6); s.slab(rounded(52, 36, 4, 0, 0, 5), 15.6, 17.9, K.violet, M.rubber, 0.5); }
/** How far the car goes up when it stands on the box in the code step. */
export const BOX_LIFT = 44;
function cardboard(s: Shape, w: number, h: number, t: number) {
  s.block(0, 0, 0, w, h, t, K.cardboard, M.matte, 1.4, 0.8); s.box([0, 0, t + 0.06], [w / 2 - 1, 0.25, 0.06], K.cardboardDark, M.matte);
  s.block(0, 0, t, w - 0.6, 14, 0.25, [226, 196, 150], M.gloss, 0.4, 0.1);
}

/* ---------- mat, floor and the arena ---------- */

export const BENCH = { w: 580, h: 400 };
function bench(s: Shape) {
  s.quad([-4000, -4000, -3], [4000, -4000, -3], [4000, 4000, -3], [-4000, 4000, -3], [236, 235, 241], M.matte);
  s.slab(rounded(BENCH.w, BENCH.h, 14, 0, 0, 6), -3, -0.05, [50, 49, 72], M.matte, 0.6);
  s.quad([-BENCH.w / 2 + 4, -BENCH.h / 2 + 4, 0], [BENCH.w / 2 - 4, -BENCH.h / 2 + 4, 0], [BENCH.w / 2 - 4, BENCH.h / 2 - 4, 0], [-BENCH.w / 2 + 4, BENCH.h / 2 - 4, 0], [255, 255, 255], M.mat);
}
export const ARENA = { w: 3000, h: 2200 };
function arena(s: Shape) {
  const { w, h } = ARENA;
  s.quad([-14000, -14000, -4], [14000, -14000, -4], [14000, 14000, -4], [-14000, 14000, -4], [236, 235, 241], M.matte);
  s.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], [255, 255, 255], M.floor);
  const rail = (cx: number, cy: number, a: number, b: number) => { s.slab(rounded(a, b, 4, cx, cy, 3), 0, 110, [226, 204, 168], M.plastic, 3); s.slab(rounded(a + 4, b + 4, 5, cx, cy, 3), 104, 116, K.violet, M.plastic, 3); };
  rail(0, h / 2 + 14, w + 56, 28); rail(0, -h / 2 - 14, w + 56, 28); rail(w / 2 + 14, 0, 28, h); rail(-w / 2 - 14, 0, 28, h);
}
/** Obstacles: footprint radius or half sizes are in sim.ts. */
function carton(s: Shape) { cardboard(s, 240, 180, 170); for (const k of [1, -1]) { s.xf = mul(translate(0, k * -90.2, 85), mul(k > 0 ? rotX(Math.PI / 2) : mul(rotZ(Math.PI), rotX(Math.PI / 2)), translate(0, 0, 0))); s.decal(0, 0, 0.05, 170, 100, K.cardboard, uv("carton"), [0, 0.85, 0, 1]); s.xf = null; } }
function can(s: Shape) {
  const R = 62;
  s.turn(0, 0, [[R - 5, 0], [R, 5], [R, 150], [R - 5, 157], [R - 5, 160], [R - 8, 160], [R - 8, 156], [0, 156]], 48, K.can, M.brushed);
  const [u0, v0, u1, v1] = uv("can"), n = 48;
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, A = u0 + ((u1 - u0) * i) / n, B = u0 + ((u1 - u0) * (i + 1)) / n, r = R + 0.4; const v = (t: number, z: number, U: number, V: number) => s.vertex([Math.cos(t) * r, Math.sin(t) * r, z], [Math.cos(t), Math.sin(t), 0], K.white, [U, V], [0, 0.4, 0, 1]); v(a, 14, A, v1); v(b, 14, B, v1); v(b, 142, B, v0); v(a, 14, A, v1); v(b, 142, B, v0); v(a, 142, A, v0); }
}
function books(s: Shape) {
  ([[220, 160, 36, 0, [92, 74, 178]], [204, 150, 30, 0.12, [46, 168, 152]], [186, 138, 40, -0.1, [236, 130, 62]], [170, 124, 26, 0.2, [64, 118, 216]]] as [number, number, number, number, Color][]).reduce((z, [w, h, t, a, c]) => {
    s.xf = rotZ(a); s.block(0, 0, z, w, h, 3, c, M.plastic, 2, 0.8); s.block(2, 0, z + 3, w - 8, h - 8, t - 6, K.cream, M.matte, 1, 0.2); s.block(0, 0, z + t - 3, w, h, 3, c, M.plastic, 2, 0.8); s.block(0, -h / 2 + 1.5, z, w, 3, t, c, M.plastic, 1, 0.6); s.xf = null; return z + t;
  }, 0);
}
function crate(s: Shape) {
  const c: Color = [224, 190, 138], d: Color = [198, 160, 106];
  for (const x of [-68, 68]) for (const y of [-68, 68]) s.block(x, y, 0, 14, 14, 140, d, M.matte, 1.5, 1);
  for (let i = 0; i < 4; i++) { const z = 6 + i * 34; for (const y of [-77, 77]) s.block(0, y, z, 164, 6, 26, c, M.matte, 1.2, 0.8); for (const x of [-77, 77]) s.block(x, 0, z, 6, 148, 26, c, M.matte, 1.2, 0.8); }
  s.block(0, 0, 0, 148, 148, 8, d, M.matte, 1, 0.4);
}

const BUILD: Record<MeshId, (s: Shape) => void> = {
  lower, upper, bracket, motorA: (s) => motor(s, 1), motorB: (s) => motor(s, -1), wheel, bolt30: (s) => screwOf(s, 28.5), nut, post30: (s) => post(s, 30), post6: (s) => post(s, 6),
  screw: (s) => screwOf(s, 6), screwUp: (s) => { s.xf = rotX(Math.PI); screwOf(s, 6); s.xf = null; }, sensorBracket, sensor, battery, strap, driver, uno, switch: sliding,
  knob: (s) => s.block(0, 0, 9, 5.4, 6, 5, K.violet, M.plastic, 1, 0.6), jumper, stand, box: (s) => cardboard(s, 150, 92, BOX_LIFT + 18 - 0.3), laptop, usbPlug, iron, driverTool: screwdriver, bundle, coil, cable, bench, arena, carton, can, books, crate,
};
export const MESH_IDS = Object.keys(BUILD) as MeshId[];
export function buildMesh(id: MeshId): Float32Array { const s = new Shape(); BUILD[id](s); return s.toArray(); }
