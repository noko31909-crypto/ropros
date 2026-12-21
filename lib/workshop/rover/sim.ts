/**
 * The rover on the test floor: skid steering, an ultrasonic sensor that measures the room, and the guide's sketch run as
 * a program with its own delays and prints. Millimetres, seconds, radians. A simplified model. Pure, tested.
 */
export type Obstacle = { kind: "carton" | "can" | "books" | "crate"; x: number; y: number; yaw: number };
/** Half sizes of the boxes; the can is a circle. */
export const SIZE: Record<Obstacle["kind"], { hx: number; hy: number; r?: number }> = { carton: { hx: 120, hy: 90 }, can: { hx: 62, hy: 62, r: 62 }, books: { hx: 110, hy: 80 }, crate: { hx: 82, hy: 82 } };
export const ROOM = { hx: 1500, hy: 1100 };

const o = (kind: Obstacle["kind"], x: number, y: number, yaw = 0): Obstacle => ({ kind, x, y, yaw });
export const LAYOUTS: Obstacle[][] = [
  [o("carton", 520, 380, 0.3), o("can", -260, 520), o("crate", 760, -440, 0.5), o("books", -760, -300, -0.4), o("can", 180, -620)],
  [o("crate", 0, 260), o("carton", -780, 420, 1.2), o("carton", 760, 120, 1.5), o("books", 420, -560, 0.2), o("can", -420, -480), o("can", 640, 720)],
  [o("carton", 300, 640, 1.57), o("carton", 300, 380, 1.57), o("books", -520, -120, 0.7), o("crate", 820, -320), o("can", -880, 560), o("can", 40, -520), o("can", 180, -620)],
];

/** The constants a maker tunes in the sketch, with the guide's values. */
export type Tune = { CRUISE: number; STOP_CM: number; SLOW_CM: number; TURN_MS: number };
export const TUNE: Tune = { CRUISE: 200, STOP_CM: 25, SLOW_CM: 60, TURN_MS: 350 };
export const TUNE_RANGE: Record<keyof Tune, [min: number, max: number, step: number]> = { CRUISE: [130, 255, 5], STOP_CM: [8, 45, 1], SLOW_CM: [30, 120, 5], TURN_MS: [100, 900, 25] };
const SLOW = 120, TURN = 255;
/** The guide's sketch with the maker's numbers in place of its own. */
export const withTune = (source: string, t: Tune) => (Object.keys(TUNE) as (keyof Tune)[]).reduce((s, k) => s.replace(new RegExp(`\\b${k} = \\d+`), `${k} = ${t[k]}`), source);

/** Wheel speed for a PWM value: nothing below the motor's dead zone, about 0.62 m/s at 255 on a 2S pack. */
export const speedOf = (pwm: number) => Math.sign(pwm) * Math.max(0, (Math.abs(Math.max(-255, Math.min(255, pwm))) - 50) / 205) * 620;
/** Distance between the wheels, and how much four tyres that must slide sideways slow the turn. */
const TRACK = 146, SCRUB = 3.35;
export const NOSE = 124;
/** The body as two circles along its length. */
const BODY = [{ x: 44, r: 82 }, { x: -32, r: 82 }];
export const CELL = 150;

export type Rover = {
  x: number; y: number; yaw: number; vl: number; vr: number; spinL: number; spinR: number;
  /** PWM of each side as the sketch last wrote it, and whether both inputs are HIGH (short brake). */
  left: number; right: number; brake: boolean;
  cm: number; bumps: number; touching: boolean; seen: Set<number>; time: number; odo: number;
};
export const startRover = (): Rover => ({ x: -1100, y: 0, yaw: 0, vl: 0, vr: 0, spinL: 0, spinR: 0, left: 0, right: 0, brake: false, cm: 0, bumps: 0, touching: false, seen: new Set(), time: 0, odo: 0 });

