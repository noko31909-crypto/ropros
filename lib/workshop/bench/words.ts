/** Words for a generated build: what each task says, which hole or pin a wire goes to and what every part is for. Pure; the page runs it on the server for one language. */
import type { Locale } from "../../i18n/config.ts";
import type { Guide } from "../../guides.ts";
import { benchMessages, type CodeWay } from "../../i18n/messages/bench.ts";
import { COMPONENTS } from "../../hardware/components.ts";
import type { ComponentId } from "../../hardware/ids.ts";
import { localPartName } from "../../hardware/names.ts";
import { ohms, type End, type GuideInput, type Item, type Plan, type Task, type Wire, type WireColor } from "./plan.ts";

export type StepWords = { title: string; short: string; intro: string; tasks: string[]; check: string; mistake: string };
export type PartRow = { id: string; name: string; why: string; qty: number; part?: string };
/** `a` and `b` name both ends in full; `pa` and `pb` are the short labels in the scene. */
export type WireRow = { a: string; b: string; pa: string; pb: string; color: WireColor; note?: string };
export type BuildWords = { steps: StepWords[]; rows: PartRow[]; wires: WireRow[]; extra: string[]; safety: string[]; way: CodeWay };

/** What planBuild() needs from a guide. */
export const benchInput = (g: Guide): GuideInput => ({ board: g.boardComponent, hasBreadboard: g.parts.some((p) => p.component === "breadboard"), instances: g.instances, connections: g.connections });
export function codeWay(g: Guide): CodeWay {
  return g.code[0]!.language === "cpp" ? "arduino" : /^raspberry-pi-(?!pico)/.test(g.boardComponent) ? "pi" : "micropython";
}

