#!/bin/bash
# Attack tests for the database rules, run against a throwaway local PostgreSQL (16+) set up like Supabase.
#   PGHOST=/tmp PGPORT=5432 PGUSER=postgres supabase/tests/run.sh [after|before]
# after (default) = 0001 + 0002 + 0003 + 0004 + 0005 + 0006 + 0007 + 0008 + 0009 + 0010 + 0011 + 0012 + 0013 + 0014, before = 0001 only. Each check states the secure expectation, so a FAIL line
# is a weakness. The parallel checks at the end fire requests at the same instant, so every limit is proven
# under concurrency. In "after" mode the script exits non-zero if any check fails, which is what CI relies on.
# It drops and recreates $TEST_DB (default ropros_test): never point it at production.
set -e
case "${PGHOST:-}" in *supabase*) echo "Refusing to run against a Supabase host." >&2; exit 1 ;; esac
D=$(cd "$(dirname "$0")" && pwd)
R=$(cd "$D/.." && pwd)
DB=${TEST_DB:-ropros_test}
MODE=${1:-after}
PSQL="psql -X -q -v ON_ERROR_STOP=1"
$PSQL -d postgres -c "drop database if exists $DB" -c "create database $DB" 2>/dev/null
P="$PSQL -d $DB"
$P -f "$D/00_supabase_stubs.sql"
$P -f "$R/migrations/0001_init.sql"
[ "$MODE" = after ] && $P -f "$R/migrations/0002_security_hardening.sql"
[ "$MODE" = after ] && $P -f "$R/migrations/0003_workbench_comments.sql"
[ "$MODE" = after ] && $P -f "$R/migrations/0004_moderation_notifications.sql"
[ "$MODE" = after ] && $P -f "$R/migrations/0005_tracks_and_makers.sql"
[ "$MODE" = after ] && $P -f "$R/migrations/0006_lab_mastery.sql"
[ "$MODE" = after ] && $P -f "$R/migrations/0007_first_pathway.sql"
[ "$MODE" = after ] && $P -f "$R/migrations/0008_impact_hub.sql"
[ "$MODE" = after ] && $P -f "$R/migrations/0009_team_hub.sql"
[ "$MODE" = after ] && $P -f "$R/migrations/0010_assessments_stories.sql"
[ "$MODE" = after ] && $P -f "$R/migrations/0011_team_robots.sql"
[ "$MODE" = after ] && $P -f "$R/migrations/0012_official_teams.sql"
[ "$MODE" = after ] && $P -f "$R/migrations/0013_classes.sql"
[ "$MODE" = after ] && $P -f "$R/migrations/0014_turn_machine.sql"
$P -f "$R/seed.sql"
$P -f "$D/01_qa.sql"
$P -f "$D/02_attacks.sql" >/dev/null
[ "$MODE" = after ] && $P -f "$D/03_after_fix.sql" >/dev/null
[ "$MODE" = after ] && $P -f "$D/04_features.sql" >/dev/null
[ "$MODE" = after ] && $P -f "$D/05_moderation.sql" >/dev/null
[ "$MODE" = after ] && $P -f "$D/06_tracks_makers.sql" >/dev/null
[ "$MODE" = after ] && $P -f "$D/07_lab.sql" >/dev/null
[ "$MODE" = after ] && $P -f "$D/08_first.sql" >/dev/null
[ "$MODE" = after ] && $P -f "$D/09_impact.sql" >/dev/null
[ "$MODE" = after ] && $P -f "$D/10_team_hub.sql" >/dev/null
[ "$MODE" = after ] && $P -f "$D/11_assessments.sql" >/dev/null
[ "$MODE" = after ] && $P -f "$D/12_team_robots.sql" >/dev/null
[ "$MODE" = after ] && $P -f "$D/13_official_teams.sql" >/dev/null
[ "$MODE" = after ] && $P -f "$D/14_classes.sql" >/dev/null
[ "$MODE" = after ] && $P -f "$D/15_turn.sql" >/dev/null
$P -c "select case when pass then 'PASS' else 'FAIL' end as result, name, left(detail, 70) as detail from qa.results order by n"
FAILED=$($P -tA -c "select count(*) from qa.results where not pass")
$P -tA -c "select count(*) filter (where pass) || ' passed, ' || count(*) filter (where not pass) || ' failed' from qa.results"

