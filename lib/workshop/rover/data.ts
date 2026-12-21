/**
 * The 4WD rover of the guide `four-wheel-drive-rover` as data: every part, screw and wire, where it sits, and the step
 * and task that puts it there. Millimetres; x forward, y left, z up from the floor. Pure, tested against the guide.
 */
import type { V3 } from "../../ftc/sim/render3d.ts";
import type { P2 } from "./plate.ts";

export const ROVER_GUIDE = "four-wheel-drive-rover";

export const STEPS = ["parts", "motors", "wheels", "lower", "upper", "boards", "motorWires", "signals", "power", "code", "drive"] as const;
export type StepId = (typeof STEPS)[number];
export const stepIndex = (s: StepId) => STEPS.indexOf(s);

/** Rows of the parts list. */
export const KIT = ["decks", "motors", "brackets", "wheels", "standoffs", "screws", "driver", "uno", "sensor", "battery", "switch", "jumpers", "leads", "usb"] as const;
export type KitId = (typeof KIT)[number];
/** The guide component each row stands for (null: comes with the chassis or the board). */
export const KIT_PART: Record<KitId, string | null> = {
  decks: "robot-chassis-4wd", motors: "dc-motor", brackets: null, wheels: null, standoffs: null, screws: null, driver: "l298n", uno: "arduino-uno",
  sensor: "hc-sr04", battery: "battery-2s-lipo", switch: "slide-switch", jumpers: "jumper-wires", leads: null, usb: null,
};

export type MeshId =
  | "lower" | "upper" | "bracket" | "motorA" | "motorB" | "wheel" | "bolt30" | "nut" | "post30" | "post6" | "screw" | "screwUp" | "sensorBracket" | "sensor" | "battery" | "strap"
  | "driver" | "uno" | "switch" | "knob" | "jumper" | "stand" | "box" | "laptop" | "usbPlug" | "iron" | "driverTool" | "bundle" | "coil" | "cable"
  | "bench" | "arena" | "carton" | "can" | "books" | "crate";

export type Pose = { p: V3; r: V3 };
export type Inst = {
  id: string; mesh: MeshId; kit: KitId | null; at: Pose;
  /** The step and task (0-based) that add it, and the one that takes it away again. */
  step: StepId; task: number; off?: { step: StepId; task: number };
  /** Direction it comes from: parts come over in an arc, screws straight along their axis. */
  via: "lift" | "screw" | "slide"; from: V3;
  /** Which way it moves in the exploded view, millimetres. */
  out: V3; glass?: boolean;
  /** Its place in the parts layout of step 1. */
  lay?: Pose;
};

/* ---------- geometry shared by parts, wires and meshes ---------- */

export const WHEEL_R = 32.5, AXLE_X = 65, MOTOR_Y = 42, WHEEL_Y = 73;
export const LOWER_Z = 18, UPPER_Z = 51, DECK_T = 3;
const TOP = UPPER_Z + DECK_T, FLOOR = LOWER_Z + DECK_T;
export const UNO_AT: V3 = [-62, 0, TOP], DRV_AT: V3 = [24, 0, TOP], SW_AT: V3 = [-10, 62, TOP], SENSOR_AT: V3 = [111, 0, 38], BAT_AT: V3 = [2, 0, FLOOR];
const BOLT_X = AXLE_X - 19.6;
/** Centre hole of the upper deck: everything between the decks goes through it. */
export const HOLE: { x: number; y: number; w: number; h: number } = { x: -12.5, y: 0, w: 24, h: 36 };

const mirror = (half: P2[]): P2[] => [...half, ...[...half].reverse().map(([x, y]): P2 => [x, -y])];
export const LOWER_OUTLINE = mirror([[-108, -38], [-97, -57], [-31, -57], [-25, -74], [25, -74], [31, -57], [97, -57], [119, -32]]);
export const UPPER_OUTLINE = mirror([[-108, -38], [-97, -57], [-31, -57], [-25, -74], [25, -74], [31, -57], [84, -57], [95, -40]]);
export const POSTS: P2[] = [[86, 45], [86, -45], [-86, 45], [-86, -45], [15, 65], [15, -65]];
/** Uno mounting holes (three used) and the L298N's four, in the car frame. */
export const UNO_HOLES: P2[] = [[-82.32, -24.13], [-81.05, 24.13], [-30.25, 8.89]];
export const DRV_HOLES: P2[] = [[5.5, 18.5], [5.5, -18.5], [42.5, 18.5], [42.5, -18.5]];

