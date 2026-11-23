/** Writes supabase/dashboard/10e_tracks_seed.sql from lib/tracks.ts (tests fail when it is stale).
 *  node --experimental-strip-types scripts/tracks-seed.ts */
import fs from "node:fs";
import { TRACKS, tracksSeedSql } from "../lib/tracks.ts";

fs.writeFileSync(new URL("../supabase/dashboard/10e_tracks_seed.sql", import.meta.url), tracksSeedSql());
console.log(`supabase/dashboard/10e_tracks_seed.sql: ${TRACKS.length} tracks, ${TRACKS.reduce((n, t) => n + t.guides.length, 0)} steps`);
