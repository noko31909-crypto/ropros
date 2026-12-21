/**
 * The 3D workshop car: the parts, pins and wires of the guide `esp32-wifi-robot-car`, with their places on the
 * bench and on the car. Pure data in millimetres (x forward, y left, z up). Tests keep it in step with the guide.
 */
import type { V3 } from "../ftc/sim/render3d.ts";

export const GUIDE_SLUG = "esp32-wifi-robot-car";

export const PART_IDS = ["deck", "motorL", "motorR", "wheelL", "wheelR", "caster", "battery", "switch", "buck", "driver", "board"] as const;
export type PartId = (typeof PART_IDS)[number];

/** Where a part is: `tilt` turns it about its own x axis (wheels lie flat on the bench). */
export type Pose = { p: V3; yaw: number; tilt: number };
export type Part = {
  id: PartId;
  /** Component id in the guide's parts list. */
  component: string;
  /** Parts that must be on the car first. */
  needs: PartId[];
  /** Place on the car (car frame: z = 0 is the underside of the deck). */
  slot: Pose;
  /** Place on the bench, for wide and tall screens. */
  tray: { wide: Pose; tall: Pose };
  /** Offset when the car is exploded. */
  out: V3;
  /** Radius for picking and framing. */
  r: number;
};

/** Height of the deck's underside above the bench: the wheels hang free on the stand. */
export const STAND_H = 56;
export const WHEEL_R = 32.5;
export const AXLE = { x: -45, z: -11.5, y: 68 };
/** Height of the deck's underside when the car stands on its wheels. */
export const RIDE_H = WHEEL_R - AXLE.z;
export const DECK_TOP = 3;

const at = (x: number, y: number, z: number, yaw = 0, tilt = 0): Pose => ({ p: [x, y, z], yaw, tilt });
const Q = Math.PI / 2;

export const PARTS: Record<PartId, Part> = {
  deck: { id: "deck", component: "robot-chassis-2wd", needs: [], slot: at(0, 0, 0), tray: { wide: at(0, 142, 1), tall: at(0, 168, 1) }, out: [0, 0, 0], r: 70 },
  motorL: { id: "motorL", component: "dc-motor", needs: ["deck"], slot: at(AXLE.x, 42, AXLE.z), tray: { wide: at(-206, 78, 9.5, 0, -Q), tall: at(-105, 262, 9.5, 0, -Q) }, out: [0, 26, -34], r: 34 },
  motorR: { id: "motorR", component: "dc-motor", needs: ["deck"], slot: at(AXLE.x, -42, AXLE.z), tray: { wide: at(-206, 40, 9.5, 0, Q), tall: at(-15, 262, 9.5, 0, Q) }, out: [0, -26, -34], r: 34 },
  wheelL: { id: "wheelL", component: "robot-chassis-2wd", needs: ["motorL"], slot: at(AXLE.x, AXLE.y, AXLE.z), tray: { wide: at(176, 74, 13, 0, Q), tall: at(24, -128, 13, 0, Q) }, out: [0, 72, -34], r: 34 },
  wheelR: { id: "wheelR", component: "robot-chassis-2wd", needs: ["motorR"], slot: at(AXLE.x, -AXLE.y, AXLE.z), tray: { wide: at(176, 0, 13, 0, -Q), tall: at(110, -132, 13, 0, -Q) }, out: [0, -72, -34], r: 34 },
  caster: { id: "caster", component: "robot-chassis-2wd", needs: ["deck"], slot: at(80, 0, 0), tray: { wide: at(-172, -18, 44), tall: at(-125, -120, 44) }, out: [26, 0, -40], r: 26 },
  battery: { id: "battery", component: "battery-2s-lipo", needs: ["deck"], slot: at(-58, 0, DECK_TOP), tray: { wide: at(-150, -112, 0), tall: at(-85, -196, 0) }, out: [-22, 0, 46], r: 40 },
  switch: { id: "switch", component: "slide-switch", needs: ["deck"], slot: at(-68, 40, DECK_TOP), tray: { wide: at(-78, -116, 0), tall: at(-8, -196, 0) }, out: [-34, 24, 62], r: 16 },
  buck: { id: "buck", component: "buck-converter-lm2596", needs: ["deck"], slot: at(-56, -38, DECK_TOP), tray: { wide: at(-18, -116, 0), tall: at(58, -200, 0) }, out: [-16, -30, 58], r: 25 },
  driver: { id: "driver", component: "tb6612fng", needs: ["deck"], slot: at(4, 0, DECK_TOP), tray: { wide: at(42, -116, 0), tall: at(-60, -258, 0) }, out: [4, 0, 66], r: 17 },
  board: { id: "board", component: "esp32-devkit", needs: ["deck"], slot: at(62, 0, DECK_TOP), tray: { wide: at(112, -116, 0), tall: at(34, -258, 0) }, out: [30, 0, 58], r: 31 },
};

