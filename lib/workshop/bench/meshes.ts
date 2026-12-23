/** Models of the parts in the 3D builds, drawn in code in millimetres. Boards share one PCB builder; what makes a part recognisable is added on top. */
import type { V3 } from "../../ftc/sim/render3d.ts";
import { mul, rotX, rotZ, translate } from "../../ftc/sim/gl/math.ts";
import { STRIDE, type Color, type Mat } from "../../ftc/sim/gl/mesh.ts";
import { COMPONENTS } from "../../hardware/components.ts";
import type { ComponentId } from "../../hardware/ids.ts";
import { C, chip, led, legs, smd } from "../details.ts";
import { ART as ROVER_ART, ATLAS as ROVER_ATLAS, buildMesh as roverMesh } from "../rover/meshes.ts";
import type { MeshId } from "../rover/data.ts";
import { M, Shape, bezier, circle, rounded } from "../shapes.ts";
import { BOARD_H, PCB_TOP as T, PITCH, SEATS, UNO_DROP, boardW, geoOf, looseGeo, rowY, type BoardSize, type Geo } from "./geo.ts";

export type Uv = [number, number, number, number];
/** Finds a painted region by name: the part's face, or `…#lit` for a screen that is on. */
export type Paint = (name: string) => Uv | null;
type P2 = [number, number];
const DECAL: Mat = [0, 0.36, 0, 1], LIT: Mat = [0, 0.3, 0.85, 1];
const K = { ...C, green: [24, 104, 62], deep: [16, 70, 48], pcbBlue: [18, 82, 168], pcbRed: [178, 32, 38], pcbBlack: [26, 27, 34], purple: [98, 40, 140], glass: [10, 11, 16], grey: [104, 106, 120], tin: [206, 208, 214], term: [34, 122, 76], termBlue: [36, 108, 214], beige: [222, 196, 150], bread: [240, 240, 243], sleeve: [28, 28, 34], orange: [240, 130, 34], phosphor: [250, 226, 120] } as const satisfies Record<string, Color>;

export const baseOf = (mesh: string): { id: ComponentId; kind: string; loose: boolean } => { const [a, l] = mesh.split("/"), [id, kind = ""] = a!.split(":"); return { id: id as ComponentId, kind, loose: l === "loose" }; };
export const LED_RGB: Record<string, [number, number, number]> = { red: [235, 48, 44], green: [52, 200, 84], yellow: [250, 204, 40], blue: [52, 110, 250], white: [240, 244, 255] };

/* ---------- connectors ---------- */

function header(s: Shape, x: number, y: number, z = T) { s.block(x, y, z, 2.46, 2.46, 2.4, K.black, M.plastic, 0.25, 0.25); s.box([x, y, z + 5], [0.32, 0.32, 3.6], K.gold, M.gold); }
/** One way of a screw terminal; the wire goes in along −d. */
function way(s: Shape, x: number, y: number, d: V3, col: Color = K.term, z = T) {
  const keep = s.xf; s.xf = mul(translate(x - d[0] * 4, y - d[1] * 4, z), rotZ(Math.atan2(d[1], d[0]) + Math.PI / 2));
  s.slab(rounded(5.06, 7.6, 0.3, 0, 0, 2), 0, 7, col, M.plastic, 0.15); s.slab(rounded(5.06, 5.4, 0.3, 0, 1, 2), 7, 9.6, col, M.plastic, 0.4);
  s.turn(0, 1, [[1.9, 9.62], [1.9, 9.9], [1.6, 10.1], [0, 10.1]], 14, K.steel, M.steel); s.box([0, 1, 10.12], [1.5, 0.26, 0.04], K.slot, M.matte);
  s.box([0, -3.82, 3.2], [1.7, 0.05, 1.8], K.slot, M.matte); s.xf = keep;
}
const leadColor = (id: string, n: number, i: number): Color => (/^(\+|VCC|5V|VDD)/.test(id) ? K.redWire : /^(-|GND)/.test(id) ? (n === 3 ? [112, 66, 40] : K.blackWire) : /^SIG|DIN/.test(id) ? K.orange : ([[60, 110, 230], [236, 120, 170], [246, 206, 60], [240, 130, 40], [214, 40, 48]] as Color[])[i % 5]!);
/** Pigtails from the body to where a wire joins, with a sleeve on the joint. */
function pigtails(s: Shape, geo: Geo, from: (i: number, p: V3) => V3) {
  const rows = Object.entries(geo.pins).filter(([, p]) => p.joint === "lead");
  rows.forEach(([id, p], i) => {
    const a = from(i, p.p), k = 7, c = leadColor(id, rows.length, i);
    s.tube(bezier(a, [a[0] + p.d[0] * k, a[1] + p.d[1] * k, a[2]], [p.p[0] - p.d[0] * k, p.p[1] - p.d[1] * k, p.p[2]], [p.p[0] - p.d[0] * 1, p.p[1] - p.d[1] * 1, p.p[2]], 10), 0.8, 7, c, M.cable);
  });
  if (rows.length >= 3) { // a flat connector housing
    const p = rows.map(([, q]) => q.p), d = rows[0]![1].d, x = p.reduce((v, q) => v + q[0], 0) / p.length, y = p.reduce((v, q) => v + q[1], 0) / p.length, long = rows.length * 3.4;
    s.block(x - d[0] * 4, y - d[1] * 4, 2.4, d[0] ? 9 : long, d[0] ? long : 9, 3.2, K.sleeve, M.plastic, 0.5, 0.4);
  } else for (const [, p] of rows) s.cylinder([p.p[0] - p.d[0] * 4, p.p[1] - p.d[1] * 4, p.p[2]], p.p, 1.25, 9, K.sleeve, M.plastic);
}

type Ctx = { s: Shape; geo: Geo; id: ComponentId; kind: string; paint: Paint; name: string };
function pcb(c: Ctx, col: Color, r = 1) {
  const { s, geo } = c;
  s.slab(rounded(geo.w, geo.h, r, 0, 0, 3), 1.2, T, col, M.pcb, 0.15);
  const uv = c.paint(c.name); if (uv) s.decal(0, 0, T + 0.02, geo.w - 0.4, geo.h - 0.4, col, uv, DECAL);
  for (const [, p] of Object.entries(geo.pins)) { if (p.joint === "pin") header(s, p.p[0], p.p[1]); else if (p.joint === "term") way(s, p.p[0], p.p[1], p.d); }
}
/** A screen on top of a part: dark at rest, lit when the build runs. */
const face = (c: Ctx, x: number, y: number, z: number, w: number, h: number, under: Color, part = "#off") => { const uv = c.paint(c.name + part); if (uv) c.s.decal(x, y, z, w, h, under, uv, [0, 0.12, 0, 1]); };

