/** The workshop's parts as meshes, in millimetres and each part's own frame (see car.ts for where they go). */
import type { V3 } from "../ftc/sim/render3d.ts";
import { rotX, rotY } from "../ftc/sim/gl/math.ts";
import type { Color } from "../ftc/sim/gl/mesh.ts";
import { BOARD_LEFT, BOARD_RIGHT, DRV_LEFT, DRV_RIGHT, STAND_H, type PartId } from "./car.ts";
import { M, Shape, bezier, circle, rounded } from "./shapes.ts";

export type MeshId = PartId | "bench" | "arena" | "stand" | "knob" | "screw" | "meter" | "probeRed" | "probeBlack" | "cone" | "gate" | "gateOn";

/** Atlas layout in pixels (2048 × 2048): [x, y, w, h]. Shared by the canvas painter and the decals. */
export const ATLAS = 2048;
export const ART = {
  board: [0, 0, 1040, 570], driver: [1060, 0, 500, 500], buck: [0, 590, 1032, 504], battery: [0, 1110, 864, 432],
  deck: [1060, 520, 900, 240], shield: [1060, 780, 640, 560], meter: [900, 1360, 500, 800 - 160], chip: [0, 1560, 512, 256],
} as const satisfies Record<string, readonly [number, number, number, number]>;
const uv = (k: keyof typeof ART): [number, number, number, number] => { const [x, y, w, h] = ART[k]; return [x / ATLAS, y / ATLAS, (x + w) / ATLAS, (y + h) / ATLAS]; };

const C = {
  acrylic: [150, 134, 212], slot: [30, 28, 40], yellow: [240, 158, 20], yellowDark: [206, 128, 10], steel: [226, 228, 234], can: [214, 217, 224],
  dark: [30, 30, 36], black: [18, 18, 22], tyre: [24, 24, 28], white: [236, 236, 240], cream: [226, 220, 205], gold: [232, 190, 96], brass: [214, 170, 82],
  board: [22, 23, 30], red: [168, 28, 34], blue: [24, 78, 170], lipo: [44, 40, 70], redWire: [214, 40, 48], blackWire: [26, 26, 30], copper: [196, 112, 64],
  teal: [46, 230, 201], violet: [167, 139, 250],
} as const satisfies Record<string, Color>;

function deck(s: Shape) {
  s.slab(rounded(220, 110, 16, 0, 0, 10), 0, 3, C.acrylic, M.acrylic, 0.6);
  // Mounting slots of a typical kit deck, as dark inlays.
  const slot = (x: number, y: number, w: number, h: number) => s.slab(rounded(w, h, Math.min(w, h) / 2 - 0.01, x, y, 5), 2.9, 3.06, C.slot, M.matte, 0.02);
  for (const y of [-46, 46]) for (const x of [-94, 32, 62, 92]) slot(x, y, 18, 3.6);
  for (const y of [-26, 26]) slot(101, y, 3.6, 14);
  for (const [x, y] of [[-45, 48], [-45, -48], [-20, 48], [-20, -48]] as const) { s.turn(x, y, [[2.8, 3], [2.8, 4.2], [2.2, 4.8], [0, 4.8]], 14, C.steel, M.steel); }
  s.decal(8, -46, 3.08, 32, 8.5, C.acrylic, uv("deck"), [0, 0.1, 0, 1]);
}

