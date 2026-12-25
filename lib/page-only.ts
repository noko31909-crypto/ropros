/** The address without ?query and #fragment: a class code, a team id or a one-time sign-in code can sit there. */
export function pageOnly(url: string): string {
  const u = new URL(url);
  return u.origin + u.pathname;
}
