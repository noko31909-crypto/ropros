-- Attack tests for 0009 (Team Hub). Every check states the SECURE expectation.
\set ON_ERROR_STOP on
\set TA 'c1c1c1c1-0000-4000-8000-0000000000c1'
\set TB 'c2c2c2c2-0000-4000-8000-0000000000c2'
\set TC 'c3c3c3c3-0000-4000-8000-0000000000c3'
\set TD 'c4c4c4c4-0000-4000-8000-0000000000c4'
insert into auth.users (id, email, raw_user_meta_data) values
  (:'TA', 'ta@example.com', '{"name":"tacoach"}'), (:'TB', 'tb@example.com', '{"name":"tbmember"}'),
  (:'TC', 'tc@example.com', '{"name":"tcoutsider"}'), (:'TD', 'td@example.com', '{"name":"tdbanned"}');

set role anon;
select set_config('request.jwt.claim.sub', '', false);
select qa.deny('teams: anon cannot create a team', $q$select public.create_team('Quattuor', 24881, 'Almaty')$q$);
select qa.deny('teams: anon cannot join a team', $q$select public.join_team('ABCDEFGH')$q$);
select qa.deny('teams: anon cannot read teams', $q$select * from public.teams$q$);
select qa.deny('teams: anon cannot read members', $q$select * from public.team_members$q$);
select qa.deny('teams: anon cannot read meetings', $q$select * from public.team_meetings$q$);
select qa.deny('teams: anon cannot list my teams', $q$select * from public.my_teams()$q$);
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', :'TA', false);
select qa.deny('teams: a short name is refused', $q$select public.create_team('Q', null, null)$q$);
select qa.deny('teams: a bad FTC number is refused', $q$select public.create_team('Quattuor', 100000, null)$q$);
select qa.deny('teams: no direct team inserts', $q$insert into public.teams (name, invite_code) values ('Fake', 'ABCDEFGH')$q$);
select qa.deny('teams: no direct member inserts', $q$insert into public.team_members (team_id, user_id, role) select id, auth.uid(), 'coach' from public.teams limit 1$q$);
select public.create_team('Quattuor', 24881, 'Almaty') as team_a \gset
select qa.eq('teams: the creator is the coach', $q$select role || '/' || members from public.my_teams()$q$, 'coach/1');
select qa.eq('teams: the coach sees an 8 character code', $q$select (invite_code ~ '^[A-HJ-NP-Z2-9]{8}$')::text from public.my_teams()$q$, 'true');
select qa.deny('teams: the invite code is not readable from the table', $q$select invite_code from public.teams$q$);
select invite_code as code_a from public.my_teams() \gset
select public.create_team('Second', null, null);
select qa.deny('teams: at most 2 new teams a day', $q$select public.create_team('Third', null, null)$q$);
reset role;

-- An outsider sees nothing and cannot write.
set role authenticated;
select set_config('request.jwt.claim.sub', :'TC', false);
select qa.eq('teams: an outsider sees no teams', 'select count(*)::text from public.teams', '0');
select qa.eq('teams: an outsider sees no members', 'select count(*)::text from public.team_members', '0');
select qa.eq('teams: an outsider sees no plans', 'select count(*)::text from public.team_plans', '0');
select qa.deny('teams: an outsider cannot read the overview', format($q$select public.team_overview(%L)$q$, :'team_a'));
select qa.deny('teams: an outsider cannot log a meeting', format($q$select public.add_meeting(%L, current_date, 5, 'Build night')$q$, :'team_a'));
select qa.deny('teams: an outsider cannot add a goal', format($q$select public.save_goal(%L, null, 'Win', 'engineering', null, 'planned')$q$, :'team_a'));
select qa.deny('teams: an outsider cannot write the plan', format($q$select public.save_team_plan(%L, 'x', 'x', 'x', 'x', 'x')$q$, :'team_a'));
select qa.deny('teams: an outsider cannot rate skills', format($q$select public.set_my_skill(%L, 'cad', 3)$q$, :'team_a'));
select qa.deny('teams: an outsider cannot rotate the code', format($q$select public.rotate_invite_code(%L)$q$, :'team_a'));
select qa.deny('teams: an outsider cannot set roles', format($q$select public.set_member_role(%L, %L, 'captain')$q$, :'team_a', :'TC'));
select qa.deny('teams: an outsider cannot leave a team they are not in', format($q$select public.leave_team(%L)$q$, :'team_a'));
select qa.eq('teams: a wrong code joins nothing', $q$select coalesce(public.join_team('ZZZZZZZZ')::text, 'none')$q$, 'none');
select qa.eq('teams: a malformed code joins nothing', $q$select coalesce(public.join_team('x'' or 1=1')::text, 'none')$q$, 'none');
reset role;

