/** Progress of the 3D workshop in the browser's local storage. Anything unknown in it is dropped. */
import { PART_IDS, PIN, blockedBy, colorFor, type PartId, type Wire } from "./car.ts";
import { BUCK_FACTORY, BUCK_MAX, BUCK_MIN, FAULT_IDS, type FaultId } from "./circuit.ts";

export const WORKSHOP_KEY = "ropros:workshop";
export const STAGES = ["parts", "buck", "wires", "drive"] as const;
export type StageId = (typeof STAGES)[number];
export type Saved = { stage: StageId; placed: PartId[]; wires: Wire[]; buck: number; best: number | null; fixed: FaultId[] };
export const FRESH: Saved = { stage: "parts", placed: [], wires: [], buck: BUCK_FACTORY, best: null, fixed: [] };
const MAX_WIRES = 40;

export function parseSaved(raw: string | null): Saved {
  let v: unknown;
  try { v = JSON.parse(raw ?? "null"); } catch { return FRESH; }
  if (typeof v !== "object" || v === null) return FRESH;
  const o = v as Record<string, unknown>, list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
  const placed = new Set<PartId>();
  for (const id of PART_IDS) if (list(o.placed).includes(id) && !blockedBy(id, placed)) placed.add(id);
  const all = placed.size === PART_IDS.length, wires: Wire[] = [];
  if (all) for (const w of list(o.wires).slice(0, MAX_WIRES)) {
    if (typeof w !== "object" || w === null) continue;
    const { from, to } = w as Record<string, unknown>;
    if (typeof from === "string" && typeof to === "string" && from !== to && Object.hasOwn(PIN, from) && Object.hasOwn(PIN, to)) wires.push({ from, to, color: colorFor(from, to) });
  }
  const num = (x: unknown, lo: number, hi: number) => (typeof x === "number" && x >= lo && x <= hi ? x : null);
  return {
    stage: all ? STAGES.find((s) => s === o.stage) ?? "parts" : "parts", placed: [...placed], wires,
    buck: num(o.buck, BUCK_MIN, BUCK_MAX) ?? BUCK_FACTORY, best: num(o.best, 1, 3600), fixed: FAULT_IDS.filter((f) => list(o.fixed).includes(f)),
  };
}
export function readSaved(): Saved { try { return parseSaved(window.localStorage.getItem(WORKSHOP_KEY)); } catch { return FRESH; } }
export function writeSaved(s: Saved) { try { window.localStorage.setItem(WORKSHOP_KEY, JSON.stringify(s)); } catch { /* private mode: nothing is kept */ } }
