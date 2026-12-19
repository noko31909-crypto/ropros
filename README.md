# ropros — layout blueprint

Next.js (App Router) + Tailwind CSS v4 + Lucide React. Dark by default.

## Run
```bash
npm install        # then commit package-lock.json and use `npm ci` in CI
npm run dev        # http://localhost:3000
npm run typecheck
```
Versions are pinned exactly. Check they're current before installing (`npm view next version`, etc.).

## Structure
```
app/
  layout.tsx            fonts, header, footer, skip link
  globals.css           design tokens (@theme) + utilities
  page.tsx              home: hero, stats, platforms, featured, finder + component library, community CTA
  projects/page.tsx     Project Hub: search, filter sidebar, card grid
  components/page.tsx   Component Library
  finder/page.tsx       Project Finder: your workbench (the parts you own) matched against every guide
  shopping/page.tsx     Shopping list: missing parts for your saved builds
  serial/page.tsx       Serial monitor (Web Serial, Chrome/Edge on a computer)
  community/page.tsx    Community feed, comments
  privacy, terms        Privacy policy and terms of use
components/
  brand/logo.tsx        wordmark + robot "o" mark (SVG)
  nav/site-header.tsx   sticky header, accessible dropdowns, mobile menu
  nav/site-footer.tsx
  cards/project-card.tsx
  ui/container.tsx, ui/button.tsx
lib/
  nav.ts                one nav config for header, mobile and footer
  projects.ts           placeholder data: replace with your catalog
```

## Design tokens
| Token | Value | Use |
|---|---|---|
| ink-950 / 900 / 850 | #07090C / #0B0F14 / #10151C | page, raised, cards |
| line | #1C2430 | hairline borders |
| fg / fg-muted | #E9EEF3 / #8B98A9 | text |
| accent | #FF7A1A | primary actions, active nav |
| signal | #2EE6C9 | live states and the Arduino pill only |
| brand-from → brand-to | #EFB3A3 → #A5A57A | logo gradient only |

Type: IBM Plex Sans (UI), JetBrains Mono (pins, code, labels), Gloock (logo and one display phrase per page).

## Next steps
- Replace the logo SVG with your exported vector in `components/brand/logo.tsx`.
- Set `CONTACT_EMAIL` (server-only) in Vercel so the privacy policy and terms show a contact address.
- Add yourself as a moderator: in the SQL editor, `insert into public.app_admins (user_id) select id from public.users where name = '<your maker name>';`
  then open `/admin` (also linked from your profile).
