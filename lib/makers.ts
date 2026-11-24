/**
 * Maker names as public.users stores them (a check constraint in 0001): 3 to 24 letters, digits, "_" or ".".
 * Safe for client and server code: no imports.
 */
export const MAKER_NAME = /^[A-Za-z0-9_.]{3,24}$/;

export const isMakerName = (v: unknown): v is string => typeof v === "string" && MAKER_NAME.test(v);

/** The public page of a maker, or null for a name that cannot have one (the feed's "maker" fallback, say). */
export const makerHref = (name: string): string | null => (isMakerName(name) && name !== "maker" ? `/makers/${name}` : null);
