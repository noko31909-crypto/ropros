/**
 * The FIRST LEGO League Challenge 2026–27 (BIOGLOW) practice table, in metres, z up.
 * x runs from the left interior wall, y from the front (team) wall.
 *
 * Sources (public, FIRST): Robot Game Rulebook V1 (28/4/26) figures for the table, mat, home and launch areas
 * and the mission map; Challenge Updates (14 Oct 2026). Mission positions are the labels on the rulebook mat
 * figure converted to metres, so they are approximate. Shapes and colours here are schematic, not the real art.
 */

export type XY = [number, number];

/** Table interior 2362 × 1143 mm (93 × 45 in); the mat is about 2000 mm wide, centred, with storage strips at both sides. */
export const TABLE = { w: 2.362, h: 1.143, wall: 0.08, wallT: 0.04 } as const;
export const MAT = { x0: 0.181, x1: 2.181 } as const;
/** Launch areas: quarter circles in the bottom corners of the mat (left red, right blue). */
export const LAUNCH_R = 0.478;
export const LAUNCH = { left: [MAT.x0, 0] as XY, right: [MAT.x1, 0] as XY };

/** Pixel position on the rulebook mat figure (crop 1284 × 745, mat 38…1240 × 40…718) to metres. */
export const fromFigure = (px: number, py: number): XY => [MAT.x0 + ((px - 38) / 1202) * 2.0, ((718 - py) / 678) * TABLE.h];

/** Black lines with a white outline (line following), from the figure. */
export const LINES: XY[][] = [
  [fromFigure(310, 235), fromFigure(340, 185), fromFigure(490, 185)],
  [fromFigure(830, 140), fromFigure(895, 205), fromFigure(1045, 205)],
  [fromFigure(600, 465), fromFigure(650, 545)],
];
export const LINE_HALF = 0.011, OUTLINE_HALF = 0.024;

/** Rivers and paths, schematic polylines that follow the figure loosely. */
const RIVERS: { pts: XY[]; half: number }[] = [
  { pts: [[330, 718], [420, 600], [520, 500], [600, 440], [700, 420], [720, 330], [690, 250], [640, 150], [630, 40]].map(([x, y]) => fromFigure(x!, y!)), half: 0.026 },
  { pts: [[720, 330], [850, 305], [1000, 300], [1100, 270], [1240, 170]].map(([x, y]) => fromFigure(x!, y!)), half: 0.02 },
  { pts: [[1160, 40], [1100, 130], [1010, 240], [1000, 300]].map(([x, y]) => fromFigure(x!, y!)), half: 0.016 },
  { pts: [[700, 420], [760, 500], [745, 600], [705, 718]].map(([x, y]) => fromFigure(x!, y!)), half: 0.02 },
];
const PATHS: { pts: XY[]; half: number }[] = [
  { pts: [[180, 200], [240, 250], [262, 350], [300, 430], [380, 560], [420, 610]].map(([x, y]) => fromFigure(x!, y!)), half: 0.02 },
];
const ROADS: { pts: XY[]; half: number }[] = [
  { pts: [[760, 470], [900, 520], [1000, 520], [1080, 470], [1080, 360]].map(([x, y]) => fromFigure(x!, y!)), half: 0.016 },
  { pts: [[900, 520], [900, 718]].map(([x, y]) => fromFigure(x!, y!)), half: 0.016 },
  { pts: [[830, 600], [1000, 600], [1080, 640]].map(([x, y]) => fromFigure(x!, y!)), half: 0.014 },
];
/** Rectangles [x0, y0, x1, y1] in metres. */
const rect = (a: [number, number], b: [number, number]): [number, number, number, number] => {
  const p = fromFigure(a[0], a[1]), q = fromFigure(b[0], b[1]);
  return [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[0], q[0]), Math.max(p[1], q[1])];
};
const FARM = rect([465, 265], [700, 500]);
const PORT = rect([745, 625], [880, 718]);
const FIELDS = [rect([975, 350], [1045, 420]), rect([1140, 300], [1200, 350])];

