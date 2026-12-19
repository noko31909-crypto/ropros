import "server-only";
import { isRegionTeam, mergeTeams, parseRegionEvents, parseTeamPage, type OfficialTeam, type RegionKey } from "@/lib/ftc/events-schema";

/**
 * FIRST Tech Challenge Events API client, server only. Docs: https://ftc-events.firstinspires.org/api-docs
 * Base URL from the OpenAPI document: https://ftc-api.firstinspires.org/v2.0/{season}/...
 * Auth: HTTP Basic, base64 of "username:AuthorizationKey" (register at https://ftc-events.firstinspires.org/services/API/register).
 * FIRST blocks tokens that are published, so they live only in server env: FTC_API_USERNAME and FTC_API_TOKEN.
 * The docs name no request rate limit; they do support If-Modified-Since / Last-Modified. A sync is a manual moderator action,
 * so every page is fetched fresh, with a per-request timeout, a page cap and an overall time budget.
 */
const BASE = "https://ftc-api.firstinspires.org/v2.0";
const REQUEST_TIMEOUT_MS = 15_000;
const BUDGET_MS = 45_000;
const MAX_EVENTS = 40;
const MAX_PAGES_PER_EVENT = 10;
const MAX_LISTING_PAGES = 60;

export class FtcApiError extends Error {
  constructor(public readonly status: number) { super(`FTC Events API answered ${status}`); }
}

export function ftcApiCredentials(): { username: string; token: string } | null {
  const username = process.env.FTC_API_USERNAME?.trim();
  const token = process.env.FTC_API_TOKEN?.trim();
  return username && token ? { username, token } : null;
}

export type RegionTeams = { teams: OfficialTeam[]; events: number; requests: number; dropped: number; complete: boolean };

/**
 * Every team of a region in a season: the teams of the region's events, plus the season listing filtered by country.
 * complete is false when a cap or the time budget cut the fetch short, so the caller must not remove missing teams.
 */
export async function fetchRegionTeams(season: number, region: RegionKey, creds: { username: string; token: string }): Promise<RegionTeams> {
  const auth = `Basic ${Buffer.from(`${creds.username}:${creds.token}`).toString("base64")}`;
  const deadline = Date.now() + BUDGET_MS;
  let requests = 0;
  let dropped = 0;
  let complete = true;

  const get = async (path: string, query: Record<string, string | number> = {}): Promise<unknown> => {
    const url = new URL(`${BASE}/${season}/${path}`);
    for (const [k, v] of Object.entries(query)) url.searchParams.set(k, String(v));
    requests += 1;
    const res = await fetch(url, {
      headers: { Authorization: auth, Accept: "application/json", "User-Agent": "ropros-team-sync" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!res.ok) throw new FtcApiError(res.status);
    return res.json();
  };

  const pages = async (query: Record<string, string | number>, cap: number): Promise<OfficialTeam[]> => {
    const out: OfficialTeam[] = [];
    for (let page = 1; ; page++) {
      if (Date.now() > deadline || page > cap) { complete = false; break; }
      const p = parseTeamPage(await get("teams", { ...query, page }));
      out.push(...p.teams);
      dropped += p.dropped;
      if (page >= p.pageTotal) break;
    }
    return out;
  };

  const events = parseRegionEvents(await get("events"), region);
  if (events.length > MAX_EVENTS) complete = false;
  const lists: OfficialTeam[][] = [];
  for (const e of events.slice(0, MAX_EVENTS)) lists.push(await pages({ eventCode: e.code }, MAX_PAGES_PER_EVENT));
  lists.push((await pages({}, MAX_LISTING_PAGES)).filter((t) => isRegionTeam(t, region)));
  return { teams: mergeTeams(lists), events: events.length, requests, dropped, complete };
}