-- A member joins with the code in lower case.
set role authenticated;
select set_config('request.jwt.claim.sub', :'TB', false);
select qa.eq('teams: joining with the code works in any case', format($q$select public.join_team(%L)::text$q$, lower(:'code_a')), :'team_a');
select qa.eq('teams: joining twice is harmless', format($q$select public.join_team(%L)::text$q$, :'code_a'), :'team_a');
select qa.eq('teams: a member does not see the invite code', $q$select coalesce(invite_code, 'hidden') from public.my_teams()$q$, 'hidden');
select qa.eq('teams: members are listed by maker name without emails',
  format($q$select string_agg(m ->> 'maker', ',') || '/' || (strpos(public.team_overview(%L)::text, '@') = 0)::text from jsonb_array_elements(public.team_overview(%L) -> 'members') m$q$, :'team_a', :'team_a'),
  (select string_agg(name, ',' order by name) || '/true' from public.users where id in (:'TA', :'TB')));
select qa.deny('teams: a member cannot set roles', format($q$select public.set_member_role(%L, %L, 'coach')$q$, :'team_a', :'TB'));
select qa.deny('teams: a member cannot remove others', format($q$select public.remove_member(%L, %L)$q$, :'team_a', :'TA'));
select qa.deny('teams: a member cannot write the plan', format($q$select public.save_team_plan(%L, 'x', 'x', 'x', 'x', 'x')$q$, :'team_a'));
select qa.deny('teams: a member cannot rotate the code', format($q$select public.rotate_invite_code(%L)$q$, :'team_a'));
select qa.deny('teams: a meeting in the future is refused', format($q$select public.add_meeting(%L, current_date + 1, 5, 'Build night')$q$, :'team_a'));
select qa.deny('teams: too many attendees is refused', format($q$select public.add_meeting(%L, current_date, 201, 'Build night')$q$, :'team_a'));
select qa.deny('teams: unknown goal area is refused', format($q$select public.save_goal(%L, null, 'Win', 'party', null, 'planned')$q$, :'team_a'));
select qa.deny('teams: unknown skill is refused', format($q$select public.set_my_skill(%L, 'hacking', 3)$q$, :'team_a'));
select qa.deny('teams: skill level above 3 is refused', format($q$select public.set_my_skill(%L, 'cad', 4)$q$, :'team_a'));
select public.add_meeting(:'team_a', current_date, 6, 'Drivetrain build') as meeting_b \gset
select public.save_goal(:'team_a', null, 'Run a library workshop', 'outreach', null, 'planned') as goal_b \gset
select public.set_my_skill(:'team_a', 'cad', 2);
select qa.eq('teams: a member sees the team records', 'select (select count(*) from public.team_meetings) || ''/'' || (select count(*) from public.team_goals) || ''/'' || (select count(*) from public.team_skills)', '1/1/1');
select qa.deny('teams: no direct skill writes for another member', format($q$insert into public.team_skills (team_id, user_id, skill, level) values (%L, %L, 'cad', 3)$q$, :'team_a', :'TA'));
select qa.deny('teams: no direct goal updates', $q$update public.team_goals set status = 'done'$q$);
reset role;

-- The outsider cannot delete or edit records of a team they are not in.
set role authenticated;
select set_config('request.jwt.claim.sub', :'TC', false);
select qa.deny('teams: an outsider cannot delete a meeting', format($q$select public.delete_meeting(%s)$q$, :meeting_b));
select qa.deny('teams: an outsider cannot delete a goal', format($q$select public.delete_goal(%s)$q$, :goal_b));
select public.create_team('Outsiders', null, null) as team_c \gset
select qa.deny('teams: a goal cannot be moved into another team', format($q$select public.save_goal(%L, %s, 'Stolen', 'outreach', null, 'done')$q$, :'team_c', :goal_b));
reset role;