problems=()
expect() { echo "$1: $2 (expected $3)"; [ "$2" = "$3" ] || problems+=("$1: got $2, expected $3"); }
as() { echo "set role authenticated; select set_config('request.jwt.claim.sub','$1',false);"; }

C=33333333-3333-3333-3333-333333333333
$P -c "insert into auth.users (id, email) values ('$C', 'carol@example.com')"
$P -c "insert into storage.objects (bucket_id, name, owner) select 'community', '$C/r' || g || '.jpg', '$C' from generate_series(1, 15) g"
for i in $(seq 1 15); do $P -c "$(as $C) insert into public.community_posts (user_id,title,status,image_url) values ('$C','race $i','working','$C/r$i.jpg');" >/dev/null 2>&1 & done; wait
posts=$($P -tA -c "select count(*) from public.community_posts where user_id='$C'")
rewarded=$($P -tA -c "select count(*) from public.xp_events where user_id='$C' and reason='post'")
LF=$($P -tA -c "select id from public.projects where slug='line-follower'")
for i in $(seq 1 12); do $P -c "$(as $C) select * from public.record_progress('$LF','complete');" >/dev/null 2>&1 & done; wait
paid_once=$($P -tA -c "select count(*) from public.xp_events where user_id='$C' and reason='complete'")
J=12121212-1212-1212-1212-121212121212
$P -c "insert into auth.users (id, email) values ('$J', 'jo@example.com')"
for id in $($P -tA -c "select id from public.projects where is_published"); do $P -c "$(as $J) select * from public.record_progress('$id','complete');" >/dev/null 2>&1 & done; wait
paid_cap=$($P -tA -c "select count(*) from public.xp_events where user_id='$J' and reason='complete'")
F=55555555-5555-5555-5555-555555555555
$P -c "insert into auth.users (id, email) values ('$F', 'frank@example.com')"
for i in $(seq 1 12); do $P -c "$(as $F) insert into storage.objects (bucket_id, name, owner) values ('community', '$F/u$i.jpg', '$F');" >/dev/null 2>&1 & done; wait
uploads=$($P -tA -c "select count(*) from storage.objects where name like '$F/%'")