const trimmer = (s: Shape, x: number, y: number) => { s.block(x, y, T, 6.6, 6.6, 5, K.termBlue, M.plastic, 0.4, 0.4); s.turn(x + 1, y - 1, [[1.4, T + 5], [1.4, T + 5.5], [0, T + 5.5]], 14, K.brass, M.gold); s.box([x + 1, y - 1, T + 5.52], [1.1, 0.2, 0.03], K.slot, M.matte); };
const so8 = (s: Shape, x: number, y: number, w = 5, h = 4) => { chip(s, x, y, T, w, h); legs(s, x, y, T, 4, 1.27, h / 2 + 0.6, "x"); };
const can = (s: Shape, x: number, y: number, r: number, z: number, h: number, col: Color = K.can, m: Mat = M.brushed) => s.turn(x, y, [[r, z], [r, z + h - 0.6], [r - 0.6, z + h], [0, z + h]], 28, col, m);
const cap = (s: Shape, x: number, y: number, r: number, h: number, z = T, col: Color = [40, 42, 58]) => { s.turn(x, y, [[r + 0.2, z], [r, z + 1.2], [r, z + h - 0.6], [r - 0.5, z + h]], 20, col, M.gloss); s.turn(x, y, [[r - 0.5, z + h], [0, z + h]], 20, K.can, M.brushed); };
const usb = (s: Shape, x: number, y: number, along: "x" | "y", w = 8, d = 6, h = 3) => { s.block(x, y, T, along === "x" ? w : d, along === "x" ? d : w, h, K.steel, M.brushed, 0.8, 0.4); };
const dome = (s: Shape, x: number, y: number, z: number, r: number, col: Color, m: Mat, squash = 1) => s.turn(x, y, Array.from({ length: 9 }, (_, i): P2 => { const a = (i / 8) * Math.PI / 2; return [Math.cos(a) * r, z + Math.sin(a) * r * squash]; }), 28, col, m, true);
/** Small parts that fill a sensor board: a comparator, two LEDs, a trimmer. */
const lm393 = (s: Shape, h: number, pot = true) => { so8(s, 0, -h / 2 + 11); if (pot) trimmer(s, 0, -h / 2 + 18.5); led(s, -5, -h / 2 + 7, T, [250, 80, 70]); led(s, 5, -h / 2 + 7, T, [90, 230, 110]); };
function bulb(s: Shape, x: number, y: number, z: number, col: Color, r = 2.5) { s.turn(x, y, [[r + 0.45, z], [r + 0.45, z + 1], [r, z + 1.1], [r, z + 5.2]], 22, col, M.gloss); dome(s, x, y, z + 5.2, r, col, M.gloss); }

/* ---------- what each part looks like ---------- */

