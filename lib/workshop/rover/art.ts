/** Painted textures of the rover scene: board prints, the cutting mat, the test floor and the laptop's screen. */
import { MONO, SANS, canvas, regionOf, rr } from "../paint.ts";
import { ARENA, ART, ATLAS, BENCH } from "./meshes.ts";

export function atlas(): HTMLCanvasElement {
  const [c, x] = canvas(ATLAS, ATLAS);
  if (!x) return c;
  const region = regionOf(ART), Q = Math.PI / 2;
  region(x, "uno", 20, (t) => {
    const at = (bx: number, by: number): [number, number] => [bx - 34.29, by - 26.67];
    const trace = "rgba(150,214,240,.20)";
    for (let i = 0; i < 14; i++) { const [a, b] = at(29 + i * 2.6, 47.6); t.line([[a, b], [a, b - 3 - (i % 4)], [a - 4, b - 7 - (i % 4)], [a - 4, b - 16 + (i % 3) * 2]], 0.3, trace); }
    for (let i = 0; i < 12; i++) { const [a, b] = at(30 + i * 2.9, 5.4); t.line([[a, b], [a, b + 2 + (i % 3) * 0.7]], 0.3, trace); }
    for (let i = 0; i < 5; i++) { const [a, b] = at(24, 19 + i * 1.4); t.line([[a, b], [a + 9, b], [a + 12, b + 3], [a + 30 - i * 2, b + 3]], 0.3, trace); }
    for (const [bx, by] of [[13.97, 2.54], [15.24, 50.8], [66.04, 7.62], [66.04, 35.56]] as const) { const [a, b] = at(bx, by); t.ring(a, b, 1.9, 0.7, "#d9dde4"); }
    const label = (s: string, bx: number, by: number) => { const [a, b] = at(bx, by); t.text(s, a, b, 1.45, Q, "#fff", "center", MONO); };
    ["SCL", "SDA", "AREF", "GND", "13", "12", "~11", "~10", "~9", "8"].forEach((s, i) => label(s, 18.796 + 2.54 * i, 47.2));
    ["7", "~6", "~5", "4", "~3", "2", "1", "0"].forEach((s, i) => label(s, 45.72 + 2.54 * i, 47.2));
    ["", "IOREF", "RESET", "3V3", "5V", "GND", "GND", "VIN"].forEach((s, i) => label(s, 27.94 + 2.54 * i, 5.8));
    ["A0", "A1", "A2", "A3", "A4", "A5"].forEach((s, i) => label(s, 50.8 + 2.54 * i, 5.8));
    const say = (s: string, bx: number, by: number, size: number, col = "#fff") => { const [a, b] = at(bx, by); t.text(s, a, b, size, 0, col); };
    say("DIGITAL (PWM ~)", 46, 44.4, 1.7); say("POWER", 36, 8, 1.4); say("ANALOG IN", 57, 8, 1.4); say("UNO R3", 47, 32, 5.4); say("ATmega328P · 5 V · 16 MHz", 47, 27.6, 1.5, "#d8f0fa");
    say("ON", 63.2, 38.8, 1.4); say("L", 25, 43.4, 1.4); say("TX", 25, 38.8, 1.4); say("RX", 25, 35.8, 1.4); say("RESET", 7.6, 52, 1.1); say("ICSP", 64.6, 33, 1.1);
  });
  region(x, "driver", 15.25, (t) => {
    const w = "#fff";
    t.text("OUT1", -2.5, 12.6, 1.5, 0, w); t.text("OUT2", 3.2, 12.6, 1.5, 0, w); t.text("OUT4", -2.5, -12.6, 1.5, 0, w); t.text("OUT3", 3.2, -12.6, 1.5, 0, w);
    t.text("12V", -12, 14.9, 1.4, 0, w); t.text("GND", -12.2, 12, 1.4, 0, w); t.text("5V", -10.6, 7.2, 1.4, 0, w);
    ["ENA", "IN1", "IN2", "IN3", "IN4", "ENB"].forEach((s, i) => t.text(s, -15, -1.8 - 2.54 * i, 1.35, 0, w, "center", MONO));
    t.text("L298N", 5, 5.4, 2.4, Q, w); for (const [a, b] of [[-18.5, 18.5], [18.5, 18.5], [18.5, -18.5], [-18.5, -18.5]] as const) t.ring(a, b, 1.9, 0.6, "#e6c4c4");
    for (let i = 0; i < 6; i++) t.line([[-13, -1.8 - 2.54 * i], [-9 + i, -1.8 - 2.2 * i], [2, -4 + i * 1.6]], 0.35, "rgba(255,190,190,.18)");
  });
  region(x, "sensor", 20, (t) => {
    ["GND", "ECHO", "TRIG", "VCC"].forEach((s, i) => t.text(s, (i - 1.5) * 4, 7.4, 1.5, 0, "#fff", "center", MONO)); t.text("HC-SR04", 0, -8.2, 2, 0, "#fff"); t.text("T", -21, 0, 2, 0, "#fff"); t.text("R", 21, 0, 2, 0, "#fff");
    for (const a of [-20.4, 20.4]) for (const b of [-8, 8]) t.ring(a, b, 1.5, 0.5, "#cdd9ea");
  });
  region(x, "battery", 10, (t) => {
    const [ox, oy, w, h] = ART.battery;
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
    const g = x.createLinearGradient(ox, oy, ox + w, oy); g.addColorStop(0, "#5b3fc0"); g.addColorStop(1, "#8f74f2");
    x.fillStyle = g; rr(x, ox + 4, oy + 4, w - 8, h - 8, 24); x.fill();
    x.fillStyle = "rgba(255,255,255,.13)"; x.beginPath(); x.moveTo(ox + w * 0.6, oy + 4); x.lineTo(ox + w * 0.76, oy + 4); x.lineTo(ox + w * 0.62, oy + h - 4); x.lineTo(ox + w * 0.46, oy + h - 4); x.fill(); x.restore();
    t.text("7.4 V", -31, 4.2, 9.6, 0, "#fff"); t.text("2S LiPo · 2200 mAh", -24, -7, 4, 0, "#efe9ff"); t.text("+", 45, 8, 8, 0, "#fff"); t.text("ropros", 32, -8, 5, 0, "rgba(255,255,255,.85)");
  });
  region(x, "usb", 20, (t) => { t.text("USB", 0, 0, 4, 0, "#fff"); });
  region(x, "deck", 20, (t) => { t.text("ropros", 0, 0, 7, 0, "rgba(70,46,160,.9)"); });
  region(x, "carton", 5, (t) => {
    t.text("ropros", -28, 24, 17, 0, "#6d4d25"); t.box(0, 0, 134, 78, 1.4, "rgba(109,77,37,.55)"); t.text("ROVER 4WD", -32, 2, 9, 0, "#6d4d25"); t.text("↑ ↑", 48, 18, 26, 0, "#6d4d25");
    for (let i = 0; i < 26; i++) t.line([[-60 + i * 2.6, -14], [-60 + i * 2.6, -30]], 0.5 + ((i * 7) % 5) * 0.25, "#5c401e");
  });
  region(x, "can", 5, (t) => {
    const [ox, oy, w, h] = ART.can; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = "#1fa892"; x.fillRect(ox, oy, w, h); x.fillStyle = "#f6f4ff"; x.fillRect(ox, oy + h * 0.3, w, h * 0.42); x.restore();
    for (const a of [-60, 0, 60]) { t.text("ECHO", a, 0.8, 9, 0, "#0f5d51"); t.text("40 kHz", a, 12.6, 4, 0, "#fff"); }
  });
  region(x, "books", 5, () => undefined);
  region(x, "keys", 4, (t) => {
    const [ox, oy, w, h] = ART.keys; x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
    const rows = [13, 13, 12, 11], rh = h / 5;
    rows.forEach((n, r) => { for (let i = 0; i < n; i++) { const kw = w / n; x.fillStyle = "#30303a"; rr(x, ox + i * kw + 3, oy + r * rh + 3, kw - 6, rh - 6, 6); x.fill(); } });
    x.fillStyle = "#30303a"; rr(x, ox + w * 0.24, oy + 4 * rh + 3, w * 0.48, rh - 6, 6); x.fill(); x.restore(); void t;
  });
  return c;
}

