import { z } from "zod";

/**
 * Response shapes of the FIRST Tech Challenge Events API v2.0, from its OpenAPI document
 * (https://ftc-events.firstinspires.org/swagger/v2.0/swagger.json, read 2026-12-19):
 *   GET /v2.0/{season}/events                      -> SeasonEventListingsModel_Version2 { events, eventCount }
 *   GET /v2.0/{season}/teams?eventCode=&page=      -> SeasonTeamListingsModel_Version2 { teams, teamCountTotal, teamCountPage, pageCurrent, pageTotal }
 * Team values are pass-through from FIRST registration and may be null. Only the fields below are kept; zod drops the rest.
 * Each row is parsed on its own, so one malformed row is dropped instead of failing the whole page.
 */
const text = z.string().nullish();

export const ApiTeam = z.object({
  teamNumber: z.number().int().min(1).max(99999),
  nameShort: text,
  nameFull: text,
  city: text,
  stateProv: text,
  country: text,
  rookieYear: z.number().int().nullish(),
});

export const ApiTeamPage = z.object({
  teams: z.array(z.unknown()).nullish(),
  teamCountTotal: z.number().int().nonnegative().nullish(),
  pageCurrent: z.number().int().nonnegative().nullish(),
  pageTotal: z.number().int().nonnegative().nullish(),
});

export const ApiEvent = z.object({
  code: z.string().min(1).max(40).regex(/^[A-Za-z0-9]+$/),
  name: text,
  regionCode: text,
  country: text,
  dateStart: text,
});

export const ApiEventList = z.object({ events: z.array(z.unknown()).nullish() });

/** Where a region's teams come from: events with this regionCode, and teams whose country is this name. */
export const REGIONS = {
  // regionCode KZ is the event region at https://ftc-events.firstinspires.org/2026/region/KZ. The country spelling in team
  // records is not documented; it is compared case-insensitively.
  KZ: { regionCode: "KZ", country: "Kazakhstan" },
} as const;
export type RegionKey = keyof typeof REGIONS;

/** A row for admin_sync_official_teams() (0012). Text is cut to the column limits. */
export type OfficialTeam = {
  team_number: number; name_short: string | null; name_full: string | null; city: string | null;
  state_prov: string | null; country: string | null; rookie_year: number | null;
};

const clip = (s: string | null | undefined, max: number): string | null => {
  const v = (s ?? "").trim();
  return v ? v.slice(0, max) : null;
};

export function toOfficialTeam(t: z.infer<typeof ApiTeam>): OfficialTeam {
  const rookie = t.rookieYear ?? null;
  return {
    team_number: t.teamNumber,
    name_short: clip(t.nameShort, 120),
    name_full: clip(t.nameFull, 300),
    city: clip(t.city, 80),
    state_prov: clip(t.stateProv, 80),
    country: clip(t.country, 80),
    rookie_year: rookie !== null && rookie >= 1989 && rookie <= 2100 ? rookie : null,
  };
}

/** One page of /teams. A page that is not the documented shape throws. */
export function parseTeamPage(raw: unknown): { teams: OfficialTeam[]; dropped: number; pageTotal: number } {
  const page = ApiTeamPage.parse(raw);
  const rows = page.teams ?? [];
  const teams: OfficialTeam[] = [];
  for (const r of rows) {
    const p = ApiTeam.safeParse(r);
    if (p.success) teams.push(toOfficialTeam(p.data));
  }
  return { teams, dropped: rows.length - teams.length, pageTotal: page.pageTotal ?? 1 };
}

/** /events, keeping only the events of one region. */
export function parseRegionEvents(raw: unknown, region: RegionKey): z.infer<typeof ApiEvent>[] {
  const { regionCode, country } = REGIONS[region];
  const rows = ApiEventList.parse(raw).events ?? [];
  return rows.flatMap((r) => {
    const p = ApiEvent.safeParse(r);
    if (!p.success) return [];
    const e = p.data;
    const inRegion = e.regionCode?.toUpperCase() === regionCode || e.country?.trim().toLowerCase() === country.toLowerCase();
    return inRegion ? [e] : [];
  });
}

export function isRegionTeam(t: OfficialTeam, region: RegionKey): boolean {
  return t.country?.toLowerCase() === REGIONS[region].country.toLowerCase();
}

/** One row per team number (the first seen wins), sorted by number. */
export function mergeTeams(lists: OfficialTeam[][]): OfficialTeam[] {
  const byNumber = new Map<number, OfficialTeam>();
  for (const list of lists) for (const t of list) if (!byNumber.has(t.team_number)) byNumber.set(t.team_number, t);
  return [...byNumber.values()].sort((a, b) => a.team_number - b.team_number);
}

/** The API season of a "2026-2027" style season name: the first year. */
export function apiSeason(name: string): number {
  return Number(name.slice(0, 4));
}