function motor(s: Shape, side: 1 | -1) {
  // Gearbox around the axle, then the motor can; the axle runs along y.
  const box = (x0: number, x1: number, h: number, w: number, col: Color) => {
    s.xf = rotX(Math.PI / 2);
    s.slab(rounded(x1 - x0, h, 3, (x0 + x1) / 2, 0, 4), -w / 2, w / 2, col, M.plastic, 0.8);
    s.xf = null;
  };
  box(-11, 24, 22.4, 18.6, C.yellow);
  box(23, 31, 19, 17, C.yellowDark);
  s.xf = rotX(Math.PI / 2);
  for (const [x, y] of [[-7.5, 8], [-7.5, -8], [19, 8], [19, -8]] as const) s.turn(x, y, [[1.7, 9.2], [1.7, 9.9], [0, 9.9]], 10, C.steel, M.steel);
  for (const [x, y] of [[-7.5, 8], [-7.5, -8], [19, 8], [19, -8]] as const) s.turn(x, y, [[0, -9.9], [1.7, -9.9], [1.7, -9.2]], 10, C.steel, M.steel);
  s.xf = null;
  s.xf = rotY(Math.PI / 2);
  s.turn(0, 0, [[9.6, 30], [10, 31], [10, 54], [9.4, 55], [4, 55], [4, 57], [0, 57]], 28, C.can, M.brushed);
  s.xf = null;
  s.block(57, 0, -9, 3, 14, 18, C.white, M.plastic, 1, 0.3);
  s.cylinder([0, -16, 0], [0, 16, 0], 2.7, 18, C.white, M.plastic);
  for (const z of [4, -4]) {
    s.box([59.6, side * 2, z], [1.4, 1.6, 0.35], C.gold, M.gold, true);
    s.sphere([60.4, side * 2, z], 1.1, 10, C.steel, M.steel);
  }
}

function wheel(s: Shape) {
  // Turned about y: hub on the inside, tyre with tread.
  s.xf = rotX(-Math.PI / 2);
  const R = 32.5, w = 13;
  s.turn(0, 0, [[24, -w], [29.5, -w], [31.6, -w + 1.6], [R - 0.7, -w + 4], [R - 0.7, w - 4], [31.6, w - 1.6], [29.5, w], [24, w]], 56, C.tyre, M.rubber, true);
  for (let i = 0; i < 36; i++) {
    const t = (i / 36) * Math.PI * 2;
    for (const [z0, off] of [[-7, 0], [0, 0.087], [7, 0]] as const) {
      const a = t + off, ca = Math.cos(a), sa = Math.sin(a), r0 = R - 1, r1 = R, hw = 1.7, hz = 2.7;
      const p = (r: number, u: number, z: number): V3 => [ca * r - sa * u, sa * r + ca * u, z0 + z];
      s.quad(p(r1, -hw, -hz), p(r1, hw, -hz), p(r1, hw, hz), p(r1, -hw, hz), C.tyre, M.rubber);
      s.quad(p(r0, -hw, -hz), p(r1, -hw, -hz), p(r1, -hw, hz), p(r0, -hw, hz), C.tyre, M.rubber);
      s.quad(p(r1, hw, -hz), p(r0, hw, -hz), p(r0, hw, hz), p(r1, hw, hz), C.tyre, M.rubber);
    }
  }
  const rim = C.yellow;
  s.turn(0, 0, [[22, w - 0.4], [25.2, w - 0.4], [25.2, w - 2], [25.2, -w + 2], [25.2, -w + 0.4], [22, -w + 0.4], [22, w - 0.4]], 48, rim, M.plastic);
  for (let i = 0; i < 5; i++) {
    const t = (i / 5) * Math.PI * 2;
    s.beam([Math.cos(t) * 6, Math.sin(t) * 6, 0], [Math.cos(t) * 23, Math.sin(t) * 23, 0], 7, rim, M.plastic);
  }
  s.turn(0, 0, [[0, -w + 1], [7, -w + 1], [7.6, -w + 2], [7.6, w - 3], [7, w - 2], [3, w - 2], [3, w - 4], [0, w - 4]], 24, rim, M.plastic);
  s.xf = null;
}

function caster(s: Shape) {
  s.block(0, 0, -2.2, 40, 26, 2.2, C.steel, M.steel, 4, 0.4);
  for (const x of [-14, 14]) for (const y of [-8, 8]) { s.cylinder([x, y, -24], [x, y, -2], 2.2, 10, C.brass, M.gold); s.turn(x, y, [[2.8, 3], [2.8, 4.4], [2.2, 5], [0, 5]], 12, C.steel, M.steel); }
  s.block(0, 0, -26, 40, 26, 2.2, C.steel, M.steel, 4, 0.4);
  s.turn(0, 0, [[9, -42], [12, -38], [13, -30], [13, -26]], 28, C.dark, M.plastic, true);
  s.sphere([0, 0, -36.5], 9.9, 26, C.steel, M.steel);
}

