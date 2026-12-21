/** Canvas textures for the workshop: printed boards, the bench mat, the test floor and the multimeter screen. */
import { ARENA, ART, ATLAS, BENCH } from "./meshes.ts";
import { BOARD_LEFT, BOARD_RIGHT, DRV_LEFT, DRV_RIGHT } from "./car.ts";
import { COURSE } from "./drive.ts";

const SANS = "'IBM Plex Sans', system-ui, -apple-system, 'Segoe UI', sans-serif";
const MONO = "'JetBrains Mono', ui-monospace, monospace";
type Ctx = CanvasRenderingContext2D;

function canvas(w: number, h: number): [HTMLCanvasElement, Ctx | null] {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")];
}
const rr = (x: Ctx, a: number, b: number, w: number, h: number, r: number) => { x.beginPath(); if (typeof x.roundRect === "function") x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); };

/** Draws into an atlas region with the origin at its centre and `s` pixels per millimetre, y up. */
function region(x: Ctx, k: keyof typeof ART, s: number, draw: (t: { line: (pts: [number, number][], w: number, col: string) => void; text: (str: string, px: number, py: number, size: number, rot?: number, col?: string, align?: CanvasTextAlign, font?: string) => void; ring: (px: number, py: number, r: number, w: number, col: string) => void; box: (px: number, py: number, w: number, h: number, lw: number, col: string) => void }) => void) {
  const [ox, oy, w, h] = ART[k];
  x.save(); x.beginPath(); x.rect(ox, oy, w, h); x.clip(); x.translate(ox + w / 2, oy + h / 2);
  draw({
    line: (pts, lw, col) => { x.strokeStyle = col; x.lineWidth = lw * s; x.lineJoin = "round"; x.lineCap = "round"; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a * s, -b * s) : x.moveTo(a * s, -b * s))); x.stroke(); },
    text: (str, px, py, size, rot = 0, col = "#f1f1f5", align = "center", font = SANS) => { x.save(); x.translate(px * s, -py * s); x.rotate(-rot); x.fillStyle = col; x.textAlign = align; x.textBaseline = "middle"; x.font = `600 ${size * s}px ${font}`; x.fillText(str, 0, 0); x.restore(); },
    ring: (px, py, r, lw, col) => { x.strokeStyle = col; x.lineWidth = lw * s; x.beginPath(); x.arc(px * s, -py * s, r * s, 0, Math.PI * 2); x.stroke(); },
    box: (px, py, bw, bh, lw, col) => { x.strokeStyle = col; x.lineWidth = lw * s; x.strokeRect((px - bw / 2) * s, (-py - bh / 2) * s, bw * s, bh * s); },
  });
  x.restore();
}

