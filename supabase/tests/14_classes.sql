-- Attack tests for 0013 (Classes). Every check states the SECURE expectation.
\set ON_ERROR_STOP on
\set KT '1a1a1a1a-0000-4000-8000-0000000013a1'
\set KU '1a1a1a1a-0000-4000-8000-0000000013a2'
\set KB '1a1a1a1a-0000-4000-8000-0000000013a3'
insert into auth.users (id, email, raw_user_meta_data) values
  (:'KT', 'kt@example.com', '{"name":"kteacher"}'), (:'KU', 'ku@example.com', '{"name":"kother"}'), (:'KB', 'kb@example.com', '{"name":"kbanned"}');
select slug as g1 from public.projects where is_published order by slug limit 1 \gset
select slug as g2 from public.projects where is_published order by slug offset 1 limit 1 \gset
select slug as g3 from public.projects where is_published order by slug offset 2 limit 1 \gset
select set_config('request.headers', '{"cf-connecting-ip":"203.0.113.1"}', false);

select qa.eq('classes: row level security is on for every table',
  $q$select count(*) || '/' || count(*) filter (where relrowsecurity) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and relname in ('classes','class_guides','class_students','class_progress','class_usage','class_code_misses')$q$, '6/6');
select qa.eq('classes: no client role holds any right on any table',
  $q$select count(*)::text from information_schema.role_table_grants where table_schema = 'public' and (table_name = 'classes' or table_name like 'class\_%') and grantee in ('anon', 'authenticated', 'PUBLIC')$q$, '0');
select qa.eq('classes: no table has a column for an email, a real name or a photo',
  $q$select count(*)::text from information_schema.columns where table_schema = 'public' and table_name like 'class\_%' and column_name ~ 'email|real|first|last|photo|image|phone'$q$, '0');

-- Anonymous visitors: the student functions only.
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select qa.deny('classes: anon cannot create a class', $q$select public.create_class('Robotics 7A')$q$);
select qa.deny('classes: anon cannot list classes', $q$select * from public.my_classes()$q$);
select qa.deny('classes: anon cannot read the class table', $q$select * from public.classes$q$);
select qa.deny('classes: anon cannot read students', $q$select * from public.class_students$q$);
select qa.deny('classes: anon cannot read progress', $q$select * from public.class_progress$q$);
select qa.deny('classes: anon cannot make keys', $q$select public.class_random_code(12)$q$);
select qa.deny('classes: anon cannot read the counted misses', $q$select * from public.class_code_misses$q$);
reset role;

-- The teacher.
set role authenticated;
select set_config('request.jwt.claim.sub', :'KT', false);
select qa.deny('classes: a short name is refused', $q$select public.create_class('7')$q$);
select public.create_class('Robotics 7A') as ca \gset
select public.create_class('Robotics 8B') as cb \gset
select qa.deny('classes: no direct class inserts', format($q$insert into public.classes (teacher_id, name, invite_code) values (%L, 'Fake', 'ABCDEFGH')$q$, :'KT'));
select qa.deny('classes: the teacher cannot read the table with codes', $q$select invite_code from public.classes$q$);
select qa.deny('classes: the teacher cannot read key hashes', $q$select key_hash from public.class_students$q$);
select public.class_board(:'ca') ->> 'invite_code' as code_a \gset
select public.class_board(:'cb') ->> 'invite_code' as code_b \gset
select qa.eq('classes: the code has 8 characters', format('select (%L ~ ''^[A-HJ-NP-Z2-9]{8}$'')::text', :'code_a'), 'true');
select public.set_class_guide(:'ca', :'g1', true);
select public.set_class_guide(:'ca', :'g2', true);
select public.set_class_guide(:'cb', :'g3', true);
select qa.deny('classes: a guide that does not exist is refused', format($q$select public.set_class_guide(%L, 'no-such-guide-here', true)$q$, :'ca'));
select qa.eq('classes: totals of an empty class', format('select t::text from public.class_totals(%L) t', :'ca'), '(0,0,0,0,0)');
reset role;