const bare = (s: string) => s.replace(/\s*\([^)]*\)/g, "").trim();
/** A lone minus, or one that ends a pin name, set as a real minus sign. */
const sign = (p: string) => p.replace(/-$/, "−");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function describeBuild(g: Guide, plan: Plan, locale: Locale): BuildWords {
  const t = benchMessages[locale], items = new Map(plan.items.map((i) => [i.id, i])), way = codeWay(g), board = bare(COMPONENTS[plan.board].name);
  // The breadboard is drawn in the size the build needs, so its name drops the number of points.
  const plain = (c: ComponentId) => c === "breadboard" ? bare(localPartName(c, COMPONENTS[c].name, locale)).replace(/ 830.*/, "") : bare(localPartName(c, COMPONENTS[c].name, locale));
  const model = (c: ComponentId) => /^[A-Z][A-Z-]*\d[\w-]*/.exec(COMPONENTS[c].name)?.[0];
  const count = new Map<string, number>();
  for (const i of plan.items) if (i.component) count.set(i.component, (count.get(i.component) ?? 0) + 1);
  const value = (i: Item) => { const r = i.component === "resistor" ? ohms(i.label ?? "") : null; return r === null ? "" : r >= 1e6 ? `${r / 1e6} MΩ` : r >= 1e3 ? `${r / 1e3} kΩ` : `${r} Ω`; };
  /** A part's name; its label from the guide's diagram tells apart several of a kind. */
  const nameOf = (id: string): string => {
    const i = items.get(id)!;
    if (id === "board") return board; if (!i.component) return t.block;
    const v = value(i); if (v) return `${plain(i.component)} ${v}`;
    return count.get(i.component)! > 1 && i.label ? `${plain(i.component)} ${locale === "en" ? `“${i.label}”` : `«${i.label}»`}` : plain(i.component);
  };
  /** Shorter, for wires: the label of the diagram, or the model. */
  const shortOf = (id: string): string => { const i = items.get(id)!; return id === "board" ? board : !i.component ? t.block : value(i) || i.label?.split(/\s*→/)[0] || model(i.component) || plain(i.component); };
  const sides = new Map<string, Set<string>>();
  for (const w of plan.wires) for (const e of [w.a, w.b]) if (e.at.startsWith("rail.")) { const r = e.at.slice(5), s = sides.get(r[0]!) ?? new Set(); s.add(r[1]!); sides.set(r[0]!, s); }
  const rail = (at: string) => t.rail(at[5] === "-" ? "−" : "+", sides.get(at[5]!)!.size > 1 ? (at[6] === "a" ? "front" : "back") : null);
  const pinOf = (e: string): [string, string] => { const k = e.indexOf("."); return [e.slice(0, k), e.slice(k + 1)]; };
  const guideEnd = (w: Wire, side: "a" | "b") => (w.link === null ? null : g.connections[w.link]![side === "a" ? "from" : "to"]);

  /** One end of a wire, seen from the part the task is about: that part's own name is left out. */
  const endName = (w: Wire, side: "a" | "b", about: string | null): string => {
    const e: End = w[side], pin = guideEnd(w, side);
    if (e.at.startsWith("rail.")) return rail(e.at);
    if (!pin && /^(hole|block)\./.test(e.at)) return e.at.startsWith("hole.") ? t.hole(e.at.slice(5)) : t.blockEnd;
    const [o, p] = pinOf(pin ?? e.at), owner = o === about || (about !== null && o === "board") ? "" : `${shortOf(o)} `;
    return `${owner}${sign(p)}${e.at.startsWith("hole.") ? ` (${e.at.slice(5)})` : e.at.startsWith("block.") ? ` (${t.blockEnd})` : ""}`;
  };
  const tag = (w: Wire, side: "a" | "b"): string => { const e = w[side]; return e.at.startsWith("rail.") ? (e.at[5] === "-" ? "−" : "+") : e.at.startsWith("hole.") ? e.at.slice(5) : e.at.startsWith("block.") ? (guideEnd(w, side) ? pinOf(guideEnd(w, side)!)[1] : t.block) : pinOf(e.at)[1]; };

  const seat = (i: Item): string => {
    const pins = Object.entries(i.seat!.pins).sort((x, y) => Number(x[1][0]!.slice(1)) - Number(y[1][0]!.slice(1))), c = i.component!;
    if (c === "resistor") return t.either(nameOf(i.id), pins[0]![1][0]!, pins[1]![1][0]!);
    const note = (t.notes as Record<string, string>)[c];
    return `${nameOf(i.id)}: ${pins.map(([p, h]) => t.leg(sign(p), h.join(t.and))).join(", ")}.${note ? ` ${note}` : ""}`;
  };
  const wiring = (k: Task): string => {
    const list = k.wires.map((n) => plan.wires[n]!);
    if (k.about === "rails") return list.map((w) => (w.a.at.startsWith("hole.") && w.b.at.startsWith("hole.") ? t.link(w.a.at.slice(5), w.b.at.slice(5)) : `${cap(endName(w, "a", null))} → ${endName(w, "b", null)}.`)).join(" ");
    // Wires that start from the same pin are listed together.
    const from = new Map<string, string[]>();
    for (const w of list) {
      const near = w.link === null || pinOf(guideEnd(w, "a")!)[0] === k.about ? "a" : "b", x = endName(w, near, k.about);
      from.set(x, [...(from.get(x) ?? []), endName(w, near === "a" ? "b" : "a", k.about)]);
    }
    return `${nameOf(k.about)}: ${[...from].map(([x, to]) => `${x} → ${to.join(", ")}`).join("; ")}.`;
  };
  const last = g.steps[g.steps.length - 1]!;
  const steps = plan.steps.map((s): StepWords => {
    if (s.kind === "code") { const c = t.code[way]; return { title: c.title, short: c.short, intro: c.intro, check: c.check, mistake: c.mistake, tasks: [c.tasks[0](board), c.tasks[1](g.code[0]!.filename, g.simulation.baud)] }; }
    const w = t.steps[s.kind], n = s.of > 1 ? t.part(s.n, s.of) : "", bare = s.kind === "base" && !plan.bread ? t.noBread : null;
    const tasks = s.tasks.map((k) => (k.wires.length ? wiring(k) : k.about === "bread" ? t.bread(plan.bread!) : k.about === "board" ? t.board(board, !!plan.bread) : k.about === "blocks" ? t.blocks(k.items.length) : s.kind === "bread" ? seat(items.get(k.about)!) : t.place(nameOf(k.about))));
    return { title: n ? `${w.title}, ${n}` : w.title, short: s.of > 1 ? `${w.short} ${s.n}` : w.short, intro: bare?.intro ?? w.intro, check: s.kind === "run" ? last.expect[locale] : w.check, mistake: s.kind === "run" ? last.mistake[locale] : bare?.mistake ?? w.mistake, tasks };
  });

  const rows = plan.groups.map((x): PartRow => {
    const i = items.get(x.items[0]!)!, c = i.component, row = g.parts.find((p) => p.component === c), part = c ? COMPONENTS[c].finderPartId : undefined;
    return { id: x.id, name: c ? `${plain(c)}${value(i) ? ` ${value(i)}` : ""}` : t.block, why: c ? cap(row?.role[locale] ?? "") : t.blockWhy, qty: x.items.length, ...(part ? { part } : {}) };
  });
  const shown = new Set<string | null | undefined>(plan.items.map((i) => i.component));
  return {
    steps, rows, way, safety: g.safety.map((s) => s[locale]),
    extra: g.parts.filter((p) => !shown.has(p.component)).map((p) => bare(localPartName(p.component, p.name, locale))),
    wires: plan.wires.map((w) => { const note = w.link === null ? t.feeder : g.connections[w.link]!.note?.[locale]; return { a: endName(w, "a", null), b: endName(w, "b", null), pa: tag(w, "a"), pb: tag(w, "b"), color: w.color, ...(note ? { note } : {}) }; }),
  };
}
