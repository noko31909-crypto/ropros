/** Where the maker is in the rover build, in the browser's local storage. Anything unknown in it is dropped. */
import { KIT, STEPS, TASKS, type KitId, type StepId } from "./data.ts";
import { TUNE, TUNE_RANGE, type Tune } from "./sim.ts";

export const ROVER_KEY = "ropros:rover";
/** `done` holds finished tasks as `step:task`, `kit` the ticked rows of the parts list. */
export type RoverSaved = { step: StepId; done: string[]; kit: KitId[]; tune: Tune; goal: boolean };
export const FRESH_ROVER: RoverSaved = { step: "parts", done: [], kit: [], tune: TUNE, goal: false };
export const ALL_TASKS: string[] = STEPS.flatMap((s) => Array.from({ length: TASKS[s] }, (_, i) => `${s}:${i}`));

export function parseRover(raw: string | null): RoverSaved {
  let v: unknown;
  try { v = JSON.parse(raw ?? "null"); } catch { return FRESH_ROVER; }
  if (typeof v !== "object" || v === null) return FRESH_ROVER;
  const o = v as Record<string, unknown>, list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
  const t = (typeof o.tune === "object" && o.tune !== null ? o.tune : {}) as Record<string, unknown>, tune = { ...TUNE };
  for (const k of Object.keys(TUNE) as (keyof Tune)[]) { const x = t[k], [lo, hi] = TUNE_RANGE[k]; if (typeof x === "number" && x >= lo && x <= hi) tune[k] = Math.round(x); }
  return { step: STEPS.find((s) => s === o.step) ?? "parts", done: ALL_TASKS.filter((x) => list(o.done).includes(x)), kit: KIT.filter((k) => list(o.kit).includes(k)), tune, goal: o.goal === true };
}
export function readRover(): RoverSaved { try { return parseRover(window.localStorage.getItem(ROVER_KEY)); } catch { return FRESH_ROVER; } }
export function writeRover(s: RoverSaved) { try { window.localStorage.setItem(ROVER_KEY, JSON.stringify(s)); } catch { /* private mode: nothing is kept */ } }