const rayBox = (px: number, py: number, dx: number, dy: number, hx: number, hy: number): number => {
  let t0 = -Infinity, t1 = Infinity;
  for (const [p, d, h] of [[px, dx, hx], [py, dy, hy]] as const) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(p) > h) return Infinity; continue; }
    const a = (-h - p) / d, b = (h - p) / d;
    t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b));
  }
  return t1 < Math.max(t0, 0) ? Infinity : t0 > 0 ? t0 : 0;
};
/** Distance along one ray to the nearest wall or obstacle, millimetres. */
export function cast(x: number, y: number, a: number, obstacles: readonly Obstacle[]): number {
  const dx = Math.cos(a), dy = Math.sin(a);
  let best = Math.min(dx > 0 ? (ROOM.hx - x) / dx : dx < 0 ? (-ROOM.hx - x) / dx : Infinity, dy > 0 ? (ROOM.hy - y) / dy : dy < 0 ? (-ROOM.hy - y) / dy : Infinity);
  for (const b of obstacles) {
    const s = SIZE[b.kind], rx = x - b.x, ry = y - b.y;
    if (s.r) { const k = rx * dx + ry * dy, c = rx * rx + ry * ry - s.r * s.r, q = k * k - c; if (q >= 0 && -k - Math.sqrt(q) > 0) best = Math.min(best, -k - Math.sqrt(q)); continue; }
    const ca = Math.cos(-b.yaw), sa = Math.sin(-b.yaw);
    best = Math.min(best, rayBox(rx * ca - ry * sa, rx * sa + ry * ca, dx * ca - dy * sa, dx * sa + dy * ca, s.hx, s.hy));
  }
  return best;
}
/** What pingCm() returns: the nearest echo in a 15° cone, 999 when nothing answers in time. */
export function ping(w: Rover, obstacles: readonly Obstacle[]): number {
  const x = w.x + Math.cos(w.yaw) * NOSE, y = w.y + Math.sin(w.yaw) * NOSE;
  let d = Infinity;
  for (let i = -3; i <= 3; i++) d = Math.min(d, cast(x, y, w.yaw + (i / 3) * 0.13, obstacles));
  const cm = Math.floor((d / 10) * 1);
  return cm > 340 ? 999 : Math.max(2, cm);
}

/** One physics step. */
export function moveRover(w: Rover, obstacles: readonly Obstacle[], dt: number) {
  const tau = w.brake ? 0.03 : 0.07, k = 1 - Math.exp(-dt / tau), x0 = w.x, y0 = w.y;
  w.vl += ((w.brake ? 0 : speedOf(w.left)) - w.vl) * k;
  w.vr += ((w.brake ? 0 : speedOf(w.right)) - w.vr) * k;
  const v = (w.vl + w.vr) / 2;
  w.yaw += ((w.vr - w.vl) / (TRACK * SCRUB)) * dt;
  w.x += Math.cos(w.yaw) * v * dt; w.y += Math.sin(w.yaw) * v * dt;
  w.spinL += (w.vl / 32.5) * dt; w.spinR += (w.vr / 32.5) * dt;
  let hit = 0;
  const push = (nx: number, ny: number, d: number) => { w.x += nx * d; w.y += ny * d; hit = Math.max(hit, d / dt); };
  for (let pass = 0; pass < 2; pass++) for (const b of BODY) {
    const at = () => [w.x + Math.cos(w.yaw) * b.x, w.y + Math.sin(w.yaw) * b.x] as const;
    let [cx, cy] = at();
    if (cx > ROOM.hx - b.r) push(-1, 0, cx - ROOM.hx + b.r); if (cx < b.r - ROOM.hx) push(1, 0, b.r - ROOM.hx - cx);
    if (cy > ROOM.hy - b.r) push(0, -1, cy - ROOM.hy + b.r); if (cy < b.r - ROOM.hy) push(0, 1, b.r - ROOM.hy - cy);
    for (const q of obstacles) {
      [cx, cy] = at();
      const s = SIZE[q.kind], ca = Math.cos(q.yaw), sa = Math.sin(q.yaw), lx = (cx - q.x) * ca + (cy - q.y) * sa, ly = -(cx - q.x) * sa + (cy - q.y) * ca;
      const nx = s.r ? 0 : Math.max(-s.hx, Math.min(s.hx, lx)), ny = s.r ? 0 : Math.max(-s.hy, Math.min(s.hy, ly)), R = b.r + (s.r ?? 0);
      let dx = lx - nx, dy = ly - ny; const d = Math.hypot(dx, dy);
      if (d >= R) continue;
      if (d < 1e-6) { dx = 1; dy = 0; } else { dx /= d; dy /= d; }
      push(dx * ca - dy * sa, dx * sa + dy * ca, R - d);
    }
  }
  const was = w.touching;
  w.touching = hit > 40;
  if (w.touching && !was) w.bumps++;
  w.time += dt; w.odo += Math.hypot(w.x - x0, w.y - y0);
  const nx = Math.ceil((2 * ROOM.hx) / CELL);
  for (const [dx, dy] of [[0, 0], [90, 0], [-90, 0], [0, 90], [0, -90]] as const) {
    const i = Math.floor((w.x + dx + ROOM.hx) / CELL), j = Math.floor((w.y + dy + ROOM.hy) / CELL);
    if (i >= 0 && i < nx && j >= 0 && j < Math.ceil((2 * ROOM.hy) / CELL)) w.seen.add(j * nx + i);
  }
}
/** Share of the free floor the rover has been over, 0…1. */
export function explored(w: Rover, obstacles: readonly Obstacle[]): number {
  const nx = Math.ceil((2 * ROOM.hx) / CELL), ny = Math.ceil((2 * ROOM.hy) / CELL);
  let free = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = (i + 0.5) * CELL - ROOM.hx, y = (j + 0.5) * CELL - ROOM.hy;
    if (!obstacles.some((b) => Math.hypot(b.x - x, b.y - y) < Math.min(SIZE[b.kind].hx, SIZE[b.kind].hy))) free++;
  }
  return Math.min(1, w.seen.size / free);
}

