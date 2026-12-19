-- Attack tests for 0012 (official FTC teams and moderator-checked Team Hub teams). Every check states the SECURE expectation.
\set ON_ERROR_STOP on
\set OA '0d0d0d01-0000-4000-8000-0000000000d1'
\set OB '0d0d0d02-0000-4000-8000-0000000000d2'
\set OC '0d0d0d03-0000-4000-8000-0000000000d3'
\set OM '0d0d0d04-0000-4000-8000-0000000000d4'
insert into auth.users (id, email, raw_user_meta_data) values
  (:'OA', 'oa@example.com', '{"name":"oacoach"}'), (:'OB', 'ob@example.com', '{"name":"obmember"}'),
  (:'OC', 'oc@example.com', '{"name":"occoach"}'), (:'OM', 'om@example.com', '{"name":"ommod"}');
insert into public.app_admins (user_id) values (:'OM');

-- Anonymous visitors read the public list but write nothing.
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select qa.eq('official: anon reads an empty list', 'select count(*)::text from public.public_teams(null)', '0');
select qa.deny('official: anon cannot insert official teams', $q$insert into public.official_ftc_teams (season, team_number) values (2026, 1)$q$);
select qa.deny('official: anon cannot sync', $q$select public.admin_sync_official_teams(2026, '[{"team_number": 1}]'::jsonb)$q$);
select qa.deny('official: anon cannot verify', $q$select public.admin_verify_team(gen_random_uuid(), 'verified')$q$);
select qa.deny('official: anon cannot list the queue', $q$select * from public.admin_team_verifications()$q$);
select qa.deny('official: anon cannot read the sync log', $q$select * from public.official_team_syncs$q$);
select qa.deny('official: anon cannot edit a team', $q$select public.update_team(gen_random_uuid(), 'Name', 1, null, true)$q$);
reset role;

-- A coach creates a team before the list exists: nothing to match.
set role authenticated;
select set_config('request.jwt.claim.sub', :'OA', false);
select public.create_team('Quattuor', 24881, 'Almaty') as team_o \gset
select qa.eq('official: no list yet means not matched', format($q$select public.team_overview(%L) -> 'team' ->> 'official_status'$q$, :'team_o'), 'none');
select qa.deny('official: a maker cannot sync', $q$select public.admin_sync_official_teams(2026, '[{"team_number": 24881}]'::jsonb)$q$);
select qa.deny('official: a maker cannot write official teams', $q$insert into public.official_ftc_teams (season, team_number) values (2026, 24881)$q$);
select qa.deny('official: a maker cannot update official teams', $q$update public.official_ftc_teams set name_short = 'x'$q$);
select qa.deny('official: a maker cannot read the status', $q$select public.admin_official_teams_status()$q$);
select qa.deny('official: a maker cannot list the queue', $q$select * from public.admin_team_verifications()$q$);
select qa.deny('official: a maker cannot set the status directly', format($q$update public.teams set official_status = 'verified' where id = %L$q$, :'team_o'));
select qa.deny('official: the edit log is not readable', $q$select * from public.team_edits$q$);
reset role;

-- A moderator syncs: the team is matched automatically, junk rows are refused.
set role authenticated;
select set_config('request.jwt.claim.sub', :'OM', false);
select qa.deny('official: a non-array payload is refused', $q$select public.admin_sync_official_teams(2026, '{"team_number": 1}'::jsonb)$q$);
select qa.deny('official: a bad team number is refused', $q$select public.admin_sync_official_teams(2026, '[{"team_number": 100000}]'::jsonb)$q$);
select qa.deny('official: a text team number is refused', $q$select public.admin_sync_official_teams(2026, '[{"team_number": "1 or 1=1"}]'::jsonb)$q$);
select qa.deny('official: a bad season is refused', $q$select public.admin_sync_official_teams(1900, '[]'::jsonb)$q$);
select qa.deny('official: more than 5000 rows are refused',
  $q$select public.admin_sync_official_teams(2026, (select jsonb_agg(jsonb_build_object('team_number', g)) from generate_series(1, 5001) g))$q$);