function battery(s: Shape) {
  s.slab(rounded(72, 36, 4, 0, 0, 6), 0, 18, C.lipo, M.gloss, 2.2);
  s.decal(0, 0, 18.05, 66, 31, C.lipo, uv("battery"));
  s.block(-35.4, 0, 2, 3, 30, 13, C.cream, M.plastic, 1, 0.5);
  for (const [y, col] of [[6, C.redWire], [-6, C.blackWire]] as const) {
    s.tube(bezier([-35, y, 9], [-38, y, 9], [-40, y, 9], [-43, y, 9], 5), 1.5, 10, col, M.plastic);
    s.turn(-43, y, [[1.3, 7], [1.3, 11.4], [0.6, 12.4], [0, 12.4]], 10, C.gold, M.gold);
  }
  // Velcro strap that holds the pack to the deck.
  s.slab(rounded(9, 37.4, 2, 6, 0, 3), 0, 18.7, C.black, M.matte, 1.4);
}

function sliding(s: Shape) {
  s.block(0, 0, 0, 13, 23, 9, C.steel, M.brushed, 1.2, 0.7);
  s.block(0, 0, 8.6, 7, 15, 0.9, C.black, M.matte, 1, 0.1);
  for (const y of [-10.2, 10.2]) s.turn(0, y, [[1.4, 9], [1.4, 9.3], [0, 9.3]], 10, C.slot, M.matte);
  for (const y of [-6, 0, 6]) {
    s.box([8.2, y, 3.4], [1.9, 0.9, 0.35], C.gold, M.gold, true);
    s.box([9.4, y, 4.8], [0.35, 0.9, 1.6], C.gold, M.gold, true);
  }
}
/** The slider: moves along y between contacts 1 (−) and 2 (+). */
function knob(s: Shape) { s.block(0, 0, 9, 5.4, 6, 4.6, C.white, M.plastic, 1, 0.6); }

const chip = (s: Shape, x: number, y: number, z: number, w: number, h: number, t = 1.4, col: Color = C.black) => s.block(x, y, z, w, h, t, col, M.plastic, 0.3, 0.2);
/** Rows of small gull-wing legs on two sides of a chip. */
function legs(s: Shape, x: number, y: number, z: number, n: number, pitch: number, reach: number, along: "x" | "y") {
  for (let i = 0; i < n; i++) for (const k of [-1, 1]) {
    const d = (i - (n - 1) / 2) * pitch;
    const c: V3 = along === "x" ? [x + d, y + k * reach, z + 0.25] : [x + k * reach, y + d, z + 0.25];
    s.box(c, along === "x" ? [pitch * 0.25, 0.7, 0.18] : [0.7, pitch * 0.25, 0.18], C.steel, M.steel);
  }
}
const led = (s: Shape, x: number, y: number, z: number, col: Color) => { s.block(x, y, z, 2, 1.2, 0.7, C.white, M.plastic, 0.2, 0.1); s.block(x, y, z + 0.6, 1.1, 1, 0.35, col, M.gloss, 0.2, 0.1); };
const smd = (s: Shape, x: number, y: number, z: number, col: Color = C.black, turn = false) => {
  s.box([x, y, z + 0.35], turn ? [0.4, 0.8, 0.35] : [0.8, 0.4, 0.35], C.steel, M.steel);
  s.box([x, y, z + 0.37], turn ? [0.42, 0.45, 0.36] : [0.45, 0.42, 0.36], col, M.plastic);
};
/** A row of header pins standing up from a board. */
function header(s: Shape, n: number, x0: number, dx: number, y: number, z: number, top: number) {
  const len = Math.abs(dx) * n;
  s.block(x0 + dx * (n - 1) / 2, y, z, len, 2.5, 2.5, C.black, M.plastic, 0.3, 0.3);
  for (let i = 0; i < n; i++) {
    const x = x0 + dx * i;
    s.box([x, y, (z + top) / 2], [0.32, 0.32, (top - z) / 2], C.gold, M.gold);
    s.turn(x, y, [[0.45, top], [0, top + 0.5]], 4, C.gold, M.gold);
  }
}
const posts = (s: Shape, xs: readonly number[], ys: readonly number[], h: number, r = 2) => { for (const x of xs) for (const y of ys) s.cylinder([x, y, 0], [x, y, h], r, 12, C.white, M.plastic); };