/** Violet cutting mat, a square texture stretched over the mat's own proportions. */
export function mat(size: number): HTMLCanvasElement {
  const W = BENCH.w - 8, H = BENCH.h - 8, [c, x] = canvas(size, size);
  if (!x) return c;
  const sx = size / W, sy = size / H;
  x.fillStyle = "#3c3b57"; x.fillRect(0, 0, size, size);
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.75);
  g.addColorStop(0, "rgba(255,255,255,.09)"); g.addColorStop(1, "rgba(28,16,84,.16)"); x.fillStyle = g; x.fillRect(0, 0, size, size);
  const mx = (W % 10) / 2 + 20, my = (H % 10) / 2 + 20;
  const text = (s: string, a: number, b: number) => { x.save(); x.translate(a * sx, b * sy); x.scale(sx, sy); x.fillText(s, 0, 0); x.restore(); };
  x.textAlign = "center"; x.textBaseline = "middle"; x.font = `600 7px ${MONO}`;
  for (let i = 0; mx + i * 10 <= W - mx + 0.1; i++) { const big = i % 5 === 0; x.fillStyle = big ? "rgba(255,255,255,.46)" : "rgba(255,255,255,.14)"; x.fillRect((mx + i * 10) * sx, my * sy, (big ? 0.55 : 0.35) * sx, (H - 2 * my) * sy); if (big) { x.fillStyle = "rgba(255,255,255,.85)"; text(String(i), mx + i * 10, H - my / 2); } }
  for (let i = 0; my + i * 10 <= H - my + 0.1; i++) { const big = i % 5 === 0; x.fillStyle = big ? "rgba(255,255,255,.46)" : "rgba(255,255,255,.14)"; x.fillRect(mx * sx, (H - my - i * 10) * sy, (W - 2 * mx) * sx, (big ? 0.55 : 0.35) * sy); if (big) { x.fillStyle = "rgba(255,255,255,.85)"; text(String(i), mx / 2, H - my - i * 10); } }
  x.font = `700 11px ${SANS}`; x.textAlign = "right"; x.fillStyle = "rgba(255,255,255,.55)"; text("ropros", W - mx - 4, my - 9);
  return c;
}

