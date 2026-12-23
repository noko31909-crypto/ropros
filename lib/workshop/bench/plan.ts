/**
 * Turns a guide's parts and connections into a 3D build: what stands where, which hole every leg and wire goes into,
 * and the order of work. Pure and serialisable, so the page can plan on the server and send the result to the scene.
 * Every connection of the guide becomes exactly one wire. A pin that feeds several parts gets one extra wire to a
 * rail, a free strip or a terminal block, and its connections start from there.
 */
import type { V3 } from "../../ftc/sim/render3d.ts";
import type { WIRE_COLORS } from "../../content/schema.ts";
import { COMPONENTS } from "../../hardware/components.ts";
import type { ComponentId } from "../../hardware/ids.ts";
import type { PinRole } from "../../hardware/types.ts";
import { BOARD_H, BOARD_TOP, RAIL_Y, ROWS, SEATS, boardW, colX, geoOf, looseGeo, railHole, rowY, type BoardSize, type Geo, type Joint, type Rail } from "./geo.ts";

export type WireColor = (typeof WIRE_COLORS)[number];
export type GuideInput = {
  board: ComponentId; hasBreadboard: boolean;
  instances: { id: string; component: ComponentId; label?: string }[];
  connections: { from: string; to: string; color: WireColor }[];
};
export type StepKind = "parts" | "base" | "bread" | "modules" | "power" | "signals" | "supply" | "code" | "run";
/** One end of a wire. `at` names it: a pin (`board.D9`), a rail (`rail.-a`), a strip hole (`hole.a12`) or a terminal block (`block.0`). */
export type End = { at: string; owner: string; p: V3; d: V3; joint: Joint };
export type Wire = { a: End; b: End; color: WireColor; /** The guide's connection, or null for an added feeder. */ link: number | null; step: number; task: number; flat: boolean };
export type Item = { id: string; mesh: string; component: ComponentId | null; label?: string; p: V3; yaw: number; w: number; h: number; tall: number; lay: V3; step: number; task: number; /** Stands on the breadboard. */ on: boolean; seat?: { col: number; pins: Record<string, string[]> } };
export type Task = { items: string[]; wires: number[]; /** What the task is about: an instance, "rails" or "blocks". */ about: string };
export type Step = { kind: StepKind; n: number; of: number; tasks: Task[] };
export type Plan = { board: ComponentId; bread: BoardSize | null; items: Item[]; wires: Wire[]; steps: Step[]; groups: { id: string; items: string[]; at: V3 }[]; bounds: { min: V3; max: V3 } };

const TABLE = { w: 572, h: 392 };
/** Copper joined inside parts: the grounds of a board, both ends of a rail hole and so on, named by strip. */
type Strip = { col: number; half: "front" | "back" };
const stripId = (s: Strip) => `${s.half}${s.col}`;
const rowsOf = (half: Strip["half"]) => (half === "front" ? "abcde" : "jihgf").split("");