- Set `SITE_URL` once a custom domain is live (the sitemap and share links use it; Vercel's production domain otherwise).

## FTC Academy and the FIRST pathway
- `/ftc`: five levels of lessons (`content/ftc/level-*.ts`, index in `content/ftc/index.ts`), each with objectives, code,
  common mistakes, an exercise and a quiz (pass mark 70%). Calculators: `components/ftc/calculators.tsx`, maths in `lib/ftc/calc.ts`.
  Official links and the season (manual version, SDK) live in `lib/ftc/official.ts`: update them when FIRST releases a new season.
- `/first`: the "Start your FIRST journey" page (questionnaire, official team search links, journey milestones, help requests).
  `/first/club-kit`: a printable school club starter kit.
- Lesson code is reviewed, not tested on a robot, and says so on the page. ropros is independent of FIRST: lessons and
  certificates are not official FIRST material, and using the site does not qualify a team for any award.
- Pathway numbers on the home page come from `first_pathway_stats()` and show zero until people use the site.
  A milestone such as "joined a team" counts as verified only after a moderator verifies it in `/admin`.
- Database: `supabase/migrations/0007_first_pathway.sql` (dashboard copies `supabase/dashboard/12a`–`12e`, run in order).
  Attack tests: `supabase/tests/08_first.sql`, run by `supabase/tests/run.sh`.

## Impact, evidence, schools, mentors
- `/impact`: public numbers from `impact_stats()`; only moderator-verified records count, and page visits never do.
- `/evidence`: makers log outreach events; moderators verify them in `/admin`; verified ones can be downloaded as CSV for a team's own records.
  FTC judges do not review websites, so this is a record-keeping tool, not award evidence by itself.
- `/schools`: school partnership applications. `/connect`: volunteer mentors (18+, moderator-approved) and mentorship requests, matched by moderators.
- Database: `0008_impact_hub.sql` (dashboard copies 13a–13i), tests `supabase/tests/09_impact.sql`.

## Team Hub and tools
- `/team-hub`: private team workspace (Sustain plan, goals, meetings, skills matrix), joined by invite code. `0009_team_hub.sql`
  (dashboard copies 14a–14j), tests `supabase/tests/10_team_hub.sql`.
- `/ftc/tools`: five calculators. `/ftc/check/<level>`: level checks. `/ftc/certificate`: a printable ropros completion record,
  not an official FIRST certification.

## Portfolio draft and About
- `/team-hub/portfolio?team=<id>`: an editable portfolio draft from team records, printable (Save as PDF) or as Markdown. Check it against
  the current Competition Manual; it is a starting point, not award evidence.
- `/about`: mission, independence from FIRST, how numbers are counted, and how the site is developed (including AI-assisted development).

## Environment variables
| Name | Where | Required |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client + server | yes |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | client | optional (bot check on sign-up) |
| `CONTACT_EMAIL` | server | optional (contact on /privacy and /terms) |
| `SITE_URL` | server | optional on Vercel (sitemap, canonical links, share images) |
| `ENABLE_DEV_PAGES` | server | optional, development only |
| `FTC_API_USERNAME`, `FTC_API_TOKEN` | server | optional (official FTC team sync; register at ftc-events.firstinspires.org/services/API/register) |

Never put the Supabase service-role key in a `NEXT_PUBLIC_` variable or in client code.

## Deploy (Vercel)
1. Connect the repo, set the variables above, deploy `main`.
2. Run any new SQL from `supabase/dashboard/` in the Supabase SQL editor, in file order (for this release: 17a–17e).
3. Official FTC teams: a moderator opens `/admin` → Official teams → Sync KZ teams. The server calls the FTC Events API
   (`https://ftc-api.firstinspires.org/v2.0/{season}/events` and `/teams?eventCode=…&page=…`, HTTP Basic with the two
   `FTC_API_*` variables) and saves the list through `admin_sync_official_teams()`. Team Hub teams with a listed FTC number
   are matched automatically; the moderator verifies or rejects each match in the same panel. `/teams` shows the public list.
4. CI (`.github/workflows`) runs `npm ci`, typecheck, tests, `npm audit` and the database attack tests on every PR.

## Project Finder API
`POST /api/finder` with `{ "parts": ["Arduino Uno", "HC-SR04", "DC Motor"] }` returns:
- `ready`: projects where you own 100% of the required parts (microcontroller included)
- `close_matches`: missing 1–2 parts, none of them a board or chassis
- `meta.unrecognized_parts`: names not found in the parts library

Part names are matched through `lib/parts-catalog.ts` (ids, names, aliases), so "HC-SR04", "hc sr04" and "Ultrasonic Sensor" are the same part.
Matching logic is pure (`lib/finder/match.ts`). Run `npm test`.

Note: `npm test` uses Node's TypeScript stripping, which needs `.ts` extensions in imports. Before running it, either add `.ts` to the two imports inside `lib/finder/`, or swap the script for Vitest.

## Auth + database (Supabase)
1. Create a Supabase project, copy `.env.example` to `.env.local` and fill in the URL and anon key.
2. Run `supabase/migrations/0001_init.sql`, `0002_security_hardening.sql`, `0003_workbench_comments.sql`,
   `0004_moderation_notifications.sql`, `0005_tracks_and_makers.sql`, `0006_lab_mastery.sql`, `0007_first_pathway.sql` , `0008_impact_hub.sql` and `0009_team_hub.sql` in order, then `supabase/seed-guides.sql`
   and `supabase/dashboard/10e_tracks_seed.sql` (the learning tracks, generated from `lib/tracks.ts` by `scripts/tracks-seed.ts`)
   (Supabase CLI: `supabase db push`, or paste the files from `supabase/dashboard/` into the SQL editor, in order).
3. `POST /api/progress` with `{ projectId, action: "simulate" | "complete" }` saves progress for the signed-in user.
   `components/guide/progress-actions.tsx` has the "Run Simulator" / "Mark as Completed" buttons that call it.
4. Refresh the auth session in proxy/middleware as described in the Supabase SSR guide for Next.js.

Security model: passwords stay in Supabase Auth; RLS is on for every table; XP, levels, likes and progress
are written only by database functions/triggers, so they can't be set from the browser.
