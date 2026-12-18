/** Next steps for the FIRST journey questionnaire. Pure, tested in tests/ftc.test.ts. */
export type Answers = { who?: string; exp?: string; team?: string; goal?: string };
export type RecKey = "lab" | "projects" | "level1" | "level2" | "level3" | "search" | "getStarted" | "clubKit" | "help" | "level5";

/** Pure: which next steps fit the answers. Exported for tests. */
export function recommend(a: Answers): RecKey[] {
  const out: RecKey[] = [];
  if (a.exp === "none") out.push("lab", "projects");
  else if (a.exp === "some") out.push("level1");
  if (a.who === "member") out.push("level3", "level5");
  if (a.goal === "learn") out.push(a.exp === "lots" ? "level3" : "level1");
  if (a.goal === "join") out.push("level2", a.team === "no" ? "help" : "search");
  if (a.goal === "start") out.push("level2", "getStarted", "help");
  if (a.goal === "club" || a.who === "teacher") out.push("clubKit", "getStarted");
  if (a.team === "unknown") out.push("search");
  return [...new Set(out)].slice(0, 5);
}