const map = (x: number, a: number, b: number, c: number, d: number) => Math.trunc(((x - a) * (d - c)) / (b - a) + c);

/**
 * `rover_4wd.ino` line by line: `yield n` is a delay of n milliseconds. The simulator runs it between physics steps,
 * so tuning a constant changes the drive the way it would on the floor.
 */
export function* sketch(w: Rover, room: () => readonly Obstacle[], tune: () => Tune, print: (s: string) => void): Generator<number, never, void> {
  const drive = (l: number, r: number) => { w.left = l; w.right = r; w.brake = false; };
  function* brake() { w.brake = true; w.left = w.right = 0; yield 100; drive(0, 0); }
  function* pingCm() { const cm = ping(w, room()); yield cm === 999 ? 20 : cm * 0.058; return cm; }
  function* distanceCm() {
    const a = yield* pingCm(); yield 10;
    const b = yield* pingCm(); yield 10;
    const c = yield* pingCm();
    w.cm = Math.max(Math.min(a, b), Math.min(Math.max(a, b), c));
    return w.cm;
  }
  drive(0, 0);
  print("4WD rover ready");
  yield 2000;
  let last = -Infinity;
  for (;;) {
    const t = tune(), d = yield* distanceCm();
    if (d <= t.STOP_CM) {
      yield* brake();
      print(`obstacle ${d} cm: stop`);
      drive(-SLOW, -SLOW); yield 350;
      yield* brake();
      drive(-TURN, TURN); yield t.TURN_MS;
      yield* brake();
      const left = yield* distanceCm();
      drive(TURN, -TURN); yield 2 * t.TURN_MS;
      yield* brake();
      const right = yield* distanceCm();
      if (left > right) { print(`look L=${left} R=${right} -> left`); drive(-TURN, TURN); yield 2 * t.TURN_MS; yield* brake(); }
      else print(`look L=${left} R=${right} -> right`);
      continue;
    }
    const pwm = d >= t.SLOW_CM ? t.CRUISE : map(d, t.STOP_CM, t.SLOW_CM, SLOW, t.CRUISE);
    drive(pwm, pwm);
    if (w.time * 1000 - last > 500) { last = w.time * 1000; print(`clear ${d} cm, pwm ${pwm}`); }
  }
}

/** Runs a program next to the physics. `rest` is what is left of its current delay, milliseconds. */
export class Runner {
  private gen: Generator<number, never, void> | null = null; private rest = 0;
  start(g: Generator<number, never, void>) { this.gen = g; this.rest = 0; }
  stop() { this.gen = null; }
  get running() { return this.gen !== null; }
  advance(dt: number) {
    if (!this.gen) return;
    this.rest -= dt * 1000;
    for (let i = 0; this.rest <= 0 && i < 50; i++) this.rest += Math.max(0.5, this.gen.next().value);
  }
}