function buck(s: Shape) {
  posts(s, [-18, 18], [0], 4, 2);
  s.slab(rounded(43, 21, 1, 0, 0, 3), 4, 5.6, C.blue, M.pcb, 0.2);
  s.decal(0, 0, 5.63, 43, 21, C.blue, uv("buck"));
  for (const x of [-19, 19]) for (const y of [-8, 8]) { s.turn(x, y, [[1.7, 5.6], [1.7, 5.9], [1.2, 6.6], [0, 7]], 14, C.steel, M.steel, true); }
  chip(s, -5.5, 3.4, 5.6, 10, 9, 4.4); s.box([-5.5, 8.6, 6.2], [5, 1, 0.6], C.steel, M.steel);
  for (let i = -2; i <= 2; i++) s.box([-5.5 + i * 1.7, -2.4, 6], [0.4, 1.4, 0.3], C.steel, M.steel);
  // Shielded inductor with its winding showing.
  s.block(6.6, 1.6, 5.6, 12, 12, 6.6, [52, 52, 58], M.matte, 3, 0.8);
  s.turn(6.6, 1.6, [[4.4, 12.2], [4.4, 12.5], [3, 12.5]], 24, C.copper, M.gold);
  for (const [x, y, r, h] of [[-14, 1, 4, 11], [14.4, 1.4, 4, 11]] as const) {
    s.turn(x, y, [[r + 0.4, 5.6], [r + 0.4, 6.8], [r, 7], [r, 5.6 + h - 0.6], [r - 0.6, 5.6 + h]], 24, [38, 44, 70], M.gloss);
    s.turn(x, y, [[r - 0.6, 5.6 + h], [0, 5.6 + h]], 24, C.steel, M.brushed);
  }
  s.block(2.6, -7.4, 5.6, 9.5, 4.8, 9.6, [36, 92, 214], M.plastic, 0.5, 0.4);
  led(s, 14, -8, 5.6, [255, 70, 60]); smd(s, -11, -8.4, 5.6); smd(s, -8, -8.4, 5.6, [90, 70, 50]);
}
/** The trimmer's brass screw, turned with the voltage. Local origin: its axis. */
export const SCREW_AT: V3 = [5.6, -7.4, 15.2];
function screw(s: Shape) {
  s.turn(0, 0, [[1.4, 0], [1.4, 0.9], [1.1, 1.2], [0, 1.2]], 18, C.brass, M.gold);
  s.box([0, 0, 1.22], [1.15, 0.2, 0.06], C.slot, M.matte);
}

function driver(s: Shape) {
  posts(s, [-7, 7], [0], 4, 1.8);
  s.slab(rounded(20.4, 20.4, 0.8, 0, 0, 3), 4, 5.6, C.red, M.pcb, 0.2);
  s.decal(0, 0, 5.63, 20.4, 20.4, C.red, uv("driver"));
  chip(s, 0, 0, 5.6, 7.6, 5.6, 1.2); legs(s, 0, 0, 5.6, 12, 0.6, 3.4, "x");
  smd(s, -7, 3.6, 5.6, [110, 84, 60], true); smd(s, -7, -3.6, 5.6, [110, 84, 60], true); smd(s, 7, 3, 5.6, C.black, true);
  header(s, DRV_LEFT.length, 8.89, -2.54, 7.62, 5.6, 13);
  header(s, DRV_RIGHT.length, 8.89, -2.54, -7.62, 5.6, 13);
}