/** The test floor: pale tiles with a violet border and a start box. */
export function floor(w: number): HTMLCanvasElement {
  const h = Math.round((w * ARENA.h) / ARENA.w), [c, x] = canvas(w, h);
  if (!x) return c;
  const s = w / ARENA.w;
  x.fillStyle = "#cfcbe0"; x.fillRect(0, 0, w, h);
  for (let i = 0; i * 100 < ARENA.w; i++) for (let j = 0; j * 100 < ARENA.h; j++) if ((i + j) % 2) { x.fillStyle = "rgba(70,58,140,.10)"; x.fillRect(i * 100 * s, j * 100 * s, 100 * s, 100 * s); }
  x.fillStyle = "rgba(70,58,140,.34)";
  for (let a = 0; a <= ARENA.w; a += 500) x.fillRect(a * s, 0, 3 * s, h);
  for (let b = 100; b <= ARENA.h; b += 500) x.fillRect(0, b * s, w, 3 * s);
  x.strokeStyle = "#8b7dd6"; x.lineWidth = 14 * s; x.strokeRect(34 * s, 34 * s, w - 68 * s, h - 68 * s);
  x.strokeStyle = "#0f8f7b"; x.lineWidth = 11 * s; x.setLineDash([44 * s, 26 * s]); x.strokeRect(240 * s, h / 2 - 160 * s, 320 * s, 320 * s); x.setLineDash([]);
  x.fillStyle = "#0f8f7b"; x.font = `700 54px ${SANS}`; x.save(); x.scale(s, s); x.textAlign = "center"; x.fillText("START", 400, ARENA.h / 2 + 225); x.restore();
  x.fillStyle = "rgba(70,58,140,.26)"; x.font = `700 ${270 * s}px ${SANS}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("ropros", w * 0.55, h / 2);
  return c;
}

/** The laptop: file name on the first line, status on the second, then code or serial lines. */
export function screen(c: HTMLCanvasElement, text: string) {
  const x = c.getContext("2d");
  if (!x) return;
  const [file = "", status = "", ...lines] = text.split("\n"), W = c.width, H = c.height;
  x.fillStyle = "#17161f"; x.fillRect(0, 0, W, H); x.fillStyle = "#24222f"; x.fillRect(0, 0, W, 62); x.fillStyle = "#a78bfa"; x.fillRect(0, H - 54, W, 54);
  x.textBaseline = "middle"; x.textAlign = "left"; x.fillStyle = "#f4f4f6"; x.font = `600 30px ${SANS}`; x.fillText(file, 30, 32); x.fillStyle = "#17161f"; x.fillText(status, 30, H - 26);
  x.font = `500 27px ${MONO}`;
  lines.slice(-12).forEach((l, i) => { x.fillStyle = l.startsWith("//") ? "#8f8f9c" : l.startsWith("#") ? "#2ee6c9" : "#d9d3f2"; x.fillText(l.replace(/^#(?=[A-Z0-9])/, ""), 30, 100 + i * 41); });
}