-- Students join without an account.
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select qa.deny('classes: an email is not a nickname', format($q$select public.join_class(%L, 'aru@mail.kz')$q$, :'code_a'));
select qa.deny('classes: a phone number is not a nickname', format($q$select public.join_class(%L, '+7 701 123 45 67')$q$, :'code_a'));
select qa.deny('classes: markup is not a nickname', format($q$select public.join_class(%L, '<b>robot</b>')$q$, :'code_a'));
select qa.deny('classes: hidden characters are not a nickname', format($q$select public.join_class(%L, E'ro\u202Ebot')$q$, :'code_a'));
select qa.deny('classes: a one letter nickname is refused', format($q$select public.join_class(%L, ' a ')$q$, :'code_a'));
select public.join_class(lower(:'code_a'), '  Робот   7 ') as k1 \gset
select public.join_class(:'code_a', 'Tulpar') as k2 \gset
select public.join_class(:'code_b', 'Tulpar') as k3 \gset
select qa.eq('classes: the key has 12 characters', format('select (%L ~ ''^[A-HJ-NP-Z2-9]{12}$'')::text', :'k1'), 'true');
select qa.deny('classes: a taken nickname is refused in any case', format($q$select public.join_class(%L, 'tULPAR')$q$, :'code_a'));
select qa.eq('classes: a wrong code joins nothing', $q$select coalesce(public.join_class('ZZZZZZZZ', 'Hacker'), 'none')$q$, 'none');
select qa.eq('classes: an injection attempt joins nothing', $q$select coalesce(public.join_class('x'' or 1=1 --', 'Hacker'), 'none')$q$, 'none');
select qa.eq('classes: a student sees their own class and nickname', format($q$select public.class_me(%L) ->> 'class' || '/' || (public.class_me(%L) ->> 'nickname')$q$, :'k1', :'k1'), 'Robotics 7A/Робот 7');
select qa.eq('classes: a student sees nobody else', format($q$select (public.class_me(%L)::text ~ 'Tulpar')::text$q$, :'k1'), 'false');
select qa.eq('classes: a student sees no code, key or id', format($q$select (public.class_me(%L)::text ~ 'invite|key|"id"')::text$q$, :'k1'), 'false');
select qa.eq('classes: a made up key opens nothing', $q$select coalesce(public.class_me('AAAAAAAAAAAA')::text, 'none')$q$, 'none');
select qa.eq('classes: an empty key opens nothing', $q$select coalesce(public.class_me(null)::text, 'none')$q$, 'none');
select qa.eq('classes: the invite code is not a key', format($q$select coalesce(public.class_me(%L)::text, 'none')$q$, :'code_a'), 'none');

-- Steps: only for a valid key and an assigned guide.
select qa.eq('classes: a made up key saves nothing', format($q$select public.save_class_steps('AAAAAAAAAAAA', %L, '{t}')::text$q$, :'g1'), 'false');
select qa.eq('classes: a guide of another class is not saved', format($q$select public.save_class_steps(%L, %L, '{t}')::text$q$, :'k1', :'g3'), 'false');
select qa.deny('classes: 41 steps are refused', format($q$select public.save_class_steps(%L, %L, array_fill(true, array[41]))$q$, :'k1', :'g1'));
select qa.deny('classes: no steps are refused', format($q$select public.save_class_steps(%L, %L, '{}')$q$, :'k1', :'g1'));
select qa.deny('classes: unknown steps are refused', format($q$select public.save_class_steps(%L, %L, '{t,null}')$q$, :'k1', :'g1'));
select qa.deny('classes: nested steps are refused', format($q$select public.save_class_steps(%L, %L, '{{t},{t}}')$q$, :'k1', :'g1'));
select public.save_class_steps(:'k1', :'g1', '{t,t,f,f}');
select public.save_class_steps(:'k2', :'g1', '{t,t,t,t}');
select public.save_class_steps(:'k2', :'g1', '{f,f,f,f}');
select qa.eq('classes: finished stays finished when a step is unticked', format($q$select public.class_me(%L) -> 'guides' -> 0 ->> 'finished'$q$, :'k2'), 'true');

-- A student cannot confirm their own build.
select qa.deny('classes: a student cannot confirm a build', format($q$select public.confirm_class_build(%L, gen_random_uuid(), %L, true)$q$, :'ca', :'g1'));
select qa.deny('classes: a student cannot write the confirmed mark', $q$update public.class_progress set confirmed_at = now()$q$);
select qa.eq('classes: finishing does not confirm', format($q$select public.class_me(%L) -> 'guides' -> 0 ->> 'confirmed'$q$, :'k2'), 'false');
select qa.deny('classes: a student cannot reset a key', format($q$select public.reset_student_key(%L, gen_random_uuid())$q$, :'ca'));
select qa.deny('classes: a student cannot read the board', format($q$select public.class_board(%L)$q$, :'ca'));
select qa.deny('classes: a student cannot read totals', format($q$select * from public.class_totals(%L)$q$, :'ca'));
reset role;
select id as s1 from public.class_students where class_id = :'ca' and nickname = 'Робот 7' \gset
select id as s2 from public.class_students where class_id = :'ca' and nickname = 'Tulpar' \gset
select id as s3 from public.class_students where class_id = :'cb' \gset
select qa.eq('classes: keys are stored only as hashes', format($q$select count(*)::text from public.class_students s where s::text ~ %L or s::text ~ encode(convert_to(%L, 'UTF8'), 'hex')$q$, :'k1', :'k1'), '0');
select qa.eq('classes: the network address is stored only as a hash', $q$select count(*) || '/' || count(*) filter (where octet_length(addr) = 32) from public.class_code_misses$q$, '2/2');

