/** Driving the finished car on the test floor: two driven wheels, soft walls, cones that slide, gates in order. Pure. */
export type Vec = [number, number];
/** Course in millimetres on the 3200 × 2200 mm floor, driven counter-clockwise. */
export const COURSE = {
  start: [-150, -720] as Vec,
  path: [[-900, -720], [700, -720], [1000, -660], [1180, -460], [1180, -160], [1020, 60], [640, 140], [420, 330], [470, 610], [280, 780], [-760, 780], [-1080, 660], [-1200, 360], [-1060, 90], [-800, -60], [-880, -290], [-1160, -380], [-1160, -600], [-1060, -700]] as Vec[],
  gates: [{ x: 640, y: -720, yaw: 0 }, { x: 1180, y: -300, yaw: Math.PI / 2 }, { x: 430, y: 330, yaw: Math.PI / 2 }, { x: -240, y: 780, yaw: Math.PI }, { x: -1190, y: 350, yaw: -Math.PI / 2 }],
  cones: [[250, -470], [860, -330], [820, 420], [-20, 520], [-820, 420], [-560, -330], [60, -960]] as Vec[],
};
/** Wheel speed at full stick (mm/s) and distance between the wheels: a TT car on 5 V. */
export const V_MAX = 560, TRACK = 136;
const HALF: Vec = [1600 - 125, 1100 - 105];

export type Cone = { x: number; y: number; vx: number; vy: number };
export type World = { x: number; y: number; yaw: number; vl: number; vr: number; spinL: number; spinR: number; cones: Cone[]; gate: number; time: number; running: boolean; finished: boolean };

export const startWorld = (): World => ({
  x: COURSE.start[0], y: COURSE.start[1], yaw: 0, vl: 0, vr: 0, spinL: 0, spinR: 0,
  cones: COURSE.cones.map(([x, y]) => ({ x, y, vx: 0, vy: 0 })), gate: 0, time: 0, running: false, finished: false,
});

/** One physics step; `left` and `right` are wheel speeds −1…1. Returns what happened, for sounds and messages. */
export function stepWorld(w: World, left: number, right: number, dt: number): "gate" | "finish" | null {
  const k = 1 - Math.exp(-dt / 0.14);
  w.vl += (left * V_MAX - w.vl) * k;
  w.vr += (right * V_MAX - w.vr) * k;
  const v = (w.vl + w.vr) / 2, px = w.x, py = w.y;
  // The deck sits ahead of the axle, so the car turns about its rear wheels.
  w.yaw += ((w.vr - w.vl) / TRACK) * dt;
  w.x = Math.max(-HALF[0], Math.min(HALF[0], w.x + Math.cos(w.yaw) * v * dt));
  w.y = Math.max(-HALF[1], Math.min(HALF[1], w.y + Math.sin(w.yaw) * v * dt));
  w.spinL += (w.vl / 32.5) * dt;
  w.spinR += (w.vr / 32.5) * dt;
  for (const c of w.cones) {
    const cx = w.x + Math.cos(w.yaw) * 45, cy = w.y + Math.sin(w.yaw) * 45;
    const dx = c.x - cx, dy = c.y - cy, d = Math.hypot(dx, dy) || 1;
    if (d < 128) { c.x = cx + (dx / d) * 128; c.y = cy + (dy / d) * 128; c.vx = Math.cos(w.yaw) * v * 0.8 + (dx / d) * 60; c.vy = Math.sin(w.yaw) * v * 0.8 + (dy / d) * 60; }
    c.x = Math.max(-1550, Math.min(1550, c.x + c.vx * dt)); c.y = Math.max(-1050, Math.min(1050, c.y + c.vy * dt));
    const f = Math.exp(-dt * 5); c.vx *= f; c.vy *= f;
  }
  if (!w.running && !w.finished && Math.abs(v) > 20) w.running = true;
  if (w.running) w.time += dt;
  const g = COURSE.gates[w.gate];
  if (!g || w.finished) return null;
  const along = (x: number, y: number) => (x - g.x) * Math.cos(g.yaw) + (y - g.y) * Math.sin(g.yaw);
  const across = Math.abs(-(w.x - g.x) * Math.sin(g.yaw) + (w.y - g.y) * Math.cos(g.yaw));
  if (along(px, py) < 0 && along(w.x, w.y) >= 0 && across < 150) {
    w.gate++;
    if (w.gate === COURSE.gates.length) { w.finished = true; w.running = false; return "finish"; }
    return "gate";
  }
  return null;
}