const D: Partial<Record<ComponentId, (c: Ctx) => void>> = {
  "arduino-nano": (c) => { pcb(c, [14, 74, 138]); const { s } = c; usb(s, -19.5, 0, "y", 7.6, 8, 3.8); s.xf = mul(translate(1, 0, 0), rotZ(Math.PI / 4)); chip(s, 0, 0, T, 7, 7); legs(s, 0, 0, T, 8, 0.8, 3.8, "x"); legs(s, 0, 0, T, 8, 0.8, 3.8, "y"); s.xf = null; s.block(-9.5, 0, T, 3.4, 4, 1.6, K.steel, M.brushed, 0.3, 0.2); s.turn(-9.5, 0, [[1, T + 1.6], [1, T + 2.2], [0, T + 2.2]], 12, K.white, M.plastic); [[12, 3], [12, 0], [12, -3], [15.5, 0]].forEach(([x, y], i) => led(s, x!, y!, T, i === 3 ? [90, 230, 110] : [255, 210, 60])); },
  "esp32-devkit": (c) => { pcb(c, K.pcbBlack, 2); const { s } = c; wroom(s, 0, 12.5, 18, 25.5); usb(s, 0, -25, "x"); for (const x of [-8, 8]) { s.block(x, -22, T, 4, 3, 1.7, K.steel, M.brushed, 0.3, 0.2); s.block(x, -22, T + 1.7, 1.8, 1.2, 0.6, K.black, M.plastic, 0.3, 0.1); } chip(s, 0, -14, T, 5, 5, 1); s.block(6, -8, T, 6.4, 3.6, 1.7, K.black, M.plastic, 0.3, 0.2); led(s, -7, -10, T, [250, 80, 70]); smd(s, 0, -8, T); smd(s, 3, -19, T); },
  "esp8266-nodemcu": (c) => { pcb(c, K.pcbBlack, 2); const { s } = c; wroom(s, 0, 16, 16, 24); usb(s, 0, -27, "x"); for (const x of [-8, 8]) { s.block(x, -24, T, 4, 3, 1.7, K.steel, M.brushed, 0.3, 0.2); s.block(x, -24, T + 1.7, 1.8, 1.2, 0.6, K.black, M.plastic, 0.3, 0.1); } chip(s, 0, -10, T, 10, 4, 1.4); legs(s, 0, -10, T, 8, 1.2, 2.6, "x"); led(s, -6, 0, T, [70, 120, 255]); smd(s, 5, -4, T); },
  "esp32-cam": (c) => { pcb(c, K.pcbBlack); const { s } = c; s.block(0, -9, T, 14, 14, 2, K.steel, M.brushed, 0.8, 0.4); s.block(0, 6, T, 8.5, 8.5, 4, K.black, M.plastic, 0.6, 0.4); s.turn(0, 6, [[3.4, T + 4], [3.4, T + 6.4], [2.2, T + 6.6], [2, T + 6.2], [0, T + 6.2]], 24, [30, 32, 46], M.gloss); s.block(-7, 16, T, 3.6, 3.6, 0.9, K.phosphor, M.gloss, 0.3, 0.2); },
  "raspberry-pi-pico": (c) => { pcb(c, K.green, 1); const { s } = c; usb(s, 0, 23.5, "x", 8, 6, 2.8); chip(s, 0, -2, T, 7, 7, 1); s.block(-3.6, 12, T, 4.4, 3.2, 1.6, K.white, M.plastic, 0.4, 0.3); led(s, -5.8, 20, T, [90, 230, 110]); chip(s, 3.4, 9, T, 4, 3, 1); smd(s, 0, 5, T); },
  "hc-sr04": (c) => { pcb(c, K.pcbBlue); for (const x of [-13, 13]) { c.s.turn(x, 1, [[8.2, T], [8.2, T + 11.4], [7.8, T + 12.2], [7.1, T + 12.2], [7, T + 11.2], [0, T + 11.2]], 34, K.can, M.brushed); for (let i = -4; i <= 4; i++) { const w = Math.sqrt(46 - (i * 1.5) ** 2); c.s.box([x + i * 1.5, 1, T + 11.3], [0.16, w, 0.08], K.grey, M.matte); c.s.box([x, 1 + i * 1.5, T + 11.35], [w, 0.16, 0.08], K.grey, M.matte); } } c.s.block(0, 5, T, 9.4, 3.6, 3.2, K.steel, M.steel, 1.7, 0.7); },
  "pir-hc-sr501": (c) => { pcb(c, K.green); c.s.block(0, 1, T, 23, 21, 3.4, K.white, M.plastic, 1, 0.6); dome(c.s, 0, 1, T + 3.4, 10.4, [246, 246, 242], [0, 0.3, 0, 0], 1.15); for (const x of [-14, 14]) c.s.block(x, 2, T, 3, 6, 4.4, K.orange, M.plastic, 0.3, 0.3); },
  dht11: (c) => { pcb(c, K.pcbBlack); grille(c.s, 0, 3.5, 12, 15.5, 5.6, [58, 152, 214]); }, dht22: (c) => { pcb(c, K.pcbBlack); grille(c.s, 0, 5, 15.2, 25, 7.8, [238, 238, 234]); },
  bmp280: tiny(K.purple), bme280: tiny(K.purple), mpu6050: (c) => { pcb(c, K.pcbBlue); chip(c.s, 0, 2, T, 4, 4, 0.9); legs(c.s, 0, 2, T, 6, 0.5, 2.1, "y"); smd(c.s, -5, 3, T); smd(c.s, 5, 3, T, [150, 110, 70]); led(c.s, 7, 5.5, T, [90, 230, 110]); }, "vl53l0x": (c) => { pcb(c, K.purple); c.s.block(0, 2.4, T, 4.4, 2.4, 1, K.black, M.gloss, 0.2, 0.1); smd(c.s, -5, 2.6, T); smd(c.s, 5, 2.6, T); }, "gy-271-compass": tiny(K.pcbBlue), max30102: (c) => { pcb(c, K.purple); c.s.block(0, 2.4, T, 5.6, 3.3, 1.5, K.glass, M.gloss, 0.3, 0.2); c.s.block(-1.4, 2.4, T + 1.5, 1.2, 1.6, 0.05, [220, 40, 40], M.gloss, 0.1, 0); },
  "soil-moisture-capacitive": (c) => { pcb(c, K.pcbBlack, 1); const { s } = c; s.slab([[-10.9, -48.8], [0, -60], [10.9, -48.8]], 1.2, T, K.pcbBlack, M.pcb, 0.1); chip(s, 0, 30, T, 5, 4); legs(s, 0, 30, T, 4, 1.27, 2.6, "x"); s.block(6, 36, T, 3, 2.6, 1.4, K.black, M.plastic, 0.2, 0.1); smd(s, -6, 32, T); smd(s, 6, 28, T, [150, 110, 70]); },
  "water-level": (c) => { pcb(c, K.pcbRed); for (let i = 0; i < 10; i++) c.s.box([-7.4 + i * 1.65, 8, T + 0.06], [0.45, 20, 0.05], K.gold, M.gold); led(c.s, 5, -20, T, [250, 80, 70]); smd(c.s, -4, -19, T); },
  "ldr-module": (c) => { pcb(c, K.pcbBlue); lm393(c.s, 33); photo(c.s, 0, 12.5, T + 2); }, "sound-sensor": (c) => { pcb(c, K.pcbRed); lm393(c.s, 38); can(c.s, 0, 14, 4.8, T, 6.4); c.s.turn(0, 14, [[3.6, T + 6.45], [0, T + 6.5]], 20, K.black, M.matte); }, "flame-sensor": (c) => { pcb(c, K.pcbRed); lm393(c.s, 38); bulb(c.s, 0, 15, T, [34, 30, 40]); },
  tcrt5000: (c) => { pcb(c, K.pcbBlue); lm393(c.s, 34); eyes(c.s, 0, 13, T); }, "ir-obstacle": (c) => { pcb(c, K.pcbBlue); lm393(c.s, 40); bulb(c.s, -3.4, 16, T, [222, 226, 240]); bulb(c.s, 3.4, 16, T, [26, 26, 34]); }, "vibration-sw420": (c) => { pcb(c, K.pcbBlue); lm393(c.s, 33); c.s.block(0, 12, T, 7, 7, 8, K.black, M.plastic, 1, 0.6); },
  "line-sensor-array": (c) => { pcb(c, K.pcbBlack); for (let i = 0; i < 5; i++) eyes(c.s, (i - 2) * 14, -3.6, T); chip(c.s, -20, 4, T, 8, 4); chip(c.s, 20, 4, T, 8, 4); },
  "mq2-gas": mq, "mq135-air": mq, "rain-sensor": (c) => { pcb(c, K.pcbBlue); for (let i = 0; i < 12; i++) c.s.box([6 + (i % 2) * 2, -15 + i * 2.7, T + 0.06], [16, 0.5, 0.05], K.tin, M.steel); so8(c.s, -14, -8); trimmer(c.s, -15, 8); },
  "touch-ttp223": (c) => { pcb(c, K.pcbRed, 2); }, "microphone-max9814": (c) => { pcb(c, K.purple); can(c.s, 0, 7, 4.8, T, 6); },
  joystick: (c) => { pcb(c, K.pcbBlack); const { s } = c; s.block(3, 0, T, 17, 17, 11, K.black, M.plastic, 1, 0.6); for (const d of [-10, 10]) s.block(3 + (d > 0 ? d : 0), d > 0 ? 0 : d, T, d > 0 ? 4 : 8, d > 0 ? 8 : 4, 8, K.termBlue, M.plastic, 0.3, 0.3); s.turn(3, 0, [[3, T + 11], [3, T + 16], [8, T + 18], [11.5, T + 21.6], [12, T + 23], [10.4, T + 24.4], [8, T + 24], [0, T + 23.2]], 36, K.dark, M.rubber, true); },
  "rotary-encoder": (c) => { pcb(c, K.pcbBlack); const { s } = c; s.block(4, 0, T, 13, 12, 6, K.steel, M.brushed, 0.5, 0.4); s.turn(4, 0, [[3.4, T + 6], [3.4, T + 9]], 18, K.steel, M.steel); s.turn(4, 0, [[8, T + 9], [8, T + 21], [7, T + 22.4], [0, T + 22.4]], 24, K.violet, M.plastic); s.box([4, 5.4, T + 22.45], [0.5, 2.2, 0.05], K.white, M.matte); },
  "keypad-4x4": (c) => { const { s } = c; s.slab(rounded(69, 74, 3, 0, 8, 4), 0.4, 1.8, K.pcbBlack, M.plastic, 0.4); face(c, 0, 8, 1.84, 68, 73, K.pcbBlack, ""); for (let i = 0; i < 16; i++) { const uv = c.paint(c.name); if (uv) { const x = -23.4 + (i % 4) * 15.6, y = 31.4 - Math.floor(i / 4) * 15.6, U = (v: number) => uv[0] + ((v + 34) / 68) * (uv[2] - uv[0]), V = (v: number) => uv[3] - ((v - 8 + 36.5) / 73) * (uv[3] - uv[1]); s.slab(rounded(12, 12, 1.6, x, y, 3), 1.6, 2.7, i % 4 === 3 ? [190, 44, 48] : [50, 92, 176], M.plastic, 0.5); s.decal(x, y, 2.74, 10, 10, i % 4 === 3 ? [190, 44, 48] : [50, 92, 176], [U(x - 5), V(y + 5), U(x + 5), V(y - 5)], DECAL); } } s.block(0, -34, 0.6, 20.4, 14, 0.5, [60, 62, 74], M.plastic, 0.3, 0.1); for (const p of Object.values(c.geo.pins)) header(s, p.p[0], p.p[1], 1.2); },
  "hx711-load-cell": (c) => { pcb(c, K.green); chip(c.s, 1, 0, T, 10, 4); legs(c.s, 1, 0, T, 8, 1.27, 2.6, "x"); smd(c.s, 6, 6, T); smd(c.s, -6, 6, T); }, ina219: (c) => { pcb(c, K.purple); chip(c.s, 0, 0, T, 3, 2, 1); c.s.block(0, 4, T, 6.4, 3.2, 0.7, K.black, M.plastic, 0.2, 0.1); smd(c.s, -7, 0, T); }, acs712: (c) => { pcb(c, K.pcbBlue); so8(c.s, 1, 0); smd(c.s, 7, 3, T); led(c.s, 7, -3, T, [250, 80, 70]); },
  "rtc-ds3231": (c) => { pcb(c, K.pcbBlue); const { s } = c; can(s, 6, 0, 10, T, 4.4); s.turn(6, 0, [[7, T + 4.45], [0, T + 4.46]], 24, K.tin, M.steel); chip(s, -9.5, 5, T, 7.4, 4); legs(s, -9.5, 5, T, 6, 1.1, 2.5, "x"); led(s, -9, -6, T, [250, 80, 70]); },
  "neo-6m-gps": (c) => { pcb(c, K.pcbBlue); const { s } = c; s.block(0, 6, T, 21, 21, 6, [214, 190, 150], M.matte, 0.6, 0.4); s.block(0, 6, T + 6, 15, 15, 0.3, K.steel, M.steel, 1, 0.1); s.turn(1.6, 6.4, [[1.2, T + 6.3], [0, T + 6.8]], 12, K.gold, M.gold); s.block(0, -9, T, 12, 6, 1.6, K.steel, M.brushed, 0.4, 0.3); led(s, 9, -9, T, [90, 160, 255]); },
  "rc522-rfid": (c) => { pcb(c, K.pcbBlue, 2); chip(c.s, -20, 6, T, 5, 5); legs(c.s, -20, 6, T, 8, 0.5, 2.7, "x"); c.s.block(-20, -3, T, 9, 3.6, 3, K.steel, M.steel, 1.6, 0.6); smd(c.s, -14, 8, T); smd(c.s, -14, 2, T); led(c.s, -25, 14, T, [250, 80, 70]); },
  "lcd-1602-i2c": (c) => { pcb(c, K.deep); const { s } = c; s.block(3, 0, T, 71, 25.6, 7.4, K.black, M.plastic, 0.8, 0.6); s.block(3, 0, T + 7.4, 65, 15.4, 0.3, [96, 128, 24], M.gloss, 0.4, 0.1); face(c, 3, 0, T + 7.74, 64, 14.6, [96, 128, 24]); trimmer(s, -36, -13); },
  "oled-ssd1306": (c) => { pcb(c, K.pcbBlue); c.s.block(0, -1.6, T, 26.6, 19.4, 1.5, K.glass, M.gloss, 0.4, 0.2); face(c, 0, -0.8, T + 1.54, 22.4, 11.6, K.glass); }, "tft-st7735": (c) => { pcb(c, K.pcbRed); c.s.block(4, 0, T, 44, 33, 2.4, K.black, M.gloss, 0.5, 0.3); face(c, 5, 0, T + 2.44, 35, 28, K.glass); }, "e-paper-2in9": (c) => { pcb(c, K.pcbBlue); c.s.block(4, 0, T, 79, 36, 1.1, K.white, M.plastic, 0.5, 0.2); face(c, 5, 0, T + 1.14, 67, 29, [232, 232, 226]); },
  "tm1637-display": (c) => { pcb(c, K.pcbBlue); c.s.block(-3, 0, T, 30.4, 14.2, 7, K.black, M.plastic, 0.5, 0.3); face(c, -3, 0, T + 7.04, 29, 13, K.black); }, "max7219-matrix": (c) => { pcb(c, K.pcbRed); c.s.block(0, 0, T, 32, 32, 7, K.dark, M.plastic, 0.5, 0.3); face(c, 0, 0, T + 7.04, 31, 31, K.dark); },
  "seven-segment": (c) => { pcb(c, K.dark); face(c, 0, 0, T + 0.1, 12, 18, K.dark); },
  "ws2812b-strip": (c) => { const { s, geo } = c; s.slab(rounded(geo.w, geo.h, 0.6, 0, 0, 2), 0.3, 1, [244, 244, 246], M.plastic, 0.1); for (let i = 0; i < 9; i++) { pixel(s, -66 + i * 16.5, 0, 1); smd(s, -58 + i * 16.5, 2.6, 0.9, [150, 110, 70]); } pigtails(s, geo, (i, p) => [-geo.w / 2 + 2, p[1], 1.6]); for (const p of Object.values(geo.pins)) if (p.joint === "pin") header(s, p.p[0], p.p[1], 1); },
  "ws2812b-ring": (c) => { const { s, geo } = c; s.turn(0, 0, [[24, T], [24, 1.2], [34, 1.2], [34, T], [24, T]], 60, K.pcbBlack, M.pcb); for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * Math.PI * 2; s.xf = mul(rotZ(a), translate(28.4, 0, 0)); pixel(s, 0, 0, T); s.xf = null; } for (const p of Object.values(geo.pins)) header(s, p.p[0], p.p[1]); },
  "servo-sg90": (c) => servo(c, 23, 12, 22.4, 16, [44, 96, 196], 5.4), "servo-mg996r": (c) => servo(c, 40.6, 19.8, 37, 27, [36, 36, 42], 10),
  "dc-motor": (c) => { const { s, geo } = c; for (const x of [-14, 10]) s.block(x, 10, 0, 9, 22, 22.8, K.violet, M.rubber, 1, 0.6); pigtails(s, geo, (i) => [-26, 10 + (i ? 4 : -4), 32]); },
  l9110s: (c) => { pcb(c, K.green); so8(c.s, -3, 5); so8(c.s, -3, -5); led(c.s, 4, 9, T, [250, 80, 70]); }, tb6612fng: (c) => { pcb(c, K.pcbRed); chip(c.s, 0, 0, T, 5.6, 7.8, 1.2); legs(c.s, 0, 0, T, 12, 0.65, 3.3, "y"); smd(c.s, 0, 7, T, [150, 110, 70]); smd(c.s, 0, -7, T, [150, 110, 70]); }, drv8833: (c) => { pcb(c, K.pcbBlue); chip(c.s, 0, 0, T, 4.4, 5, 1.1); legs(c.s, 0, 0, T, 8, 0.6, 2.8, "y"); }, "level-shifter": (c) => { pcb(c, K.pcbRed); for (let i = 0; i < 4; i++) chip(c.s, 0, -5 + i * 3.4, T, 2.8, 1.4, 1); },
  a4988: (c) => { pcb(c, K.green); c.s.block(0, 1, T, 5, 5, 1, K.black, M.plastic, 0.2, 0.1); for (let i = 0; i < 4; i++) c.s.block(-3 + i * 2, 1, T + 1, 1.1, 8, 6, K.can, M.brushed, 0.2, 0.2); s_bar(c.s); c.s.turn(0, -7.4, [[1.5, T], [1.5, T + 1.3], [0, T + 1.3]], 12, K.brass, M.gold); },
  uln2003: (c) => { pcb(c, K.green); const { s } = c; s.block(0, 0, T + 0.6, 19.6, 6.4, 3.4, K.black, M.plastic, 0.4, 0.4); legs(s, 0, 0, T + 0.6, 8, PITCH, 3.8, "x"); for (let i = 0; i < 4; i++) led(s, 6 + i * 2.6, -9, T, [250, 80, 70]); s.block(0, c.geo.h / 2 - 1.9, T, 14.4, 5.6, 1.6, K.white, M.plastic, 0.4, 0.3); },
  "stepper-28byj48": (c) => { const { s, geo } = c; s.block(0, 4, 17, 42, 7, 1, K.steel, M.brushed, 3.4, 0.2); can(s, 0, 4, 14, 0, 19, K.tin); s.block(0, -9.6, 1.5, 15, 6, 15, [56, 116, 214], M.plastic, 0.6, 0.5); s.turn(0, 11, [[4.6, 19], [4.6, 20.4], [2.5, 20.4], [2.5, 28], [0, 28]], 18, K.brass, M.gold); pigtails(s, geo, (i) => [(i - 2) * 2, -12, 7]); },
  "stepper-nema17": (c) => { const { s, geo } = c; for (const [z, t, col] of [[0, 9, K.can], [9, 22, K.dark], [31, 9, K.can]] as [number, number, Color][]) s.block(0, 0, z, 42, 42, t, col, z === 9 ? M.plastic : M.brushed, 4, 0.4); s.turn(0, 0, [[11, 40], [11, 42], [2.5, 42], [2.5, 60], [0, 60]], 26, K.steel, M.steel); for (const x of [-15.5, 15.5]) for (const y of [-15.5, 15.5]) s.turn(x, y, [[1.6, 40.05], [0, 40.06]], 12, K.slot, M.matte); pigtails(s, geo, (i) => [(i - 1.5) * 2, -20.6, 6]); },
  "relay-module": (c) => { pcb(c, K.pcbBlue); c.s.block(3, 0, T, 19, 15.6, 15.4, [36, 108, 214], M.plastic, 0.8, 0.6); face(c, 3, 0, T + 15.44, 18, 14.6, [36, 108, 214]); led(c.s, -13, 9, T, [250, 80, 70]); led(c.s, -13, -9, T, [90, 230, 110]); c.s.block(-13, 0, T, 4, 5, 2.2, K.white, M.plastic, 0.3, 0.2); },
  "water-pump": (c) => { const { s, geo } = c; s.cylinder([-16, 0, 12], [16, 0, 12], 11.6, 28, K.white, M.plastic, true); s.cylinder([16, 0, 12], [22.5, 0, 12], 3.6, 18, K.white, M.plastic, true); s.cylinder([4, 0, 20], [4, 0, 28], 3.4, 18, K.white, M.plastic, true); pigtails(s, geo, (i) => [-15, i ? -4 : 4, 12]); },
  "solenoid-lock": (c) => { const { s, geo } = c; s.block(-3, 0, 0, 44, 27, 2, K.steel, M.brushed, 1, 0.3); for (const x of [-22, 16]) s.block(x, 0, 2, 2, 27, 16, K.steel, M.brushed, 0.4, 0.3); s.block(-3, 0, 2, 34, 22, 15, [30, 60, 130], M.plastic, 2, 0.8); s.cylinder([16, 0, 9.5], [27, 0, 9.5], 4.6, 20, K.steel, M.steel, true); pigtails(s, geo, (i) => [-21, i ? -4 : 4, 9]); },
  "vibration-motor": (c) => { can(c.s, 0, 0, 5, 0.2, 3.2, K.can); pigtails(c.s, c.geo, (i) => [-4.4, i ? -1 : 1, 1.6]); },
  "fan-5v": (c) => { const { s, geo } = c; for (const [x, y, w, h] of [[0, 18.6, 40, 2.8], [0, -18.6, 40, 2.8], [18.6, 0, 2.8, 40], [-18.6, 0, 2.8, 40]] as const) s.block(x, y, 0, w, h, 10, K.black, M.plastic, 0.8, 0.5); for (const x of [-15.5, 15.5]) for (const y of [-15.5, 15.5]) s.block(x, y, 0, 9, 9, 10, K.black, M.plastic, 2.6, 0.5); s.slab(circle(18, 0, 0, 30), 0, 1, [44, 45, 54], M.plastic, 0.1); pigtails(s, geo, (i) => [-19, i ? -2 : 2, 3]); },
  "hc-05": (c) => { pcb(c, K.pcbBlue); const { s } = c; s.block(0, 3, T, 13, 27, 0.9, [24, 120, 74], M.pcb, 0.3, 0.1); chip(s, 0, 1, T + 0.9, 6, 6, 1); chip(s, 0, -6.6, T + 0.9, 7, 4, 1); s.block(4.4, 8, T + 0.9, 3, 5, 1, K.steel, M.steel, 0.3, 0.2); for (let i = 0; i < 4; i++) s.box([0, 11.4 + i * 1.3, T + 0.96], [5, 0.25, 0.04], K.gold, M.gold); led(s, -5, -11.5, T, [250, 80, 70]); },
  nrf24l01: (c) => { pcb(c, K.pcbBlack); chip(c.s, 1, 1, T, 4, 4, 0.9); c.s.block(1, -6, T, 9, 3.4, 2.8, K.steel, M.steel, 1.5, 0.6); for (let i = 0; i < 4; i++) c.s.box([9 + i * 1.3, 0, T + 0.05], [0.25, 6.4 - (i % 2), 0.04], K.gold, M.gold); }, "lora-sx1278": (c) => { pcb(c, K.pcbBlue); c.s.block(0, 0, T, 11, 13, 2, K.steel, M.brushed, 0.6, 0.4); }, "sd-card-module": (c) => { pcb(c, K.pcbBlue); c.s.block(9, 0, T, 22, 21, 2.6, K.steel, M.brushed, 0.6, 0.3); c.s.block(18.6, 0, T + 0.4, 9, 18, 1.4, K.dark, M.plastic, 0.6, 0.3); chip(c.s, -9, 0, T, 5, 4); },
  "dfplayer-mini": (c) => { pcb(c, K.pcbBlack); c.s.block(0, 3, T, 13, 13, 1.8, K.steel, M.brushed, 0.5, 0.3); chip(c.s, 0, -6.4, T, 9, 4); led(c.s, 5, 9.4, T, [90, 140, 255]); },
  "speaker-8ohm": (c) => { const { s, geo } = c; s.turn(0, 0, [[16, 0], [16, 9], [24, 14], [28.4, 16], [28.4, 18], [26, 18.6], [24.6, 17.6], [10, 9.6], [8, 9.8], [5, 12], [0, 13]], 48, K.dark, M.plastic, true); s.turn(0, 0, [[24.8, 17.9], [10, 10], [8, 10.1], [5, 12.4], [0, 13.4]], 44, [72, 73, 84], M.matte, true); pigtails(s, geo, (i) => [-24, i ? -4 : 4, 12]); },
  "battery-9v": (c) => { const { s, geo } = c; s.block(0, 0, 0, 26.5, 44, 17, K.dark, M.gloss, 2, 1); face(c, 0, 0, 17.04, 24, 42, K.dark, ""); s.block(0, 23, 3, 24, 4, 11, K.black, M.plastic, 1, 0.6); pigtails(s, geo, (i) => [i ? 5 : -5, 24, 8]); },
  "battery-2s-lipo": (c) => { const { s, geo } = c; for (const y of [-8.8, 8.8]) s.cylinder([-36, y, 9], [36, y, 9], 9.1, 26, [96, 78, 176], M.gloss, true); s.block(0, 0, 0, 74, 35, 9, K.black, M.plastic, 1.4, 0.8); for (const x of [-38, 38]) s.block(x, 0, 0, 5, 35, 17, K.black, M.plastic, 1, 0.6); pigtails(s, geo, (i) => [i ? 5 : -5, 16, 6]); },
  "battery-4xaa": (c) => { const { s, geo } = c; s.block(0, 0, 0, 62, 58, 8, K.black, M.plastic, 1.6, 0.8); for (let i = 0; i < 4; i++) { const y = (i - 1.5) * 14.4, f = i % 2 ? 1 : -1; s.cylinder([-25 * f, y, 8.8], [14 * f, y, 8.8], 7.1, 24, K.dark, M.gloss, true); s.cylinder([14 * f, y, 8.8], [25 * f, y, 8.8], 7.12, 24, K.brass, M.gold, true); s.cylinder([25 * f, y, 8.8], [26.6 * f, y, 8.8], 2.6, 14, K.steel, M.steel, true); } for (const x of [-29.4, 29.4]) s.block(x, 0, 0, 3.2, 58, 14, K.black, M.plastic, 0.8, 0.5); pigtails(s, geo, (i) => [i ? 5 : -5, 28, 5]); },
  "battery-18650": (c) => { const { s, geo } = c; s.block(0, 0, 0, 77, 21, 9, K.black, M.plastic, 1.4, 0.8); s.cylinder([-32.5, 0, 10.4], [32.5, 0, 10.4], 9, 28, [96, 78, 176], M.gloss, true); for (const x of [-36.4, 36.4]) s.block(x, 0, 0, 4, 21, 17, K.black, M.plastic, 1, 0.6); pigtails(s, geo, (i) => [i ? 5 : -5, 10, 5]); },
  "buck-converter-lm2596": (c) => { pcb(c, K.pcbBlue); const { s } = c; cap(s, -13, 4.6, 4, 10); cap(s, 13, 4.6, 4, 10); s.block(2.4, 0, T, 11, 11, 7, K.dark, M.matte, 2.4, 0.8); s.turn(2.4, 0, [[3.6, T + 7.02], [0, T + 7.04]], 20, K.copper, M.gold); s.block(-7, -5.6, T, 9.6, 8, 4, K.black, M.plastic, 0.4, 0.4); s.block(5, 8, T, 9, 4, 6.6, K.termBlue, M.plastic, 0.3, 0.4); s.turn(1.6, 8, [[1.1, T + 6.6], [1.1, T + 7.4], [0, T + 7.4]], 12, K.brass, M.gold); },
  "tp4056-charger": (c) => { pcb(c, K.pcbBlue); usb(c.s, -11.5, 0, "y"); so8(c.s, 2, 0); led(c.s, 9, 5, T, [250, 80, 70]); },
  "usb-5v": (c) => { const { s, geo } = c; s.block(-9, 0, 0, 25, 27, 23, K.white, M.plastic, 3, 1.4); face(c, -9, 0, 23.04, 21, 21, K.white, ""); for (const y of [-6, 6]) s.box([-22.6, y, 11], [1.8, 1.2, 3.4], K.steel, M.steel, true); s.tube(bezier([3, 0, 9], [8, 0, 9], [8, 0, 5], [12, 0, 4], 8), 1.7, 9, K.dark, M.cable); s.block(17, 0, 0, 10.6, 16, T, K.term, M.plastic, 0.6, 0.2); for (const p of Object.values(geo.pins)) way(s, p.p[0], p.p[1], p.d); },
  "breadboard-power-module": (c) => { pcb(c, K.pcbBlack); const { s } = c; s.block(-17, -9, T, 14, 9, 11, K.black, M.plastic, 0.8, 0.5); s.block(16, 8, T, 14, 14, 7, K.steel, M.brushed, 0.5, 0.4); cap(s, 0, 8, 3.2, 8); cap(s, 7, -1, 3.2, 8); s.block(-4, 0, T, 6.4, 3.6, 1.8, K.black, M.plastic, 0.3, 0.2); s.block(-12, 11, T, 8, 8, 6, K.dark, M.plastic, 0.5, 0.4); s.turn(-12, 11, [[2.6, T + 6], [2.6, T + 9], [0, T + 9]], 16, K.white, M.plastic); led(s, 7, -10, T, [90, 230, 110]); },
};
function s_bar(s: Shape) { s.block(0, 1, T + 1, 8, 8, 1.4, K.can, M.brushed, 0.2, 0.2); }
function tiny(col: Color) { return (c: Ctx) => { pcb(c, col); c.s.block(0, 2.2, T, 2.6, 2.6, 0.95, K.steel, M.steel, 0.3, 0.15); c.s.turn(0.6, 2.8, [[0.25, T + 0.96], [0, T + 0.97]], 8, K.slot, M.matte); smd(c.s, -4, 2.6, T); smd(c.s, 4, 2.6, T, [150, 110, 70]); }; }
function mq(c: Ctx) { pcb(c, K.pcbBlue); const { s } = c; so8(s, 0, -8); s.turn(0, 6, [[9.4, T], [9.4, T + 3], [8.6, T + 3.4], [8.6, T + 14], [7.4, T + 16.4], [0, T + 17]], 34, K.can, M.brushed, false); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; s.xf = mul(translate(0, 6, 0), rotZ(a)); s.box([8.66, 0, T + 9], [0.06, 0.7, 4], K.grey, M.matte); s.xf = null; } led(s, 7, -12, T, [250, 80, 70]); }
function wroom(s: Shape, x: number, y: number, w: number, h: number) { s.block(x, y, T, w, h, 0.9, K.black, M.pcb, 0.4, 0.1); s.block(x, y - 3, T + 0.9, w - 2, h - 8, 2.3, K.steel, M.brushed, 0.8, 0.4); for (let i = 0; i < 6; i++) s.box([x - w / 2 + 2.6 + i * 2.5, y + h / 2 - 3, T + 0.95], [0.3, 2.2, 0.05], K.gold, M.gold); s.box([x, y + h / 2 - 0.9, T + 0.95], [w / 2 - 2, 0.3, 0.05], K.gold, M.gold); }
function grille(s: Shape, x: number, y: number, w: number, h: number, t: number, col: Color) { s.block(x, y, T, w, h, t, col, M.plastic, 1, 0.7); const n = Math.floor((h - 4) / 2.6); for (let i = 0; i < n; i++) for (const k of [-1, 0, 1]) s.box([x + k * (w / 3.4), y + (i - (n - 1) / 2) * 2.6, T + t + 0.02], [w / 9, 0.55, 0.03], K.slot, M.matte); }
function photo(s: Shape, x: number, y: number, z: number) { s.turn(x, y, [[2.6, z], [2.6, z + 1.8], [2.4, z + 2], [0, z + 2]], 20, [214, 120, 60], M.gloss); for (let i = 0; i < 4; i++) s.box([x, y - 1.5 + i, z + 2.03], [1.7, 0.18, 0.03], K.slot, M.matte); }
function eyes(s: Shape, x: number, y: number, z: number) { s.block(x, y, z, 10, 5.8, 5, K.black, M.plastic, 0.5, 0.4); s.turn(x - 2.6, y, [[1.8, z + 5], [0, z + 6]], 14, [80, 110, 190], M.gloss); s.turn(x + 2.6, y, [[1.8, z + 5], [0, z + 6]], 14, [36, 30, 44], M.gloss); }
function pixel(s: Shape, x: number, y: number, z: number) { s.block(x, y, z, 5, 5, 1.5, K.white, M.plastic, 0.4, 0.2); s.turn(x, y, [[1.9, z + 1.52], [0, z + 1.53]], 16, K.phosphor, M.gloss); }
/** Where a servo's shaft stands: x offset and height of the horn. */
export const HORN: Record<string, [number, number]> = { "servo-sg90": [5.4, 26.6], "servo-mg996r": [10, 41.5] };
function servo(c: Ctx, w: number, d: number, h: number, ear: number, col: Color, shaft: number) {
  const { s, geo } = c, clear: Mat = M.gloss;
  s.block(0, 0, 0, w, d, h, col, clear, 0.8, 0.6); s.block(0, 0, ear, geo.w - 1, d, 2.4, col, clear, 0.8, 0.4); for (const k of [-1, 1]) s.turn(k * (geo.w / 2 - 2.6), 0, [[1.1, ear + 2.42], [0, ear + 2.43]], 12, K.slot, M.matte);
  s.turn(shaft, 0, [[d / 2 - 0.2, h], [d / 2 - 0.2, h + 3.4], [d / 2 - 0.8, h + 4], [2.4, h + 4], [2.4, h + 6], [0, h + 6]], 26, col, clear); s.turn(shaft - d * 0.62, 0, [[d * 0.24, h], [d * 0.24, h + 3.6], [0, h + 3.6]], 18, col, clear);
  pigtails(s, geo, (_, p) => [-w / 2, p[1] * 0.4, 4]);
}
function pi(c: Ctx) {
  pcb(c, K.green, 3); const { s, id } = c, five = id === "raspberry-pi-5";
  s.block(-13.2, -4, T, 15, 15, 2.4, K.steel, M.brushed, 1, 0.4); chip(s, 4, -4, T, 12, 10, 1.1); if (five) chip(s, 17, -9, T, 9, 9, 1.2); else chip(s, 18, 4, T, 9, 9, 1);
  const ports: [number, number, Color][] = five ? [[-18, 16, [210, 210, 216]], [0, 15, [48, 110, 220]], [18, 15, K.tin]] : [[-18, 16, K.tin], [0, 15, [48, 110, 220]], [18, 15, K.tin]];
  for (const [y, w, col] of ports) { s.block(35, y, T, 18, w, y === -18 && !five ? 13.6 : 15.4, K.steel, M.brushed, 0.6, 0.5); s.box([44.05, y, T + 7.6], [0.06, w / 2 - 1.4, 5.4], K.slot, M.matte); s.box([44.1, y, T + 7.6], [0.06, w / 2 - 2.4, 1], col, M.plastic); }
  usb(s, -31.6, -25.2, "x", 9, 7, 3.2); for (const x of five ? [-16.6, -3.2] : [-16.6, -3.2]) usb(s, x, -25.2, "x", 7, 7, 3.2); if (!five) s.block(11, -23, T, 7, 12, 6, K.black, M.plastic, 0.5, 0.4);
  for (const x of [-39, 19]) for (const y of [-24.5, 24.5]) s.turn(x, y, [[2.9, T + 0.04], [1.4, T + 0.05]], 18, K.gold, M.gold);
  led(s, -38, -12, T, [90, 230, 110]); led(s, -38, -15, T, [250, 80, 70]);
}
D["raspberry-pi-4"] = pi; D["raspberry-pi-5"] = pi;