/** Where the board's red power LED sits (local). */
export const LED_AT: V3 = [12.5, 6.2, 9.2];
function board(s: Shape) {
  posts(s, [-23, 23], [-11.4, 11.4], 6, 1.9);
  s.slab(rounded(52, 28.5, 1.6, 0, 0, 4), 6, 7.6, C.board, M.pcb, 0.2);
  s.decal(0, 0, 7.63, 52, 28.5, C.board, uv("board"));
  // WROOM module: its own small board with the antenna, and the metal can.
  s.block(-14.6, 0, 7.6, 25.4, 18, 0.9, [30, 32, 40], M.pcb, 0.3, 0.1);
  for (let i = 0; i < 6; i++) { const x = -26.6 + i * 0.95; s.box([x, 0, 8.55], [0.22, 7.2, 0.06], C.gold, M.gold); if (i < 5) s.box([x + 0.47, i % 2 ? 7 : -7, 8.55], [0.5, 0.22, 0.06], C.gold, M.gold); }
  s.block(-11, 0, 8.4, 17, 16, 2.4, C.steel, M.brushed, 0.8, 0.4);
  s.decal(-11, 0, 10.83, 16, 14, C.steel, uv("shield"), [1, 0.45, 0, 1]);
  chip(s, 5.6, -3.2, 7.6, 5, 5, 0.9); legs(s, 5.6, -3.2, 7.6, 7, 0.65, 2.7, "x");
  s.block(5.6, 5, 7.6, 6.4, 3.4, 1.7, C.black, M.plastic, 0.3, 0.2); for (const d of [-2.2, 0, 2.2]) s.box([5.6 + d, 2.6, 7.9], [0.4, 0.8, 0.2], C.steel, M.steel);
  // Micro-USB socket and the EN / BOOT buttons.
  s.block(23.6, 0, 7.6, 6.2, 7.6, 2.8, C.steel, M.steel, 0.5, 0.4); s.box([26.75, 0, 9], [0.05, 2.9, 0.8], C.slot, M.matte);
  for (const y of [-8, 8]) { s.block(20, y, 7.6, 4.2, 3.2, 1.6, C.steel, M.brushed, 0.3, 0.2); s.turn(20, y, [[0.9, 9.2], [0.9, 9.8], [0, 9.8]], 14, C.black, M.plastic); }
  led(s, LED_AT[0], LED_AT[1], 7.6, [255, 74, 66]); led(s, 12.5, -6.4, 7.6, [90, 130, 255]);
  for (const [x, y] of [[10.4, 0], [10.4, -1.8], [10.4, 1.8], [15, 0.2], [15, 2.2]] as const) smd(s, x, y, 7.6, y > 0 ? [110, 84, 60] : C.black);
  header(s, BOARD_LEFT.length, -16.2, 2.54, -12.7, 7.6, 15);
  header(s, BOARD_RIGHT.length, -16.2, 2.54, 12.7, 7.6, 15);
}

/** Pocket multimeter, lying on its back; the screen is a live texture. */
export const METER_AT: V3 = [0, -152, 0];
function meter(s: Shape) {
  s.slab(rounded(58, 104, 9, 0, 0, 7), 0, 17, [70, 60, 104], M.plastic, 3);
  s.slab(rounded(50, 96, 6, 0, 0, 7), 16, 18, C.dark, M.plastic, 0.8);
  s.slab(rounded(43, 24, 2.4, 0, 32, 4), 17.9, 18.8, C.black, M.gloss, 0.4);
  s.quad([-19.5, 21.5, 18.86], [19.5, 21.5, 18.86], [19.5, 42.5, 18.86], [-19.5, 42.5, 18.86], [255, 255, 255], M.screen);
  s.decal(0, -9, 18.06, 46, 46, C.dark, uv("meter"));
  s.turn(0, -9, [[11, 18], [11, 21.4], [10, 22.6], [0, 22.6]], 36, [58, 58, 68], M.plastic);
  s.beam([1.4, -7.6, 22.7], [6.6, -2.4, 22.7], 1.6, C.white, M.plastic);
  for (const [x, col] of [[-10, C.blackWire], [10, C.redWire]] as const) s.turn(x, -39.5, [[4.2, 18], [4.2, 18.8], [2.4, 18.8], [2.4, 21.5], [2.4, 26], [0, 26]], 18, col, M.plastic);
}
function probe(s: Shape, col: Color) {
  s.turn(0, 0, [[0, 0], [0.7, 1.6], [0.9, 12], [1.9, 13], [2.9, 15], [2.9, 17], [2.3, 18.4], [2.7, 44], [1.6, 47], [0, 47]], 16, col, M.plastic, true);
  s.turn(0, 0, [[0, -0.05], [0.8, 1.6], [1, 12.4]], 12, C.steel, M.steel);
}

