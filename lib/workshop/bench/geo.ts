/** Real-size geometry of every part the 3D builds can place: footprints in millimetres and where each pin sits. */
import type { V3 } from "../../ftc/sim/render3d.ts";
import { COMPONENTS } from "../../hardware/components.ts";
import type { ComponentId } from "../../hardware/ids.ts";
import type { Side } from "../../hardware/types.ts";

/** How a wire meets a pin: plugged onto a header pin, into a socket, screwed into a terminal, joined to a lead, or pushed into a breadboard hole. */
export type Joint = "pin" | "socket" | "term" | "lead" | "hole";
/** A pin in its part's own frame: contact point, the way a wire leaves it, and the joint. */
export type PinAt = { p: V3; d: V3; joint: Joint };
export type Geo = { w: number; h: number; tall: number; pins: Record<string, PinAt> };

export const PITCH = 2.54, PCB_TOP = 2.8;
const OUT: Record<Side, V3> = { top: [0, 1, 0], bottom: [0, -1, 0], left: [-1, 0, 0], right: [1, 0, 0] };
type Spec = { w: number; h: number; tall?: number; joints?: Partial<Record<Side, Joint>> };

const SPEC: Partial<Record<ComponentId, Spec>> = {
  "arduino-nano": { w: 45, h: 18.5 }, "esp32-devkit": { w: 28.5, h: 54 }, "esp8266-nodemcu": { w: 31, h: 58 }, "esp32-cam": { w: 27, h: 40.5 }, "raspberry-pi-pico": { w: 21, h: 52 },
  "hc-sr04": { w: 45, h: 20, tall: 16 }, "pir-hc-sr501": { w: 32.5, h: 25, tall: 24 }, dht11: { w: 16, h: 30, tall: 9 }, dht22: { w: 20, h: 38, tall: 11 }, bmp280: { w: 17, h: 13 }, bme280: { w: 14, h: 13 }, mpu6050: { w: 22, h: 17 },
  "soil-moisture-capacitive": { w: 22, h: 98 }, "water-level": { w: 20, h: 62 }, "ldr-module": { w: 15, h: 33 }, "sound-sensor": { w: 15, h: 38, tall: 11 }, tcrt5000: { w: 14, h: 34 }, "ir-obstacle": { w: 14, h: 40 }, "line-sensor-array": { w: 72, h: 17 },
  "mq2-gas": { w: 21, h: 34, tall: 24 }, "mq135-air": { w: 21, h: 34, tall: 24 }, "flame-sensor": { w: 15, h: 38 }, "rain-sensor": { w: 54, h: 40 }, "touch-ttp223": { w: 24, h: 24 }, joystick: { w: 34, h: 26, tall: 33 }, "rotary-encoder": { w: 27, h: 19, tall: 28 },
  "keypad-4x4": { w: 69, h: 90, tall: 3 }, "hx711-load-cell": { w: 34, h: 21 }, max30102: { w: 20, h: 15 }, ina219: { w: 26, h: 23, joints: { top: "term" } }, acs712: { w: 31, h: 14, joints: { left: "term" } }, vl53l0x: { w: 18, h: 13 }, "gy-271-compass": { w: 15, h: 14 },
  "rtc-ds3231": { w: 38, h: 22 }, "neo-6m-gps": { w: 25, h: 36, tall: 10 }, "rc522-rfid": { w: 60, h: 40 }, "vibration-sw420": { w: 15, h: 33 },
  "lcd-1602-i2c": { w: 82, h: 36, tall: 13 }, "oled-ssd1306": { w: 27.5, h: 28 }, "tm1637-display": { w: 42, h: 24, tall: 12 }, "max7219-matrix": { w: 50, h: 32.5, tall: 12 }, "ws2812b-strip": { w: 150, h: 12, tall: 3, joints: { left: "lead", right: "pin" } }, "ws2812b-ring": { w: 68, h: 68 },
  "tft-st7735": { w: 56, h: 35 }, "e-paper-2in9": { w: 90, h: 38 },
  "servo-sg90": { w: 33, h: 12.5, tall: 30, joints: { left: "lead" } }, "servo-mg996r": { w: 55, h: 20.5, tall: 44, joints: { left: "lead" } }, "dc-motor": { w: 74, h: 52, tall: 65, joints: { left: "lead" } },
  l9110s: { w: 29, h: 24, joints: { right: "term" } }, tb6612fng: { w: 21, h: 21.5 }, drv8833: { w: 19, h: 17 }, uln2003: { w: 35, h: 32, tall: 12 }, a4988: { w: 16, h: 21.5, tall: 14 },
  "stepper-28byj48": { w: 42, h: 30, tall: 28, joints: { bottom: "lead" } }, "stepper-nema17": { w: 42, h: 42, tall: 60, joints: { bottom: "lead" } }, "relay-module": { w: 50, h: 26, tall: 19, joints: { right: "term" } },
  "water-pump": { w: 45, h: 25, tall: 24, joints: { left: "lead" } }, "solenoid-lock": { w: 54, h: 27, tall: 18, joints: { left: "lead" } }, "vibration-motor": { w: 12, h: 12, tall: 4, joints: { left: "lead" } }, "fan-5v": { w: 40, h: 40, tall: 11, joints: { left: "lead" } },
  "hc-05": { w: 16, h: 37 }, nrf24l01: { w: 29, h: 22 }, "lora-sx1278": { w: 20, h: 20 }, "sd-card-module": { w: 42, h: 24 }, "dfplayer-mini": { w: 21, h: 21.5 }, "speaker-8ohm": { w: 57, h: 57, tall: 19, joints: { left: "lead" } }, "microphone-max9814": { w: 15, h: 26 },
  "battery-9v": { w: 26.5, h: 48.5, tall: 17, joints: { top: "lead" } }, "battery-2s-lipo": { w: 90, h: 34, tall: 18, joints: { top: "lead" } }, "battery-4xaa": { w: 62, h: 58, tall: 17, joints: { top: "lead" } }, "battery-18650": { w: 77, h: 21, tall: 20, joints: { top: "lead" } },
  "buck-converter-lm2596": { w: 43, h: 21, tall: 15, joints: { left: "term", right: "term" } }, "tp4056-charger": { w: 28, h: 17 }, "usb-5v": { w: 44, h: 27, tall: 24, joints: { right: "term" } }, "breadboard-power-module": { w: 53, h: 33, tall: 13, joints: { left: "term" } }, "level-shifter": { w: 16, h: 16.5 },
};

