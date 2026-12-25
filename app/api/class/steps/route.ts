import type { NextRequest } from "next/server";
import { StepsBody } from "@/lib/classes/schemas";
import { classJson, studentKey } from "@/lib/classes/session";
import { getGuide } from "@/lib/guides";
import { rateLimit } from "@/lib/rate-limit";
import { isCrossSiteRequest, isJsonRequest } from "@/lib/request-guard";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST { slug, ticks }: the ticked steps of an assigned guide. Who the student is comes only from the cookie. */
export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) return classJson({ error: "forbidden" }, 403);
  if (!isJsonRequest(req)) return classJson({ error: "unsupported_media_type" }, 415);
  const key = await studentKey();
  if (!key) return classJson({ error: "unauthorized" }, 401);
  if (!rateLimit(`class:${key}`, 90, 60_000).ok) return classJson({ error: "rate_limited" }, 429);
  let parsed;
  try { parsed = StepsBody.safeParse(await req.json()); } catch { return classJson({ error: "invalid_json" }, 400); }
  if (!parsed.success) return classJson({ error: "invalid_request" }, 422);
  const { slug, ticks } = parsed.data;
  if (getGuide(slug)?.steps.length !== ticks.length) return classJson({ error: "invalid_request" }, 422);
  const { data, error } = await (await createSupabaseServerClient()).rpc("save_class_steps", { p_key: key, p_slug: slug, p_ticks: ticks });
  if (error) {
    console.error("save_class_steps failed", { code: error.code });
    return classJson({ error: "server_error" }, 502);
  }
  // False: the key was replaced or the guide is no longer assigned. The next GET of the session tells which.
  return data === true ? classJson({ saved: true }) : classJson({ error: "not_assigned" }, 409);
}