export function atlasCanvas(): HTMLCanvasElement {
  const [c, x] = canvas(ATLAS, ATLAS);
  if (!x) return c;
  const Q = Math.PI / 2;
  region(x, "board", 20, (t) => {
    const trace = "rgba(120,130,170,0.20)";
    for (let i = 0; i < 15; i++) { const px = -16.2 + 2.54 * i; t.line([[px, -11], [px, -8.6 + (i % 3)], [px + 3, -6 + (i % 3)]], 0.32, trace); t.line([[px, 11], [px, 8.6 - (i % 3)], [px + 3, 6 - (i % 3)]], 0.32, trace); }
    const short = (n: string) => n.replace("GPIO", "").replace(/^GND2$/, "GND").replace(/^5V$/, "VIN");
    BOARD_LEFT.forEach((n, i) => t.text(short(n), -16.2 + 2.54 * i, -9.4, 1.35, Q, "#f1f1f5", "center", MONO));
    BOARD_RIGHT.forEach((n, i) => t.text(short(n), -16.2 + 2.54 * i, 9.4, 1.35, Q, "#f1f1f5", "center", MONO));
    for (const [a, b] of [[-23.4, 11.6], [-23.4, -11.6], [23.4, 11.6], [23.4, -11.6]] as const) t.ring(a, b, 1.7, 0.5, "#c9a24f");
    t.text("EN", 20, -5, 1.3); t.text("BOOT", 20, 5, 1.3); t.text("PWR", 14.9, 6.2, 1.1, 0);
  });
  region(x, "shield", 40, (t) => {
    t.text("ESP32-WROOM-32", 0, 3.2, 1.7, 0, "#2b2b33"); t.line([[-6, 1.7], [6, 1.7]], 0.12, "#55555f");
    t.text("2.4 GHz Wi-Fi + BT", 0, 0.2, 1.1, 0, "#3a3a44"); t.box(-4.6, -3.4, 3.2, 3.2, 0.3, "#3a3a44"); t.text("240 MHz · 3.3 V", 1.9, -3.4, 1, 0, "#3a3a44");
  });
  region(x, "driver", 24, (t) => {
    const nm = (n: string) => n.replace(/^GND\d$/, "GND");
    DRV_LEFT.forEach((n, i) => t.text(nm(n), 8.89 - 2.54 * i, 5, 1.12, Q, "#ffffff", "center", MONO));
    DRV_RIGHT.forEach((n, i) => t.text(nm(n), 8.89 - 2.54 * i, -5, 1.12, Q, "#ffffff", "center", MONO));
    t.text("TB6612FNG", 0, 3.5, 1.1); t.box(0, 0, 9, 8.4, 0.15, "rgba(255,255,255,.45)");
  });
  region(x, "buck", 24, (t) => {
    t.text("IN+", -15.4, 8.6, 1.7); t.text("IN−", -15.4, -8.6, 1.7); t.text("OUT+", 14.4, 8.7, 1.7); t.text("OUT−", 11.6, -4.6, 1.5);
    t.text("LM2596", -5.4, -5.2, 1.7); t.text("▸", 0, 8.8, 2); t.ring(-14, 1, 4.7, 0.25, "#ffffff"); t.ring(14.4, 1.4, 4.7, 0.25, "#ffffff");
    t.line([[-20, 5.4], [-10, 5.4]], 0.7, "rgba(255,255,255,.12)"); t.line([[-20, -6], [18, -6]], 0.7, "rgba(255,255,255,.1)");
  });
  region(x, "battery", 13, (t) => {
    const [ox, oy, w, h] = ART.battery;
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
    const g = x.createLinearGradient(ox, oy, ox + w, oy + h); g.addColorStop(0, "#8a6cf0"); g.addColorStop(1, "#4b2f9e");
    x.fillStyle = g; rr(x, ox + 6, oy + 6, w - 12, h - 12, 26); x.fill();
    x.fillStyle = "rgba(0,0,0,.28)"; x.fillRect(ox + 6, oy + h - 118, w - 12, 62); x.restore();
    t.text("7.4 V", -21, 4, 8.4, 0, "#ffffff"); t.text("2S", 23.5, 4.6, 7.2, 0, "#ffffff"); t.text("LiPo", 23.5, -1.6, 3.4, 0, "#e7dfff");
    t.text("1500 mAh", -20, -10.4, 3, 0, "#e7dfff"); t.text("balance charge", 21.6, -10.4, 2.6, 0, "#e7dfff");
  });
  region(x, "deck", 28, (t) => { t.text("ropros", 0, 0, 6.6, 0, "rgba(38,24,86,.92)"); });
  region(x, "meter", 10.8, (t) => {
    t.ring(0, 0, 14, 0.4, "rgba(255,255,255,.35)");
    const marks: [string, number][] = [["OFF", 90], ["V", 45], ["mV", 0], ["Ω", -45], ["A", -90], ["mA", -135], ["Hz", 180], ["V~", 135]];
    for (const [s, d] of marks) { const a = (d * Math.PI) / 180; t.text(s, Math.cos(a) * 18.4, Math.sin(a) * 18.4, 3.4, 0, s === "OFF" ? "#f1f1f5" : "#c9c4dc"); }
  });
  return c;
}

