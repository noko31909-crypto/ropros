import { PAIRS, PINION_R, WHEEL_R, shaft, shaftAngle } from "./machine.ts";

/** The picture in units of the ring radius: 3 wide, 3.16 high, the ring centre at (1.5, 1.5). */
export const VIEW = { w: 3, h: 3.16, cx: 1.5, cy: 1.5 };
export const CRANK_R = 0.58;
const DUCK = 0.36;
const SPRITES = ["w0", "w1", "w2", "w3", "pinion", "crank", "bell", "duck"] as const;
export type Sprites = Record<(typeof SPRITES)[number], HTMLImageElement>;

export const loadSprites = (): Promise<Sprites> =>
  Promise.all(SPRITES.map((name) => new Promise<[string, HTMLImageElement]>((ok, fail) => {
    const img = new Image();
    img.onload = () => ok([name, img]);
    img.onerror = () => fail(new Error(name));
    img.src = `/turn/${name}.webp`;
  }))).then((all) => Object.fromEntries(all) as Sprites);

/** One frame: ten wheels, each a layer nearer than the one before, the bell and the crank in front. `total` turns the wheels, `crank` the handle. */
export function draw(ctx: CanvasRenderingContext2D, s: Sprites, scale: number, total: number, crank: number) {
  ctx.setTransform(scale, 0, 0, scale, VIEW.cx * scale, VIEW.cy * scale);
  ctx.clearRect(-VIEW.cx, -VIEW.cy, VIEW.w, VIEW.h);
  const disc = (img: HTMLImageElement, k: number, r: number, a: number) => {
    const p = shaft(k);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a); ctx.drawImage(img, -r, -r, 2 * r, 2 * r); ctx.restore();
  };
  const shade = (k: number, r: number) => {
    const p = shaft(k), x = p.x + 0.035, y = p.y + 0.055, g = ctx.createRadialGradient(x, y, r * 0.86, x, y, r * 1.12);
    g.addColorStop(0, "rgba(0,0,0,.5)"); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.12, 0, 2 * Math.PI); ctx.fill();
  };
  const colours = [s.w0, s.w1, s.w2, s.w3];
  disc(s.pinion, 0, PINION_R * 1.25, 2 * Math.PI * (crank % 1));
  for (let k = 1; k <= PAIRS; k++) {
    shade(k, WHEEL_R);
    disc(colours[(k - 1) % 4]!, k, WHEEL_R * 1.02, shaftAngle(total, k));
    if (k < PAIRS) disc(s.pinion, k, PINION_R * 1.25, shaftAngle(total, k));
  }
  ctx.drawImage(s.bell, 1.06, 1.08, 0.36, 0.437);
  shade(0, CRANK_R * 0.98);
  disc(s.crank, 0, CRANK_R, 2 * Math.PI * (crank % 1));
  // The duck is the handle. It stays upright while it goes round.
  const o = shaft(0), a = 2 * Math.PI * (crank % 1) - Math.PI / 2;
  ctx.drawImage(s.duck, o.x + CRANK_R * 0.92 * Math.cos(a) - DUCK / 2, o.y + CRANK_R * 0.92 * Math.sin(a) - DUCK * 0.62, DUCK, DUCK * 1.06);
}
