import type { NextRequest } from "next/server";
import { SessionBody } from "@/lib/classes/schemas";
import { classJson, clearStudentKey, setStudentKey, studentKey, studentView } from "@/lib/classes/session";
import { isCrossSiteRequest, isJsonRequest } from "@/lib/request-guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET: the class of this browser, or { student: null }. A key that no longer works is forgotten. */
export async function GET(req: NextRequest) {
  if (isCrossSiteRequest(req)) return classJson({ error: "forbidden" }, 403);
  const key = await studentKey();
  if (!key) return classJson({ student: null });
  try {
    const student = await studentView(key);
    return student ? classJson({ student }) : clearStudentKey(classJson({ student: null }));
  } catch { return classJson({ error: "server_error" }, 502); }
}

/** POST { key }: remembers the student key on this device. */
export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) return classJson({ error: "forbidden" }, 403);
  if (!isJsonRequest(req)) return classJson({ error: "unsupported_media_type" }, 415);
  let parsed;
  try { parsed = SessionBody.safeParse(await req.json()); } catch { return classJson({ error: "invalid_json" }, 400); }
  if (!parsed.success) return classJson({ error: "invalid_request" }, 422);
  try {
    const student = await studentView(parsed.data.key);
    return student ? setStudentKey(classJson({ student }), parsed.data.key) : classJson({ error: "unknown_key" }, 404);
  } catch { return classJson({ error: "server_error" }, 502); }
}

/** DELETE: logs out on this device. The student stays in the class. */
export async function DELETE(req: NextRequest) {
  if (isCrossSiteRequest(req)) return classJson({ error: "forbidden" }, 403);
  return clearStudentKey(classJson({ student: null }));
}