-- Another teacher, signed in, gets nothing.
set role authenticated;
select set_config('request.jwt.claim.sub', :'KU', false);
select qa.eq('classes: another teacher lists no classes', 'select count(*)::text from public.my_classes()', '0');
select qa.deny('classes: another teacher cannot read the board', format($q$select public.class_board(%L)$q$, :'ca'));
select qa.deny('classes: another teacher cannot read totals', format($q$select * from public.class_totals(%L)$q$, :'ca'));
select qa.deny('classes: another teacher cannot change the code', format($q$select public.rotate_class_code(%L)$q$, :'ca'));
select qa.deny('classes: another teacher cannot open or close joining', format($q$select public.set_class_joining(%L, false)$q$, :'ca'));
select qa.deny('classes: another teacher cannot assign a guide', format($q$select public.set_class_guide(%L, %L, true)$q$, :'ca', :'g3'));
select qa.deny('classes: another teacher cannot take a guide away', format($q$select public.set_class_guide(%L, %L, false)$q$, :'ca', :'g1'));
select qa.deny('classes: another teacher cannot rename a student', format($q$select public.edit_class_student(%L, %L, 'Hacked')$q$, :'ca', :'s1'));
select qa.deny('classes: another teacher cannot remove a student', format($q$select public.edit_class_student(%L, %L, null)$q$, :'ca', :'s1'));
select qa.deny('classes: another teacher cannot reset a key', format($q$select public.reset_student_key(%L, %L)$q$, :'ca', :'s1'));
select qa.deny('classes: another teacher cannot confirm a build', format($q$select public.confirm_class_build(%L, %L, %L, true)$q$, :'ca', :'s1', :'g1'));
select qa.deny('classes: another teacher cannot delete the class', format($q$select public.delete_class(%L)$q$, :'ca'));
select public.create_class('Other class') as cu \gset
select qa.deny('classes: own class id with a foreign student: reset', format($q$select public.reset_student_key(%L, %L)$q$, :'cu', :'s1'));
select qa.deny('classes: own class id with a foreign student: remove', format($q$select public.edit_class_student(%L, %L, null)$q$, :'cu', :'s1'));
select public.set_class_guide(:'cu', :'g1', true);
select qa.deny('classes: own class id with a foreign student: confirm', format($q$select public.confirm_class_build(%L, %L, %L, true)$q$, :'cu', :'s1', :'g1'));
reset role;

-- The teacher sees steps, confirms builds, renames.
set role authenticated;
select set_config('request.jwt.claim.sub', :'KT', false);
select qa.eq('classes: the teacher sees the current step', format($q$select p ->> 'step' || ' of ' || (p ->> 'steps') from jsonb_array_elements(public.class_board(%L) -> 'students') s, jsonb_array_elements(s -> 'progress') p where s ->> 'nickname' = 'Робот 7'$q$, :'ca'), '3 of 4');
select qa.eq('classes: the board holds no keys', format($q$select (public.class_board(%L)::text ~ 'key')::text$q$, :'ca'), 'false');
select public.confirm_class_build(:'ca', :'s1', :'g2', true);
select qa.eq('classes: totals: joined, started, any, all, confirmed', format('select t::text from public.class_totals(%L) t', :'ca'), '(2,2,1,0,1)');
select qa.deny('classes: a guide that is not assigned cannot be confirmed', format($q$select public.confirm_class_build(%L, %L, %L, true)$q$, :'ca', :'s1', :'g3'));
select qa.deny('classes: renaming to a taken nickname is refused', format($q$select public.edit_class_student(%L, %L, 'tulpar')$q$, :'ca', :'s1'));
select qa.deny('classes: renaming to an email is refused', format($q$select public.edit_class_student(%L, %L, 'a@b.kz')$q$, :'ca', :'s1'));
reset role;