/** Interchangeable docks (white squares) on the figure. Missions 13–15 sit on them; teams choose which goes where. */
export const DOCKS: Record<"farm" | "mine" | "city", XY> = { farm: fromFigure(632, 345), mine: fromFigure(1172, 107), city: fromFigure(805, 662) };
export const DOCK_HALF = 0.045;

/* ---------- mat colours (what the colour sensor reads) ---------- */

/** SPIKE colour numbers: BLACK 0 … WHITE 10, -1 = none. */
export const COLOR = { BLACK: 0, MAGENTA: 1, PURPLE: 2, BLUE: 3, AZURE: 4, TURQUOISE: 5, GREEN: 6, YELLOW: 7, ORANGE: 8, RED: 9, WHITE: 10, UNKNOWN: -1 } as const;
export type Region = "table" | "black" | "white" | "home" | "arcRed" | "arcBlue" | "dock" | "river" | "path" | "farm" | "road" | "city" | "forest";
export type MatSample = { region: Region; color: number; reflection: number; rgb: [number, number, number] };

const SAMPLES: Record<Region, MatSample> = {
  table: { region: "table", color: -1, reflection: 55, rgb: [205, 188, 160] },
  black: { region: "black", color: 0, reflection: 7, rgb: [22, 22, 24] },
  white: { region: "white", color: 10, reflection: 96, rgb: [246, 246, 242] },
  home: { region: "home", color: 10, reflection: 90, rgb: [238, 240, 244] },
  arcRed: { region: "arcRed", color: 9, reflection: 42, rgb: [214, 40, 52] },
  arcBlue: { region: "arcBlue", color: 3, reflection: 30, rgb: [52, 102, 210] },
  dock: { region: "dock", color: 10, reflection: 92, rgb: [248, 248, 248] },
  river: { region: "river", color: 4, reflection: 33, rgb: [82, 160, 214] },
  path: { region: "path", color: 8, reflection: 52, rgb: [220, 140, 82] },
  farm: { region: "farm", color: 8, reflection: 46, rgb: [204, 128, 82] },
  road: { region: "road", color: -1, reflection: 40, rgb: [126, 128, 134] },
  city: { region: "city", color: -1, reflection: 48, rgb: [176, 178, 170] },
  forest: { region: "forest", color: 6, reflection: 22, rgb: [74, 150, 64] },
};

function segDist(p: XY, a: XY, b: XY): number {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const l = dx * dx + dy * dy;
  const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
export function polyDist(p: XY, pts: XY[]): number {
  let d = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) d = Math.min(d, segDist(p, pts[i]!, pts[i + 1]!));
  return d;
}
/** True when p is within `half` of the polyline; segments are culled by their bounding boxes first. */
type Segs = Float64Array;
function compile(pts: XY[], half: number): Segs {
  const out = new Float64Array((pts.length - 1) * 8);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i]!, [bx, by] = pts[i + 1]!;
    out.set([ax, ay, bx, by, Math.min(ax, bx) - half, Math.min(ay, by) - half, Math.max(ax, bx) + half, Math.max(ay, by) + half], i * 8);
  }
  return out;
}
function near(p: XY, segs: Segs, half: number): boolean {
  for (let i = 0; i < segs.length; i += 8) {
    if (p[0] < segs[i + 4]! || p[1] < segs[i + 5]! || p[0] > segs[i + 6]! || p[1] > segs[i + 7]!) continue;
    if (segDist(p, [segs[i]!, segs[i + 1]!], [segs[i + 2]!, segs[i + 3]!]) <= half) return true;
  }
  return false;
}
const LINE_SEGS = LINES.map((l) => compile(l, OUTLINE_HALF));
const RIVER_SEGS = RIVERS.map((r) => ({ segs: compile(r.pts, r.half), half: r.half }));
const ROAD_SEGS = ROADS.map((r) => ({ segs: compile(r.pts, r.half), half: r.half }));
const PATH_SEGS = PATHS.map((r) => ({ segs: compile(r.pts, r.half), half: r.half }));

