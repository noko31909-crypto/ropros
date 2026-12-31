# ropros — project context for Claude Code

ropros is a premium maker platform: a repository of hardware builds (166 Arduino/ESP32/Raspberry Pi builds, 40 robotics guides)
with a Project Finder (match the parts you own, kept as your workbench), a shopping list, a browser serial monitor,
site search, a component library and a community showcase with comments. No AI features: the assistant and the project
generator were removed; don't add AI wording or AI-styled UI back without the owner asking (the `/mcp` page was asked for).

## Stack
- Next.js (App Router) + TypeScript (strict) + Tailwind CSS v4 + lucide-react
- Supabase (Postgres + Auth + Storage). Schema: `supabase/migrations/0001_init.sql` + `0002_security_hardening.sql`
  + `0003_workbench_comments.sql` + `0004_moderation_notifications.sql` + `0005_tracks_and_makers.sql` + `0006_lab_mastery.sql` + `0007_first_pathway.sql` + `0008_impact_hub.sql` + `0009_team_hub.sql` + `0010_assessments_stories.sql` + `0011_team_robots.sql` + `0012_official_teams.sql` + `0013_classes.sql` + `0014_turn_machine.sql` (dashboard copies in `supabase/dashboard/` (6a–6e, 7a–7b, 8a–8g, 9a, 10a–10e, 11a, 12a–12e, 13a–13i, 14a–14j, 15a–15f, 16a–16d, 17a–17e, 18a–18k, 19a–19b, run in order; max 2 functions per file, unique dollar tags — the SQL editor mis-parses bigger scripts); keep their comments free of quotes and semicolons for the SQL editor).
  Attack tests: `supabase/tests/run.sh` against a throwaway local Postgres (CI runs it); every new rule or limit gets a check there, limits also a parallel one.
- zod for every external input. Versions are pinned exactly in package.json; verify they are current before installing.

## Design system (do not drift)
- Brand: Switch, the keycap mascot of Quattuor FTC #24881 (`public/switch.webp`, keycap mark in `components/brand/logo.tsx`).
  Keep the digits 24881 only on the socket; never mirror them.