/* ---------- pins ---------- */

export type Pin = { id: string; label: string; p: V3; /** The way a wire leaves the pin. */ d: V3; owner: string };
const uno = (bx: number, by: number): V3 => [UNO_AT[0] + bx - 34.29, by - 26.67, TOP + 16.1];
const DIGITAL = ["AREF", "GND3", "D13", "D12", "D11", "D10", "D9", "D8", "D7", "D6", "D5", "D4", "D3", "D2", "D1", "D0"] as const;
const digitalX = (i: number) => (i <= 7 ? 23.876 + 2.54 * i : 45.72 + 2.54 * (i - 8));
const POWER = ["IOREF", "RESET", "3V3", "5V", "GND", "GND2", "VIN"] as const;
const UP: V3 = [0, 0, 1];
const pin = (id: string, label: string, p: V3, d: V3, owner: string): Pin => ({ id, label, p, d, owner });
const drv = (x: number, y: number, z: number): V3 => [DRV_AT[0] + x, DRV_AT[1] + y, TOP + z];

export const PINS: Pin[] = [
  ...DIGITAL.map((n, i) => pin(`board.${n}`, n === "GND3" ? "GND" : n, uno(digitalX(i), 50.8), UP, "uno")),
  ...POWER.map((n, i) => pin(`board.${n}`, n === "GND2" ? "GND" : n, uno(30.48 + 2.54 * i, 2.54), UP, "uno")),
  pin("drv.OUT1", "OUT1", drv(-2.5, 22, 10.6), [0, 1, 0], "drv"), pin("drv.OUT2", "OUT2", drv(2.6, 22, 10.6), [0, 1, 0], "drv"),
  pin("drv.OUT3", "OUT3", drv(2.6, -22, 10.6), [0, -1, 0], "drv"), pin("drv.OUT4", "OUT4", drv(-2.5, -22, 10.6), [0, -1, 0], "drv"),
  pin("drv.12V", "12V", drv(-22, 14.7, 10.6), [-1, 0, 0], "drv"), pin("drv.GND", "GND", drv(-22, 9.6, 10.6), [-1, 0, 0], "drv"), pin("drv.5V", "5V", drv(-22, 4.5, 10.6), [-1, 0, 0], "drv"),
  ...["ENA", "IN1", "IN2", "IN3", "IN4", "ENB"].map((n, i) => pin(`drv.${n}`, n, drv(-18, -1.8 - 2.54 * i, 16.4), UP, "drv")),
  ...(["VCC", "TRIG", "ECHO", "GND"] as const).map((n, i) => pin(`us.${n}`, n, [SENSOR_AT[0] - 0.6, 3.81 - 2.54 * i, SENSOR_AT[2] + 17], UP, "us")),
  pin("bat.+", "+", [BAT_AT[0] - 66, 7, FLOOR + 10], [-1, 0, 0], "bat"), pin("bat.-", "−", [BAT_AT[0] - 66, -7, FLOOR + 10], [-1, 0, 0], "bat"),
  pin("sw.1", "1", [SW_AT[0] - 9.6, SW_AT[1] + 6, TOP + 6], [-1, 0, 0.3], "sw"), pin("sw.C", "C", [SW_AT[0] - 9.6, SW_AT[1], TOP + 6], [-1, 0, 0.3], "sw"), pin("sw.2", "2", [SW_AT[0] - 9.6, SW_AT[1] - 6, TOP + 6], [-1, 0, 0.3], "sw"),
  ...(["fl", "rl", "fr", "rr"] as const).flatMap((k) => {
    const fx = k[0] === "f" ? 1 : -1, ly = k[1] === "l" ? 1 : -1, p = (z: number): V3 => [fx * (AXLE_X - 55.5), ly * (MOTOR_Y - 12.4), WHEEL_R + z], d: V3 = [-fx * 0.2, -ly, 0.6];
    return [pin(`m_${k}.+`, "+", p(4), d, `m_${k}`), pin(`m_${k}.-`, "−", p(-4), d, `m_${k}`)];
  }),
];
export const PIN: Record<string, Pin> = Object.fromEntries(PINS.map((p) => [p.id, p]));