/* ---------- parts on the breadboard ---------- */

/** Legs of a seated part around its middle, on the breadboard's face. */
export function legsOf(id: ComponentId): Record<string, P2[]> {
  const seat = SEATS[id]!, all = Object.values(seat.legs).flat().map(([c, r]): P2 => [c * PITCH, rowY(r)]), cx = all.reduce((s, p) => s + p[0], 0) / all.length, cy = all.reduce((s, p) => s + p[1], 0) / all.length;
  return Object.fromEntries(Object.entries(seat.legs).map(([k, v]) => [k, v.map(([c, r]): P2 => [c * PITCH - cx, rowY(r) - cy])]));
}
const BAND: Color[] = [[20, 20, 22], [120, 66, 30], [206, 40, 40], [240, 126, 30], [246, 212, 50], [52, 160, 74], [50, 90, 210], [140, 70, 190], [140, 140, 146], [244, 244, 244]];
/** Colour bands of a resistor: two digits, the multiplier, gold. */
export function bands(value: number): Color[] { if (value <= 0) return [BAND[0]!]; let e = 0, v = value; while (v >= 100) { v /= 10; e++; } while (v < 10) { v *= 10; e--; } const n = Math.round(v); return [BAND[Math.floor(n / 10) % 10]!, BAND[n % 10]!, e < 0 ? K.gold : BAND[e]!, K.gold]; }
/** The body of a small part; `leg` draws a lead down to the hole of a pin. */
function seated(s: Shape, id: ComponentId, kind: string, label = "") {
  const L = legsOf(id), wire = (pts: V3[]) => s.tube(pts, 0.28, 6, K.tin, M.steel), down = (k: string, to: V3) => { for (const [x, y] of L[k]!) wire([[x, y, -1.5], [x, y, to[2] * 0.4], to]); };
  const axial = (body: () => void, a: string, b: string) => { const p = L[a]![0]!, q = L[b]![0]!; wire([[p[0], p[1], -1.5], [p[0], p[1], 1.4], [p[0], p[1] + 0.7, 2.1], [0, 0, 2.1], [q[0], q[1] - 0.7, 2.1], [q[0], q[1], 1.4], [q[0], q[1], -1.5]]); body(); };
  const rod = (y0: number, y1: number, r: number, col: Color, m: Mat) => s.cylinder([0, y0, 2.1], [0, y1, 2.1], r, 14, col, m, true);
  switch (id) {
    case "led": case "ir-led": { const c = LED_RGB[kind] ?? [60, 40, 90]; bulb(s, 0, 0, 3.6, id === "led" ? c : [44, 34, 66]); down("A", [-1.27, 0, 4]); down("K", [1.27, 0, 4]); return; }
    case "rgb-led": bulb(s, 0, 0, 5, [238, 240, 246]); for (const k of Object.keys(L)) down(k, [L[k]![0]![0] * 0.4, 0, 5.4]); return;
    case "resistor": axial(() => { rod(-3.2, 3.2, 1.15, K.beige, M.plastic); for (const y of [-2.5, 2.5]) s.sphere([0, y, 2.1], 1.42, 14, K.beige, M.plastic); bands(Number(kind) || 220).forEach((c, i) => rod([-2.7, -1.2, 0.1, 2.3][i]! - 0.3, [-2.7, -1.2, 0.1, 2.3][i]! + 0.3, i === 0 || i === 3 ? 1.47 : 1.2, c, M.plastic)); }, "A", "B"); return;
    case "diode": axial(() => { rod(-2.6, 2.6, 1.35, K.black, M.plastic); rod(1.3, 2, 1.38, K.tin, M.steel); }, "A", "K"); return;
    case "reed-switch": axial(() => { rod(-6, 6, 1.1, [196, 224, 214], M.gloss); }, "1", "2"); return;
    case "potentiometer": s.block(0, 6.4, 0.6, 9.8, 9.8, 5.2, K.termBlue, M.plastic, 0.5, 0.5); s.turn(0, 6.4, [[3.3, 5.8], [3.3, 7], [3, 11], [0, 11]], 18, K.white, M.plastic); s.box([0, 7.8, 11.03], [0.4, 1.5, 0.04], K.violet, M.matte); for (const k of Object.keys(L)) down(k, [L[k]![0]![0], 2, 2]); return;
    case "push-button": s.block(0, 0, 0.6, 6, 6, 3.2, K.dark, M.plastic, 0.4, 0.3); s.block(0, 0, 3.8, 5.8, 5.8, 0.35, K.steel, M.brushed, 0.4, 0.1); s.turn(0, 0, [[1.75, 4.1], [1.75, 5.6], [1.4, 5.9], [0, 5.9]], 18, kind ? K.violet : K.black, M.plastic); for (const k of Object.keys(L)) for (const [x, y] of L[k]!) wire([[x, y, -1.5], [x, y, 1.6], [x * 0.9, y * 0.76, 2]]); return;
    case "slide-switch": s.block(0, 0, 0.5, 8.6, 3.8, 3.6, K.steel, M.brushed, 0.3, 0.3); s.block(1.2, 0, 4, 2, 1.6, 2.6, K.black, M.plastic, 0.2, 0.2); for (const k of Object.keys(L)) down(k, [L[k]![0]![0], 0, 1]); return;
    case "ldr": photo(s, 0, 0, 5); down("A", [-1.6, 0, 5]); down("B", [1.6, 0, 5]); return;
    case "tilt-switch": can(s, 0, 0, 2.4, 1, 9); for (const k of Object.keys(L)) down(k, [L[k]![0]![0], 0, 1.2]); return;
    case "buzzer-active": case "buzzer-passive": s.turn(0, 0, [[6, 0.4], [6, 8.8], [5.5, 9.4], [1.2, 9.4], [1.2, 8.6], [0, 8.6]], 32, K.black, M.plastic); s.box([0, -4, 9.44], [0.9, 0.2, 0.03], K.white, M.matte); s.box([0, -4, 9.45], [0.2, 0.9, 0.03], K.white, M.matte); if (id === "buzzer-active") s.box([0, 3, 9.43], [2, 1.2, 0.02], K.white, M.matte); return;
    case "capacitor": { const nf = /nF|pF/i.test(label); if (nf) { s.xf = mul(translate(0, 0, 5), rotX(Math.PI / 2)); s.slab(circle(2.6, 0, 0, 18), -0.9, 0.9, [220, 140, 60], M.gloss, 0.5); s.xf = null; } else { cap(s, 0, 0, 3.4, 11.5, 1); for (let i = -2; i <= 2; i++) { const a = i * 0.13; s.box([Math.cos(a) * 3.42, Math.sin(a) * 3.42, 6.8], [0.05, 0.24, 4.6], K.white, M.matte); } } down("A", [-1.6, 0, 1.6]); down("B", [1.6, 0, 1.6]); return; }
    case "mosfet-n": s.block(0, 0, 4, 10, 4.4, 9, K.black, M.plastic, 0.4, 0.4); s.block(0, 1.6, 4, 10, 1.3, 15.4, K.steel, M.brushed, 0.4, 0.2); for (const k of Object.keys(L)) down(k, [L[k]![0]![0], 0, 4.4]); return;
    case "ir-receiver-vs1838b": s.block(0, 0, 4, 6, 4, 7, K.black, M.plastic, 0.5, 0.5); s.xf = translate(0, -1.6, 7.4); s.sphere([0, 0, 0], 2.4, 14, K.black, M.gloss); s.xf = null; for (const k of Object.keys(L)) down(k, [L[k]![0]![0], 0, 4.4]); return;
    default: { const o = Array.from({ length: 13 }, (_, i): P2 => { const a = -0.62 + (i / 12) * (Math.PI + 1.24); return [Math.cos(a) * 2.35, Math.sin(a) * 2.35]; }); s.slab(o, 4, 8.8, K.black, M.plastic, 0.3); for (const k of Object.keys(L)) down(k, [L[k]![0]![0] * 0.5, 0, 4.4]); }
  }
}

