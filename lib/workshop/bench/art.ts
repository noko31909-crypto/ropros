/** Paints what is printed on the parts of one build: pin names, the breadboard's grid, screens. Packed into a single atlas per build. */
import { COMPONENTS } from "../../hardware/components.ts";
import type { ComponentId } from "../../hardware/ids.ts";
import type { Kit } from "../gl.ts";
import { MONO, SANS, canvas, rr, type Ctx } from "../paint.ts";
import { atlas as roverAtlas, floor, mat, screen } from "../rover/art.ts";
import { ART as ROVER_ART } from "../rover/meshes.ts";
import { BOARD_H, RAIL_Y, ROWS, SEATS, boardW, colX, geoOf, railHole, rowY, type BoardSize } from "./geo.ts";
import { SCREENS, baseOf, buildPart, type Paint, type Uv } from "./meshes.ts";
import type { Plan } from "./plan.ts";

const SIZE = 2048;
type Region = { name: string; w: number; h: number; x: number; y: number };
export type Pack = { s: number; regions: Map<string, Region> };

/** The printed areas a build needs, in millimetres. */
export function regionsOf(meshes: Iterable<string>): { name: string; w: number; h: number }[] {
  const out: { name: string; w: number; h: number }[] = [{ name: "laptop", w: 60, h: 11.5 }];
  for (const m of new Set(meshes)) {
    if (m.startsWith("bread:")) { out.push({ name: m, w: boardW(Number(m.slice(6)) as BoardSize) - 1, h: BOARD_H - 1 }); continue; }
    if (m.startsWith("block:") || m.includes("/loose")) continue;
    const { id } = baseOf(m);
    if (SEATS[id]) continue;
    if (id === "arduino-uno") out.push({ name: m, w: 68.6, h: 53.4 }); else if (id === "l298n") out.push({ name: m, w: 43, h: 43 });
    else if (id === "keypad-4x4") out.push({ name: m, w: 68, h: 73 }); else if (id === "battery-9v") out.push({ name: m, w: 24, h: 42 }); else if (id === "usb-5v") out.push({ name: m, w: 21, h: 21 });
    else { const g = geoOf(id); out.push({ name: m, w: g.w - 0.4, h: g.h - 0.4 }); }
    const q = SCREENS[id]; if (q) out.push({ name: `${m}#off`, w: q[3], h: q[4] }, { name: `${m}#lit`, w: q[3], h: q[4] });
    if (id === "relay-module") out.push({ name: `${m}#off`, w: 18, h: 14.6 });
  }
  return out;
}
/** Shelves of regions at the largest scale that fits. */
export function pack(list: { name: string; w: number; h: number }[], size = SIZE): Pack {
  const sorted = [...list].sort((a, b) => b.h - a.h);
  for (let s = 18; s > 3; s *= 0.95) {
    const regions = new Map<string, Region>(); let x = 0, y = 0, row = 0, ok = true;
    for (const r of sorted) {
      const w = Math.ceil(r.w * s) + 6, h = Math.ceil(r.h * s) + 6;
      if (x + w > size) { x = 0; y += row; row = 0; }
      if (w > size || y + h > size) { ok = false; break; }
      regions.set(r.name, { name: r.name, w: r.w, h: r.h, x: x + 3, y: y + 3 }); x += w; row = Math.max(row, h);
    }
    if (ok) return { s, regions };
  }
  return { s: 1, regions: new Map() };
}

/** Drawing in millimetres around a region's middle, y up. */
class Pen {
  private x: Ctx; private r: Region; private s: number;
  constructor(x: Ctx, r: Region, s: number) { this.x = x; this.r = r; this.s = s; }
  private X(v: number) { return this.r.x + (this.r.w / 2 + v) * this.s; }
  private Y(v: number) { return this.r.y + (this.r.h / 2 - v) * this.s; }
  text(t: string, x: number, y: number, size: number, col = "#f3f3f6", rot = 0, align: CanvasTextAlign = "center", font = SANS, weight = 600) { const c = this.x; c.save(); c.translate(this.X(x), this.Y(y)); c.rotate(-rot); c.fillStyle = col; c.textAlign = align; c.textBaseline = "middle"; c.font = `${weight} ${size * this.s}px ${font}`; c.fillText(t, 0, 0); c.restore(); }
  rect(x: number, y: number, w: number, h: number, col: string, r = 0) { const c = this.x; c.fillStyle = col; rr(c, this.X(x - w / 2), this.Y(y + h / 2), w * this.s, h * this.s, r * this.s); c.fill(); }
  line(pts: [number, number][], w: number, col: string) { const c = this.x; c.strokeStyle = col; c.lineWidth = w * this.s; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(this.X(a), this.Y(b)) : c.moveTo(this.X(a), this.Y(b)))); c.stroke(); }
  ring(x: number, y: number, r: number, w: number, col: string, fill = false) { const c = this.x; c.beginPath(); c.arc(this.X(x), this.Y(y), r * this.s, 0, Math.PI * 2); if (fill) { c.fillStyle = col; c.fill(); } else { c.strokeStyle = col; c.lineWidth = w * this.s; c.stroke(); } }
  image(src: HTMLCanvasElement, q: readonly [number, number, number, number]) { this.x.drawImage(src, q[0], q[1], q[2], q[3], this.r.x, this.r.y, this.r.w * this.s, this.r.h * this.s); }
}