/* ---------- wires: the guide's 23 connections ---------- */

export type WireColor = "red" | "black" | "cyan" | "pink" | "purple" | "blue" | "orange" | "gray" | "yellow" | "green";
export type Wire = { from: string; to: string; color: WireColor; step: StepId; task: number; via: V3[]; kind: "lead" | "jumper" | "thick" };
/** A motor lead goes up through the centre hole, then round the driver to its terminal. */
const lead = (k: "fl" | "rl" | "fr" | "rr", neg: boolean, i: number): V3[] => {
  const s = k[1] === "l" ? 1 : -1, x = HOLE.x + (k[0] === "f" ? 5 : -5) + (neg ? 2 : -2), y = s * (9 + (i % 4) * 1.6);
  const end = PIN[`drv.OUT${s > 0 ? (neg ? 2 : 1) : neg ? 4 : 3}`]!.p, out = 31 + (i % 4) * 1.7;
  return [[(k[0] === "f" ? 1 : -1) * 6 - 2, s * 22, 42], [x, y, 49], [x + 1, y + s * 2, 60 + (i % 4)], [x + 8, s * (out - 2), 63 + (i % 4) * 1.4], [end[0] + (k[0] === "f" ? 0.7 : -0.7), s * out, 65.5]];
};
/** A control wire arcs from the Uno's digital row over to the driver's header. */
const arc = (a: string, b: string, i: number): V3[] => { const p = PIN[a]!.p, q = PIN[b]!.p, h = 98 + i * 2.6; return [[p[0] + 4, p[1] - 1, h - 6], [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 3, h], [q[0] - 4, q[1] + 1, h - 8]]; };
/** Sensor wires run over the front edge and along the side of the driver. */
const side = (s: 1 | -1, i: number, a: string): V3[] => { const y = s * (31 + i * 2.6), p = PIN[a]!.p; return [[100, s * (8 + i * 3), 66], [78, y - s * 6, 60], [40, y, 58 + i], [0, y, 58 + i], [p[0] + 20, y + s * 2, 70 + i * 3], [p[0] + 7, p[1] + s * 5, 90 + i * 4]]; };
const wire = (from: string, to: string, color: WireColor, step: StepId, task: number, kind: Wire["kind"], via: V3[]): Wire => ({ from, to, color, step, task, kind, via });
const back = (v: V3[]) => [...v].reverse();