/** Position of the n-th hole of a Raspberry Pi's 40-pin header; pin 1 is in the inner row on the left. */
const piPin = (i: number): V3 => [-42.5 + 7.1 + Math.floor(i / 2) * PITCH + 1.27, 28 - 3.5 + (i % 2 ? 1.27 : -1.27), PCB_TOP + 2.4];
/** The Uno's headers in the frame of the rover's Uno mesh, lowered onto the table. */
export const UNO_DROP = 4;
const UNO: Record<string, [number, number]> = (() => {
  const row = (ids: string[], x: number, y: number) => ids.map((id, i): [string, [number, number]] => [id, [x + i * PITCH - 34.29, y - 26.67]]);
  return Object.fromEntries([...row(["SCL", "SDA", "AREF", "GND3", "D13", "D12", "D11", "D10", "D9", "D8"], 18.796, 50.8), ...row(["D7", "D6", "D5", "D4", "D3", "D2", "D1", "D0"], 45.72, 50.8), ...row(["", "IOREF", "RESET", "3V3", "5V", "GND", "GND2", "VIN"], 27.94, 2.54), ...row(["A0", "A1", "A2", "A3", "A4", "A5"], 50.8, 2.54)]);
})();
/** The L298N's connectors, in the frame of the rover's driver mesh. */
const L298: Record<string, PinAt> = (() => {
  const z = 7.6 - UNO_DROP, out: Record<string, PinAt> = {};
  ["OUT1", "OUT2"].forEach((id, i) => { out[id] = { p: [-2.54 + i * 5.08, 21.4, z + 3.2], d: [0, 1, 0], joint: "term" }; });
  ["OUT4", "OUT3"].forEach((id, i) => { out[id] = { p: [-2.54 + i * 5.08, -21.4, z + 3.2], d: [0, -1, 0], joint: "term" }; });
  ["12V", "GND", "5V"].forEach((id, i) => { out[id] = { p: [-21.4, 9.6 + 5.08 - i * 5.08, z + 3.2], d: [-1, 0, 0], joint: "term" }; });
  ["ENA", "IN1", "IN2", "IN3", "IN4", "ENB"].forEach((id, i) => { out[id] = { p: [-18, -1.8 - PITCH * i, z + 2.4], d: [0, 0, 1], joint: "pin" }; });
  return out;
})();