/** The bench mat: a dark cutting mat with a violet-grey grid, rulers on the edges. */
export function matCanvas(size: number): HTMLCanvasElement {
  const w = BENCH.w - 16, [c, x] = canvas(size, size);
  if (!x) return c;
  const s = size / w;
  x.fillStyle = "#1f1f26"; x.fillRect(0, 0, size, size);
  const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.7);
  g.addColorStop(0, "rgba(130,120,170,.10)"); g.addColorStop(1, "rgba(0,0,0,.25)");
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  const m = 22 * s;
  for (let i = 0; m + i * 10 * s <= size - m + 1; i++) {
    const p = m + i * 10 * s, major = i % 5 === 0;
    x.fillStyle = major ? "rgba(190,184,214,.24)" : "rgba(190,184,214,.08)";
    const t = Math.max(1, (major ? 0.45 : 0.3) * s);
    x.fillRect(p, m, t, size - 2 * m); x.fillRect(m, p, size - 2 * m, t);
    if (major) {
      x.fillStyle = "rgba(205,200,226,.5)"; x.font = `500 ${6 * s}px ${MONO}`; x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText(String(i), p, m / 2); x.fillText(String(i), p, size - m / 2);
      x.fillText(String(i), m / 2, p); x.fillText(String(i), size - m / 2, p);
    }
  }
  x.strokeStyle = "rgba(205,200,226,.4)"; x.lineWidth = 0.8 * s; x.strokeRect(m, m, size - 2 * m, size - 2 * m);
  x.strokeStyle = "rgba(178,166,226,.12)"; x.lineWidth = 0.4 * s; x.beginPath();
  for (const k of [0.25, 0.5, 0.75]) { x.moveTo(m, m + (size - 2 * m) * k); x.lineTo(m + (size - 2 * m) * k, m); x.moveTo(size - m, m + (size - 2 * m) * k); x.lineTo(m + (size - 2 * m) * k, size - m); }
  x.stroke();
  return c;
}

/** The test floor: a printed course through the gates. */
export function floorCanvas(w: number): HTMLCanvasElement {
  const h = Math.round((w * ARENA.h) / ARENA.w), [c, x] = canvas(w, h);
  if (!x) return c;
  const s = w / ARENA.w, px = (a: number, b: number): [number, number] => [(a + ARENA.w / 2) * s, (ARENA.h / 2 - b) * s];
  x.fillStyle = "#292833"; x.fillRect(0, 0, w, h);
  x.fillStyle = "rgba(178,166,226,.07)";
  for (let a = 0; a <= ARENA.w; a += 100) x.fillRect(a * s, 0, Math.max(1, 2 * s), h);
  for (let b = 0; b <= ARENA.h; b += 100) x.fillRect(0, b * s, w, Math.max(1, 2 * s));
  const path = (width: number, col: string, dash: number[] = []) => {
    x.strokeStyle = col; x.lineWidth = width * s; x.lineJoin = "round"; x.setLineDash(dash.map((d) => d * s)); x.beginPath();
    COURSE.path.forEach((p, i) => { const [a, b] = px(p[0], p[1]); if (i) x.lineTo(a, b); else x.moveTo(a, b); }); x.closePath(); x.stroke(); x.setLineDash([]);
  };
  path(360, "#1c1b24"); path(372, "rgba(0,0,0,0)"); path(330, "#211f2b"); path(7, "rgba(200,192,236,.45)", [70, 55]);
  const [a, b] = px(COURSE.start[0], COURSE.start[1]);
  for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) { x.fillStyle = (i + j) % 2 ? "#e9e7f2" : "#17161d"; x.fillRect(a + (130 + j * 33) * s, b + (-165 + i * 33) * s, 33 * s + 1, 33 * s + 1); }
  x.fillStyle = "rgba(200,192,236,.16)"; x.font = `700 ${230 * s}px ${SANS}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("ropros", w / 2, h / 2);
  return c;
}

export function drawScreen(c: HTMLCanvasElement, text: string, sub: string) {
  const x = c.getContext("2d");
  if (!x) return;
  x.fillStyle = "#b9c7a6"; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "#1b2016"; x.textBaseline = "middle"; x.textAlign = "right"; x.font = `700 ${c.height * 0.56}px ${MONO}`; x.fillText(text, c.width * 0.86, c.height * 0.56);
  x.font = `600 ${c.height * 0.2}px ${SANS}`; x.fillText(sub, c.width * 0.97, c.height * 0.72); x.textAlign = "left"; x.fillText("DC", c.width * 0.03, c.height * 0.18);
}