export const WIRES: Wire[] = [
  wire("drv.OUT1", "m_fl.+", "red", "motorWires", 0, "lead", back(lead("fl", false, 0))), wire("drv.OUT2", "m_fl.-", "black", "motorWires", 0, "lead", back(lead("fl", true, 1))),
  wire("drv.OUT1", "m_rl.+", "red", "motorWires", 0, "lead", back(lead("rl", false, 2))), wire("drv.OUT2", "m_rl.-", "black", "motorWires", 0, "lead", back(lead("rl", true, 3))),
  wire("drv.OUT3", "m_fr.+", "red", "motorWires", 1, "lead", back(lead("fr", false, 0))), wire("drv.OUT4", "m_fr.-", "black", "motorWires", 1, "lead", back(lead("fr", true, 1))),
  wire("drv.OUT3", "m_rr.+", "red", "motorWires", 1, "lead", back(lead("rr", false, 2))), wire("drv.OUT4", "m_rr.-", "black", "motorWires", 1, "lead", back(lead("rr", true, 3))),
  wire("board.D5", "drv.ENA", "cyan", "signals", 1, "jumper", arc("board.D5", "drv.ENA", 0)), wire("board.D7", "drv.IN1", "pink", "signals", 1, "jumper", arc("board.D7", "drv.IN1", 1)), wire("board.D8", "drv.IN2", "purple", "signals", 1, "jumper", arc("board.D8", "drv.IN2", 2)),
  wire("board.D6", "drv.ENB", "blue", "signals", 2, "jumper", arc("board.D6", "drv.ENB", 5)), wire("board.D9", "drv.IN3", "orange", "signals", 2, "jumper", arc("board.D9", "drv.IN3", 3)), wire("board.D10", "drv.IN4", "gray", "signals", 2, "jumper", arc("board.D10", "drv.IN4", 4)),
  wire("board.5V", "us.VCC", "red", "signals", 3, "jumper", back(side(-1, 0, "board.5V"))), wire("us.GND", "board.GND", "black", "signals", 3, "jumper", side(-1, 1, "board.GND")),
  wire("board.D11", "us.TRIG", "yellow", "signals", 3, "jumper", back(side(1, 0, "board.D11"))), wire("us.ECHO", "board.D12", "green", "signals", 3, "jumper", side(1, 1, "board.D12")),
  wire("bat.+", "sw.C", "red", "power", 0, "thick", [[-78, 10, 44], [-46, 9, 46], [-22, 10, 48], [-19, 14, 57], [-20, 34, 56.5], [-29, 54, 58]]),
  wire("sw.1", "drv.12V", "red", "power", 1, "thick", [[-29, 63, 59], [-19, 46, 56.5], [-10, 28, 58], [-9, 17, 63]]),
  wire("sw.1", "board.VIN", "red", "power", 1, "thick", [[-32, 66, 60], [-25, 46, 57], [-24, 20, 62], [-22, -8, 74], [-32, -25, 90], [-44, -26, 96]]),
  wire("bat.-", "drv.GND", "black", "power", 2, "thick", [[-79, -8, 44], [-48, -3, 46], [-22, -2, 48], [-18, 0, 57], [-9, 7, 62]]),
  wire("drv.GND", "board.GND2", "black", "power", 3, "thick", [[-10, 8, 68], [-17, -8, 76], [-30, -29, 92], [-46, -29, 99]]),
];

/* ---------- parts ---------- */

const O: V3 = [0, 0, 0], LIFT: V3 = [0, 0, 1];
const flat = (x: number, y: number, z = 0, yaw = 0, tilt: [number, number] = [0, 0]): Pose => ({ p: [x, y, z], r: [tilt[0], tilt[1], yaw] });
const Q = Math.PI / 2;

const MOTORS = (["fl", "rl", "fr", "rr"] as const).map((k, i) => ({ k, i, fx: k[0] === "f" ? 1 : -1, ly: k[1] === "l" ? 1 : -1 }));
const screwInto = (id: string, p: V3, step: StepId, task: number, up: boolean, out: V3): Inst => ({ id, mesh: up ? "screwUp" : "screw", kit: "screws", at: { p, r: O }, step, task, via: "screw", from: [0, 0, up ? -1 : 1], out });