/* ---------- pins ---------- */

/** ESP32 DevKit V1, 30 pins, from the antenna to the USB socket: left and right column. */
export const BOARD_LEFT = ["EN", "VP", "VN", "GPIO34", "GPIO35", "GPIO32", "GPIO33", "GPIO25", "GPIO26", "GPIO27", "GPIO14", "GPIO12", "GPIO13", "GND", "5V"] as const;
export const BOARD_RIGHT = ["GPIO23", "GPIO22", "TX0", "RX0", "GPIO21", "GPIO19", "GPIO18", "GPIO5", "TX2", "RX2", "GPIO4", "GPIO2", "GPIO15", "GND2", "3V3"] as const;
/** TB6612FNG breakout columns, from VM / PWMA down. */
export const DRV_LEFT = ["VM", "VCC", "GND", "AO1", "AO2", "BO2", "BO1", "GND2"] as const;
export const DRV_RIGHT = ["PWMA", "AIN2", "AIN1", "STBY", "BIN1", "BIN2", "PWMB", "GND3"] as const;

export type Pin = { id: string; part: PartId; label: string; p: V3 };
const pinList: Pin[] = [];
const pin = (id: string, part: PartId, label: string, p: V3) => { pinList.push({ id, part, label, p }); };

pin("bat.+", "battery", "+", [-43, 6, 9]);
pin("bat.-", "battery", "−", [-43, -6, 9]);
pin("sw.1", "switch", "1", [9, -6, 6]);
pin("sw.C", "switch", "C", [9, 0, 6]);
pin("sw.2", "switch", "2", [9, 6, 6]);
pin("buck.IN+", "buck", "IN+", [-19, 8, 7]);
pin("buck.IN-", "buck", "IN−", [-19, -8, 7]);
pin("buck.OUT+", "buck", "OUT+", [19, 8, 7]);
pin("buck.OUT-", "buck", "OUT−", [19, -8, 7]);
DRV_LEFT.forEach((n, i) => pin(`drv.${n}`, "driver", n.replace(/^GND\d$/, "GND"), [8.89 - 2.54 * i, 7.62, 13]));
DRV_RIGHT.forEach((n, i) => pin(`drv.${n}`, "driver", n.replace(/^GND\d$/, "GND"), [8.89 - 2.54 * i, -7.62, 13]));
const boardLabel = (n: string) => n.replace(/^GND\d$/, "GND").replace(/^5V$/, "5V (VIN)");
BOARD_LEFT.forEach((n, i) => pin(`board.${n}`, "board", boardLabel(n), [-16.2 + 2.54 * i, -12.7, 15]));
BOARD_RIGHT.forEach((n, i) => pin(`board.${n}`, "board", boardLabel(n), [-16.2 + 2.54 * i, 12.7, 15]));
pin("m_left.+", "motorL", "+", [60, 2, 4]);
pin("m_left.-", "motorL", "−", [60, 2, -4]);
pin("m_right.+", "motorR", "+", [60, -2, 4]);
pin("m_right.-", "motorR", "−", [60, -2, -4]);

