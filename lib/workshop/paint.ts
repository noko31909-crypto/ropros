/** Canvas helpers shared by the painted textures. */
export const SANS = "'IBM Plex Sans', system-ui, -apple-system, 'Segoe UI', sans-serif";
export const MONO = "'JetBrains Mono', ui-monospace, monospace";
export type Ctx = CanvasRenderingContext2D;

export function canvas(w: number, h: number): [HTMLCanvasElement, Ctx | null] {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")];
}
export const rr = (x: Ctx, a: number, b: number, w: number, h: number, r: number) => { x.beginPath(); if (typeof x.roundRect === "function") x.roundRect(a, b, w, h, r); else x.rect(a, b, w, h); };

/** Draws into an atlas region with the origin at its centre and `s` pixels per millimetre, y up. */
export function regionOf<A extends Record<string, readonly [number, number, number, number]>>(ART: A) {
 return function region(x: Ctx, k: keyof A, s: number, draw: (t: { line: (pts: [number, number][], w: number, col: string) => void; text: (str: string, px: number, py: number, size: number, rot?: number, col?: string, align?: CanvasTextAlign, font?: string) => void; ring: (px: number, py: number, r: number, w: number, col: string) => void; box: (px: number, py: number, w: number, h: number, lw: number, col: string) => void }) => void) {
  const [ox, oy, w, h] = ART[k]!;
  x.save(); x.beginPath(); x.rect(ox, oy, w, h); x.clip(); x.translate(ox + w / 2, oy + h / 2);
  draw({
    line: (pts, lw, col) => { x.strokeStyle = col; x.lineWidth = lw * s; x.lineJoin = "round"; x.lineCap = "round"; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a * s, -b * s) : x.moveTo(a * s, -b * s))); x.stroke(); },
    text: (str, px, py, size, rot = 0, col = "#f1f1f5", align = "center", font = SANS) => { x.save(); x.translate(px * s, -py * s); x.rotate(-rot); x.fillStyle = col; x.textAlign = align; x.textBaseline = "middle"; x.font = `600 ${size * s}px ${font}`; x.fillText(str, 0, 0); x.restore(); },
    ring: (px, py, r, lw, col) => { x.strokeStyle = col; x.lineWidth = lw * s; x.beginPath(); x.arc(px * s, -py * s, r * s, 0, Math.PI * 2); x.stroke(); },
    box: (px, py, bw, bh, lw, col) => { x.strokeStyle = col; x.lineWidth = lw * s; x.strokeRect((px - bw / 2) * s, (-py - bh / 2) * s, bw * s, bh * s); },
  });
  x.restore();
 };
}
