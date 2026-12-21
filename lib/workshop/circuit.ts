/**
 * What the car does with the wires it really has. A small DC model: pins joined by wires are one net, the battery,
 * the buck converter, the board and the driver put voltages on nets, and the motors turn by the voltage across them.
 * Simplified for learning (no currents, no ripple); it is not a SPICE simulation.
 */
import { PINS, PLAN, type PartId, type Wire } from "./car.ts";

export const VBAT = 7.4;
/** An LM2596 cannot give more than its input minus this drop. */
export const BUCK_DROP = 1.3;
export const BUCK_MIN = 3, BUCK_MAX = 12, BUCK_FACTORY = 12, BUCK_GOOD: readonly [number, number] = [4.9, 5.2];
/** The guide's sketch: PWM 60…180 of 255. */
const MIN_DUTY = 60 / 255, MAX_DUTY = 180 / 255;
/** Motor voltage at full stick: speed 1. */
const V_FULL = VBAT * MAX_DUTY;

export type Drive = { left: number; right: number };
export const STOP: Drive = { left: 0, right: 0 };
export const FORWARD: Drive = { left: 1, right: 1 };

export type Issue = "short" | "reverse" | "over5" | "over33" | "overGpio" | "overLogic" | "outShort";
export type Solution = {
  /** Something would be damaged: the workshop cuts the power. */
  issue: Issue | null;
  /** The part that would smoke. */
  victim: PartId | null;
  board: "off" | "brownout" | "on";
  driver: boolean;
  /** Wheel speeds, −1…1. */
  left: number; right: number;
  /** Volts of a pin against battery minus; null when nothing drives it. */
  volts: Record<string, number | null>;
};
export type Setup = { wires: readonly Wire[]; buck: number; on: boolean };

const GPIO = PINS.filter((p) => p.part === "board" && /^board\.(GPIO|TX|RX|VP|VN|EN)/.test(p.id)).map((p) => p.id);
const DRV_IN = ["PWMA", "AIN1", "AIN2", "STBY", "BIN1", "BIN2", "PWMB"].map((n) => `drv.${n}`);

export function solve({ wires, buck, on }: Setup, cmd: Drive = STOP): Solution {
  const parent = new Map<string, string>(PINS.map((p) => [p.id, p.id]));
  const find = (a: string): string => { let r = a; while (parent.get(r) !== r) r = parent.get(r)!; return r; };
  const join = (a: string, b: string) => { if (parent.has(a) && parent.has(b)) parent.set(find(a), find(b)); };
  for (const w of wires) join(w.from, w.to);
  join("board.GND", "board.GND2"); join("drv.GND", "drv.GND2"); join("drv.GND", "drv.GND3"); join("buck.IN-", "buck.OUT-");
  join("sw.C", on ? "sw.1" : "sw.2");

  const net = new Map<string, number>();
  const V = (p: string): number | null => net.get(find(p)) ?? null;
  const same = (a: string, b: string) => find(a) === find(b);
  let issue: Issue | null = null, victim: PartId | null = null;
  const fail = (i: Issue, v: PartId) => { if (!issue) { issue = i; victim = v; } };
  const done = (board: Solution["board"] = "off", driver = false, left = 0, right = 0): Solution => ({
    issue, victim, board: issue ? "off" : board, driver: driver && !issue, left: issue ? 0 : left, right: issue ? 0 : right,
    volts: Object.fromEntries(PINS.map((p) => [p.id, V(p.id)])),
  });

  net.set(find("bat.-"), 0);
  if (same("bat.+", "bat.-")) { fail("short", "battery"); return done(); }
  net.set(find("bat.+"), VBAT);
  const gnd = (p: string) => V(p) === 0;

  if (V("buck.IN-") === VBAT && gnd("buck.IN+")) fail("reverse", "buck");
  if (V("board.GND") === VBAT && gnd("board.5V")) fail("reverse", "board");
  if (V("drv.GND") === VBAT && (gnd("drv.VM") || gnd("drv.VCC"))) fail("reverse", "driver");
  if (issue) return done();

  const vin = V("buck.IN+");
  if (vin !== null && vin >= 4.5 && gnd("buck.IN-")) {
    if (gnd("buck.OUT+")) { fail("short", "buck"); return done(); }
    if (V("buck.OUT+") === null) net.set(find("buck.OUT+"), Math.min(buck, vin - BUCK_DROP));
  }

  // The board: 5V in, 3V3 out, seven pins driven by the guide's sketch.
  const v5 = V("board.5V"), boardGnd = gnd("board.GND");
  let board: Solution["board"] = "off";
  if (boardGnd) {
    if (v5 !== null && v5 > 5.5) fail("over5", "board");
    const v3 = V("board.3V3");
    if (v3 !== null && v3 > 3.6) fail("over33", "board");
    if (GPIO.some((g) => (V(g) ?? 0) > 3.6)) fail("overGpio", "board");
    if (issue) return done();
    if (v5 !== null && v5 >= 4.5) board = "on";
    else if (v5 !== null && v5 > 2) board = "brownout";
  }
  if (board === "on") {
    if (gnd("board.3V3")) { fail("short", "board"); return done(); }
    if (V("board.3V3") === null) net.set(find("board.3V3"), 3.3);
    const duty = (s: number) => (Math.abs(s) < 0.05 ? 0 : MIN_DUTY + (Math.abs(s) - 0.05) / 0.95 * (MAX_DUTY - MIN_DUTY));
    const out: [string, number][] = [
      ["GPIO33", 1], ["GPIO25", duty(cmd.left)], ["GPIO26", cmd.left >= 0.05 ? 1 : 0], ["GPIO27", cmd.left <= -0.05 ? 1 : 0],
      ["GPIO32", duty(cmd.right)], ["GPIO13", cmd.right >= 0.05 ? 1 : 0], ["GPIO14", cmd.right <= -0.05 ? 1 : 0],
    ];
    for (const [g, k] of out) {
if (same(`board.${g}`, "bat.-")) continue; // tied to ground: stays low
      net.set(find(`board.${g}`), Math.max(V(`board.${g}`) ?? 0, 3.3 * k));
    }
  }

  // The driver: logic from VCC, motors from VM, nothing moves while STBY is low.
  const vcc = V("drv.VCC"), vm = V("drv.VM");
  let driver = false;
  if (gnd("drv.GND")) {
    if (vcc !== null && vcc > 5.5) fail("overLogic", "driver");
    if (DRV_IN.some((p) => (V(p) ?? 0) > 5.5)) fail("overLogic", "driver");
    if (issue) return done();
    driver = vcc !== null && vcc >= 2.7 && vm !== null && vm >= 4.5 && (V("drv.STBY") ?? 0) > 2;
  }
  const chan = (pwm: string, in1: string, in2: string, o1: string, o2: string) => {
    if (!driver) return;
    const k = (V(pwm) ?? 0) / 3.3, a = (V(in1) ?? 0) > 2, b = (V(in2) ?? 0) > 2;
    const dir = a === b ? 0 : a ? 1 : -1;
    const drive = (p: string, v: number) => {
      const was = V(p);
      if (was === null) net.set(find(p), v);
      else if (Math.abs(was - v) > 0.5 && k > 0 && dir !== 0) fail("outShort", "driver");
    };
    drive(o1, dir > 0 ? vm! * k : 0);
    drive(o2, dir < 0 ? vm! * k : 0);
  };
  chan("drv.PWMA", "drv.AIN1", "drv.AIN2", "drv.AO1", "drv.AO2");
  chan("drv.PWMB", "drv.BIN1", "drv.BIN2", "drv.BO1", "drv.BO2");

  const spin = (m: string) => {
    const a = V(`${m}.+`), b = V(`${m}.-`);
    if (a === null || b === null) return 0;
    const s = (a - b) / V_FULL;
    return Math.abs(s) < 0.15 ? 0 : Math.max(-1.4, Math.min(1.4, s));
  };
  return done(board, driver, spin("m_left"), spin("m_right"));
}

