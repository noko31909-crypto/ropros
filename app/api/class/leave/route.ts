import type { NextRequest } from "next/server";
import { classJson, clearStudentKey, studentKey } from "@/lib/classes/session";
import { isCrossSiteRequest, isJsonRequest } from "@/lib/request-guard";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST: the student deletes themselves from the class, with all their progress. */
export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) return classJson({ error: "forbidden" }, 403);
  if (!isJsonRequest(req)) return classJson({ error: "unsupported_media_type" }, 415);
  const key = await studentKey();
  if (!key) return classJson({ error: "unauthorized" }, 401);
  const { error } = await (await createSupabaseServerClient()).rpc("leave_class", { p_key: key });
  if (error) return classJson({ error: "server_error" }, 502);
  return clearStudentKey(classJson({ left: true }));
}
