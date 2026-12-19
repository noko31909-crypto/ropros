-- Attack tests for 0011 (team robots). Every check states the SECURE expectation.
\set ON_ERROR_STOP on
\set RA '71717171-0000-4000-8000-000000000071'
\set RB '72727272-0000-4000-8000-000000000072'
\set RC '73737373-0000-4000-8000-000000000073'
\set RD '74747474-0000-4000-8000-000000000074'
\set RT '75757575-0000-4000-8000-000000000075'
\set RU '76767676-0000-4000-8000-000000000076'
insert into auth.users (id, email, raw_user_meta_data) values
  (:'RA', 'ra@example.com', '{"name":"racoach"}'), (:'RB', 'rb@example.com', '{"name":"rbmember"}'),
  (:'RC', 'rc@example.com', '{"name":"rcoutsider"}'), (:'RD', 'rd@example.com', '{"name":"rdbanned"}');
insert into public.teams (id, name, invite_code) values (:'RT', 'Robot team', 'RRRRRRR2'), (:'RU', 'Other team', 'RRRRRRR3');
insert into public.team_members (team_id, user_id, role) values
  (:'RT', :'RA', 'coach'), (:'RT', :'RB', 'member'), (:'RT', :'RD', 'member'), (:'RU', :'RC', 'coach');

select qa.eq('robots: the bucket is private with a 25 MB limit', $q$select public::text || '/' || file_size_limit from storage.buckets where id = 'team-robots'$q$, 'false/26214400');

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select qa.deny('robots: anon cannot register a robot', format($q$select * from public.register_team_robot(%L, 'Bot', 'stl', 'mm', 'z', 0, 100)$q$, :'RT'));
select qa.deny('robots: anon cannot list robots', format($q$select * from public.team_robots(%L)$q$, :'RT'));
select qa.deny('robots: anon cannot read the table', $q$select * from public.team_robots$q$);
reset role;

-- A member registers and uploads.
set role authenticated;
select set_config('request.jwt.claim.sub', :'RB', false);
select qa.deny('robots: a short name is refused', format($q$select * from public.register_team_robot(%L, 'B', 'stl', 'mm', 'z', 0, 100)$q$, :'RT'));
select qa.deny('robots: STEP is refused', format($q$select * from public.register_team_robot(%L, 'Bot', 'step', 'mm', 'z', 0, 100)$q$, :'RT'));
select qa.deny('robots: a file over 25 MB is refused', format($q$select * from public.register_team_robot(%L, 'Bot', 'stl', 'mm', 'z', 0, 26214401)$q$, :'RT'));
select qa.deny('robots: an odd rotation is refused', format($q$select * from public.register_team_robot(%L, 'Bot', 'stl', 'mm', 'z', 45, 100)$q$, :'RT'));
select qa.deny('robots: no direct row inserts', format($q$insert into public.team_robots (team_id, name, file_path, format, size_bytes) values (%L, 'Bot', 'x', 'stl', 1)$q$, :'RT'));
select qa.deny('robots: a member cannot register for another team', format($q$select * from public.register_team_robot(%L, 'Bot', 'stl', 'mm', 'z', 0, 100)$q$, :'RU'));
select id as robot_b, file_path as path_b from public.register_team_robot(:'RT', 'Drive base', 'stl', 'mm', 'z', 90, 1000) \gset
select qa.eq('robots: the path is team/robot.format', format($q$select (%L = %L || '/' || %L || '.stl')::text$q$, :'path_b', :'RT', :'robot_b'), 'true');
select qa.eq('robots: before upload the file is not there', format($q$select uploaded::text from public.team_robots(%L)$q$, :'RT'), 'false');
select qa.deny('robots: no upload outside a registered path', format($q$insert into storage.objects (bucket_id, name, owner) values ('team-robots', %L, auth.uid())$q$, :'RT' || '/evil.stl'));
select qa.deny('robots: no upload into another team folder', format($q$insert into storage.objects (bucket_id, name, owner) values ('team-robots', %L, auth.uid())$q$, :'RU' || '/x.stl'));
select qa.deny('robots: no upload with a malformed name', $q$insert into storage.objects (bucket_id, name, owner) values ('team-robots', 'not-a-uuid/x.stl', auth.uid())$q$);
insert into storage.objects (bucket_id, name, owner) values ('team-robots', :'path_b', :'RB');
select qa.eq('robots: after upload the file is there', format($q$select uploaded::text || '/' || (uploader like 'rbmember%%')::text || '/' || mine::text from public.team_robots(%L)$q$, :'RT'), 'true/true/true');
select qa.eq('robots: a member can read the file', $q$select count(*)::text from storage.objects where bucket_id = 'team-robots'$q$, '1');
reset role;

