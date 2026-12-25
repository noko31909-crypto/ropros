import { z } from "zod";
import { StudentViewSchema, type StudentView } from "@/lib/classes/schemas";

/**
 * The key itself is in an HttpOnly cookie. This flag only tells the guide pages that asking the class API is worth it,
 * so visitors without a class send no extra request.
 */
const FLAG = "ropros:class";
export const hasClass = (): boolean => { try { return localStorage.getItem(FLAG) === "1"; } catch { return false; } };
export function markClass(on: boolean): void {
  try { if (on) localStorage.setItem(FLAG, "1"); else localStorage.removeItem(FLAG); } catch { /* storage unavailable */ }
}

const Answer = z.object({ student: StudentViewSchema.nullable() });

/** The class of this browser, null without one. Throws when the server cannot answer. */
export async function loadSession(): Promise<StudentView | null> {
  const res = await fetch("/api/class/session", { cache: "no-store" });
  if (!res.ok) throw new Error(`class session: ${res.status}`);
  const { student } = Answer.parse(await res.json());
  markClass(student !== null);
  return student;
}

/** Continues with a personal key. Null when the key does not work. */
export async function openSession(key: string): Promise<StudentView | null> {
  const res = await fetch("/api/class/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key }) });
  if (res.status === 404 || res.status === 422) return null;
  if (!res.ok) throw new Error(`class session: ${res.status}`);
  const { student } = Answer.parse(await res.json());
  markClass(student !== null);
  return student;
}
