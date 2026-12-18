-- Attack tests for 0007 (FTC Academy progress, roles, FIRST journey, help requests). Every check states the SECURE expectation.
\set ON_ERROR_STOP on
\set FA 'a7a7a7a7-0000-4000-8000-0000000000a7'
\set FB 'a8a8a8a8-0000-4000-8000-0000000000a8'
\set FM 'a9a9a9a9-0000-4000-8000-0000000000a9'
insert into auth.users (id, email, raw_user_meta_data) values
  (:'FA', 'fa@example.com', '{"name":"farida"}'), (:'FB', 'fb@example.com', '{"name":"fedor"}'), (:'FM', 'fm@example.com', '{"name":"fmod"}');
insert into public.app_admins (user_id) values (:'FM');
insert into public.ftc_progress (user_id, lesson, score) values (:'FB', 'l3-teleop', 90);
insert into public.journey_milestones (user_id, milestone) values (:'FB', 'joined_team');
insert into public.help_requests (user_id, kind, message, contact_ok) values (:'FB', 'mentorship', 'Need help with encoders', false);

select set_config('request.jwt.claim.sub', '', false);
set role anon;
select qa.deny('first: anon cannot save progress', $q$select public.save_ftc_progress('l3-teleop', 50)$q$);
select qa.deny('first: anon cannot report a milestone', $q$select public.report_journey_milestone('joined_team')$q$);
select qa.deny('first: anon cannot send a help request', $q$select public.submit_help_request('workshop', null, 'Please run a workshop', true)$q$);
select qa.deny('first: anon cannot read help requests', $q$select * from public.help_requests$q$);
select qa.deny('first: anon cannot read milestones', $q$select * from public.journey_milestones$q$);
select qa.eq('first: anon can read the aggregate numbers', $q$select (public.first_pathway_stats() ->> 'lessons_passed')$q$, '1');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', :'FA', false);
select qa.eq('first: a maker sees no one else''s progress', 'select count(*) from public.ftc_progress', '0');
select qa.eq('first: a maker sees no one else''s milestones', 'select count(*) from public.journey_milestones', '0');
select qa.eq('first: a maker sees no one else''s help requests', 'select count(*) from public.help_requests', '0');
select qa.deny('first: no direct progress inserts', 'insert into public.ftc_progress (user_id, lesson, score) values (auth.uid(), ''l3-teleop'', 100)');
select qa.deny('first: no direct milestone inserts', 'insert into public.journey_milestones (user_id, milestone, verified_at) values (auth.uid(), ''joined_team'', now())');
select qa.deny('first: no direct help request inserts', 'insert into public.help_requests (user_id, kind, message) values (auth.uid(), ''workshop'', ''0123456789'')');
select qa.deny('first: no direct role inserts', 'insert into public.member_roles (user_id, role) values (auth.uid(), ''mentor'')');
select qa.deny('first: score over 100 is refused', $q$select public.save_ftc_progress('l3-teleop', 101)$q$);
select qa.deny('first: malformed lesson id is refused', $q$select public.save_ftc_progress('x; drop table', 50)$q$);
select public.save_ftc_progress('l3-teleop', 80);
select public.save_ftc_progress('l3-teleop', 40);
select qa.eq('first: progress keeps the best score', $q$select score::text from public.ftc_progress$q$, '80');
select public.save_ftc_progress('l1-s' || g, 10) from generate_series(1, 149) g;
select qa.deny('first: at most 150 lessons per maker', $q$select public.save_ftc_progress('l1-one-too-many', 10)$q$);
select qa.deny('first: unknown role is refused', $q$select public.set_my_role('platform_admin')$q$);
select public.set_my_role('teacher');
select qa.eq('first: a maker sets their own role', $q$select role from public.member_roles$q$, 'teacher');
select qa.deny('first: unknown milestone is refused', $q$select public.report_journey_milestone('won_inspire')$q$);
select public.report_journey_milestone('interested_in_joining');
select public.report_journey_milestone('interested_in_joining');
select qa.eq('first: reporting twice keeps one row', $q$select count(*)::text from public.journey_milestones$q$, '1');
select qa.deny('first: a maker cannot verify a milestone', format($q$select public.verify_journey_milestone(%L, 'interested_in_joining', true)$q$, :'FA'));
select qa.deny('first: a maker cannot list milestones', $q$select * from public.admin_journey_milestones()$q$);
select qa.deny('first: a maker cannot list all help requests', $q$select * from public.admin_help_requests()$q$);
select qa.deny('first: a maker cannot change a request status', $q$select public.set_help_request_status(1, 'done')$q$);
select qa.deny('first: too short message is refused', $q$select public.submit_help_request('workshop', null, 'hi', true)$q$);
select qa.deny('first: too long message is refused', $q$select public.submit_help_request('workshop', null, repeat('a', 1001), true)$q$);
select qa.deny('first: unknown kind is refused', $q$select public.submit_help_request('free_robot', null, 'Please send me a robot', true)$q$);
select public.submit_help_request('workshop', 'Almaty', 'Our school wants a robotics workshop', true) from generate_series(1, 3);
select qa.deny('first: at most 3 help requests a day', $q$select public.submit_help_request('workshop', null, 'One more request please', true)$q$);
reset role;
update public.users set banned = true where id = :'FB';
set role authenticated;
select set_config('request.jwt.claim.sub', :'FB', false);
select qa.deny('first: a banned maker cannot send help requests', $q$select public.submit_help_request('mentorship', null, 'Need help with encoders', true)$q$);
select qa.deny('first: a banned maker cannot report milestones', $q$select public.report_journey_milestone('started_team')$q$);
reset role;
update public.users set banned = false where id = :'FB';

set role authenticated;
select set_config('request.jwt.claim.sub', :'FM', false);
select qa.eq('first: moderators see the email only with consent', $q$select count(contact_email) || '/' || count(*) from public.admin_help_requests()$q$, '3/4');
select qa.eq('first: moderators list reported milestones', $q$select count(*)::text from public.admin_journey_milestones()$q$, '2');
select public.verify_journey_milestone(:'FB', 'joined_team', true);
select qa.deny('first: verifying a missing milestone fails', format($q$select public.verify_journey_milestone(%L, 'started_team', true)$q$, :'FB'));
select qa.eq('first: verified and self-reported are counted apart',
  $q$select (public.first_pathway_stats() -> 'milestones' -> 'joined_team')::text$q$, '{"reported": 1, "verified": 1}');
reset role;