/* ---------- breadboard, terminal block and moving bits ---------- */

function bread(s: Shape, cols: BoardSize, paint: Paint) {
  const w = boardW(cols); s.slab(rounded(w, BOARD_H, 1.6, 0, 0, 4), 0, 8.4, K.bread, M.plastic, 0.6);
  const uv = paint(`bread:${cols}`); if (uv) s.decal(0, 0, 8.44, w - 1, BOARD_H - 1, K.bread, uv, DECAL);
  s.box([0, 0, 8.46], [w / 2 - 3, 1.5, 0.02], [206, 206, 212], M.matte);
}
function block(s: Shape, n: number) { s.block(0, 0, 0, n * 5.08 + 3, 15, 2.4, K.dark, M.plastic, 1, 0.4); for (let i = 0; i < n; i++) way(s, (i - (n - 1) / 2) * 5.08, -8.4, [0, -1, 0], i === 0 ? K.violet : K.white, 2.4); s.box([0, 5.4, 2.6], [n * 2.54, 1, 0.3], K.copper, M.gold); }
const EXTRA: Record<string, (s: Shape) => void> = {
  "horn:servo-sg90": (s) => { s.slab([[-3, -3], [0, -3.4], [16, -2], [17.4, 0], [16, 2], [0, 3.4], [-3, 3]], 0, 1.6, K.white, M.plastic, 0.4); s.turn(0, 0, [[3.6, 0], [3.6, 3], [2, 3.4], [0, 3.4]], 18, K.white, M.plastic); }, "horn:servo-mg996r": (s) => { s.slab([[-4, -4], [0, -4.6], [22, -2.8], [24, 0], [22, 2.8], [0, 4.6], [-4, 4]], 0, 2.4, K.black, M.plastic, 0.5); s.turn(0, 0, [[5, 0], [5, 4], [0, 4]], 18, K.black, M.plastic); },
  blades: (s) => { s.turn(0, 0, [[7, 0], [7, 7.6], [6, 8.4], [0, 8.4]], 24, K.dark, M.plastic); for (let i = 0; i < 7; i++) { s.xf = rotZ((i / 7) * Math.PI * 2); s.quad([6.6, -2.6, 1], [16.4, -4.4, 1], [16.4, 4, 7], [6.6, 2.4, 7], [58, 60, 72], M.plastic); s.quad([6.6, 2.4, 6.9], [16.4, 4, 6.9], [16.4, -4.4, 0.9], [6.6, -2.6, 0.9], [58, 60, 72], M.plastic); s.xf = null; } },
  disc: (s) => { s.xf = rotX(Math.PI / 2); s.turn(0, 0, [[0, -3], [14, -3], [15, -2], [15, 2], [14, 3], [0, 3]], 40, K.white, M.plastic); s.box([9, 0, 3.02], [2.4, 1, 0.04], K.violet, M.matte); s.xf = null; }, pointer: (s) => { s.slab([[-3, -1.6], [15, -0.8], [15, 0.8], [-3, 1.6]], 0, 1.6, K.violet, M.plastic, 0.3); s.turn(0, 0, [[3.6, 0], [3.6, 2.6], [0, 2.6]], 16, K.violet, M.plastic); },
};