/** What the maker sees when the phone says "forward". */
export type Symptom = "damage" | "off" | "brownout" | "still" | "leftStill" | "rightStill" | "spin" | "backwards" | "good";
export function symptom(setup: Setup): Symptom {
  const s = solve({ ...setup, on: true }, FORWARD);
  if (s.issue) return "damage";
  if (s.board !== "on") return s.board === "brownout" ? "brownout" : "off";
  if (!s.left && !s.right) return "still";
  if (!s.left) return "leftStill";
  if (!s.right) return "rightStill";
  if (s.left < 0 && s.right < 0) return "backwards";
  return s.left > 0 && s.right > 0 ? "good" : "spin";
}

/** True when the car drives as the guide's sketch expects: forward, back and turning both ways, and stops when told. */
export function drivesWell(setup: Setup): boolean {
  if (solve({ ...setup, on: false }).board !== "off") return false;
  const near = (a: number, b: number) => (b === 0 ? a === 0 : a * b > 0);
  return ([[1, 1], [-1, -1], [1, -1], [-1, 1], [0, 0]] as const).every(([l, r]) => {
    const s = solve({ ...setup, on: true }, { left: l, right: r });
    return s.board === "on" && !s.issue && near(s.left, l) && near(s.right, r);
  });
}

/** Multimeter reading, red probe on `red`; null = a pin that nothing drives (the display wanders near zero). */
export function measure(setup: Setup, red: string, black: string, cmd: Drive = STOP): number | null {
  const s = solve(setup, cmd);
  const a = s.volts[red], b = s.volts[black];
  return a == null || b == null ? null : a - b;
}

/** Stick to wheels, the same mix as the guide's sketch. */
export function mix(x: number, y: number): Drive {
  let left = y + x, right = y - x;
  const big = Math.max(Math.abs(left), Math.abs(right));
  if (big > 1) { left /= big; right /= big; }
  return { left, right };
}

/* ---------- broken cars ---------- */

export const FAULT_IDS = ["swap", "buck", "stby", "pwm", "vm", "switch"] as const;
export type FaultId = (typeof FAULT_IDS)[number];

const without = (from: string, to: string) => PLAN.filter((w) => !(w.from === from && w.to === to));
const rewire = (map: Record<string, string>) => PLAN.map((w) => ({ ...w, from: map[w.from] ?? w.from, to: map[w.to] ?? w.to }));

/** Six cars, each with one mistake makers really make. */
export const FAULTS: Record<FaultId, { wires: Wire[]; buck: number; symptom: Symptom }> = {
  swap: { wires: rewire({ "m_left.+": "m_left.-", "m_left.-": "m_left.+" }), buck: 5, symptom: "spin" },
  buck: { wires: [...PLAN], buck: 3.6, symptom: "brownout" },
  stby: { wires: without("board.GPIO33", "drv.STBY"), buck: 5, symptom: "still" },
  pwm: { wires: rewire({ "board.GPIO32": "board.GPIO34" }), buck: 5, symptom: "rightStill" },
  vm: { wires: without("sw.1", "drv.VM"), buck: 5, symptom: "still" },
  switch: { wires: rewire({ "sw.1": "sw.2" }), buck: 5, symptom: "off" },
};