const TAG: Partial<Record<ComponentId, string>> = {
  "esp32-devkit": "ESP32", "esp8266-nodemcu": "NodeMCU", "arduino-nano": "NANO", "raspberry-pi-pico": "Pico", "raspberry-pi-4": "Raspberry Pi 4", "raspberry-pi-5": "Raspberry Pi 5", "soil-moisture-capacitive": "SOIL v1.2", "lcd-1602-i2c": "LCD 1602 I2C", "oled-ssd1306": "OLED", "ws2812b-ring": "", "pir-hc-sr501": "HC-SR501", "ldr-module": "LDR", "sound-sensor": "KY-038", "flame-sensor": "KY-026", "ir-obstacle": "FC-51", "touch-ttp223": "TTP223",
  "relay-module": "RELAY", "level-shifter": "LV  HV", "breadboard-power-module": "MB102", "buck-converter-lm2596": "LM2596", joystick: "KY-023", "rotary-encoder": "KY-040", "water-level": "WATER", "rain-sensor": "RAIN", "sd-card-module": "SD", "mq2-gas": "MQ-2", "mq135-air": "MQ-135", "line-sensor-array": "LINE ×5", "e-paper-2in9": "2.9″", "rtc-ds3231": "DS3231", "neo-6m-gps": "NEO-6M", "tm1637-display": "TM1637", "max7219-matrix": "MAX7219", "hx711-load-cell": "HX711", "gy-271-compass": "GY-271", "dfplayer-mini": "DFPlayer", "lora-sx1278": "SX1278", "tp4056-charger": "TP4056",
};
/** The printed names of a board's pins, beside each pin, and the board's own name. */
function silk(p: Pen, id: ComponentId) {
  const g = geoOf(id), def = COMPONENTS[id], Q = Math.PI / 2, pi = id.startsWith("raspberry-pi-") && id !== "raspberry-pi-pico", used = new Set(def.pins.map((x) => x.side));
  if (!pi) for (const d of def.pins) {
    const a = g.pins[d.id]!, flat = d.side === "top" || d.side === "bottom", dense = flat && a.joint === "pin", k = d.side === "top" || d.side === "right" ? -1 : 1, short = d.id.replace(/^GPIO/, "").replace(/^(GND|5V|3V3|VIN|RST|RESET)_?\d$/, "$1"), gap = a.joint === "term" ? 9.6 : 1.9;
    if (flat) p.text(short, a.p[0], a.p[1] + k * gap, dense ? 1.45 : 1.8, "#f3f3f6", dense && short.length > 1 ? Q : 0, dense && short.length > 1 ? (k > 0 ? "left" : "right") : "center", MONO); else p.text(short, a.p[0] + k * gap, a.p[1], 1.45, "#f3f3f6", 0, k > 0 ? "left" : "right", MONO);
  } else { p.text("GPIO", 6, 17.6, 2, "#dff2e4"); p.text("1", g.pins["3V3"]!.p[0], 20.6, 1.6, "#fff", 0, "center", MONO); p.text("2", g.pins["5V"]!.p[0] - 2.4, 26.6, 1.4, "#fff", 0, "center", MONO); }
  const tag = TAG[id] ?? def.name.split(/[ (/]/)[0]!, y = used.has("bottom") ? g.h / 2 - 2 : used.has("top") ? -g.h / 2 + 2.4 : g.h / 2 - 2;
  if (pi) p.text(tag, 2, -14.4, 2.8, "#eaf6ec"); else if (tag && g.w > 13) p.text(tag, 0, id === "esp32-devkit" || id === "esp8266-nodemcu" ? -2 : y, Math.min(2.8, (g.w - 4) / (tag.length * 0.62)), "#ffffff");
  for (const x of [-1, 1]) for (const yy of [-1, 1]) if (g.w > 24 && g.h > 19 && !pi) p.ring(x * (g.w / 2 - 2.2), yy * (g.h / 2 - 2.2), 1.3, 0.5, "rgba(255,255,255,.55)");
}
function breadPrint(p: Pen, cols: BoardSize) {
  for (const r of ROWS) for (let c = 1; c <= cols; c++) { p.rect(colX(cols, c), rowY(r), 1.25, 1.25, "#c3c4cd", 0.2); p.rect(colX(cols, c), rowY(r), 0.8, 0.8, "#33343d", 0.1); }
  for (const [r, y] of Object.entries(RAIL_Y)) for (let c = 1; c <= cols; c++) if (railHole(cols, c)) { p.rect(colX(cols, c), y, 1.25, 1.25, "#c3c4cd", 0.2); p.rect(colX(cols, c), y, 0.8, 0.8, "#33343d", 0.1); void r; }
  const x0 = colX(cols, 1), x1 = colX(cols, cols);
  for (const s of [-1, 1]) { p.line([[x0, s * 24.9], [x1, s * 24.9]], 0.45, "#d8343c"); p.line([[x0, s * 18.8], [x1, s * 18.8]], 0.45, "#2f62d6"); for (const x of [x0 - 1.9, x1 + 1.9]) { p.text("+", x, s * 23.1, 3, "#d8343c"); p.text("−", x, s * 20.56, 3, "#2f62d6"); } }
  for (let c = 1; c <= cols; c++) if (c === 1 || c % 5 === 0) for (const y of [16.3, -16.3]) p.text(String(c), colX(cols, c), y, 1.75, "#5d5e6b", 0, "center", MONO);
  for (const r of ROWS) for (const x of [x0 - 2.6, x1 + 2.6]) p.text(r, x, rowY(r), 1.75, "#5d5e6b", 0, "center", MONO);
}
const SEG: Record<string, string> = { "1": "bc", "2": "abged", "3": "abgcd", "0": "abcdef", "8": "abcdefg" };
function digit(p: Pen, ch: string, x: number, y: number, w: number, h: number, on: string, off: string) {
  const a = w / 2, b = h / 2, L: Record<string, [number, number][]> = { a: [[-a, b], [a, b]], b: [[a, b], [a, 0]], c: [[a, 0], [a, -b]], d: [[-a, -b], [a, -b]], e: [[-a, 0], [-a, -b]], f: [[-a, b], [-a, 0]], g: [[-a, 0], [a, 0]] };
  for (const k of "abcdefg") p.line(L[k]!.map(([u, v]) => [x + u * 0.86, y + v * 0.9]), 0.85, SEG[ch]?.includes(k) ? on : off);
}
function screenPrint(p: Pen, id: ComponentId, lit: boolean, w: number, h: number) {
  const say = (a: string, b: string, s: number, c: string, d = c) => { p.text(a, 0, h * 0.2, s, c, 0, "center", MONO); p.text(b, 0, -h * 0.24, s, d, 0, "center", MONO); };
  if (id === "lcd-1602-i2c") { p.rect(0, 0, w, h, lit ? "#b9dc3c" : "#6d8a1c"); for (let r = 0; r < 2; r++) for (let c = 0; c < 16; c++) p.rect((c - 7.5) * (w / 16.6), (0.5 - r) * 6.4, 3.1, 5.4, lit ? "rgba(30,50,0,.09)" : "rgba(20,30,0,.14)"); if (lit) ["ropros", "ready"].forEach((t, r) => [...t].forEach((ch, c) => p.text(ch, (c - 7.5) * (w / 16.6), (0.5 - r) * 6.4, 5, "#1c2b05", 0, "center", MONO, 700))); }
  else if (id === "oled-ssd1306") { p.rect(0, 0, w, h, "#07080c"); if (lit) { p.text("ropros", 0, 2.2, 4, "#bfefff", 0, "center", SANS); p.rect(0, -2.8, w - 5, 1.6, "#12344a"); p.rect(-3, -2.8, w - 11, 1.6, "#8fe3ff"); } }
  else if (id === "tft-st7735") { p.rect(0, 0, w, h, lit ? "#1b1a2e" : "#08090d"); if (lit) { say("ropros", "ready", 5.4, "#c9b8ff", "#2ee6c9"); } }
  else if (id === "e-paper-2in9") { p.rect(0, 0, w, h, "#e9e9e4"); if (lit) { p.text("ropros", -w / 2 + 5, 4, 9, "#16161a", 0, "left"); p.line([[-w / 2 + 5, -3], [w / 2 - 5, -3]], 0.5, "#16161a"); p.text("ready", -w / 2 + 5, -8.4, 5, "#16161a", 0, "left", MONO); } }
  else if (id === "tm1637-display") { p.rect(0, 0, w, h, "#121216"); const on = lit ? "#ff4338" : "#2b1d1f"; [..."1230"].forEach((c, i) => digit(p, c, [-10.4, -4.2, 4.2, 10.4][i]!, 0, 4, 8.4, on, "#231d20")); for (const y of [-1.8, 1.8]) p.ring(0, y, 0.6, 0, on, true); }
  else if (id === "max7219-matrix") { p.rect(0, 0, w, h, "#16161b"); const heart = ["01100110", "11111111", "11111111", "11111111", "01111110", "00111100", "00011000", "00000000"]; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) p.ring((c - 3.5) * 3.8, (3.5 - r) * 3.8, 1.45, 0, lit && heart[r]![c] === "1" ? "#ff4038" : "#4a2a2d", true); }
}