export function planBuild(g: GuideInput): Plan {
  const comp = new Map<string, ComponentId>([["board", g.board], ...g.instances.map((i): [string, ComponentId] => [i.id, i.component])]);
  const split = (e: string): [string, string] => { const i = e.indexOf("."); return [e.slice(0, i), e.slice(i + 1)]; };
  const roleOf = (e: string): PinRole => { const [o, p] = split(e); return COMPONENTS[comp.get(o)!].pins.find((x) => x.id === p)?.role ?? "passive"; };
  const uses = new Map<string, number>();
  for (const c of g.connections) for (const e of [c.from, c.to]) uses.set(e, (uses.get(e) ?? 0) + 1);

  /* ---------- the breadboard ---------- */

  const small = g.hasBreadboard ? g.instances.filter((i) => SEATS[i.component]) : [];
  // Pins off the breadboard that feed more than one wire; screw terminals and leads take two at once.
  const many = [...uses].filter(([e, n]) => { const [o, p] = split(e), c = comp.get(o)!; if (small.some((s) => s.id === o)) return false; const geo = SEATS[c] && o !== "board" ? looseGeo(c) : geoOf(c), j = geo.pins[p]?.joint; return n > (j === "term" || j === "lead" ? 2 : 1); }).map(([e]) => e);
  const need = small.reduce((s, i) => s + SEATS[i.component]!.cols + 1, 0) + many.length * 2 + 2;
  const bread: BoardSize | null = g.hasBreadboard ? (need <= 29 ? 30 : 63) : null;
  const breadY = 14, items: Item[] = [], holes = new Set<string>();
  const strips = new Map<string, { links: string[]; free: string[] }>();
  const strip = (s: Strip, busy = "") => { const k = stripId(s); let v = strips.get(k); if (!v) strips.set(k, (v = { links: [], free: rowsOf(s.half).filter((r) => !busy.includes(r)).map((r) => `${r}${s.col}`) })); return v; };
  /** Strips of each seated pin. */
  const pinStrip = new Map<string, string>();
  const holeAt = (h: string): V3 => [colX(bread!, Number(h.slice(1))), breadY + rowY(h[0]!), BOARD_TOP];
  const end = (h: string): End => ({ at: `hole.${h}`, owner: "bread", p: holeAt(h), d: [0, 0, 1], joint: "hole" });
  let col = 2;
  if (bread) {
    const room = bread - need, gap = small.length ? Math.min(3, 1 + Math.floor(Math.max(0, room) / small.length)) : 1;
    // The free columns for feeder strips sit on the right.
    for (const i of small) {
      const seat = SEATS[i.component]!, pins: Record<string, string[]> = {}, wide = /^buzzer/.test(i.component);
      for (const [pin, legs] of Object.entries(seat.legs)) {
        pins[pin] = legs.map(([dc, r]) => `${r}${col + dc}`);
        for (const h of pins[pin]!) holes.add(h);
        const [dc, r] = legs[0]!, half = ROWS.indexOf(r) < 5 ? "front" : "back", s: Strip = { col: col + dc, half };
        strip(s, (seat.busy ?? "") + r); pinStrip.set(`${i.id}.${pin}`, stripId(s));
      }
      const legs = Object.values(pins).flat().map(holeAt), n = legs.length;
      const p: V3 = [legs.reduce((s, q) => s + q[0], 0) / n, legs.reduce((s, q) => s + q[1], 0) / n, BOARD_TOP];
      items.push({ id: i.id, mesh: meshOf(i.component, i.label), component: i.component, label: i.label, p, yaw: 0, w: seat.cols * 2.54, h: 10, tall: 14, lay: [0, 0, 0], step: 0, task: 0, on: true, seat: { col, pins } });
      col += seat.cols + gap + (wide ? 0 : 0);
    }
  }
  const spare = (): string => { while (strips.has(`front${col}`)) col++; const s: Strip = { col: Math.min(col, bread!), half: "front" }; col += 2; strip(s); return stripId(s); };

  /* ---------- everything around it ---------- */

  type Box = { id: string; x: number; y: number; w: number; h: number };
  const boxes: Box[] = [], pad = 7;
  const put = (id: string, mesh: string, c: ComponentId | null, geo: { w: number; h: number; tall: number }, x: number, y: number, label?: string) => {
    boxes.push({ id, x, y, w: geo.w + pad * 2, h: geo.h + pad * 2 });
    items.push({ id, mesh, component: c, label, p: [x, y, 0], yaw: 0, w: geo.w, h: geo.h, tall: geo.tall, lay: [0, 0, 0], step: 0, task: 0, on: false });
  };
  if (bread) { boxes.push({ id: "bread", x: 0, y: breadY, w: boardW(bread) + 14, h: BOARD_H + 14 }); items.push({ id: "bread", mesh: `bread:${bread}`, component: "breadboard", p: [0, breadY, 0], yaw: 0, w: boardW(bread), h: BOARD_H, tall: 9, lay: [0, 0, 0], step: 0, task: 0, on: false }); }
  const bg = geoOf(g.board);
  put("board", meshOf(g.board), g.board, bg, 0, bread ? breadY - BOARD_H / 2 - 20 - bg.h / 2 : 0);

  const big = g.instances.filter((i) => !small.includes(i)), geoFor = (c: ComponentId): Geo => (SEATS[c] ? looseGeo(c) : geoOf(c));
  const near = new Map<string, string[]>(), seated = new Set(small.map((i) => i.id)), home = (id: string) => (seated.has(id) ? "bread" : id);
  for (const c of g.connections) { const a = home(split(c.from)[0]), b = home(split(c.to)[0]); if (a !== b) { near.set(a, [...(near.get(a) ?? []), b]); near.set(b, [...(near.get(b) ?? []), a]); } }
  const boxOf = (id: string) => boxes.find((b) => b.id === id);
  /** Which way a part would like to face: the average direction in which its used pins point away from its middle. */
  const faceOf = (id: string, geo: Geo): V3 => {
    const v: V3 = [0, 0, 0];
    for (const [e] of uses) { const [o, p] = split(e), q = o === id && geo.pins[p]; if (q) { v[0] += q.p[0] / geo.w; v[1] += q.p[1] / geo.h; } }
    const l = Math.hypot(v[0], v[1]); return l > 0.2 ? [v[0] / l, v[1] / l, 0] : [0, 0, 0];
  };
  const place = (id: string, geo: { w: number; h: number }, face: V3): [number, number] => {
    const to = (near.get(id) ?? []).map(boxOf).filter((b): b is Box => !!b), w = geo.w + pad * 2, h = geo.h + pad * 2, aim = to.length ? to : boxes.slice(0, 1);
    let best: [number, number] = [0, 0], cost = Infinity;
    for (let y = -TABLE.h / 2 + h / 2; y <= TABLE.h / 2 - h / 2; y += 6) for (let x = -TABLE.w / 2 + w / 2; x <= TABLE.w / 2 - w / 2; x += 6) {
      if (boxes.some((b) => Math.abs(b.x - x) < (b.w + w) / 2 && Math.abs(b.y - y) < (b.h + h) / 2)) continue;
      let c = 0;
      for (const b of aim) { const dx = b.x - x, dy = b.y - y, d = Math.hypot(dx, dy) || 1; c += (d + 70 * (1 - (face[0] * dx + face[1] * dy) / d)) / aim.length; }
      c += Math.hypot(x, y * 1.4) * 0.25;
      if (c < cost) { cost = c; best = [x, y]; }
    }
    return best;
  };
  const queue = [...big].sort((a, b) => { const A = geoFor(a.component), B = geoFor(b.component); return B.w * B.h - A.w * A.h; });
  // Parts wired straight to what already stands go first, so a motor lands beside its driver.
  while (queue.length) {
    const k = Math.max(0, queue.findIndex((i) => (near.get(i.id) ?? []).some((n) => boxOf(n))));
    const i = queue.splice(k, 1)[0]!, geo = geoFor(i.component), [x, y] = place(i.id, geo, faceOf(i.id, geo));
    put(i.id, meshOf(i.component, i.label, !!SEATS[i.component]), i.component, geo, x, y, i.label);
  }

  /* ---------- where each wire ends ---------- */

  const itemOf = new Map(items.map((i) => [i.id, i]));
  const wires: Wire[] = [], stack = new Map<string, number>();
  /** The pin itself, for parts off the breadboard. Two wires in one terminal sit side by side. */
  const pinEnd = (e: string): End => {
    const [o, p] = split(e), it = itemOf.get(o)!, geo = o === "board" ? bg : geoFor(it.component!), at = geo.pins[p]!, n = stack.get(e) ?? 0, side = at.joint === "term" || at.joint === "lead" ? n * 1.9 : 0;
    stack.set(e, n + 1);
    return { at: e, owner: o, p: [it.p[0] + at.p[0] + (at.d[1] ? side : 0), it.p[1] + at.p[1] + (at.d[0] ? side : 0), at.p[2]], d: at.d, joint: at.joint };
  };
  const rails = new Map<Rail, Set<number>>();
  const railEnd = (r: Rail, x: number): End => {
    const used = rails.get(r)!; let c = 0, bd = Infinity;
    for (let i = 1; i <= bread!; i++) if (railHole(bread!, i) && !used.has(i)) { const d = Math.abs(colX(bread!, i) - x); if (d < bd) { bd = d; c = i; } }
    used.add(c);
    return { at: `rail.${r}`, owner: "bread", p: [colX(bread!, c), breadY + RAIL_Y[r], BOARD_TOP], d: [0, 0, 1], joint: "hole" };
  };
  const add = (a: End, b: End, color: WireColor, link: number | null) => { wires.push({ a, b, color, link, step: 0, task: 0, flat: a.joint === "hole" && b.joint === "hole" && !/^rail/.test(a.at) && !/^rail/.test(b.at) && Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) < 90 }); };
  /** The next hole of a strip; when only one is left, a short link opens a fresh strip. */
  const holeOf = (k: string, left: number): End => {
    let s = strips.get(k)!;
    while (s.links.length) { k = s.links[0]!; s = strips.get(k)!; }
    if (s.free.length === 1 && left > 1) { const n = spare(), a = end(s.free.shift()!), b = end(strips.get(n)!.free.shift()!); s.links.push(n); add(a, b, "white", null); return holeOf(n, left); }
    return end(s.free.shift()!);
  };

  type Bus = { kind: "rail"; rail: Rail } | { kind: "strip"; id: string } | { kind: "block"; id: string; n: number };
  const bus = new Map<string, Bus>(), taken = new Map<Rail, string>();
  const colorOf = (e: string): WireColor => (roleOf(e) === "gnd" ? "black" : roleOf(e) === "source" || roleOf(e) === "vcc" ? "red" : g.connections.find((c) => c.from === e || c.to === e)!.color);
  const claim = (e: string, sign: "+" | "-"): Rail | null => {
    const o = split(e)[0];
    // All grounds of the controller are one net, so they may share a rail.
    for (const r of [`${sign}a`, `${sign}b`] as Rail[]) { const t = taken.get(r), free = t === undefined || (sign === "-" && t === o); if (free) { taken.set(r, sign === "-" ? o : e); if (!rails.has(r)) rails.set(r, new Set()); return r; } }
    return null;
  };
  let blocks = 0;
  const order = [...many].sort((a, b) => Number(split(b)[0] === "board") - Number(split(a)[0] === "board"));
  for (const e of order) {
    const [o] = split(e), role = roleOf(e), c = comp.get(o)!, fed = role === "gnd" || role === "source";
    const rail = bread && fed && (o === "board" || c === "breadboard-power-module") ? claim(e, role === "gnd" ? "-" : "+") : null;
    if (rail) bus.set(e, { kind: "rail", rail });
    else if (bread && (o === "board" || role === "in" || role === "out" || role === "io") && col + 2 <= bread) bus.set(e, { kind: "strip", id: spare() });
    else {
      const id = `block${blocks++}`, n = uses.get(e)! + 1, geo = { w: n * 5.08 + 3, h: 16, tall: 12 };
      near.set(id, [o, ...g.connections.flatMap((x) => (x.from === e ? [home(split(x.to)[0])] : x.to === e ? [home(split(x.from)[0])] : []))]);
      const [x, y] = place(id, geo, [0, 0, 0]);
      put(id, `block:${n}`, null, geo, x, y); itemOf.set(id, items[items.length - 1]!);
      bus.set(e, { kind: "block", id, n: 0 });
    }
  }
  const left = new Map(uses);
  const busEnd = (e: string, b: Bus, x: number): End => {
    if (b.kind === "rail") return railEnd(b.rail, x);
    if (b.kind === "strip") return holeOf(b.id, (left.get(e) ?? 1) + 0);
    const it = itemOf.get(b.id)!, n = b.n++, all = uses.get(e)! + 1;
    return { at: `block.${b.id}`, owner: b.id, p: [it.p[0] + (n - (all - 1) / 2) * 5.08, it.p[1] - 8.4, 5], d: [0, -1, 0], joint: "term" };
  };
  for (const e of order) { const a = pinEnd(e); left.set(e, (left.get(e) ?? 0) + 1); const b = busEnd(e, bus.get(e)!, a.p[0]); left.set(e, left.get(e)! - 1); add(a, b, colorOf(e), null); }
  const center = (e: string): number => { const [o] = split(e), s = pinStrip.get(e); return s ? colX(bread!, Number(s.replace(/\D/g, ""))) : itemOf.get(o)!.p[0] + ((o === "board" ? bg : geoFor(comp.get(o)!)).pins[split(e)[1]]?.p[0] ?? 0); };
  const endOf = (e: string, other: string): End => {
    const b = bus.get(e), s = pinStrip.get(e), n = left.get(e)!;
    left.set(e, n - 1);
    return b ? busEnd(e, b, center(other)) : s ? holeOf(s, n) : pinEnd(e);
  };
  g.connections.forEach((c, i) => { const a = endOf(c.from, c.to), b = endOf(c.to, c.from); add(a, b, c.color, i); });

  /* ---------- the order of work ---------- */

  const steps: Step[] = [], step = (kind: StepKind, tasks: Task[], n = 1, of = 1) => { if (!tasks.length && kind !== "parts" && kind !== "code" && kind !== "run") return; steps.push({ kind, n, of, tasks }); };
  step("parts", []);
  step("base", [...(bread ? [{ items: ["bread"], wires: [], about: "bread" }] : []), { items: ["board"], wires: [], about: "board" }]);
  step("bread", items.filter((i) => i.on).map((i) => ({ items: [i.id], wires: [], about: i.id })));
  const blockIds = items.filter((i) => i.mesh.startsWith("block:")).map((i) => i.id);
  step("modules", [...big.map((i) => ({ items: [i.id], wires: [], about: i.id })), ...(blockIds.length ? [{ items: blockIds, wires: [], about: "blocks" }] : [])]);

  const isPower = (e: string) => ["gnd", "source", "vcc"].includes(roleOf(e)), supply = (o: string) => o !== "board" && comp.get(o) !== undefined && COMPONENTS[comp.get(o)!].kind === "power" && /^(battery|usb)/.test(comp.get(o)!);
  const linkEnds = (w: Wire): string[] => (w.link === null ? [w.a.at, w.b.at].filter((x) => !/^(rail|hole|block)\./.test(x)) : [g.connections[w.link]!.from, g.connections[w.link]!.to]);
  const classOf = (w: Wire): "power" | "signals" | "supply" => { const e = linkEnds(w); return e.some((x) => supply(split(x)[0])) ? "supply" : e.some(isPower) ? "power" : "signals"; };
  /** The part a wire is about: a module rather than a small part, a small part rather than the controller. */
  const aboutOf = (w: Wire): string => {
    if (w.link === null) return "rails";
    const [a, b] = linkEnds(w).map((x) => split(x)[0]) as [string, string], rank = (o: string) => (o === "board" ? 0 : supply(o) ? 1 : seated.has(o) ? 2 : 3);
    return rank(a) >= rank(b) ? a : b;
  };
  const group = (kind: "power" | "signals" | "supply") => {
    const m = new Map<string, number[]>();
    wires.forEach((w, i) => { if (classOf(w) === kind) { const k = kind === "supply" ? linkEnds(w).map((x) => split(x)[0]).find(supply)! : aboutOf(w); m.set(k, [...(m.get(k) ?? []), i]); } });
    const all = [...m].map(([about, ws]): Task => ({ items: [], wires: ws, about })).sort((a, b) => Number(b.about === "rails") - Number(a.about === "rails"));
    // A step stays short: about ten wires.
    const parts: Task[][] = []; let n = 99;
    for (const t of all) { if (n + t.wires.length > 11 || !parts.length) { parts.push([]); n = 0; } parts[parts.length - 1]!.push(t); n += t.wires.length; }
    parts.forEach((p, i) => step(kind, p, i + 1, parts.length));
  };
  group("power"); group("signals"); group("supply");
  step("code", [{ items: [], wires: [], about: "cable" }, { items: [], wires: [], about: "upload" }]);
  step("run", []);
  steps.forEach((s, i) => s.tasks.forEach((t, k) => { for (const id of t.items) { const it = itemOf.get(id) ?? items.find((x) => x.id === id)!; it.step = i; it.task = k; } for (const w of t.wires) { wires[w]!.step = i; wires[w]!.task = k; } }));

  /* ---------- the parts laid out ---------- */

  const kinds = new Map<string, Item[]>();
  for (const i of items) { const k = i.id === "bread" || i.id === "board" ? i.id : i.mesh.startsWith("block:") ? "blocks" : `${i.component}|${i.label && i.component === "resistor" ? i.label : ""}`; kinds.set(k, [...(kinds.get(k) ?? []), i]); }
  type Cell = { id: string; items: Item[]; w: number; h: number; cols: number };
  const cells = [...kinds].map(([id, list]): Cell => { const a = list[0]!, w = Math.max(...list.map((x) => x.w)) + 6, h = Math.max(...list.map((x) => (x.on ? 16 : x.h))) + 6, cols = list.length <= 3 || a.on ? Math.min(list.length, 8) : Math.ceil(Math.sqrt(list.length * 1.6)); return { id, items: list, w: Math.max(w * cols, 46), h: h * Math.ceil(list.length / cols), cols }; }).sort((a, b) => b.h - a.h);
  // The narrowest shelves that keep the layout wider than it is deep.
  let shelf: Cell[][] = [], tall: number[] = [], all = 0;
  for (let wide = 180; wide <= TABLE.w - 30; wide += 20) {
    shelf = []; let x = 1e9;
    for (const c of cells) { if (x + c.w > wide) { shelf.push([]); x = 0; } shelf[shelf.length - 1]!.push(c); x += c.w + 16; }
    tall = shelf.map((r) => Math.max(...r.map((c) => c.h)) + 26); all = tall.reduce((s, v) => s + v, 0);
    if (all < wide * 0.6) break;
  }
  const groups: Plan["groups"] = [];
  let y = Math.min(all, TABLE.h) / 2;
  const squeeze = Math.min(1, TABLE.h / all);
  shelf.forEach((r, k) => {
    const w = r.reduce((s, c) => s + c.w + 16, -16); let cx = -w / 2;
    for (const c of r) {
      const rows = Math.ceil(c.items.length / c.cols), cw = c.w / c.cols, ch = c.h / rows;
      c.items.forEach((i, n) => { i.lay = [cx + cw * ((n % c.cols) + 0.5), y - ch * (Math.floor(n / c.cols) + 0.5), i.on ? -1 : 0]; });
      groups.push({ id: c.id, items: c.items.map((i) => i.id), at: [cx + c.w / 2, y - c.h - 3, 0] }); cx += c.w + 16;
    }
    y -= tall[k]! * squeeze;
  });
  const min: V3 = [Infinity, Infinity, 0], max: V3 = [-Infinity, -Infinity, 30];
  for (const i of items) if (!i.on) { min[0] = Math.min(min[0], i.p[0] - i.w / 2); max[0] = Math.max(max[0], i.p[0] + i.w / 2); min[1] = Math.min(min[1], i.p[1] - i.h / 2); max[1] = Math.max(max[1], i.p[1] + i.h / 2); }
  return { board: g.board, bread, items, wires, steps, groups, bounds: { min, max } };
}