const DOCK_LIST: XY[] = Object.values(DOCKS);
const inRect = (p: XY, r: [number, number, number, number]) => p[0] >= r[0] && p[0] <= r[2] && p[1] >= r[1] && p[1] <= r[3];

/** The mat region under a point (pure, so the colour sensor and the mat texture agree). */
export function regionAt(x: number, y: number): Region {
  if (x < MAT.x0 || x > MAT.x1 || y < 0 || y > TABLE.h) return "table";
  const p: XY = [x, y];
  for (let i = 0; i < LINE_SEGS.length; i++) {
    if (near(p, LINE_SEGS[i]!, OUTLINE_HALF)) return polyDist(p, LINES[i]!) <= LINE_HALF ? "black" : "white";
  }
  const dl = Math.hypot(x - LAUNCH.left[0], y), dr = Math.hypot(x - LAUNCH.right[0], y);
  if (dl <= LAUNCH_R) return dl >= LAUNCH_R - 0.012 ? "arcRed" : "home";
  if (dr <= LAUNCH_R) return dr >= LAUNCH_R - 0.012 ? "arcBlue" : "home";
  for (const d of DOCK_LIST) if (Math.abs(x - d[0]) <= DOCK_HALF && Math.abs(y - d[1]) <= DOCK_HALF) return "dock";
  for (const r of RIVER_SEGS) if (near(p, r.segs, r.half)) return "river";
  for (const r of ROAD_SEGS) if (near(p, r.segs, r.half)) return "road";
  if (inRect(p, PORT)) return "road";
  for (const r of FIELDS) if (inRect(p, r)) return "city";
  if (inRect(p, FARM)) return "farm";
  for (const r of PATH_SEGS) if (near(p, r.segs, r.half)) return "path";
  return "forest";
}
export const sampleAt = (x: number, y: number): MatSample => SAMPLES[regionAt(x, y)];

/** Integer hash noise for the canopy texture (looks only; the sensor reads the clean regions). */
function hash(x: number, y: number) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** A tile of canopy shading (RGBA, size × size) for the mat texture; tiles seamlessly. */
export function canopyTile(size: number): Uint8ClampedArray {
  const out = new Uint8ClampedArray(size * size * 4);
  const [r0, g0, b0] = SAMPLES.forest.rgb;
  const f1 = 8, f2 = 24;
  const wrapNoise = (u: number, v: number, f: number) => {
    const x = u * f, y = v * f, xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const h = (a: number, b: number) => hash(((a % f) + f) % f, ((b % f) + f) % f + f * 97);
    const uu = xf * xf * (3 - 2 * xf), vv = yf * yf * (3 - 2 * yf);
    const A = h(xi, yi), B = h(xi + 1, yi), C = h(xi, yi + 1), D = h(xi + 1, yi + 1);
    return A + (B - A) * uu + (C - A) * vv + (A - B - C + D) * uu * vv;
  };
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const u = i / size, v = j / size;
    const n = wrapNoise(u, v, f1) * 0.6 + wrapNoise(u, v, f2) * 0.4;
    const k = 0.6 + n * 0.75;
    const o = (j * size + i) * 4;
    out[o] = r0 * k * 0.92; out[o + 1] = g0 * k; out[o + 2] = b0 * k * 0.88; out[o + 3] = 255;
  }
  return out;
}

/** The schematic mat art (drawn with canvas paths in the renderer); same shapes as `regionAt`. */
export const MAT_ART = { rivers: RIVERS, roads: ROADS, paths: PATHS, farm: FARM, port: PORT, fields: FIELDS, rgb: (r: Region) => SAMPLES[r].rgb };