echo "--- parallel requests ---"
expect "15 simultaneous posts, rewarded" "$rewarded" 3
expect "12 simultaneous completes of one guide, paid" "$paid_once" 1
if [ "$MODE" = after ]; then
  expect "15 simultaneous posts, kept" "$posts" 10
  expect "simultaneous completes of every guide, paid" "$paid_cap" 3
  expect "12 simultaneous uploads with no post, stored" "$uploads" 5
  E=44444444-4444-4444-4444-444444444444
  $P -c "insert into auth.users (id, email) values ('$E', 'erin@example.com')"
  T=$(mktemp -d)
  for i in $(seq 1 20); do ($P -tA -c "$(as $E) select public.consume_assistant_quota(5);" > "$T/$i" 2>&1) & done; wait
  expect "20 simultaneous assistant calls with a limit of 5, allowed" "$(grep -lx t "$T"/* | wc -l)" 5
  rm -rf "$T"
  W=99999999-0000-4000-8000-000000000003
  $P -c "insert into auth.users (id, email) values ('$W', 'wes@example.com')"
  $P -c "insert into public.user_parts (user_id, part_id) select '$W', 'w' || g from generate_series(1, 190) g"
  for i in $(seq 1 25); do $P -c "$(as $W) insert into public.user_parts (user_id, part_id) values ('$W', 'x$i');" >/dev/null 2>&1 & done; wait
  expect "25 simultaneous parts onto a workbench holding 190 (limit 200), stored" "$($P -tA -c "select count(*) from public.user_parts where user_id='$W'")" 200
  BP=$($P -tA -c "select id from public.community_posts where title = 'Bob build'")
  $P -c "insert into public.post_comments (post_id, user_id, body) select '$BP', '$W', 'pre ' || g from generate_series(1, 40) g"
  for i in $(seq 1 25); do $P -c "$(as $W) insert into public.post_comments (post_id, user_id, body) values ('$BP', '$W', 'race $i');" >/dev/null 2>&1 & done; wait
  expect "25 simultaneous comments after 40 today (limit 50), stored" "$($P -tA -c "select count(*) from public.post_comments where user_id='$W'")" 50
  expect "comments_count after the comment race" "$($P -tA -c "select comments_count - (select count(*) from public.post_comments where post_id = '$BP') from public.community_posts where id = '$BP'")" 0
  SB=99999999-0000-4000-8000-000000000004
  $P -c "insert into auth.users (id, email) values ('$SB', 'sam@example.com')"
  $P -c "insert into public.saved_builds (user_id, slug) select '$SB', 'saved-' || g from generate_series(1, 290) g"
  for i in $(seq 1 25); do $P -c "$(as $SB) insert into public.saved_builds (user_id, slug) values ('$SB', 'race-$i');" >/dev/null 2>&1 & done; wait
  expect "25 simultaneous saves onto 290 saved builds (limit 300), stored" "$($P -tA -c "select count(*) from public.saved_builds where user_id='$SB'")" 300
  PA=99999999-0000-4000-8000-000000000005
  RP=99999999-0000-4000-8000-000000000006
  $P -c "insert into auth.users (id, email) values ('$PA', 'pat@example.com'), ('$RP', 'rob@example.com')"
  $P -c "insert into storage.objects (bucket_id, name, owner) values ('community', '$PA/p.jpg', '$PA')"
  $P -c "insert into public.community_posts (user_id, title, image_url) values ('$PA', 'Pat build', '$PA/p.jpg')"
  PP=$($P -tA -c "select id from public.community_posts where title = 'Pat build'")
  $P -c "insert into public.post_comments (post_id, user_id, body) select '$PP', '$PA', 'c' || g from generate_series(1, 40) g"
  $P -c "insert into public.content_reports (reporter_id, comment_id, reason) select '$RP', id, 'spam' from public.post_comments where post_id = '$PP' and body in ($(seq -s, 1 15 | sed "s/\([0-9]*\)/'c\1'/g"))"
  for i in $(seq 16 40); do $P -c "$(as $RP) insert into public.content_reports (reporter_id, comment_id, reason) select '$RP', id, 'spam' from public.post_comments where post_id = '$PP' and body = 'c$i';" >/dev/null 2>&1 & done; wait
  expect "25 simultaneous reports after 15 today (limit 20), stored" "$($P -tA -c "select count(*) from public.content_reports where reporter_id='$RP'")" 20
  # Track bonus: one payment per track however many claims arrive at once, and one track bonus a day.
  TP=99999999-0000-4000-8000-000000000007
  TQ=99999999-0000-4000-8000-000000000008
  $P -c "insert into auth.users (id, email) values ('$TP', 'tia@example.com'), ('$TQ', 'tom@example.com')"
  $P -c "insert into public.learning_tracks (slug, xp_bonus) values ('qa-race-a', 150), ('qa-race-b', 150), ('qa-race-c', 150)"
  $P -c "insert into public.learning_track_steps (track_id, position, project_id) select t.id, 1, p.id from public.learning_tracks t, public.projects p where t.slug like 'qa-race-%' and p.slug = 'line-follower'"
  $P -c "insert into public.user_progress (user_id, project_id, status, completed_at) select u, p.id, 'completed', now() from public.projects p, (values ('$TP'::uuid), ('$TQ'::uuid)) v(u) where p.slug = 'line-follower'"
  for i in $(seq 1 20); do $P -c "$(as $TP) select * from public.claim_track_bonus('qa-race-a');" >/dev/null 2>&1 & done; wait
  expect "20 simultaneous claims of one finished track, paid" "$($P -tA -c "select count(*) || '/' || (select xp from public.users where id = '$TP') from public.xp_events where user_id = '$TP' and reason = 'track'")" "1/150"
  for i in $(seq 1 8); do for t in a b c; do $P -c "$(as $TQ) select * from public.claim_track_bonus('qa-race-$t');" >/dev/null 2>&1 & done; done; wait
  expect "24 simultaneous claims of three finished tracks on one day, paid" "$($P -tA -c "select count(*) from public.xp_events where user_id = '$TQ' and reason = 'track'")" 1
  LM=f2f2f2f2-0000-4000-8000-0000000000f2
  $P -c "insert into auth.users (id, email) values ('$LM', 'lm@example.com')"
  for i in $(seq 1 25); do $P -c "$(as $LM) select public.save_lab_mastery('race-$i', 50);" >/dev/null 2>&1 & done; wait
  expect "25 simultaneous new lab skills, stored" "$($P -tA -c "select count(*) from public.lab_mastery where user_id = '$LM'")" 20
  FP=99999999-0000-4000-8000-000000000009
  $P -c "insert into auth.users (id, email) values ('$FP', 'fp@example.com')"
  $P -c "insert into public.ftc_progress (user_id, lesson, score) select '$FP', 'l1-seed-' || g, 50 from generate_series(1, 140) g"
  for i in $(seq 1 25); do $P -c "$(as $FP) select public.save_ftc_progress('l2-race-$i', 50);" >/dev/null 2>&1 & done; wait
  expect "25 simultaneous new FTC lessons onto 140 (limit 150), stored" "$($P -tA -c "select count(*) from public.ftc_progress where user_id = '$FP'")" 150
  for i in $(seq 1 20); do $P -c "$(as $FP) select public.submit_help_request('workshop', null, 'Race request number $i', true);" >/dev/null 2>&1 & done; wait
  expect "20 simultaneous help requests (limit 3 a day), stored" "$($P -tA -c "select count(*) from public.help_requests where user_id = '$FP'")" 3
  IP=99999999-0000-4000-8000-000000000010
  $P -c "insert into auth.users (id, email) values ('$IP', 'ip@example.com')"
  for i in $(seq 1 25); do $P -c "$(as $IP) select public.submit_outreach_event('Race event $i', 'demo', current_date, null, 10, 1, null);" >/dev/null 2>&1 & done; wait
  expect "25 simultaneous outreach events (limit 10 a day), stored" "$($P -tA -c "select count(*) from public.outreach_events where user_id = '$IP'")" 10
  for i in $(seq 1 20); do $P -c "$(as $IP) select public.apply_school_partner('Race school $i', 'City', 'Country', 'teacher', 10, true, 'Race application', true);" >/dev/null 2>&1 & done; wait
  expect "20 simultaneous school applications (limit 2 a day), stored" "$($P -tA -c "select count(*) from public.school_partners where user_id = '$IP'")" 2
  for i in $(seq 1 20); do $P -c "$(as $IP) select public.request_mentorship('cad', 'en', 'Race request number $i');" >/dev/null 2>&1 & done; wait
  expect "20 simultaneous mentorship requests (limit 3 a day), stored" "$($P -tA -c "select count(*) from public.mentorship_requests where user_id = '$IP'")" 3
  # The gear machine: 40 batches of 600 turns from one network at the same instant, 6000 a minute at most. They have to fall into one minute.
  while [ "$(date +%S)" -gt 40 ]; do sleep 1; done
  T0=$($P -tA -c "select public.turn_stats() ->> 'total'")
  for i in $(seq 1 40); do $P -c "set role anon; select set_config('request.headers','{\"cf-connecting-ip\":\"198.51.100.9\",\"cf-ipcountry\":\"FR\"}',false); select public.add_turns(600);" >/dev/null 2>&1 & done; wait
  expect "40 simultaneous batches of 600 turns from one network (limit 6000 a minute), counted" "$(( $($P -tA -c "select public.turn_stats() ->> 'total'") - T0 ))" 6000
  # Team Hub: every limit under parallel requests.
  TH=99999999-0000-4000-8000-000000000011
  $P -c "insert into auth.users (id, email) values ('$TH', 'th@example.com')"
  for i in $(seq 1 20); do $P -c "$(as $TH) select public.create_team('Race team $i', null, null);" >/dev/null 2>&1 & done; wait
  expect "20 simultaneous new teams (limit 2 a day), stored" "$($P -tA -c "select count(*) from public.team_members where user_id = '$TH'")" 2
  THT=$($P -tA -c "select team_id from public.team_members where user_id = '$TH' limit 1")
  for i in $(seq 1 30); do $P -c "$(as $TH) select public.add_meeting('$THT', current_date, 5, 'Race meeting $i');" >/dev/null 2>&1 & done; wait
  expect "30 simultaneous meetings (limit 20 per team a day), stored" "$($P -tA -c "select count(*) from public.team_meetings where team_id = '$THT'")" 20
  $P -c "insert into public.team_goals (team_id, title, area) select '$THT', 'Seed goal ' || g, 'outreach' from generate_series(1, 90) g"
  for i in $(seq 1 25); do $P -c "$(as $TH) select public.save_goal('$THT', null, 'Race goal $i', 'engineering', null, 'planned');" >/dev/null 2>&1 & done; wait
  expect "25 simultaneous goals onto 90 (limit 100 per team), stored" "$($P -tA -c "select count(*) from public.team_goals where team_id = '$THT'")" 100
  $P -c "insert into auth.users (id, email) select ('99999999-0000-4000-8000-1' || lpad(g::text, 11, '0'))::uuid, 'seat' || g || '@example.com' from generate_series(1, 55) g"
  $P -c "insert into public.team_members (team_id, user_id) select '$THT', ('99999999-0000-4000-8000-1' || lpad(g::text, 11, '0'))::uuid from generate_series(1, 29) g"
  THC=$($P -tA -c "select invite_code from public.teams where id = '$THT'")
  for g in $(seq 30 55); do U=99999999-0000-4000-8000-1$(printf '%011d' $g); $P -c "$(as $U) select public.join_team('$THC');" >/dev/null 2>&1 & done; wait
  expect "26 simultaneous joins onto 30 members (limit 40 per team), members" "$($P -tA -c "select count(*) from public.team_members where team_id = '$THT'")" 40
  TJ=99999999-0000-4000-8000-000000000012
  $P -c "insert into auth.users (id, email) values ('$TJ', 'tj@example.com')"
  $P -c "insert into public.teams (name, invite_code) select 'Open team ' || g, 'JJJJJJJ' || substr('ABCDEFGH', g, 1) from generate_series(1, 8) g"
  for g in A B C D E F G H; do $P -c "$(as $TJ) select public.join_team('JJJJJJJ$g');" >/dev/null 2>&1 & done; wait
  expect "8 simultaneous joins of different teams (limit 3 teams per maker), teams" "$($P -tA -c "select count(*) from public.team_members where user_id = '$TJ'")" 3
  TK=99999999-0000-4000-8000-000000000013
  $P -c "insert into auth.users (id, email) values ('$TK', 'tk@example.com')"
  for i in $(seq 1 25); do $P -c "$(as $TK) select public.join_team('QQQQQQQQ');" >/dev/null 2>&1 & done; wait
  expect "25 simultaneous code guesses (limit 10 a day), counted" "$($P -tA -c "select count(*) from public.team_usage where user_id = '$TK'")" 10
  # Before and after: the pre assessment is saved once, whatever arrives at the same instant.
  PA=99999999-0000-4000-8000-000000000020
  $P -c "insert into auth.users (id, email) values ('$PA', 'pa@example.com')"
  for i in $(seq 1 20); do $P -c "$(as $PA) select public.save_ftc_pre(3, $i);" >/dev/null 2>&1 & done; wait
  expect "20 simultaneous pre assessments of one level, stored" "$($P -tA -c "select count(*) from public.ftc_progress where user_id = '$PA' and lesson = 'l3-pre'")" 1
  # Team robots: 5 registrations per maker a day and 10 robots per team, under parallel requests.
  RR=99999999-0000-4000-8000-000000000030
  $P -c "insert into auth.users (id, email) values ('$RR', 'rr@example.com')"
  $P -c "insert into public.teams (id, name, invite_code) values ('$RR', 'Race robots', 'RRRRRRR4')"
  $P -c "insert into public.team_members (team_id, user_id, role) values ('$RR', '$RR', 'coach')"
  for i in $(seq 1 20); do $P -c "$(as $RR) select * from public.register_team_robot('$RR', 'Race bot $i', 'stl', 'mm', 'z', 0, 100);" >/dev/null 2>&1 & done; wait
  expect "20 simultaneous robot uploads (limit 5 a day), registered" "$($P -tA -c "select count(*) from public.team_robots where uploaded_by = '$RR'")" 5
  $P -c "insert into auth.users (id, email) select ('99999999-0000-4000-8000-2' || lpad(g::text, 11, '0'))::uuid, 'rs' || g || '@example.com' from generate_series(1, 10) g"
  $P -c "insert into public.team_members (team_id, user_id) select '$RR', ('99999999-0000-4000-8000-2' || lpad(g::text, 11, '0'))::uuid from generate_series(1, 10) g"
  for g in $(seq 1 10); do U=99999999-0000-4000-8000-2$(printf '%011d' $g); $P -c "$(as $U) select * from public.register_team_robot('$RR', 'Seat bot', 'stl', 'mm', 'z', 0, 100);" >/dev/null 2>&1 & done; wait
  expect "10 simultaneous robots onto 5 (limit 10 per team), stored" "$($P -tA -c "select count(*) from public.team_robots where team_id = '$RR'")" 10
  # Official teams: 10 team detail edits per team a day, under parallel requests.
  OE=99999999-0000-4000-8000-000000000040
  $P -c "insert into auth.users (id, email) values ('$OE', 'oe@example.com')"
  $P -c "insert into public.teams (id, name, invite_code) values ('$OE', 'Race edits', 'EEEEEEE4')"
  $P -c "insert into public.team_members (team_id, user_id, role) values ('$OE', '$OE', 'coach')"
  $P -c "insert into public.team_edits (team_id, user_id) select '$OE', '$OE' from generate_series(1, 4)"
  for i in $(seq 1 20); do $P -c "$(as $OE) select public.update_team('$OE', 'Race edits $i', $i, null, true);" >/dev/null 2>&1 & done; wait
  expect "20 simultaneous team edits after 4 today (limit 10 a day), stored" "$($P -tA -c "select count(*) from public.team_edits where team_id = '$OE'")" 10
  # Classes: every limit under parallel requests, and a whole class joining from one school address.
  KC=99999999-0000-4000-8000-000000000050
  visitor() { echo "set role anon; select set_config('request.headers','{\"cf-connecting-ip\":\"$1\"}',false);"; }
  $P -c "insert into auth.users (id, email) values ('$KC', 'kc@example.com')"
  for i in $(seq 1 20); do $P -c "$(as $KC) select public.create_class('Race class $i');" >/dev/null 2>&1 & done; wait
  expect "20 simultaneous new classes (limit 3 a day), stored" "$($P -tA -c "select count(*) from public.classes where teacher_id = '$KC'")" 3
  KID=$($P -tA -c "select id from public.classes where teacher_id = '$KC' order by id limit 1")
  KCODE=$($P -tA -c "select invite_code from public.classes where id = '$KID'")
  KID2=$($P -tA -c "select id from public.classes where teacher_id = '$KC' order by id offset 1 limit 1")
  KCODE2=$($P -tA -c "select invite_code from public.classes where id = '$KID2'")
  # 40 students behind one address: each mistypes the code once, then all join. It must take under 5 minutes.
  T0=$(date +%s)
  for i in $(seq 1 40); do $P -c "$(visitor 198.51.100.7) select public.join_class('ZZZZZZZZ', 'Student $i');" >/dev/null 2>&1 & done; wait
  for i in $(seq 1 40); do $P -c "$(visitor 198.51.100.7) select public.join_class('$KCODE', 'Student $i');" >/dev/null 2>&1 & done; wait
  T1=$(($(date +%s) - T0))
  expect "40 students from one address after 40 typos, joined" "$($P -tA -c "select count(*) from public.class_students where class_id = '$KID'")" 40
  expect "40 students from one address, done within 5 minutes" "$([ "$T1" -lt 300 ] && echo yes || echo "no: $T1 s")" yes
  for i in $(seq 41 50); do $P -c "$(visitor 198.51.100.8) select public.join_class('$KCODE', 'Student $i');" >/dev/null 2>&1 & done; wait
  expect "10 simultaneous joins of a full class (limit 40), students" "$($P -tA -c "select count(*) from public.class_students where class_id = '$KID'")" 40
  # Guessing codes: 90 misses are on record, 30 more arrive at the same instant, 10 are let through.
  $P -c "$(visitor 198.51.100.9) select count(public.join_class('ZZZZZZZZ', 'Guess')) from generate_series(1, 90);" >/dev/null
  for i in $(seq 1 30); do $P -c "$(visitor 198.51.100.9) select public.join_class('ZZZZZZZZ', 'Guess');" >/dev/null 2>&1 & done; wait
  expect "30 simultaneous code guesses onto 90 (limit 100 per address), counted" "$($P -tA -c "select count(*) from public.class_code_misses where addr = sha256(convert_to('198.51.100.9/32', 'UTF8'))")" 100
  $P -c "$(visitor 198.51.100.9) select public.join_class('$KCODE2', 'Lucky guess');" >/dev/null 2>&1 || true
  expect "after 100 misses even the correct code is refused, joined" "$($P -tA -c "select count(*) from public.class_students where class_id = '$KID2'")" 0
  $P -c "$(visitor 198.51.100.7) select public.join_class('$KCODE2', 'Neighbour');" >/dev/null 2>&1 || true
  expect "another address is not affected, joined" "$($P -tA -c "select count(*) from public.class_students where class_id = '$KID2'")" 1
  $P -c "update public.class_code_misses set at = at - interval '11 minutes'"
  $P -c "$(visitor 198.51.100.9) select public.join_class('$KCODE2', 'Patient');" >/dev/null 2>&1 || true
  expect "the address may join again after 10 minutes, joined" "$($P -tA -c "select count(*) from public.class_students where class_id = '$KID2'")" 2
  expect "old misses are removed, kept" "$($P -tA -c "select count(*) from public.class_code_misses")" 0
  for i in $(seq 1 15); do $P -c "$(visitor 198.51.100.10) select public.join_class('$KCODE2', 'Same name');" >/dev/null 2>&1 & done; wait
  expect "15 simultaneous joins with one nickname, stored" "$($P -tA -c "select count(*) from public.class_students where class_id = '$KID2' and nickname = 'Same name'")" 1
  # Guides: 15 are assigned, 10 more arrive at the same instant.
  $P -c "insert into public.projects (slug, title, platform, difficulty, components_required, is_published) select 'race-guide-' || g, 'Race ' || g, 'arduino', 'beginner', '{led}', true from generate_series(1, 25) g"
  $P -c "insert into public.class_guides (class_id, slug) select '$KID', 'race-guide-' || g from generate_series(1, 15) g"
  for i in $(seq 16 25); do $P -c "$(as $KC) select public.set_class_guide('$KID', 'race-guide-$i', true);" >/dev/null 2>&1 & done; wait
  expect "10 simultaneous guides onto 15 (limit 20 per class), stored" "$($P -tA -c "select count(*) from public.class_guides where class_id = '$KID'")" 20
  # A new key: of 10 keys issued at the same instant exactly one opens the class.
  KS=$($P -tA -c "select id from public.class_students where class_id = '$KID2' and nickname = 'Patient'")
  KEYS=$(mktemp)
  for i in $(seq 1 10); do $P -tA -c "$(as $KC) select public.reset_student_key('$KID2', '$KS');" 2>/dev/null | tail -1 >> "$KEYS" & done; wait
  expect "10 simultaneous new keys for one student, working" "$(while read -r k; do $P -tA -c "select count(*) from (select public.class_me('$k') as me) x where me is not null"; done < "$KEYS" | paste -sd+ | bc)" 1
  rm -f "$KEYS"
  [ "$FAILED" = 0 ] || problems+=("$FAILED attack check(s) failed")
  if [ ${#problems[@]} -gt 0 ]; then printf 'FAILED: %s\n' "${problems[@]}" >&2; exit 1; fi
  echo "All database checks hold."
else
  echo "15 simultaneous posts, kept: $posts | completes of every guide, paid: $paid_cap | uploads stored: $uploads"
fi