const cache = new Map<ComponentId, Geo>();
/** Footprint and pins of a part that lies on the bench. */
export function geoOf(id: ComponentId): Geo {
  let g = cache.get(id);
  if (!g) cache.set(id, (g = make(id)));
  return g;
}
function make(id: ComponentId): Geo {
  const def = COMPONENTS[id], pins: Record<string, PinAt> = {}, up: V3 = [0, 0, 1];
  if (id === "arduino-uno") {
    for (const p of def.pins) { const at = UNO[p.id]; if (at) pins[p.id] = { p: [at[0], at[1], 16.1 - UNO_DROP], d: up, joint: "socket" }; }
    return { w: 69, h: 54, tall: 15, pins };
  }
  if (id === "l298n") return { w: 44, h: 44, tall: 30, pins: L298 };
  if (id === "raspberry-pi-4" || id === "raspberry-pi-5") {
    def.pins.forEach((p, i) => { pins[p.id] = { p: piPin(i), d: up, joint: "pin" }; });
    return { w: 85, h: 56, tall: 18, pins };
  }
  const s = SPEC[id] ?? { w: Math.max(12, def.draw.w * 3), h: Math.max(10, def.draw.h * 3) };
  for (const side of ["top", "bottom", "left", "right"] as const) {
    const row = def.pins.filter((p) => p.side === side), joint = s.joints?.[side] ?? "pin", d = joint === "pin" ? up : OUT[side], n = row.length, flat = side === "top" || side === "bottom";
    const step = joint === "term" ? 5.08 : joint === "lead" ? 3.4 : PITCH;
    row.forEach((p, i) => {
      const a = (i - (n - 1) / 2) * step, edge = (flat ? s.h : s.w) / 2, z = joint === "pin" ? PCB_TOP + 2.4 : joint === "term" ? 6 : 4;
      const r = joint === "pin" ? edge - 1.9 : joint === "term" ? edge + 0.4 : edge + 15, k = side === "top" || side === "right" ? r : -r;
      pins[p.id] = { p: flat ? [a, k, z] : [k, -a, z], d, joint };
    });
  }
  return { w: s.w, h: s.h, tall: s.tall ?? 9, pins };
}

/* ---------- parts that stand on the breadboard ---------- */