-- The coach manages the team.
set role authenticated;
select set_config('request.jwt.claim.sub', :'TA', false);
select qa.deny('teams: the last coach cannot leave while others remain', format($q$select public.leave_team(%L)$q$, :'team_a'));
select qa.deny('teams: the last coach cannot step down', format($q$select public.set_member_role(%L, %L, 'member')$q$, :'team_a', :'TA'));
select qa.deny('teams: a coach removes others, not themselves', format($q$select public.remove_member(%L, %L)$q$, :'team_a', :'TA'));
select qa.deny('teams: an unknown role is refused', format($q$select public.set_member_role(%L, %L, 'owner')$q$, :'team_a', :'TB'));
select qa.deny('teams: a plan section over 2000 characters is refused', format($q$select public.save_team_plan(%L, repeat('a', 2001), '', '', '', '')$q$, :'team_a'));
select public.save_team_plan(:'team_a', 'Visit two schools', 'Seniors train juniors', 'Local sponsors', 'CAD lessons', 'One alumni mentor');
select public.set_member_role(:'team_a', :'TB', 'captain');
select qa.eq('teams: the captain role is set', format($q$select role from public.team_members where team_id = %L and user_id = %L$q$, :'team_a', :'TB'), 'captain');
select public.rotate_invite_code(:'team_a') as code_new \gset
select qa.eq('teams: a rotated code differs', format($q$select (%L <> %L)::text$q$, :'code_new', :'code_a'), 'true');
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub', :'TC', false);
select qa.eq('teams: the old code no longer works', format($q$select coalesce(public.join_team(%L)::text, 'none')$q$, :'code_a'), 'none');
reset role;

-- The captain may delete a goal and edit the plan, the author may delete their meeting.
set role authenticated;
select set_config('request.jwt.claim.sub', :'TB', false);
select public.save_team_plan(:'team_a', 'Visit three schools', 'Seniors train juniors', 'Local sponsors', 'CAD lessons', 'One alumni mentor');
select qa.eq('teams: the captain edits the plan', format($q$select public.team_overview(%L) -> 'plan' ->> 'recruitment'$q$, :'team_a'), 'Visit three schools');
select public.delete_meeting(:meeting_b);
select public.delete_goal(:goal_b);
select qa.eq('teams: the author deleted their records', 'select (select count(*) from public.team_meetings) || ''/'' || (select count(*) from public.team_goals)', '0/0');
reset role;

-- A banned maker cannot write.
update public.users set banned = true where id = :'TD';
set role authenticated;
select set_config('request.jwt.claim.sub', :'TD', false);
select qa.deny('teams: a banned maker cannot create a team', $q$select public.create_team('Banned team', null, null)$q$);
select qa.deny('teams: a banned maker cannot join a team', format($q$select public.join_team(%L)$q$, :'code_new'));
reset role;
update public.users set banned = false where id = :'TD';

-- Join attempts are capped, so codes cannot be guessed.
set role authenticated;
select set_config('request.jwt.claim.sub', :'TD', false);
select public.join_team('ZZZZZZZ' || g) from generate_series(1, 10) g;
select qa.deny('teams: at most 10 join attempts a day', format($q$select public.join_team(%L)$q$, :'code_new'));
reset role;

-- The last member leaving deletes the team.
set role authenticated;
select set_config('request.jwt.claim.sub', :'TC', false);
select public.leave_team(:'team_c');
reset role;
select qa.eq('teams: an empty team is deleted', format($q$select count(*)::text from public.teams where id = %L$q$, :'team_c'), '0');
insert into public.ftc_progress (user_id, lesson, score) values (:'TA', 'l3-check', 100) on conflict do nothing;
select qa.eq('stats: level checks are not counted as lessons', $q$select ((public.first_pathway_stats() ->> 'lessons_passed')::int = (select count(*) from public.ftc_progress where score >= 70 and lesson !~ '-check\Z') and (public.impact_stats() ->> 'lessons_passed')::int = (select count(*) from public.ftc_progress where score >= 70 and lesson !~ '-check\Z'))::text$q$, 'true');