/** Moves a mesh of the rover workshop and points its print at our own atlas. */
function borrowed(id: MeshId, art: keyof typeof ROVER_ART | null, uv: Uv | null, dz: number): Float32Array {
  const a = roverMesh(id), [x, y, w, h] = art ? ROVER_ART[art] : [0, 0, 1, 1];
  for (let i = 0; i < a.length; i += STRIDE) { a[i + 2]! += dz; if (uv && a[i + 15] === 1) { a[i + 10] = uv[0] + ((a[i + 10]! * ROVER_ATLAS - x) / w) * (uv[2] - uv[0]); a[i + 11] = uv[1] + ((a[i + 11]! * ROVER_ATLAS - y) / h) * (uv[3] - uv[1]); } }
  return a;
}
/** Builds any mesh of a build scene by id. `labels` gives the text on a part, where it changes the model. */
export function buildPart(mesh: string, paint: Paint, labels: Record<string, string> = {}): Float32Array {
  if (mesh === "arduino-uno") return borrowed("uno", "uno", paint("arduino-uno"), -UNO_DROP);
  if (mesh === "l298n") return borrowed("driver", "driver", paint("l298n"), -UNO_DROP);
  if (mesh === "laptop") return borrowed("laptop", "keys", paint("laptop"), 0);
  if (mesh === "motor") return borrowed("motorA", null, null, 0);
  if (mesh === "wheel" || mesh === "bench" || mesh === "bundle" || mesh === "cable" || mesh === "usbPlug") return borrowed(mesh, null, null, 0);
  const s = new Shape();
  if (mesh.startsWith("bread:")) bread(s, Number(mesh.slice(6)) as BoardSize, paint);
  else if (mesh.startsWith("block:")) block(s, Number(mesh.slice(6)));
  else if (mesh.endsWith("#lit")) lit(s, mesh, paint);
  else if (EXTRA[mesh]) EXTRA[mesh]!(s);
  else {
    const { id, kind, loose } = baseOf(mesh);
    if (loose) { const g = looseGeo(id); s.block(0, 0, 0, g.w, g.h, 2.6, K.dark, M.plastic, 1.4, 0.5); pigtails(s, g, (_, p) => [p[0] * 0.6, -g.h / 2, 1.8]); s.xf = translate(0, 0, 2.6); const inner = new Shape(); seated(inner, id, kind, labels[mesh]); s.xf = null; const d = inner.data; for (let i = 0; i < d.length; i += STRIDE) d[i + 2]! = Math.max(2.4, d[i + 2]! + 2.6); s.data = s.data.concat(d); }
    else if (SEATS[id]) seated(s, id, kind, labels[mesh]);
    else { const c: Ctx = { s, geo: geoOf(id), id, kind, paint, name: mesh }; (D[id] ?? ((x: Ctx) => pcb(x, hex(COMPONENTS[id].draw.color))))(c); }
  }
  return s.toArray();
}
const hex = (h: string): Color => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
/** Screens that light up when the build runs: centre, height above the table and size, matching the dark faces above. */
export const SCREENS: Partial<Record<ComponentId, [x: number, y: number, z: number, w: number, h: number]>> = {
  "lcd-1602-i2c": [3, 0, T + 7.8, 64, 14.6], "oled-ssd1306": [0, -0.8, T + 1.6, 22.4, 11.6], "tft-st7735": [5, 0, T + 2.5, 35, 28], "e-paper-2in9": [5, 0, T + 1.2, 67, 29], "tm1637-display": [-3, 0, T + 7.1, 29, 13], "max7219-matrix": [0, 0, T + 7.1, 31, 31],
};
function lit(s: Shape, mesh: string, paint: Paint) { const id = mesh.slice(0, -4) as ComponentId, q = SCREENS[id], uv = paint(mesh); if (q && uv) s.decal(q[0], q[1], q[2], q[3], q[4], [0, 0, 0], uv, id === "e-paper-2in9" ? DECAL : LIT); }
