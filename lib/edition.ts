/**
 * Two sites from one repository. The default edition is ropros with everything; the maker edition
 * (NEXT_PUBLIC_EDITION=maker, set in its own Vercel project) is the same platform without FTC, FLL and FIRST.
 * Pure, so tests and the client can import it. Next.js inlines the value at build time.
 */
export const MAKER = process.env.NEXT_PUBLIC_EDITION === "maker";

/** Sections that exist only in the full edition. The maker edition answers them with a 404. */
export const FULL_ONLY = ["/ftc", "/fll", "/first", "/teams", "/team-hub", "/impact", "/evidence", "/schools", "/connect", "/api/admin/ftc-teams"] as const;

/** Whether a path belongs to one of those sections (query and hash ignored). */
export function isFullOnly(path: string): boolean {
  const p = path.split(/[?#]/)[0]!;
  return FULL_ONLY.some((x) => p === x || p.startsWith(`${x}/`));
}