select qa.eq('official: a sync upserts every row',
  $q$select (public.admin_sync_official_teams(2026, '[{"team_number": 24881, "name_short": "Quattuor", "city": "Almaty", "country": "Kazakhstan", "rookie_year": 2023},
     {"team_number": 30001, "name_short": "Other", "country": "Kazakhstan"}, {"team_number": 30002, "name_short": "Gone soon"}]'::jsonb) ->> 'upserted')$q$, '3');
select public.admin_sync_official_teams(2026, jsonb_build_array(jsonb_build_object('team_number', 30002, 'name_short', repeat('x', 500))));
select qa.eq('official: overlong text is cut to the limit', $q$select char_length(name_short)::text from public.official_ftc_teams where team_number = 30002$q$, '120');
select qa.eq('official: replace removes rows missing from the payload',
  $q$select public.admin_sync_official_teams(2026, '[{"team_number": 24881, "name_short": "Quattuor", "city": "Almaty", "country": "Kazakhstan"},
     {"team_number": 30001, "name_short": "Other", "country": "Kazakhstan"}]'::jsonb, true) ->> 'removed'$q$, '1');
select qa.eq('official: the status shows the last sync', $q$select (public.admin_official_teams_status() -> 'last' ->> 'removed') || '/' || (public.admin_official_teams_status() ->> 'teams')$q$, '1/2');
reset role;
select qa.eq('official: the sync matched the existing team', format($q$select official_status || '/' || official_season from public.teams where id = %L$q$, :'team_o'), 'matched/2026');

-- The coach sees the match; a member cannot edit; the number change resets the check.
set role authenticated;
select set_config('request.jwt.claim.sub', :'OA', false);
select qa.eq('official: the overview shows the official name', format($q$select (public.team_overview(%L) -> 'team' ->> 'official_status') || '/' || (public.team_overview(%L) -> 'team' ->> 'official_name')$q$, :'team_o', :'team_o'), 'matched/Quattuor');
select invite_code as code_o from public.my_teams() \gset
select qa.deny('official: a coach cannot verify their own team', format($q$select public.admin_verify_team(%L, 'verified')$q$, :'team_o'));
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', :'OB', false);
select public.join_team(:'code_o');
select qa.deny('official: a member cannot edit team details', format($q$select public.update_team(%L, 'Hijack', 1, null, true)$q$, :'team_o'));
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', :'OC', false);
select qa.deny('official: an outsider cannot edit team details', format($q$select public.update_team(%L, 'Hijack', 1, null, true)$q$, :'team_o'));
select public.create_team('Copycat', 24881, null) as team_c \gset
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', :'OM', false);
select qa.eq('official: the queue lists both claims with coach names', format($q$select string_agg(team_name || ':' || split_part(array_to_string(coaches, ','), '_', 1), ' ' order by team_name) from public.admin_team_verifications() where team_id in (%L, %L)$q$, :'team_o', :'team_c'), 'Copycat:occoach Quattuor:oacoach');
select qa.deny('official: an unknown status is refused', format($q$select public.admin_verify_team(%L, 'none')$q$, :'team_o'));
select public.admin_verify_team(:'team_o', 'verified');
select qa.deny('official: a second team cannot be verified for the same number', format($q$select public.admin_verify_team(%L, 'verified')$q$, :'team_c'));
select public.admin_verify_team(:'team_c', 'rejected');
reset role;

-- list_publicly is respected.
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select qa.eq('official: a verified but unlisted team is not on ropros', $q$select on_ropros::text from public.public_teams(2026) where team_number = 24881$q$, 'false');
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', :'OA', false);
select public.update_team(:'team_o', 'Quattuor', 24881, 'Almaty', true);
select qa.eq('official: changing only the listing keeps the check', format($q$select public.team_overview(%L) -> 'team' ->> 'official_status'$q$, :'team_o'), 'verified');
reset role;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select qa.eq('official: a verified listed team is on ropros', $q$select string_agg(team_number || ':' || on_ropros, ' ' order by team_number) from public.public_teams(null)$q$, '24881:true 30001:false');
select qa.deny('official: anon cannot read teams', $q$select * from public.teams$q$);
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', :'OC', false);
select public.update_team(:'team_c', 'Copycat', 24881, null, true);
select qa.eq('official: a rejected team stays rejected while the number is unchanged', format($q$select public.team_overview(%L) -> 'team' ->> 'official_status'$q$, :'team_c'), 'rejected');
reset role;
set role anon;
select qa.eq('official: a rejected listed team is not on ropros', $q$select count(*)::text from public.public_teams(null) where on_ropros$q$, '1');
reset role;

-- A number change resets the check.
set role authenticated;
select set_config('request.jwt.claim.sub', :'OA', false);
select public.update_team(:'team_o', 'Quattuor', 30001, 'Almaty', true);
select qa.eq('official: a new listed number is matched, not verified', format($q$select public.team_overview(%L) -> 'team' ->> 'official_status'$q$, :'team_o'), 'matched');
select public.update_team(:'team_o', 'Quattuor', 99999, 'Almaty', true);
select qa.eq('official: an unlisted number is not matched', format($q$select (public.team_overview(%L) -> 'team' ->> 'official_status') || '/' || coalesce(public.team_overview(%L) -> 'team' ->> 'official_season', 'none')$q$, :'team_o', :'team_o'), 'none/none');
select public.update_team(:'team_o', 'Quattuor', 24881, 'Almaty', true);
select qa.eq('official: switching back needs a new check', format($q$select public.team_overview(%L) -> 'team' ->> 'official_status'$q$, :'team_o'), 'matched');
reset role;
set role anon;
select qa.eq('official: after the reset nobody is on ropros', $q$select count(*)::text from public.public_teams(null) where on_ropros$q$, '0');
reset role;
select qa.eq('official: the reset cleared the moderator stamp', format($q$select coalesce(verified_by::text, 'none') from public.teams where id = %L$q$, :'team_o'), 'none');

-- A banned coach is blocked.
update public.users set banned = true where id = :'OA';
set role authenticated;
select set_config('request.jwt.claim.sub', :'OA', false);
select qa.deny('official: a banned coach cannot edit team details', format($q$select public.update_team(%L, 'Banned', 1, null, true)$q$, :'team_o'));
reset role;
update public.users set banned = false where id = :'OA';

-- Invalid details and the daily limit.
set role authenticated;
select set_config('request.jwt.claim.sub', :'OA', false);
select qa.deny('official: a short name is refused', format($q$select public.update_team(%L, 'Q', null, null, false)$q$, :'team_o'));
select qa.deny('official: a bad FTC number is refused', format($q$select public.update_team(%L, 'Quattuor', 100000, null, false)$q$, :'team_o'));
select qa.deny('official: a null listing choice is refused', format($q$select public.update_team(%L, 'Quattuor', null, null, null)$q$, :'team_o'));
reset role;
insert into public.team_edits (team_id, user_id) select :'team_o', :'OA' from generate_series(1, 10);
set role authenticated;
select set_config('request.jwt.claim.sub', :'OA', false);
select qa.deny('official: at most 10 team edits a day', format($q$select public.update_team(%L, 'Quattuor', 24881, null, false)$q$, :'team_o'));
reset role;

-- A moderator cannot verify a team that is not matched.
set role authenticated;
select set_config('request.jwt.claim.sub', :'OB', false);
select public.create_team('No number', null, null) as team_n \gset
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', :'OM', false);
select qa.deny('official: a team without a match cannot be verified', format($q$select public.admin_verify_team(%L, 'verified')$q$, :'team_n'));
select qa.deny('official: an unknown team cannot be verified', $q$select public.admin_verify_team(gen_random_uuid(), 'verified')$q$);
reset role;