const LIGHT: [RegExp, string][] = [[/red|warm|record|\brec\b|alarm|stop|hot|low/i, "red"], [/green|\bgo\b|\bok\b|open/i, "green"], [/yellow|amber|wait/i, "yellow"], [/blue|cold/i, "blue"], [/white|night|light|lamp/i, "white"]];
/** Mesh id of a part: `led:green`, `resistor:220`, `servo-sg90`; `/loose` marks a small part lying on the bench with leads. */
export function meshOf(c: ComponentId, label = "", loose = false): string {
  const v = c === "led" ? LIGHT.find(([r]) => r.test(label))?.[1] ?? "red" : c === "resistor" ? String(ohms(label) ?? 220) : "";
  return `${c}${v && `:${v}`}${loose ? "/loose" : ""}`;
}
/** Reads "4.7 kΩ" or "220 Ω". */
export function ohms(label: string): number | null {
  const m = /([\d.,]+)\s*([kKM]?)\s*(?:Ω|ohm|Ом)/i.exec(label);
  return m ? Number(m[1]!.replace(",", ".")) * (m[2] === "M" ? 1e6 : m[2] ? 1e3 : 1) : null;
}

/* ---------- timeline ---------- */

export type Clip = { t0: number; dur: number };
export type Timeline = { tasks: Clip[]; items: Record<string, Clip>; wires: Record<number, Clip>; total: number };
export const CODE_CABLE = 1.6, CODE_UPLOAD = 3.4;
export function timelineOf(plan: Plan, step: number): Timeline {
  const s = plan.steps[step]!, out: Timeline = { tasks: [], items: {}, wires: {}, total: 0 };
  let t = 0.5;
  s.tasks.forEach((k) => {
    const t0 = t;
    k.items.forEach((id, i) => { out.items[id] = { t0: t0 + i * 0.3, dur: 1.5 }; t = Math.max(t, t0 + i * 0.3 + 1.5); });
    k.wires.forEach((w, i) => { out.wires[w] = { t0: t0 + i * 0.75, dur: 1.25 }; t = Math.max(t, t0 + i * 0.75 + 1.25); });
    if (k.about === "cable") t = t0 + CODE_CABLE; if (k.about === "upload") t = t0 + CODE_UPLOAD;
    out.tasks.push({ t0, dur: t - t0 });
    t += s.kind === "bread" ? 0.15 : 0.4;
  });
  out.total = s.tasks.length ? t : 0;
  return out;
}