/** Everything the renderer needs to draw one build. */
export function benchKit(plan: Plan, labels: Record<string, string>): Kit {
  const p = pack(regionsOf(plan.items.map((i) => i.mesh)));
  const paint: Paint = (name) => { const r = p.regions.get(name); return r ? ([r.x / SIZE, r.y / SIZE, (r.x + r.w * p.s) / SIZE, (r.y + r.h * p.s) / SIZE] as Uv) : null; };
  const draw = (): HTMLCanvasElement => {
    const [c, x] = canvas(SIZE, SIZE);
    if (!x) return c;
    const rover = roverAtlas();
    for (const r of p.regions.values()) {
      const pen = new Pen(x, r, p.s), [mesh, part] = r.name.split("#") as [string, string?];
      x.save(); x.beginPath(); x.rect(r.x - 1, r.y - 1, r.w * p.s + 2, r.h * p.s + 2); x.clip();
      if (mesh === "laptop") pen.image(rover, ROVER_ART.keys);
      else if (mesh.startsWith("bread:")) breadPrint(pen, Number(mesh.slice(6)) as BoardSize);
      else {
        const { id } = baseOf(mesh);
        if (id === "relay-module" && part) { pen.text("SONGLE", 0, 4, 2.4, "#eaf1ff"); pen.text("SRD-05VDC-SL-C", 0, 0, 1.7, "#eaf1ff", 0, "center", MONO); pen.text("10A 250VAC", 0, -3.6, 1.7, "#eaf1ff", 0, "center", MONO); }
        else if (part) screenPrint(pen, id, part === "lit", r.w, r.h);
        else if (id === "arduino-uno") pen.image(rover, ROVER_ART.uno); else if (id === "l298n") pen.image(rover, ROVER_ART.driver);
        else if (id === "keypad-4x4") ["123A", "456B", "789C", "*0#D"].forEach((row, j) => [...row].forEach((ch, i) => pen.text(ch, (i - 1.5) * 15.6, (1.5 - j) * 15.6, 6, "#ffffff")));
        else if (id === "battery-9v") { pen.rect(0, -9, 24, 20, "#a78bfa"); pen.text("9V", 0, -9, 11, "#17161f"); pen.text("+", -6, 17, 5, "#fff"); pen.text("−", 6, 17, 5, "#fff"); }
        else if (id === "usb-5v") { pen.text("5 V", 0, 2, 7, "#3c3d49"); pen.text("USB", 0, -5.4, 3, "#77788a"); }
        else { silk(pen, id); if (id === "rc522-rfid") for (let i = 0; i < 5; i++) pen.line([[-6 + i, -10 + i], [26 - i, -10 + i], [26 - i, 14 - i], [-6 + i, 14 - i], [-6 + i, -10 + i]], 0.5, "rgba(230,240,255,.65)"); if (id === "touch-ttp223") { pen.ring(0, 2, 6, 0.6, "#fff"); pen.ring(0, 2, 3.6, 0.6, "#fff"); } }
      }
      x.restore();
    }
    return c;
  };
  return { build: (id) => buildPart(id, paint, labels), ground: ["bench"], atlas: draw, mat, floor, screen: { w: 1024, h: 640, draw: screen } };
}
