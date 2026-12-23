/** Progress in the generated builds, in the browser's local storage: one entry per guide, the last ones opened. Anything unknown in it is dropped. */
export const BENCH_KEY = "ropros:bench";
/** `done` holds finished tasks as `step:task`, `kit` the ticked parts. */
export type BenchSaved = { step: number; done: string[]; kit: string[] };
export const FRESH_BENCH: BenchSaved = { step: 0, done: [], kit: [] };
const KEEP = 40;

function all(raw: string | null): Record<string, unknown> {
  try { const v: unknown = JSON.parse(raw ?? "null"); return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {}; } catch { return {}; }
}
/** `tasks` is the number of tasks in each step and `kit` the rows of the parts list, both from today's plan. */
export function parseBench(raw: string | null, slug: string, tasks: readonly number[], kit: readonly string[]): BenchSaved {
  const box = all(raw), v = Object.hasOwn(box, slug) ? box[slug] : null;
  if (typeof v !== "object" || v === null) return FRESH_BENCH;
  const o = v as Record<string, unknown>, list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
  return { step: Number.isInteger(o.step) && tasks[o.step as number] !== undefined ? (o.step as number) : 0, done: tasks.flatMap((n, s) => Array.from({ length: n }, (_, i) => `${s}:${i}`)).filter((x) => list(o.done).includes(x)), kit: kit.filter((k) => list(o.kit).includes(k)) };
}
/** The stored text with this build put last; the oldest entries go first. */
export function packBench(raw: string | null, slug: string, s: BenchSaved): string {
  const rest = Object.entries(all(raw)).filter(([k]) => k !== slug).slice(1 - KEEP);
  return JSON.stringify(Object.fromEntries([...rest, [slug, s]]));
}
export function readBench(slug: string, tasks: readonly number[], kit: readonly string[]): BenchSaved { try { return parseBench(window.localStorage.getItem(BENCH_KEY), slug, tasks, kit); } catch { return FRESH_BENCH; } }
export function writeBench(slug: string, s: BenchSaved) { try { window.localStorage.setItem(BENCH_KEY, packBench(window.localStorage.getItem(BENCH_KEY), slug, s)); } catch { /* private mode: nothing is kept */ } }
