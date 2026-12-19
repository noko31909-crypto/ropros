/** Search over FIRST's public team list (official_ftc_teams), shared by the Team Hub picker. Pure, tested. */

/** Cleans what the person typed into a safe ilike pattern (PostgREST also treats * as a wildcard). */
export function searchPattern(q: string): string | null {
  const s = q.normalize("NFKC").replace(/[*\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  if (s.length < 2 && !/^\d$/.test(s)) return null;
  return `%${s.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}