export const PARTS: Inst[] = [
  { id: "stand", mesh: "stand", kit: null, at: flat(0, 0), step: "motors", task: 0, off: { step: "wheels", task: 1 }, via: "slide", from: O, out: O },
  { id: "lower", mesh: "lower", kit: "decks", at: flat(0, 0, LOWER_Z), step: "motors", task: 1, via: "lift", from: LIFT, out: [0, 0, 0], glass: true, lay: flat(-168, 108, 1) },
  ...MOTORS.flatMap(({ k, i, fx, ly }): Inst[] => [
    ...[-1, 1].map((side): Inst => ({ id: `br_${k}${side > 0 ? "o" : "i"}`, mesh: "bracket", kit: "brackets", at: flat(fx * BOLT_X, ly * (MOTOR_Y + side * 10.8), LOWER_Z), step: "motors", task: 1, via: "lift", from: LIFT, out: [0, ly * side * 8, 18], glass: true, lay: flat(-256 + (i * 2 + (side > 0 ? 1 : 0)) * 23, -168, 2, 0, [-Q, 0]) })),
    { id: `m_${k}`, mesh: fx * ly > 0 ? "motorA" : "motorB", kit: "motors", at: flat(fx * AXLE_X, ly * MOTOR_Y, WHEEL_R, fx > 0 ? Math.PI : 0), step: "motors", task: 2, via: "lift", from: LIFT, out: [0, ly * 10, 30], lay: flat(-24 + i * 36, 158, 9.6, -Q, [Q, 0]) },
    ...[8.5, -8.5].flatMap((z): Inst[] => [
      { id: `bo_${k}${z > 0 ? "t" : "b"}`, mesh: "bolt30", kit: "screws", at: { p: [fx * BOLT_X, ly * (MOTOR_Y + 12.3), WHEEL_R + z], r: [ly > 0 ? -Q : Q, 0, 0] }, step: "motors", task: 3, via: "screw", from: [0, ly, 0], out: [0, ly * 44, 30] },
      { id: `nu_${k}${z > 0 ? "t" : "b"}`, mesh: "nut", kit: "screws", at: { p: [fx * BOLT_X, ly * (MOTOR_Y - 12.3), WHEEL_R + z], r: [ly > 0 ? Q : -Q, 0, 0] }, step: "motors", task: 3, via: "screw", from: [0, -ly, 0], out: [0, -ly * 8, 30] },
    ]),
    { id: `w_${k}`, mesh: "wheel", kit: "wheels", at: { p: [fx * AXLE_X, ly * WHEEL_Y, WHEEL_R], r: [0, 0, ly > 0 ? 0 : Math.PI] }, step: "wheels", task: 0, via: "slide", from: [0, ly, 0], out: [0, ly * 42, 0], lay: flat(166 + (i % 2) * 74, 146 - (i >> 1) * 74, 13, 0, [Q, 0]) },
  ]),
  { id: "usBracket", mesh: "sensorBracket", kit: "sensor", at: flat(103, 0, FLOOR), step: "lower", task: 0, via: "lift", from: LIFT, out: [26, 0, 6], lay: flat(74, -34, 0, -Q) },
  ...[-14, 14].map((y, i): Inst => screwInto(`s_us${i}`, [101, y, FLOOR + 1.4], "lower", 0, false, [26, 0, 26])),
  { id: "us", mesh: "sensor", kit: "sensor", at: flat(SENSOR_AT[0], 0, SENSOR_AT[2]), step: "lower", task: 1, via: "slide", from: [1, 0, 0], out: [56, 0, 6], lay: flat(10, -34, 9, -Q, [0, -Q]) },
  { id: "bat", mesh: "battery", kit: "battery", at: flat(BAT_AT[0], 0, FLOOR), step: "lower", task: 2, via: "lift", from: LIFT, out: [0, 0, 22], lay: flat(196, -10, 0, 0) },
  { id: "strap", mesh: "strap", kit: "battery", at: flat(BAT_AT[0] + 14, 0, FLOOR), step: "lower", task: 3, via: "lift", from: LIFT, out: [0, 0, 40], lay: flat(271, -10, 5.2, 0) },
  ...POSTS.map(([x, y], i): Inst => ({ id: `post${i}`, mesh: "post30", kit: "standoffs", at: flat(x, y, FLOOR), step: "upper", task: 0, via: "lift", from: LIFT, out: [0, 0, 46], lay: flat(-32 + i * 9, -76, 3, 0, [Q, 0]) })),
  ...POSTS.map(([x, y], i): Inst => screwInto(`s_pl${i}`, [x, y, LOWER_Z], "upper", 0, true, [0, 0, -22])),
  { id: "upper", mesh: "upper", kit: "decks", at: flat(0, 0, UPPER_Z), step: "upper", task: 1, via: "lift", from: LIFT, out: [0, 0, 74], glass: true, lay: flat(-168, -46, 1) },
  ...POSTS.map(([x, y], i): Inst => screwInto(`s_pu${i}`, [x, y, TOP], "upper", 2, false, [0, 0, 92])),
  ...DRV_HOLES.map(([x, y], i): Inst => ({ id: `dp${i}`, mesh: "post6", kit: "standoffs", at: flat(x, y, TOP), step: "boards", task: 0, via: "lift", from: LIFT, out: [0, 0, 92], lay: flat(34 + i * 9, -84, 0) })),
  { id: "drv", mesh: "driver", kit: "driver", at: flat(DRV_AT[0], 0, TOP), step: "boards", task: 0, via: "lift", from: LIFT, out: [0, 0, 112], lay: flat(84, 38, 0, Q) },
  ...["jumpA", "jumpB"].map((id, i): Inst => ({ id, mesh: "jumper", kit: "driver", at: flat(DRV_AT[0] - 18 - 1.27, i ? -14.5 : -1.8, TOP + 9.4), step: "boards", task: 0, off: { step: "signals", task: 0 }, via: "lift", from: LIFT, out: [0, 0, 112], lay: flat(i ? 98.5 : 85.8, 18.7, 9.4, Q) })),
  ...DRV_HOLES.map(([x, y], i): Inst => screwInto(`s_dr${i}`, [x, y, TOP + 7.6], "boards", 0, false, [0, 0, 136])),
  ...UNO_HOLES.map(([x, y], i): Inst => ({ id: `up${i}`, mesh: "post6", kit: "standoffs", at: flat(x, y, TOP), step: "boards", task: 1, via: "lift", from: LIFT, out: [0, 0, 92], lay: flat(70 + i * 9, -84, 0) })),
  { id: "uno", mesh: "uno", kit: "uno", at: flat(UNO_AT[0], 0, TOP), step: "boards", task: 1, via: "lift", from: LIFT, out: [0, 0, 112], lay: flat(4, 38, 0, 0) },
  ...UNO_HOLES.map(([x, y], i): Inst => screwInto(`s_un${i}`, [x, y, TOP + 7.6], "boards", 1, false, [0, 0, 136])),
  { id: "sw", mesh: "switch", kit: "switch", at: flat(SW_AT[0], SW_AT[1], TOP, Math.PI), step: "boards", task: 2, via: "lift", from: LIFT, out: [0, 10, 100], lay: flat(114, -32, 0, 0) },
  { id: "box", mesh: "box", kit: null, at: flat(0, 0, 0), step: "code", task: 0, off: { step: "drive", task: 0 }, via: "slide", from: [0, 1, 0], out: O },
  { id: "usbPlug", mesh: "usbPlug", kit: "usb", at: flat(UNO_AT[0] - 40, 11.6, TOP + 13), step: "code", task: 1, off: { step: "drive", task: 0 }, via: "slide", from: [-1, 0, 0], out: O },
  { id: "laptop", mesh: "laptop", kit: null, at: { p: [-120, 265, 0], r: [0, 0, 0.22] }, step: "code", task: 1, off: { step: "drive", task: 0 }, via: "slide", from: O, out: O },
];
export const PART: Record<string, Inst> = Object.fromEntries(PARTS.map((p) => [p.id, p]));
/** Things that only lie on the mat in step 1: the pile of screws, the jumper wires, motor leads and the USB cable. */
export const LOOSE: { id: string; mesh: MeshId; kit: KitId; lay: Pose }[] = [
  { id: "bundle", mesh: "bundle", kit: "jumpers", lay: flat(200, -68, 0) },
  { id: "coil", mesh: "coil", kit: "leads", lay: flat(166, -136, 0) }, { id: "cable", mesh: "cable", kit: "usb", lay: flat(238, -136, 0, 0.3) },
];

