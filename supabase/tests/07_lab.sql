-- Attack tests for 0006 (Switch Lab mastery). Every check states the SECURE expectation.
\set ON_ERROR_STOP on
\set LA 'd9d9d9d9-0000-4000-8000-0000000000d9'
\set LB 'e1e1e1e1-0000-4000-8000-0000000000e1'
insert into auth.users (id, email, raw_user_meta_data) values (:'LA', 'la@example.com', '{"name":"lena"}'), (:'LB', 'lb@example.com', '{"name":"lev"}');
insert into public.lab_mastery (user_id, skill, mastery) values (:'LB', 'pwm', 90);

select set_config('request.jwt.claim.sub', '', false);
set role anon;
select qa.deny('lab: anon cannot save mastery', $q$select public.save_lab_mastery('pwm', 50)$q$);
select qa.deny('lab: anon cannot read mastery', $q$select * from public.lab_mastery$q$);
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', :'LA', false);
select qa.eq('lab: a maker sees no one else''s mastery', 'select count(*) from public.lab_mastery', '0');
select qa.deny('lab: no direct inserts', 'insert into public.lab_mastery (user_id, skill, mastery) values (auth.uid(), ''pwm'', 100)');
select qa.deny('lab: no direct updates of others', 'update public.lab_mastery set mastery = 0');
select qa.deny('lab: mastery over 100 is refused', $q$select public.save_lab_mastery('pwm', 101)$q$);
select qa.deny('lab: negative mastery is refused', $q$select public.save_lab_mastery('pwm', -1)$q$);
select qa.deny('lab: malformed skill is refused', $q$select public.save_lab_mastery('PWM; drop', 50)$q$);
select public.save_lab_mastery('pwm', 40);
select public.save_lab_mastery('pwm', 65);
select qa.eq('lab: saving again updates the one row', $q$select count(*) || '/' || max(mastery) from public.lab_mastery$q$, '1/65');
select public.save_lab_mastery('s' || g || '-skill', 10) from generate_series(1, 19) g;
select qa.deny('lab: at most 20 skills per maker', $q$select public.save_lab_mastery('one-too-many', 10)$q$);
select public.save_lab_mastery('pwm', 80);
select qa.eq('lab: an existing skill still updates at the cap', $q$select mastery::text from public.lab_mastery where skill = 'pwm'$q$, '80');
reset role;
select qa.eq('lab: the other maker''s row is untouched', 'select mastery::text from public.lab_mastery where user_id = ' || quote_literal(:'LB') || ' and skill = ''pwm''', '90');
