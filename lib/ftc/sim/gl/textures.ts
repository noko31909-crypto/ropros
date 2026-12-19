/** Procedural, deterministic texture data for the WebGL arena (pure; the canvas text is drawn in the renderer). */

/** A small seeded random generator (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Foam speckle: a tileable greyscale RGBA texture (fine grain, a few darker and lighter flecks). */
export function foamTexture(size = 128, seed = 24): Uint8Array {
  const r = rng(seed), out = new Uint8Array(size * size * 4);
  const lum = new Float32Array(size * size);
  for (let i = 0; i < lum.length; i++) lum[i] = 0.5 + (r() - 0.5) * 0.22;
  const flecks = Math.floor(size * size * 0.035);
  for (let k = 0; k < flecks; k++) {
    const x = Math.floor(r() * size), y = Math.floor(r() * size), v = r() < 0.5 ? 0.18 : 0.86, rad = r() < 0.2 ? 1 : 0;
    for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) lum[((y + dy + size) % size) * size + ((x + dx + size) % size)] = v;
  }
  for (let i = 0; i < lum.length; i++) {
    const v = Math.round(Math.min(1, Math.max(0, lum[i]!)) * 255);
    out[i * 4] = v; out[i * 4 + 1] = v; out[i * 4 + 2] = v; out[i * 4 + 3] = 255;
  }
  return out;
}

/**
 * 36 data bits for an illustrative AprilTag-like pattern. Not the real tag36h11 code book: the bits come from a hash
 * of the id, with at least 12 bits set and no rotational symmetry, so each id looks distinct.
 */
export function tagBits(id: number): number[] {
  for (let salt = 0; ; salt++) {
    const r = rng(0x36011 + id * 7919 + salt * 104729);
    const bits: number[] = Array.from({ length: 36 }, () => (r() < 0.5 ? 1 : 0));
    const ones = bits.reduce((a, b) => a + b, 0);
    const rot = (b: number[]) => b.map((_, i) => b[(5 - (i % 6)) * 6 + Math.floor(i / 6)]!);
    const r90 = rot(bits);
    if (ones >= 12 && ones <= 24 && r90.some((v, i) => v !== bits[i])) return bits;
  }
}

/** A 10×10 tag grid (1 = white): white quiet zone, black border, 6×6 data. */
export function tagGrid(id: number): Uint8Array {
  const bits = tagBits(id), g = new Uint8Array(100);
  for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
    const edge = x === 0 || y === 0 || x === 9 || y === 9;
    const border = x === 1 || y === 1 || x === 8 || y === 8;
    g[y * 10 + x] = edge ? 1 : border ? 0 : bits[(y - 2) * 6 + (x - 2)]!;
  }
  return g;
}

/** Where tag `index` sits in the 4×4 atlas, as [u0, v0, u1, v1] of the square pattern area. */
export function atlasRect(index: number): [number, number, number, number] {
  const col = index % 4, row = Math.floor(index / 4), cell = 1 / 4;
  const pad = 22 / 512, size = 84 / 512;
  return [col * cell + pad, row * cell + 4 / 512, col * cell + pad + size, row * cell + 4 / 512 + size];
}

/** Seats for the crowd: deterministic positions along a bleacher row with some empty seats. */
export function crowdSeats(rows: number, seatsPerRow: number, seed: number, fill = 0.72): { row: number; seat: number; tone: number; size: number }[] {
  const r = rng(seed), out: { row: number; seat: number; tone: number; size: number }[] = [];
  for (let row = 0; row < rows; row++) for (let seat = 0; seat < seatsPerRow; seat++) {
    if (r() > fill) continue;
    out.push({ row, seat: seat + (r() - 0.5) * 0.3, tone: r(), size: 0.88 + r() * 0.24 });
  }
  return out;
}