/** How many of each row the build uses. */
export const KIT_QTY = Object.fromEntries(KIT.map((k) => [k, k === "jumpers" ? WIRES.filter((x) => x.kind === "jumper").length : k === "leads" ? WIRES.filter((x) => x.kind !== "jumper").length : k === "driver" || k === "battery" || k === "sensor" ? 1 : PARTS.filter((p) => p.kit === k).length])) as Record<KitId, number>;

/** What to have at hand for a step, with counts. */
export const NEEDS = ["decks", "motors", "brackets", "bolt30", "nut", "wheels", "sensor", "sensorBracket", "battery", "strap", "post30", "post6", "screw", "driver", "uno", "switch", "leads", "jumpers", "usb"] as const;
export type NeedId = (typeof NEEDS)[number];
const needOf = (p: Inst): NeedId | null => (p.kit === null || p.mesh === "jumper" ? null : p.mesh === "screwUp" ? "screw" : (NEEDS as readonly string[]).includes(p.mesh) ? (p.mesh as NeedId) : p.kit === "screws" || p.kit === "standoffs" ? null : (p.kit as NeedId));
export function needsFor(step: StepId): { id: NeedId; qty: number }[] {
  const n = new Map<NeedId, number>(), put = (id: NeedId | null) => { if (id) n.set(id, (n.get(id) ?? 0) + 1); };
  for (const p of PARTS) if (p.step === step) put(needOf(p));
  if (step === "motors") for (const x of WIRES) if (x.kind === "lead") put("leads");
  for (const x of WIRES) if (x.step === step && x.kind !== "lead") put(x.kind === "thick" ? "leads" : "jumpers");
  return NEEDS.filter((id) => n.has(id)).map((id) => ({ id, qty: n.get(id)! }));
}

