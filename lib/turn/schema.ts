import { z } from "zod";

/** What turn_stats() and add_turns() answer (migration 0014). */
export const TurnStats = z.object({
  total: z.number().int().nonnegative(),
  today: z.number().int().nonnegative(),
  countries: z.array(z.object({ c: z.string().regex(/^[A-Z]{2}$/), n: z.number().int().nonnegative() })).max(8),
  counted: z.number().int().nonnegative().optional(),
});
export type TurnStats = z.infer<typeof TurnStats>;

/** Kept on the device: your own whole turns and the ones the database has not confirmed yet. */
export const TurnStore = z.object({ mine: z.number().int().min(0).max(1e9), unsent: z.number().int().min(0).max(100_000) });
export type TurnStore = z.infer<typeof TurnStore>;