-- Another member registered the path, so this one cannot upload into it.
set role authenticated;
select set_config('request.jwt.claim.sub', :'RA', false);
select id as robot_a, file_path as path_a from public.register_team_robot(:'RT', 'Arm', 'glb', 'm', 'y', 0, 2000) \gset
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', :'RB', false);
select qa.deny('robots: no upload into a path another member registered', format($q$insert into storage.objects (bucket_id, name, owner) values ('team-robots', %L, auth.uid())$q$, :'path_a'));
select qa.deny('robots: a member cannot delete the coach robot', format($q$select public.delete_team_robot(%L)$q$, :'robot_a'));
reset role;

-- An outsider sees nothing.
set role authenticated;
select set_config('request.jwt.claim.sub', :'RC', false);
select qa.eq('robots: an outsider sees no rows', 'select count(*)::text from public.team_robots', '0');
select qa.eq('robots: an outsider sees no files', $q$select count(*)::text from storage.objects where bucket_id = 'team-robots'$q$, '0');
select qa.deny('robots: an outsider cannot list', format($q$select * from public.team_robots(%L)$q$, :'RT'));
select qa.deny('robots: an outsider cannot delete', format($q$select public.delete_team_robot(%L)$q$, :'robot_b'));
delete from storage.objects where name = :'path_b';
reset role;
select qa.eq('robots: an outsider cannot delete the file', format($q$select count(*)::text from storage.objects where name = %L$q$, :'path_b'), '1');

-- A banned member cannot register or upload.
update public.users set banned = true where id = :'RD';
set role authenticated;
select set_config('request.jwt.claim.sub', :'RD', false);
select qa.deny('robots: a banned member cannot register', format($q$select * from public.register_team_robot(%L, 'Bot', 'stl', 'mm', 'z', 0, 100)$q$, :'RT'));
reset role;
update public.users set banned = false where id = :'RD';
set role authenticated;
select set_config('request.jwt.claim.sub', :'RD', false);
select id as robot_d, file_path as path_d from public.register_team_robot(:'RT', 'Banned bot', 'obj', 'in', 'z', 0, 100) \gset
reset role;
update public.users set banned = true where id = :'RD';
set role authenticated;
select set_config('request.jwt.claim.sub', :'RD', false);
select qa.deny('robots: a maker banned after registering cannot upload', format($q$insert into storage.objects (bucket_id, name, owner) values ('team-robots', %L, auth.uid())$q$, :'path_d'));
reset role;
update public.users set banned = false where id = :'RD';

-- The coach deletes a member robot: file through the Storage policy, then the row.
set role authenticated;
select set_config('request.jwt.claim.sub', :'RA', false);
delete from storage.objects where name = :'path_b';
select public.delete_team_robot(:'robot_b');
reset role;
select qa.eq('robots: the coach deleted the file and the row', format($q$select (select count(*) from storage.objects where name = %L) || '/' || (select count(*) from public.team_robots where id = %L)$q$, :'path_b', :'robot_b'), '0/0');

-- Limits: 5 uploads per maker a day, 10 robots per team.
set role authenticated;
select set_config('request.jwt.claim.sub', :'RB', false);
select r.* from generate_series(1, 4) g, public.register_team_robot(:'RT', 'Bot ' || g, 'stl', 'mm', 'z', 0, 100) r;
select qa.deny('robots: at most 5 uploads a day', format($q$select * from public.register_team_robot(%L, 'Bot six', 'stl', 'mm', 'z', 0, 100)$q$, :'RT'));
reset role;
insert into public.team_robots (id, team_id, name, file_path, format, size_bytes, uploaded_by)
select r, :'RT', 'Seed ' || g, :'RT' || '/' || r || '.stl', 'stl', 1, :'RA' from (select g, gen_random_uuid() as r from generate_series(1, 4) g) s;
set role authenticated;
select set_config('request.jwt.claim.sub', :'RA', false);
select qa.deny('robots: at most 10 robots per team', format($q$select * from public.register_team_robot(%L, 'Eleventh', 'stl', 'mm', 'z', 0, 100)$q$, :'RT'));
reset role;