/** Rows a to e are the front half, f to j the back half; the channel runs between e and f. */
export const ROWS = "abcdefghij";
/** Millimetres from the channel's centre to a row. */
export const rowY = (r: string): number => { const i = ROWS.indexOf(r); return i < 5 ? -3.81 - (4 - i) * PITCH : 3.81 + (i - 5) * PITCH; };
/** `legs`: column offset and row of every leg of each pin (a button's pins have two linked legs). `cols`: columns to keep free for the body; `busy`: rows its body covers. */
export type Seat = { cols: number; legs: Record<string, [number, string][]>; busy?: string };
export const SEATS: Partial<Record<ComponentId, Seat>> = {
  led: { cols: 2, legs: { A: [[0, "d"]], K: [[1, "d"]] }, busy: "e" }, "ir-led": { cols: 2, legs: { A: [[0, "d"]], K: [[1, "d"]] }, busy: "e" },
  "rgb-led": { cols: 4, legs: { R: [[0, "d"]], K: [[1, "d"]], G: [[2, "d"]], B: [[3, "d"]] }, busy: "e" },
  resistor: { cols: 1, legs: { A: [[0, "c"]], B: [[0, "h"]] }, busy: "defg" }, diode: { cols: 1, legs: { A: [[0, "c"]], K: [[0, "h"]] }, busy: "defg" }, "reed-switch": { cols: 1, legs: { 1: [[0, "c"]], 2: [[0, "h"]] }, busy: "defg" },
  potentiometer: { cols: 5, legs: { 1: [[0, "d"]], W: [[2, "d"]], 2: [[4, "d"]] }, busy: "ef" },
  "push-button": { cols: 3, legs: { 1: [[0, "e"], [0, "f"]], 2: [[2, "e"], [2, "f"]] } },
  "slide-switch": { cols: 3, legs: { 1: [[0, "e"]], C: [[1, "e"]], 2: [[2, "e"]] } },
  ldr: { cols: 3, legs: { A: [[0, "d"]], B: [[2, "d"]] }, busy: "e" }, "tilt-switch": { cols: 2, legs: { 1: [[0, "d"]], 2: [[1, "d"]] }, busy: "e" },
  "buzzer-active": { cols: 5, legs: { "+": [[2, "e"]], "-": [[2, "f"]] } }, "buzzer-passive": { cols: 5, legs: { "+": [[2, "e"]], "-": [[2, "f"]] } },
  capacitor: { cols: 3, legs: { A: [[0, "d"]], B: [[2, "d"]] }, busy: "e" },
  "npn-transistor": { cols: 3, legs: { E: [[0, "d"]], B: [[1, "d"]], C: [[2, "d"]] }, busy: "e" }, "mosfet-n": { cols: 4, legs: { G: [[0, "d"]], D: [[1, "d"]], S: [[2, "d"]] }, busy: "e" },
  ds18b20: { cols: 3, legs: { GND: [[0, "d"]], DQ: [[1, "d"]], VDD: [[2, "d"]] }, busy: "e" }, "ir-receiver-vs1838b": { cols: 3, legs: { OUT: [[0, "d"]], GND: [[1, "d"]], VCC: [[2, "d"]] }, busy: "e" },
  "hall-sensor-a3144": { cols: 3, legs: { VCC: [[0, "d"]], GND: [[1, "d"]], OUT: [[2, "d"]] }, busy: "e" },
};
/** Without a breadboard the same small parts lie on the bench with leads; this is their footprint. */
export function looseGeo(id: ComponentId): Geo {
  const def = COMPONENTS[id], n = def.pins.length, pins: Record<string, PinAt> = {};
  def.pins.forEach((p, i) => { pins[p.id] = { p: [(i - (n - 1) / 2) * 5.08, -16, 4], d: [0, -1, 0], joint: "lead" }; });
  return { w: Math.max(14, n * 5.08), h: 14, tall: 12, pins };
}

/* ---------- the breadboard ---------- */

export const BOARD_TOP = 8.5;
export type BoardSize = 30 | 63;
export const boardW = (cols: BoardSize) => (cols === 30 ? 83 : 166);
export const BOARD_H = 54.6;
export const colX = (cols: BoardSize, c: number) => (c - (cols + 1) / 2) * PITCH;
export type Rail = "+a" | "-a" | "+b" | "-b";
/** The front pair of power rails is `a`, the back pair `b`. */
export const RAIL_Y: Record<Rail, number> = { "+a": -23.1, "-a": -20.56, "-b": 20.56, "+b": 23.1 };
/** Rails have holes in groups of five. */
export const railHole = (cols: BoardSize, c: number) => c > 1 && c < cols && (c - 1) % 6 !== 0;