export const PINS: readonly Pin[] = pinList;
export const PIN: Readonly<Record<string, Pin>> = Object.fromEntries(pinList.map((p) => [p.id, p]));

/* ---------- wires ---------- */

export type WireColor = "red" | "black" | "orange" | "yellow" | "green" | "blue" | "white";
export type Wire = { from: string; to: string; color: WireColor };

/** The guide's connections, in the order they are easiest to make. */
export const PLAN: readonly Wire[] = [
  { from: "bat.+", to: "sw.C", color: "red" },
  { from: "sw.1", to: "buck.IN+", color: "red" },
  { from: "bat.-", to: "buck.IN-", color: "black" },
  { from: "sw.1", to: "drv.VM", color: "red" },
  { from: "bat.-", to: "drv.GND", color: "black" },
  { from: "buck.OUT+", to: "board.5V", color: "red" },
  { from: "buck.OUT-", to: "board.GND", color: "black" },
  { from: "drv.VCC", to: "board.3V3", color: "orange" },
  { from: "drv.GND2", to: "board.GND2", color: "black" },
  { from: "board.GPIO25", to: "drv.PWMA", color: "yellow" },
  { from: "board.GPIO26", to: "drv.AIN1", color: "green" },
  { from: "board.GPIO27", to: "drv.AIN2", color: "blue" },
  { from: "board.GPIO33", to: "drv.STBY", color: "white" },
  { from: "board.GPIO13", to: "drv.BIN1", color: "green" },
  { from: "board.GPIO14", to: "drv.BIN2", color: "blue" },
  { from: "board.GPIO32", to: "drv.PWMB", color: "yellow" },
  { from: "drv.AO1", to: "m_left.+", color: "red" },
  { from: "drv.AO2", to: "m_left.-", color: "black" },
  { from: "drv.BO1", to: "m_right.+", color: "red" },
  { from: "drv.BO2", to: "m_right.-", color: "black" },
];

/** Pins that are the same copper: any GND of one board does the job. */
const SAME: Record<string, string> = { "board.GND2": "board.GND", "drv.GND2": "drv.GND", "drv.GND3": "drv.GND", "buck.OUT-": "buck.IN-" };
const canon = (id: string) => SAME[id] ?? id;
export const samePins = (a: Pick<Wire, "from" | "to">, b: Pick<Wire, "from" | "to">) => {
  const [a1, a2, b1, b2] = [canon(a.from), canon(a.to), canon(b.from), canon(b.to)];
  return (a1 === b1 && a2 === b2) || (a1 === b2 && a2 === b1);
};
/** Exactly the same two pins, in either order. */
export const sameWire = (a: Pick<Wire, "from" | "to">, b: Pick<Wire, "from" | "to">) =>
  (a.from === b.from && a.to === b.to) || (a.from === b.to && a.to === b.from);

/** Plan wires still missing. Two plan wires may be electrically alike, so each made wire counts once. */
export function missingWires(wires: readonly Wire[]): Wire[] {
  const left = [...wires];
  const take = (w: Wire, eq: typeof samePins) => { const i = left.findIndex((x) => eq(x, w)); if (i >= 0) left.splice(i, 1); return i >= 0; };
  return PLAN.filter((w) => !take(w, sameWire)).filter((w) => !take(w, samePins));
}
/** Wires that are not in the guide. */
export const extraWires = (wires: readonly Wire[]) => wires.filter((w) => !PLAN.some((p) => samePins(p, w)));

/** Colour for a wire the maker adds by hand: the guide's colour if it is in the plan, else white. */
export const colorFor = (from: string, to: string): WireColor => PLAN.find((p) => samePins(p, { from, to }))?.color ?? "white";

/** Can this part go on now? Returns the first part that is missing underneath it. */
export const blockedBy = (id: PartId, placed: ReadonlySet<PartId>): PartId | null => PARTS[id].needs.find((n) => !placed.has(n)) ?? null;
/** The next part in the suggested order. */
export const nextPart = (placed: ReadonlySet<PartId>): PartId | null => PART_IDS.find((id) => !placed.has(id)) ?? null;
