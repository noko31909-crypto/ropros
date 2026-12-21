/** Colours and the small things every circuit board has: chips, legs, LEDs, resistors. */
import type { V3 } from "../ftc/sim/render3d.ts";
import type { Color } from "../ftc/sim/gl/mesh.ts";
import { M, type Shape } from "./shapes.ts";

export const C = {
  acrylic: [150, 134, 212], slot: [30, 28, 40], yellow: [240, 158, 20], yellowDark: [206, 128, 10], steel: [226, 228, 234], can: [214, 217, 224],
  dark: [30, 30, 36], black: [18, 18, 22], tyre: [24, 24, 28], white: [236, 236, 240], cream: [226, 220, 205], gold: [232, 190, 96], brass: [214, 170, 82],
  board: [22, 23, 30], red: [168, 28, 34], blue: [24, 78, 170], lipo: [44, 40, 70], redWire: [214, 40, 48], blackWire: [26, 26, 30], copper: [196, 112, 64],
  teal: [46, 230, 201], violet: [167, 139, 250],
} as const satisfies Record<string, Color>;

export const chip = (s: Shape, x: number, y: number, z: number, w: number, h: number, t = 1.4, col: Color = C.black) => s.block(x, y, z, w, h, t, col, M.plastic, 0.3, 0.2);
/** Rows of small gull-wing legs on two sides of a chip. */
export function legs(s: Shape, x: number, y: number, z: number, n: number, pitch: number, reach: number, along: "x" | "y") {
  for (let i = 0; i < n; i++) for (const k of [-1, 1]) {
    const d = (i - (n - 1) / 2) * pitch;
    const c: V3 = along === "x" ? [x + d, y + k * reach, z + 0.25] : [x + k * reach, y + d, z + 0.25];
    s.box(c, along === "x" ? [pitch * 0.25, 0.7, 0.18] : [0.7, pitch * 0.25, 0.18], C.steel, M.steel);
  }
}
export const led = (s: Shape, x: number, y: number, z: number, col: Color) => { s.block(x, y, z, 2, 1.2, 0.7, C.white, M.plastic, 0.2, 0.1); s.block(x, y, z + 0.6, 1.1, 1, 0.35, col, M.gloss, 0.2, 0.1); };
export const smd = (s: Shape, x: number, y: number, z: number, col: Color = C.black, turn = false) => {
  s.box([x, y, z + 0.35], turn ? [0.4, 0.8, 0.35] : [0.8, 0.4, 0.35], C.steel, M.steel);
  s.box([x, y, z + 0.37], turn ? [0.42, 0.45, 0.36] : [0.45, 0.42, 0.36], col, M.plastic);
};