- Dark by default, calm palette (owner request 2026-12): `app/globals.css` (@theme) ink-950…700 neutral graphite surfaces (#0f0f12…#34343f),
  `line` hairlines, `accent` #A78BFA soft violet = primary actions, links and focus (purple only as small accents, no glows),
  `signal` #2EE6C9 electric teal = live states and the Arduino pill only. The Switch mascot art and logo keep their own colours.
- Logo gradient (#D993FF lilac → #A43ADE violet) only for the wordmark and one display phrase per page.
- Type: IBM Plex Sans (UI), JetBrains Mono (pins, code), Gloock (display). Respect prefers-reduced-motion.
- Cards: Pinterest-style masonry (`columns-*`, `break-inside-avoid`), rounded-[28px], image on top, neon platform pill
  (Arduino teal, ESP32 orange, Raspberry Pi pink).

## Where things are
- i18n (en / ru / kk): `lib/i18n/config.ts` (`defineMessages`), one namespace per area in `lib/i18n/messages/*`.
  Server components: `ns[await getLocale()]` (`lib/i18n/server.ts`); client: `useMessages(ns)`. Locale = `lang` cookie,
  switched by `components/i18n/locale-switcher.tsx`. Every new UI string goes into all three languages.
- `components/auth/auth-provider.tsx` — session, profile (XP/level from `public.users`), sign-in modal (`useAuth()`)
- Sign-in to try (owner request 2026-12): the FTC and FLL simulators and every 3D build sit in `components/auth/sign-in-gate.tsx` (strings `lib/i18n/messages/gate.ts`). Students of a class pass without an
  account. Guides, lessons, calculators, finder and serial monitor stay open. It is only a page gate, never use it to protect data.
- `lib/nav.ts` — single nav config (header, mobile, footer)
- Home film (`components/home/intro-video.tsx`, `public/intro/`): `ropros-edit-loop.mp4` plays silently, `ropros-edit.mp4` (one minute, our own synthesized track) starts on
  "Watch with sound". Both are renders of the workshop's 3D scenes; the wire count in them comes from the guides. The maker edition shows the rover picture instead.
- Two sites, one repo (`lib/edition.ts`): `NEXT_PUBLIC_EDITION=maker` (its own Vercel project) is ropros without FTC, FLL and FIRST. `FULL_ONLY` sections
  answer 404 there (`proxy.ts`), nav, home, about, offline and `/admin` drop them, its own words are in `lib/i18n/messages/edition.ts`, and the mascot is the
  pixel art without the team number. Anything new about FTC/FLL/FIRST goes under a `FULL_ONLY` path or behind `MAKER`; CI builds that edition and
  `scripts/check-maker.ts` crawls it. Both sites share one database, so accounts, XP and community posts are the same.
- `content/guides/*.ts` — the guides. After adding or editing one, run `node --experimental-strip-types scripts/guides-index.ts`:
  it regenerates `index.ts` (all guides, server only), `catalog.ts` (card fields for hub/home/profile), `finder.ts`
  (what the parts finder searches) and `slugs.ts` (the 404 check in `proxy.ts`). Tests fail if they are stale.
- `lib/finder/*` — part normalization + matcher (pure, tested in `tests/finder.test.ts`), searching every guide; page at `/finder`
  (old `/ai/*` links redirect there, `next.config.ts`), API at `app/api/finder/route.ts`. `lib/parts-catalog.ts` must know every
  part a guide requires (tests check it), so it can be owned, matched and shopped for.
- Workbench (parts you own): `components/workbench/workbench-provider.tsx` (`useWorkbench()`): `public.user_parts` when signed in,
  local storage (`ropros:workbench`) for guests, merged into the account on sign-in. The Finder desk is the workbench;
  guide parts tables tick owned parts; `WorkbenchSummary` on home and profile.
- `/shopping` — missing parts for saved builds (`lib/saved.ts`) minus the workbench (`lib/shopping.ts`, store search links, no affiliate tags).
- `/serial` — Web Serial monitor (`components/serial/serial-monitor.tsx`, `lib/serial.ts`); guide code tabs link to it with the sketch's baud.
- `/turn` (0014, both editions): ten gear pairs that all visitors turn together until 10 billion turns ring the bell. `lib/turn/machine.ts` (pure numbers), `draw.ts` (canvas from the sprites in
  `public/turn/`, renders of our own 3D scenes), `components/turn/turn-machine.tsx`, strings `lib/i18n/messages/turn.ts`, tests `tests/turn.test.ts`. The browser calls `turn_stats()` and `add_turns()` itself;
  own turns live in local storage (`ropros:turn`). The database keeps sums per country and day only, never who turned. The videos send people here: the home page opens with a bar to it.
- Underlings is the owner's other project (owner request 2026-12-31: promote both). `lib/underlings.ts` is its early access page, linked from the home page, `/turn` and the footer. ropros never collects
  emails for it, and nothing here promises a price, a date or a download.
- MCP server (owner request 2026-12, the one place where the site talks about Claude): `POST /api/mcp`, page `/mcp`, strings `lib/i18n/messages/mcp.ts`. Hand-written, no SDK: `lib/mcp/protocol.ts`
  (stateless JSON-RPC, revisions 2026-07-28, 2025-11-25 and 2025-06-18), `lib/mcp/tools.ts` (6 read-only tools over the guides, finder, shopping list and circuit checker). It never reads cookies, accounts or the database.
  No model runs on ropros. Tests `tests/mcp.test.ts`.
- Search: `components/search/site-search.tsx` (header button, Ctrl/⌘+K, "/"), index in `lib/search.ts` (lazy-loaded).
- Community: `components/community/*` — feed, share modal, `post-dialog.tsx` + `comments.tsx` (comments), `build-logs.tsx`
  ("Built by the community" + "I built this" on guide pages; posts link to a guide through `community_posts.project_id`).
- `/privacy`, `/terms` — text in `lib/i18n/messages/legal.ts`; keep them in step with what the site stores. Contact = `CONTACT_EMAIL`
  (server env), else the GitHub issues link.
- Saved builds: `components/saved/saved-provider.tsx` (`useSavedBuilds()`): `public.saved_builds` when signed in, local storage for guests.
- Switch Lab (`/lab`, `/lab/<skill>`): lessons and questions in `content/lab/skills.ts` (Arduino and parts basics, shown first: `content/lab/basics.ts`; every wrong option carries its
  misconception; en/ru/kk), widgets in `components/lab/widgets.tsx`, mastery in `components/lab/use-lab-progress.ts`: local storage,
  plus `public.lab_mastery` via `save_lab_mastery()` when signed in (0006, max 20 skills). No XP from the lab. Mascot art in `public/switch/`.
- FTC Academy (`/ftc`, `/ftc/<lesson>`): lessons in `content/ftc/level-1.ts`…`level-5.ts` (types in `content/ftc/types.ts`,
  en/ru/kk, one right answer per question, code marked `status: "reviewed"`, never "tested"), calculators `components/ftc/calculators.tsx`
  (maths in `lib/ftc/calc.ts`), official URLs and season facts only in `lib/ftc/official.ts`. Progress: local storage `ropros:ftc`,
  plus `public.ftc_progress` via `save_ftc_progress()` when signed in (0007, best score kept, max 150 lessons). No XP. Tested in `tests/ftc.test.ts`.
  Never claim ropros is official FIRST material, that the site qualifies a team for an award, or that Arduino/ESP32/Pi are legal on FTC robots.
- FIRST pathway (`/first`, `/first/club-kit`): questionnaire (`lib/first/recommend.ts`, stores nothing), roles (`set_my_role()`),
  journey milestones (`report_journey_milestone()`; only moderators verify, `verify_journey_milestone()`), help requests
  (`submit_help_request()`, 3 a day, email shown to moderators only with consent). Public counts: `first_pathway_stats()`, zeros when empty,
  self-reported and verified kept apart. A site visit is never a recruited FIRST participant. Moderation: `components/moderation/pathway-admin.tsx`.
- Impact hub (0008, `components/impact/*`, strings `lib/i18n/messages/impact.ts`, zod in `lib/impact/schemas.ts`): `/impact` public numbers
  from `impact_stats()` (verified only, zeros when empty), `/evidence` outreach events (moderator verifies; CSV export via `lib/impact/csv.ts`,
  formula-injection safe), `/schools` partner applications (listed publicly only if approved and the school agreed), `/connect` mentors
  (18+ confirmed, moderator-approved, no direct contact: moderators match requests). Moderation: `components/moderation/impact-admin.tsx`.
  Never invent mentors, schools or partnerships; never count a page visit as a recruit.
- Before/after checks (0010, strings `lib/i18n/messages/assess.ts`): `/ftc/check/<n>?mode=pre` saves `l<n>-pre` via `save_ftc_pre()` (first attempt only,
  refused once the level check exists; not counted as lessons), shown by `components/ftc/before-after.tsx`; `/impact` shows pre and post averages
  from `impact_stats().assessments` (self-paced, never a controlled study). School case studies (`school_case_studies`, approved + listed schools only)
  and STEM collaborations (`stem_collaborations`, published only with consent) are written by moderators in `components/moderation/stories-admin.tsx`,
  shown on `/schools` and `/impact`. Never seed or invent either.
- CAD robots (0011): parsers `lib/ftc/sim/mesh-import.ts` (STL/OBJ/GLB, 25 MB, 2M triangles, no STEP/Draco/meshopt, chunked
  vertex-clustering decimation to 20k triangles), simulator panel `components/ftc/simulator/robot-loader.tsx` (local file never leaves the
  device, kept in IndexedDB by `lib/ftc/sim/robot-store.ts`; strings `lib/i18n/messages/robots.ts`). Team robots: private bucket `team-robots`
  at `<team>/<robot>.<ext>`; `register_team_robot()` checks limits and returns the path, Storage accepts uploads only at a registered path
  (`lib/team/robots.ts`, Team Hub tab `components/team/robots-tab.tsx`, `/ftc/simulator?teamRobot=<id>`, 60 s signed URLs). Footprint over 18 in
  only points to the Competition Manual; never state size rules.
- Official FTC teams (0012, strings `lib/i18n/messages/official-teams.ts`): `official_ftc_teams` (public FIRST data, anyone reads)
  is written only by `admin_sync_official_teams()`, called from `app/api/admin/ftc-teams/sync/route.ts` (moderators, `/admin`
  "Official teams", `components/moderation/official-teams-admin.tsx`). FTC Events API client `lib/ftc/events-api.ts` (server only,
  `FTC_API_USERNAME` + `FTC_API_TOKEN`, never NEXT_PUBLIC; parsing in `lib/ftc/events-schema.ts`, tested in `tests/official-teams.test.ts`).
  A Team Hub number in the latest synced season is matched by a trigger; only moderators verify (`admin_verify_team()`); any number
  change resets the check. Coaches edit details with `update_team()` (10 a day per team). `/teams` (`public_teams()`) shows
  "on ropros" only for verified teams whose coach chose to be listed. Never call the list or the check official FIRST records.
- FLL simulator (`/fll/simulator`, BIOGLOW 2026–27 table): pure engine in `lib/fll/sim/*` (field and missions at rulebook positions, SPIKE-style robot,
  safe Python subset for the SPIKE App 3 API: own tokenizer/parser/interpreter with a step limit, no eval; a project is main.py plus up to 5 own modules, `compileProject()`; examples use a drive.py helper library and no fixed sleeps), UI `components/fll/*`, strings
  `lib/i18n/messages/fll.ts`, tests `tests/fll-sim.test.ts`. Mission models are simplified, practice points only (never official scoring);
  examples are "reviewed", never tested on a real hub. BIOGLOW/FIRST used with permission; LEGO/SPIKE are plain trademark notices only.
- 3D workshop (`/workshop`): build the `four-wheel-drive-rover` guide in 3D, 11 steps from the parts to a test drive. Pure data and logic in `lib/workshop/rover/`:
  `data.ts` (parts, pins, the guide's 23 wires, tasks and a timeline per step: a part's place is a pure function of step and time), `meshes.ts`/`plate.ts`/`art.ts`
  (all models and labels drawn in code), `sim.ts` (drive physics, sonar and the guide's sketch as a generator, `withTune()`), `save.ts` (local storage `ropros:rover`),
  `stage.ts` (scene and camera). UI `components/workshop/rover/*`, strings `lib/i18n/messages/rover.ts`, tests `tests/rover.test.ts` (wires, parts and serial lines
  must match the guide). Step pictures `public/workshop/steps/*.webp` and the poster `public/workshop/rover.jpg` are renders of the scene.
- Repair bay (`/workshop/repair`): assemble, wire, break, repair and drive the `esp32-wifi-robot-car`. Pure logic `lib/workshop/car.ts` (parts, pins, `PLAN` = the
  guide's 20 wires, tests compare them), `circuit.ts` (what a wrong wire or voltage does, multimeter, 6 `FAULTS`), `drive.ts`; UI `components/workshop/*.tsx`,
  strings `lib/i18n/messages/workshop.ts`, tests `tests/workshop.test.ts`, local storage `ropros:workshop`, poster `public/workshop/car.jpg`.
- 3D builds of every guide (`/workshop/build`, `/workshop/build/<slug>`; the rover and the repair car redirect to their own scenes, `lib/workshop/bench/builds.ts`): generated from the
  guide's `instances` and `connections`, nothing is drawn by hand per guide. `lib/workshop/bench/`: `plan.ts` (breadboard holes, places, feeders, order of work; one wire per connection), `geo.ts` (real sizes and pin
  positions), `meshes.ts`/`art.ts` (part models and prints), `stage.ts` (scene; the last step is an illustration, never the sketch), `words.ts` (all texts, run on the server), `save.ts` (local storage `ropros:bench`).
  UI `components/workshop/bench/*`, shared `components/workshop/{scene-view,player}.tsx`, strings `lib/i18n/messages/bench.ts`, tests `tests/bench.test.ts` (nets equal the guide's, no hole used twice, no overlaps).
  A new guide gets its build by itself, but needs a picture `public/workshop/builds/<slug>.webp` (480×360 render of the scene), and a new component needs a model in `meshes.ts` and a size in `geo.ts`.
  All of them share our own WebGL engine (`lib/workshop/gl.ts`, `shaders.ts`, `shapes.ts`, `details.ts`, `textures.ts`, `paint.ts`; no three.js, no downloaded models).
  No XP. Simplified models: never call any of these builds tested.
- Team Hub (`/team-hub`, 0009, `components/team/team-hub.tsx`, strings `lib/i18n/messages/team.ts`): private team workspaces joined by
  invite code (coach/captain see it). Sustain plan, goals, meeting log, self-assessed skills matrix. Members only, maker names only.
  FTC tools page `/ftc/tools` (`lib/ftc/tools.ts`), level checks `/ftc/check/<n>` saved as `l<n>-check` (not counted as lessons in public
  numbers), completion record `/ftc/certificate` (never call it an official FIRST certification).
- Classes (0013, both editions): `/classes` (teacher, needs an account, `components/classes/teacher-classes.tsx`) and `/class` (student, no account:
  invite code + nickname, `student-class.tsx`), strings `lib/i18n/messages/classes.ts`, zod in `lib/classes/schemas.ts`. No client role can read the tables, everything
  goes through functions. A student is identified by a 12-character key: only its hash is stored, on the device it sits in the HttpOnly cookie `ropros_class`
  (`lib/classes/session.ts`, `app/api/class/*`); a teacher can issue a new one, which kills the old. `join_class()` is called straight from the browser, because it counts
  wrong codes per network address (100 in 10 minutes; correct codes are never counted, so 40 students behind one address can join). Step ticks of an assigned guide live in the
  class, not in local storage (`use-class-steps.ts`). "Build works" is written only by the teacher. The CSV holds totals only. Never ask students for an email, name or photo. No XP.
- Teacher lesson plans (`/ftc/teach`, `/ftc/teach/<lesson>`): built from each FTC lesson by `lib/ftc/lesson-plan.ts` (pure, tested;
  related titles resolved in `lib/ftc/plan-data.ts`), strings `lib/i18n/messages/teach.ts`, Markdown downloads from
  `app/ftc/teach/download/[file]/route.ts` (`<lesson>.md`, `level-<n>.md`). Suggestions only, never "official FIRST curriculum".
- Development timeline on `/about`: `content/timeline.ts` is generated from merged PRs; after merging, re-run
  `node --experimental-strip-types scripts/timeline.ts` (needs `gh`).
- Portfolio draft (`/team-hub/portfolio?team=`, `lib/team/portfolio.ts`, `components/team/portfolio.tsx`): built from team data, editable,
  print/PDF and Markdown, nothing stored; page budget from `SEASON` in `lib/ftc/official.ts`. Always "a starting draft", never "meets award rules".
- `/about` (`lib/i18n/messages/about.ts`): mission, independence from FIRST, data summary, development and the AI-assisted development
  disclosure (owner-requested). Repo URL: `REPO_URL` in `lib/legal.ts`.
- Learning tracks: `lib/tracks.ts` (which guides, in which order, and the XP bonus; titles in en/ru/kk). `scripts/tracks-seed.ts` writes
  `supabase/dashboard/10e_tracks_seed.sql` from it (tests fail when it is stale; give the owner that file to run after a change).
  `/tracks` (`components/tracks/track-list.tsx`): progress is guide completion (`my_track_progress()`), the bonus is paid only by
  `claim_track_bonus()` (once per track, one track bonus a day). Guide pages show a track chip, the home page a tracks strip.
- Maker pages: `/makers/<name>` (`app/makers/[name]/page.tsx`) from `maker_profile()`: name, level, XP, join date and counts of
  visible builds, never the email; banned makers are a 404, hidden posts are not counted, pages are noindex. Names in the feed,
  post dialog and comments link there (`components/makers/maker-link.tsx`); the feed query is shared in `components/community/use-feed.ts`.
- Moderation: report buttons (`components/community/report-dialog.tsx`), `/admin` (`components/moderation/admin-panel.tsx`).
  Moderators are rows in `public.app_admins`, added in the SQL editor only; every action is a DB function that re-checks `is_admin()`.
  Hidden posts are visible only to their author and moderators; banned makers cannot post, comment, like, report or upload.
- Notifications: `components/notifications/notification-bell.tsx` (comments on your posts, written by a trigger); `/community?post=<id>` opens a post.
- Account deletion: `components/profile/delete-account.tsx` (photos via the Storage API, then `delete_my_account()`).
- SEO: `app/sitemap.ts`, `app/robots.ts`, share images (`app/opengraph-image.tsx`, `app/projects/[slug]/opengraph-image.tsx`),
  guide structured data (`components/seo/guide-jsonld.tsx`, carries the CSP nonce). Site origin: `SITE_URL`, else Vercel's production domain.
- Raspberry Pi 5 guides use gpiozero (lgpio), never RPi.GPIO, which does not run on the Pi 5. After adding a guide, also run
  `node --experimental-strip-types scripts/guides-seed.ts` and give the owner the new `projects` rows to run (see `supabase/dashboard/10d_pi5_guides.sql`).
  If the guide joins a learning track, edit `lib/tracks.ts` and run `node --experimental-strip-types scripts/tracks-seed.ts` too.
- `app/api/progress/route.ts` — saves progress via the `record_progress` RPC
- `components/guide/*` — guide tabs, parts table, diagram slot, step checklist, code block, troubleshooting, banner, progress buttons
- `components/finder/*` — tags input, animated find button, results

## Still mocked / TODO
1. Removed: the AI assistant and the AI project generator (with their API routes, keys and the three.js 3D viewer).
2. Done on `/` (app/page.tsx): Supabase Auth sign-in/sign-up, session refresh in `proxy.ts`, XP via `/api/progress`,
   community feed/uploads/likes (`/community` too). `/projects` and `/finder` are built from the guide files, not from the database.
3. Done: learning tracks (0005, see above) and saved builds in the account (0004).
4. Guides live in `content/guides` (static, generated indexes); move them to Supabase only if editing without a deploy is needed.
5. Done: daily cap of 3 rewarded posts per user (`reward_post()`).
6. Rate limiter in `lib/rate-limit.ts` is in-memory (per-instance burst control only). Daily limits that matter live in
   Postgres (0002): 10 posts, 5 photos waiting without a post, 3 completed / 5 simulated guides paying XP; (0003) 50 comments a day,
   200 workbench parts; (0004) 300 saved builds, 20 reports a day; (0005) one track bonus a day; (0007) 150 FTC lessons, 3 help requests a day; (0008) 10 outreach events, 2 school applications, 3 mentorship requests a day; (0009) 3 teams per maker, 2 new teams a day, 40 members, 10 join attempts a day, 20 meetings per team a day, 100 goals per team; (0011) 10 robots per team, 5 robot uploads per maker a day; (0012) 5000 official teams per sync, 10 team detail edits per team a day; (0013) 10 classes per teacher, 3 new classes a day, 40 students and 20 guides per class, 100 wrong class codes per network address in 10 minutes; (0014) 600 turns per call, 6000 turns a minute per network address. The `assistant_usage` table and `consume_assistant_quota()` from 0002 are no longer used by the app.
7. Not built: flashing ESP32 firmware from the browser. It needs Espressif's `esptool-js` (install it through the Socket npm
   firewall, not straight from npmjs) and firmware to flash: the guides ship source code, not binaries.
8. Shopping list prices: none on purpose (no price source); the links open each shop's own search.

## Rules
- Never trust ids from request bodies for ownership; use the verified session (`supabase.auth.getUser()`).
- XP, levels, likes_count, comments_count, progress, notifications, hidden posts and bans are written only by DB functions/triggers. Never from the client.
- No dangerouslySetInnerHTML for user or model content. No secrets with NEXT_PUBLIC_. No service-role key in client code.
- Cookie-authenticated POST routes call `isCrossSiteRequest` and `isJsonRequest` (`lib/request-guard.ts`).
- The CSP in `proxy.ts` is nonce-based: no inline scripts or eval; a new image or API host must be added there.
- No fake community activity in production: seed data belongs in dev fixtures only.
- Before finishing a task: `npm run typecheck` and `npm test`.

## Social video (owner's standing rule)
- Every time a video is created (Reels, TikTok, promos), start with the `/promo` command and the enabled skills
  (`ig-reel` for hook, script and beat sheet; `ig-caption` + `ig-human` for the text) and generate the footage with
  Higgsfield AI video models. Plain text-on-dark Remotion slideshows are not acceptable as finished posts.
- Always send the finished video and caption for approval before publishing (the Instagram API cannot delete posts).
- TikTok titles always include #fyp #recommendations #рекомендации (owner request, 2026-10-25), max 150 chars.
- Post at most 1 Reel per day via the Instagram API (6 in two hours got the app temporarily blocked).