/** Tasks per step; the texts live in the messages. */
export const TASKS: Record<StepId, number> = { parts: 0, motors: 4, wheels: 2, lower: 4, upper: 3, boards: 3, motorWires: 3, signals: 4, power: 5, code: 4, drive: 0 };

/* ---------- timeline ---------- */

export type Clip = { id: string; t0: number; dur: number; off: boolean };
export type Timeline = { tasks: { t0: number; dur: number }[]; clips: Map<string, Clip>; wires: Map<number, Clip>; total: number };
const LEN = { lift: 1.5, slide: 1.4, screw: 1.1 } as const;
/** Extra time for tasks that show something other than parts moving in. */
const HOLD: Partial<Record<StepId, Record<number, number>>> = { motors: { 0: 5.2 }, wheels: { 1: 2.6 }, motorWires: { 2: 2.4 }, power: { 4: 2.4 }, code: { 1: 4.6, 2: 3.4, 3: 1.6 } };

export function timelineOf(step: StepId): Timeline {
  const tasks: Timeline["tasks"] = [], clips = new Map<string, Clip>(), wires = new Map<number, Clip>();
  let t = 0.5;
  for (let k = 0; k < TASKS[step]; k++) {
    const t0 = t, on = PARTS.filter((p) => p.step === step && p.task === k), off = PARTS.filter((p) => p.off?.step === step && p.off.task === k);
    let end = t0;
    for (const p of off) { const dur = LEN[p.via]; clips.set(p.id, { id: p.id, t0: t, dur, off: true }); end = Math.max(end, t + dur); }
    if (off.length && on.length) t = end - 0.5;
    // Parts of one kind follow each other closely; the next kind waits until they are nearly in.
    let kind = "", last = t;
    for (const p of on) {
      const dur = LEN[p.via];
      if (p.mesh !== kind && kind) t = Math.max(t, end - 0.35); else if (kind) t = last + (p.via === "screw" ? 0.16 : 0.3);
      kind = p.mesh; last = t;
      clips.set(p.id, { id: p.id, t0: t, dur, off: false }); end = Math.max(end, t + dur);
    }
    WIRES.forEach((x, i) => { if (x.step === step && x.task === k) { const dur = 1.5; wires.set(i, { id: String(i), t0: end > t0 ? end - (wires.size ? 0.55 : 0) : t0, dur, off: false }); end = wires.get(i)!.t0 + dur; } });
    end = Math.max(end, t0 + (HOLD[step]?.[k] ?? 0));
    tasks.push({ t0, dur: end - t0 });
    t = end + 0.45;
  }
  return { tasks, clips, wires, total: t };
}
export const TIMELINES: Record<StepId, Timeline> = Object.fromEntries(STEPS.map((s) => [s, timelineOf(s)])) as Record<StepId, Timeline>;
export const taskAt = (step: StepId, t: number): number => { const l = TIMELINES[step].tasks; let k = -1; l.forEach((x, i) => { if (t >= x.t0 - 0.2) k = i; }); return k; };

/** 0 = not there yet, 1 = in place; between: on its way. Works for parts that leave again too. */
export function progressOf(p: { step: StepId; off?: { step: StepId } }, clip: Clip | undefined, step: StepId, t: number): number {
  const at = stepIndex(step), run = clip ? Math.min(1, Math.max(0, (t - clip.t0) / clip.dur)) : 1;
  if (p.off && stepIndex(p.off.step) <= at) return p.off.step === step && clip?.off ? 1 - run : 0;
  const i = stepIndex(p.step);
  return i < at ? 1 : i > at ? 0 : clip && !clip.off ? run : 1;
}
