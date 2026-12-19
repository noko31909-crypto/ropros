import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import { isCrossSiteRequest, isJsonRequest } from "@/lib/request-guard";
import { FtcApiError, fetchRegionTeams, ftcApiCredentials } from "@/lib/ftc/events-api";
import { apiSeason } from "@/lib/ftc/events-schema";
import { SEASON } from "@/lib/ftc/official";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Body = z.object({
  season: z.number().int().min(2015).max(2100).optional(),
  region: z.literal("KZ"),
}).strict();

const SyncResult = z.object({
  season: z.number().int(), received: z.number().int(), upserted: z.number().int(), removed: z.number().int(), total: z.number().int(),
});

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * POST /api/admin/ftc-teams/sync   { "region": "KZ", "season"?: 2026 }
 * Moderators only: copies a region's official teams from the FTC Events API into official_ftc_teams through
 * admin_sync_official_teams(), which checks is_admin() again under the caller's own session. Teams missing from FIRST's
 * list are removed only when the whole list was fetched.
 */
export async function POST(req: NextRequest) {
  if (isCrossSiteRequest(req)) return json({ error: "forbidden" }, 403);
  if (!isJsonRequest(req)) return json({ error: "unsupported_media_type" }, 415);

  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return json({ error: "unauthorized" }, 401);

  const limit = rateLimit(`ftc-sync:${user.id}`, 3, 10 * 60_000);
  if (!limit.ok) return json({ error: "rate_limited", retryAfter: limit.retryAfter }, 429);

  let parsed;
  try { parsed = Body.safeParse(await req.json()); } catch { return json({ error: "invalid_json" }, 400); }
  if (!parsed.success) return json({ error: "invalid_request" }, 422);

  // Checked before calling FIRST, so non-moderators never spend the API token. The RPC checks again.
  const { data: isAdmin } = await supabase.rpc("is_admin");
  if (isAdmin !== true) return json({ error: "forbidden" }, 403);

  const creds = ftcApiCredentials();
  if (!creds) return json({ error: "not_configured", message: "Set FTC_API_USERNAME and FTC_API_TOKEN in the server environment." }, 503);

  const season = parsed.data.season ?? apiSeason(SEASON.name);
  let fetched;
  try {
    fetched = await fetchRegionTeams(season, parsed.data.region, creds);
  } catch (e) {
    const status = e instanceof FtcApiError ? e.status : 0;
    console.error("ftc teams fetch failed", { status, season });
    return json({ error: status === 401 ? "upstream_auth" : "upstream", status }, 502);
  }

  const replace = fetched.complete && fetched.teams.length > 0;
  const { data, error } = await supabase.rpc("admin_sync_official_teams", { p_season: season, p_teams: fetched.teams, p_replace: replace });
  if (error) {
    if (error.code === "42501") return json({ error: "forbidden" }, 403);
    console.error("admin_sync_official_teams failed", { code: error.code, season });
    return json({ error: "server_error" }, 500);
  }
  const result = SyncResult.safeParse(data);
  return json({
    ...(result.success ? result.data : {}),
    events: fetched.events, requests: fetched.requests, dropped: fetched.dropped, complete: fetched.complete, replaced: replace,
  });
}