/* ---------- electrical check, used by the tests ---------- */

/** Groups of guide pins that the 3D build connects. Grounds of the controller count as joined, as they are on the real board. */
export function netsOf(g: GuideInput, plan: Plan | null): Map<string, string> {
  const up = new Map<string, string>(), find = (a: string): string => { const p = up.get(a) ?? a; if (p === a) return a; const r = find(p); up.set(a, r); return r; }, join = (a: string, b: string) => { const x = find(a), y = find(b); if (x !== y) up.set(x, y); };
  const pins = [...new Set(g.connections.flatMap((c) => [c.from, c.to]))];
  for (const p of COMPONENTS[g.board].pins) if (p.role === "gnd") join(`board.${p.id}`, "board.GND");
  if (!plan) for (const c of g.connections) join(c.from, c.to);
  else {
    const copper = (h: string) => `strip.${ROWS.indexOf(h[0]!) < 5 ? "front" : "back"}${h.slice(1)}`;
    for (const i of plan.items) if (i.seat) for (const [pin, legs] of Object.entries(i.seat.pins)) for (const l of legs) join(`${i.id}.${pin}`, copper(l));
    const node = (e: End) => (e.at.startsWith("hole.") ? copper(e.at.slice(5)) : e.at);
    for (const w of plan.wires) join(node(w.a), node(w.b));
  }
  return new Map(pins.map((p) => [p, find(p)]));
}