function stand(s: Shape) {
  s.slab(rounded(96, 44, 6, 12, 0, 6), 0, 6, C.dark, M.plastic, 1.2);
  s.slab(rounded(60, 26, 4, 12, 0, 5), 6, STAND_H - 5, [44, 42, 54], M.plastic, 0.6);
  s.slab(rounded(76, 32, 5, 12, 0, 5), STAND_H - 5, STAND_H - 0.4, C.dark, M.rubber, 0.8);
}

/** Bench mat 560 × 460 mm on a dark table. */
export const BENCH = { w: 620, h: 620 };
function bench(s: Shape) {
  s.quad([-3000, -3000, -3], [3000, -3000, -3], [3000, 3000, -3], [-3000, 3000, -3], [20, 20, 25], M.matte);
  s.slab(rounded(BENCH.w, BENCH.h, 14, 0, 0, 6), -3, -0.05, [40, 38, 50], M.matte, 0.5);
  s.quad([-BENCH.w / 2 + 8, -BENCH.h / 2 + 8, 0], [BENCH.w / 2 - 8, -BENCH.h / 2 + 8, 0], [BENCH.w / 2 - 8, BENCH.h / 2 - 8, 0], [-BENCH.w / 2 + 8, BENCH.h / 2 - 8, 0], [255, 255, 255], M.mat);
}

/** The test floor: 3.2 × 2.2 m with a printed course. */
export const ARENA = { w: 3200, h: 2200 };
function arena(s: Shape) {
  const { w, h } = ARENA;
  s.quad([-9000, -9000, -4], [9000, -9000, -4], [9000, 9000, -4], [-9000, 9000, -4], [18, 18, 23], M.matte);
  s.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], [255, 255, 255], M.floor);
  const rail = (cx: number, cy: number, a: number, b: number) => s.slab(rounded(a, b, 8, cx, cy, 4), 0, 42, [52, 48, 68], M.plastic, 4);
  rail(0, h / 2 + 12, w + 48, 24); rail(0, -h / 2 - 12, w + 48, 24); rail(w / 2 + 12, 0, 24, h); rail(-w / 2 - 12, 0, 24, h);
}
function cone(s: Shape) {
  s.slab(rounded(74, 74, 12, 0, 0, 5), 0, 6, [226, 96, 40], M.plastic, 1.6);
  s.turn(0, 0, [[29, 6], [21, 38]], 28, [240, 108, 44], M.plastic); s.turn(0, 0, [[21, 38], [15, 62]], 28, C.white, M.plastic);
  s.turn(0, 0, [[15, 62], [8, 92], [6, 95], [0, 95]], 28, [240, 108, 44], M.plastic);
}
function gate(s: Shape, on: boolean) {
  const col: Color = on ? C.teal : [92, 86, 116], m = on ? M.glow : M.plastic;
  for (const y of [-150, 150]) { s.slab(circle(26, 0, y, 24), 0, 6, C.dark, M.plastic, 1.5); s.cylinder([0, y, 6], [0, y, 190], 6, 16, col, m); }
  s.beam([0, -156, 190], [0, 156, 190], 12, col, m);
}

const BUILD: Record<MeshId, (s: Shape) => void> = {
  deck, motorL: (s) => motor(s, 1), motorR: (s) => motor(s, -1), wheelL: wheel, wheelR: wheel, caster, battery, switch: sliding, buck, driver, board,
  bench, arena, stand, knob, screw, meter, probeRed: (s) => probe(s, C.redWire), probeBlack: (s) => probe(s, C.blackWire), cone, gate: (s) => gate(s, false), gateOn: (s) => gate(s, true),
};
export const MESH_IDS = Object.keys(BUILD) as MeshId[];
export function buildMesh(id: MeshId): Float32Array { const s = new Shape(); BUILD[id](s); return s.toArray(); }