-- The confirmed mark survives whatever the student sends.
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select public.save_class_steps(:'k1', :'g2', '{f,f,f}');
select qa.eq('classes: a student cannot remove the confirmed mark by saving steps', format($q$select g ->> 'confirmed' from jsonb_array_elements(public.class_me(%L) -> 'guides') g where g ->> 'slug' = %L$q$, :'k1', :'g2'), 'true');
select public.save_class_steps(:'k2', :'g2', '{t,t,t}');
reset role;

-- A new key: the old one stops working at once.
set role authenticated;
select set_config('request.jwt.claim.sub', :'KT', false);
select qa.eq('classes: finished all guides', format('select t::text from public.class_totals(%L) t', :'ca'), '(2,2,1,1,1)');
select public.reset_student_key(:'ca', :'s1') as k1new \gset
reset role;
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select qa.eq('classes: after a reset the old key opens nothing', format($q$select coalesce(public.class_me(%L)::text, 'none')$q$, :'k1'), 'none');
select qa.eq('classes: after a reset the old key saves nothing', format($q$select public.save_class_steps(%L, %L, '{t,t,t,t}')::text$q$, :'k1', :'g1'), 'false');
select qa.eq('classes: after a reset the old key deletes nothing', format($q$select public.leave_class(%L)::text$q$, :'k1'), 'false');
select qa.eq('classes: the new key keeps the student and the progress', format($q$select public.class_me(%L) ->> 'nickname' || '/' || (public.class_me(%L) -> 'guides' -> 0 ->> 'ticks')$q$, :'k1new', :'k1new'), 'Робот 7/[true, true, false, false]');
select qa.eq('classes: other keys keep working', format($q$select public.class_me(%L) ->> 'nickname'$q$, :'k2'), 'Tulpar');
reset role;

-- Closing, rotating, banning.
set role authenticated;
select set_config('request.jwt.claim.sub', :'KT', false);
select public.set_class_joining(:'ca', false);
select qa.deny('classes: nobody joins a closed class', format($q$select public.join_class(%L, 'Late')$q$, :'code_a'));
select public.set_class_joining(:'ca', true);
select public.rotate_class_code(:'ca') as code_a2 \gset
select qa.eq('classes: the old code stops working', format($q$select coalesce(public.join_class(%L, 'Late'), 'none')$q$, :'code_a'), 'none');
select public.create_class('Third class');
select qa.deny('classes: at most 3 new classes a day', $q$select public.create_class('Fourth class')$q$);
reset role;
update public.users set banned = true where id = :'KB';
set role authenticated;
select set_config('request.jwt.claim.sub', :'KB', false);
select qa.deny('classes: a banned maker cannot create a class', $q$select public.create_class('Banned class')$q$);
reset role;
update public.users set banned = true where id = :'KT';
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select qa.deny('classes: nobody joins the class of a banned teacher', format($q$select public.join_class(%L, 'Late')$q$, :'code_a2'));
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub', :'KT', false);
select qa.deny('classes: a banned teacher cannot confirm', format($q$select public.confirm_class_build(%L, %L, %L, true)$q$, :'ca', :'s2', :'g1'));
reset role;
update public.users set banned = false where id = :'KT';

-- Leaving, taking a guide away, deleting: nothing stays behind.
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select qa.eq('classes: a student deletes themselves', format($q$select public.leave_class(%L)::text$q$, :'k3'), 'true');
reset role;
select qa.eq('classes: a student who left is gone', format($q$select count(*)::text from public.class_students where id = %L$q$, :'s3'), '0');
set role authenticated;
select set_config('request.jwt.claim.sub', :'KT', false);
select public.set_class_guide(:'ca', :'g2', false);
reset role;
select qa.eq('classes: progress goes with the guide', format($q$select count(*)::text from public.class_progress where class_id = %L and slug = %L$q$, :'ca', :'g2'), '0');
set role authenticated;
select set_config('request.jwt.claim.sub', :'KT', false);
select public.delete_class(:'ca');
reset role;
select qa.eq('classes: students and progress go with the class', format($q$select (select count(*) from public.class_students where class_id = %L) + (select count(*) from public.class_progress where class_id = %L)$q$, :'ca', :'ca'), '0');
delete from auth.users where id = :'KU';
select qa.eq('classes: classes go with the account of the teacher', format($q$select count(*)::text from public.classes where id = %L$q$, :'cu'), '0');
select set_config('request.headers', '', false);
