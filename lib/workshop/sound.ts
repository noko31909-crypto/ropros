/** Short synthesised sounds for the workshop (no files). Silent until the maker turns sound on. */
export type Sound = "snap" | "plug" | "nope" | "burn" | "power" | "gate" | "win";
let ctx: AudioContext | null = null;

function tone(c: AudioContext, f0: number, f1: number, t: number, len: number, vol: number, type: OscillatorType) {
  const o = c.createOscillator(), g = c.createGain(), at = c.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + len);
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  o.connect(g).connect(c.destination); o.start(at); o.stop(at + len + 0.02);
}
function noise(c: AudioContext, len: number, vol: number, freq: number) {
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * len), c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b; f.type = "bandpass"; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(c.destination); s.start();
}
export function play(s: Sound) {
  try {
    ctx ??= new AudioContext();
    void ctx.resume();
    const c = ctx;
    if (s === "snap") { noise(c, 0.06, 0.5, 1800); tone(c, 220, 90, 0, 0.08, 0.2, "triangle"); }
    else if (s === "plug") { noise(c, 0.03, 0.35, 3200); tone(c, 620, 480, 0, 0.05, 0.06, "sine"); }
    else if (s === "nope") tone(c, 180, 120, 0, 0.16, 0.12, "square");
    else if (s === "burn") { noise(c, 0.7, 0.6, 900); tone(c, 1400, 60, 0, 0.35, 0.12, "sawtooth"); }
    else if (s === "power") tone(c, 330, 660, 0, 0.14, 0.08, "sine");
    else if (s === "gate") { tone(c, 660, 660, 0, 0.09, 0.1, "sine"); tone(c, 990, 990, 0.08, 0.14, 0.1, "sine"); }
    else for (const [i, f] of [523, 659, 784, 1047].entries()) tone(c, f, f, i * 0.09, 0.22, 0.09, "triangle");
  } catch { /* no audio on this device */ }
}
