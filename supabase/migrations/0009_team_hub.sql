-- ropros 0009: Team Hub, a private workspace for an FTC team (members, meetings, goals, the Sustain plan, a skills matrix).
-- Dashboard copies: supabase/dashboard/14a to 14i, run in order.
--
-- Data rules:
-- - A team is visible only to its members. Members are shown by maker name, never by email.
-- - Everything is written only through the functions below. Clients can only read rows of their own teams.
-- - The FTC team number is self-declared and never verified here.
-- - Invite codes are 8 characters from an alphabet without look-alike characters, drawn from gen_random_uuid (a strong
--   random source that needs no extension). Only coaches and captains see the code. Join attempts are capped at 10 a day.
-- - Limits: 3 teams per maker, 2 new teams a day, 40 members per team, 20 meetings per team a day, 100 goals per team.
--   Each limit is checked under an advisory lock with a fresh count, so parallel requests cannot overshoot.
--   Per-maker locks are taken before per-team locks.

-- dashboard copy: 14a_teams
-- ---------- 1. Teams and members ----------
create table if not exists public.teams (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 2 and 80),
  ftc_number   integer check (ftc_number is null or ftc_number between 1 and 99999),
  region       text check (region is null or char_length(region) between 2 and 80),
  invite_code  text not null unique check (invite_code ~ '^[A-HJ-NP-Z2-9]{8}\Z'),
  created_by   uuid references public.users (id) on delete set null,
  created_at   timestamptz not null default now()
);
create table if not exists public.team_members (
  team_id    uuid not null references public.teams (id) on delete cascade,
  user_id    uuid not null references public.users (id) on delete cascade,
  role       text not null default 'member' check (role in ('coach', 'captain', 'member')),
  joined_at  timestamptz not null default now(),
  primary key (team_id, user_id)
);
create index if not exists team_members_user_idx on public.team_members (user_id);
-- Team creations and join attempts, for the daily limits. Never readable by clients.
create table if not exists public.team_usage (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references public.users (id) on delete cascade,
  action   text not null check (action in ('create', 'join')),
  at       timestamptz not null default now()
);
create index if not exists team_usage_user_idx on public.team_usage (user_id, action, at);
alter table public.team_usage enable row level security;
revoke all on public.team_usage from anon, authenticated;

-- True when the caller belongs to the team. Used by the row policies.
create or replace function public.is_team_member(p_team uuid) returns boolean
language sql stable security definer set search_path = '' as $is_team_member$
  select exists (select 1 from public.team_members m where m.team_id = p_team and m.user_id = auth.uid())
$is_team_member$;
revoke execute on function public.is_team_member(uuid) from public, anon;
grant  execute on function public.is_team_member(uuid) to authenticated;

-- The caller role in the team, or null when the caller is not a member.
create or replace function public.my_team_role(p_team uuid) returns text
language sql stable security definer set search_path = '' as $my_team_role$
  select m.role from public.team_members m where m.team_id = p_team and m.user_id = auth.uid()
$my_team_role$;
revoke execute on function public.my_team_role(uuid) from public, anon;
grant  execute on function public.my_team_role(uuid) to authenticated;

alter table public.teams enable row level security;
revoke all on public.teams from anon, authenticated;
grant select (id, name, ftc_number, region, created_at) on public.teams to authenticated;   -- no invite_code
drop policy if exists teams_read_member on public.teams;
create policy teams_read_member on public.teams for select to authenticated using (public.is_team_member(id));
alter table public.team_members enable row level security;
revoke all on public.team_members from anon, authenticated;
grant select on public.team_members to authenticated;
drop policy if exists team_members_read_member on public.team_members;
create policy team_members_read_member on public.team_members for select to authenticated using (public.is_team_member(team_id));

-- dashboard copy: 14b_team_records
-- ---------- 2. Meetings, goals, the plan and skills ----------
create table if not exists public.team_meetings (
  id          bigint generated always as identity primary key,
  team_id     uuid not null references public.teams (id) on delete cascade,
  held_on     date not null check (held_on >= date '2020-01-01'),
  attendees   integer not null check (attendees between 0 and 200),
  topics      text not null check (char_length(topics) between 2 and 500),
  created_by  uuid references public.users (id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists team_meetings_team_idx on public.team_meetings (team_id, created_at);
create table if not exists public.team_goals (
  id          bigint generated always as identity primary key,
  team_id     uuid not null references public.teams (id) on delete cascade,
  title       text not null check (char_length(title) between 2 and 120),
  area        text not null check (area in ('outreach', 'engineering', 'programming', 'business', 'sustain', 'portfolio')),
  due_on      date,
  status      text not null default 'planned' check (status in ('planned', 'doing', 'done')),
  created_by  uuid references public.users (id) on delete set null,
  updated_at  timestamptz not null default now()
);
create index if not exists team_goals_team_idx on public.team_goals (team_id);
create table if not exists public.team_plans (
  team_id      uuid primary key references public.teams (id) on delete cascade,
  recruitment  text not null default '' check (char_length(recruitment) <= 2000),
  succession   text not null default '' check (char_length(succession) <= 2000),
  funding      text not null default '' check (char_length(funding) <= 2000),
  skills       text not null default '' check (char_length(skills) <= 2000),
  mentors      text not null default '' check (char_length(mentors) <= 2000),
  updated_by   uuid references public.users (id) on delete set null,
  updated_at   timestamptz not null default now()
);
create table if not exists public.team_skills (
  team_id  uuid not null,
  user_id  uuid not null,
  skill    text not null check (skill in ('programming', 'mechanical', 'cad', 'electronics', 'outreach', 'business', 'portfolio', 'strategy', 'driving')),
  level    smallint not null check (level between 0 and 3),
  primary key (team_id, user_id, skill),
  foreign key (team_id, user_id) references public.team_members (team_id, user_id) on delete cascade
);
alter table public.team_meetings enable row level security;
alter table public.team_goals enable row level security;
alter table public.team_plans enable row level security;
alter table public.team_skills enable row level security;
revoke all on public.team_meetings, public.team_goals, public.team_plans, public.team_skills from anon, authenticated;
grant select on public.team_meetings, public.team_goals, public.team_plans, public.team_skills to authenticated;
drop policy if exists team_meetings_read_member on public.team_meetings;
create policy team_meetings_read_member on public.team_meetings for select to authenticated using (public.is_team_member(team_id));
drop policy if exists team_goals_read_member on public.team_goals;
create policy team_goals_read_member on public.team_goals for select to authenticated using (public.is_team_member(team_id));
drop policy if exists team_plans_read_member on public.team_plans;
create policy team_plans_read_member on public.team_plans for select to authenticated using (public.is_team_member(team_id));
drop policy if exists team_skills_read_member on public.team_skills;
create policy team_skills_read_member on public.team_skills for select to authenticated using (public.is_team_member(team_id));

-- A fresh invite code. Bytes 6 and 8 of a v4 uuid carry fixed version and variant bits, so they are skipped.
-- 256 is a multiple of 32, so taking each byte modulo 32 keeps every character equally likely.
create or replace function public.new_team_invite_code() returns text
language plpgsql volatile security definer set search_path = '' as $new_team_invite_code$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  b bytea;
  code text;
  i integer;
begin
  loop
    b := uuid_send(gen_random_uuid());
    code := '';
    foreach i in array array[0, 1, 2, 3, 4, 5, 9, 10] loop
      code := code || substr(alphabet, (get_byte(b, i) % 32) + 1, 1);
    end loop;
    exit when not exists (select 1 from public.teams t where t.invite_code = code);
  end loop;
  return code;
end $new_team_invite_code$;
revoke execute on function public.new_team_invite_code() from public, anon, authenticated;

-- Creates a team with the caller as coach. At most 3 teams per maker and 2 new teams a day.
create or replace function public.create_team(p_name text, p_ftc_number integer, p_region text) returns uuid
language plpgsql security definer set search_path = '' as $create_team$
declare
  uid uuid := auth.uid();
  nm text := btrim(coalesce(p_name, ''));
  reg text := nullif(btrim(coalesce(p_region, '')), '');
  tid uuid;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if char_length(nm) not between 2 and 80
     or (p_ftc_number is not null and p_ftc_number not between 1 and 99999)
     or (reg is not null and char_length(reg) not between 2 and 80) then
    raise exception 'invalid team' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team_user:' || uid::text, 0));
  if (select count(*) from public.team_members m where m.user_id = uid) >= 3 then
    raise exception 'too many teams' using errcode = '54000';
  end if;
  if (select count(*) from public.team_usage u where u.user_id = uid and u.action = 'create' and u.at > now() - interval '1 day') >= 2 then
    raise exception 'daily limit' using errcode = '54000';
  end if;
  insert into public.team_usage (user_id, action) values (uid, 'create');
  insert into public.teams (name, ftc_number, region, invite_code, created_by)
  values (nm, p_ftc_number, reg, public.new_team_invite_code(), uid)
  returning id into tid;
  insert into public.team_members (team_id, user_id, role) values (tid, uid, 'coach');
  insert into public.team_plans (team_id, updated_by) values (tid, uid);
  return tid;
end $create_team$;
revoke execute on function public.create_team(text, integer, text) from public, anon;
grant  execute on function public.create_team(text, integer, text) to authenticated;

-- dashboard copy: 14c_join_and_leave
-- Joins a team by invite code, as a member. An unknown code returns null instead of an error, so the attempt is
-- still counted: at most 10 join attempts a day. Already a member returns the team id.
create or replace function public.join_team(p_code text) returns uuid
language plpgsql security definer set search_path = '' as $join_team$
declare
  uid uuid := auth.uid();
  code text := upper(btrim(coalesce(p_code, '')));
  tid uuid;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team_user:' || uid::text, 0));
  if (select count(*) from public.team_usage u where u.user_id = uid and u.action = 'join' and u.at > now() - interval '1 day') >= 10 then
    raise exception 'daily limit' using errcode = '54000';
  end if;
  insert into public.team_usage (user_id, action) values (uid, 'join');
  if code !~ '^[A-HJ-NP-Z2-9]{8}\Z' then
    return null;
  end if;
  select t.id into tid from public.teams t where t.invite_code = code;
  if tid is null then
    return null;
  end if;
  if exists (select 1 from public.team_members m where m.team_id = tid and m.user_id = uid) then
    return tid;
  end if;
  if (select count(*) from public.team_members m where m.user_id = uid) >= 3 then
    raise exception 'too many teams' using errcode = '54000';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team:' || tid::text, 0));
  if not exists (select 1 from public.teams t where t.id = tid) then
    return null;
  end if;
  if (select count(*) from public.team_members m where m.team_id = tid) >= 40 then
    raise exception 'team full' using errcode = '54000';
  end if;
  insert into public.team_members (team_id, user_id, role) values (tid, uid, 'member');
  return tid;
end $join_team$;
revoke execute on function public.join_team(text) from public, anon;
grant  execute on function public.join_team(text) to authenticated;

-- Leaves a team. The last coach cannot leave while others remain. The last member leaving deletes the team.
create or replace function public.leave_team(p_team uuid) returns void
language plpgsql security definer set search_path = '' as $leave_team$
declare
  uid uuid := auth.uid();
  r text;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team:' || coalesce(p_team::text, ''), 0));
  select m.role into r from public.team_members m where m.team_id = p_team and m.user_id = uid;
  if r is null then
    raise exception 'not a member' using errcode = '42501';
  end if;
  if r = 'coach'
     and (select count(*) from public.team_members m where m.team_id = p_team and m.role = 'coach') = 1
     and (select count(*) from public.team_members m where m.team_id = p_team) > 1 then
    raise exception 'last coach' using errcode = '22023';
  end if;
  delete from public.team_members m where m.team_id = p_team and m.user_id = uid;
  if not exists (select 1 from public.team_members m where m.team_id = p_team) then
    delete from public.teams t where t.id = p_team;
  end if;
end $leave_team$;
revoke execute on function public.leave_team(uuid) from public, anon;
grant  execute on function public.leave_team(uuid) to authenticated;

-- dashboard copy: 14d_member_roles
-- Coaches set roles. The last coach cannot be demoted.
create or replace function public.set_member_role(p_team uuid, p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = '' as $set_member_role$
declare
  uid uuid := auth.uid();
  cur text;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('coach', 'captain', 'member') then
    raise exception 'invalid role' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team:' || coalesce(p_team::text, ''), 0));
  if public.my_team_role(p_team) is distinct from 'coach' then
    raise exception 'coaches only' using errcode = '42501';
  end if;
  select m.role into cur from public.team_members m where m.team_id = p_team and m.user_id = p_user;
  if cur is null then
    raise exception 'no such member' using errcode = 'P0002';
  end if;
  if cur = 'coach' and p_role <> 'coach'
     and (select count(*) from public.team_members m where m.team_id = p_team and m.role = 'coach') = 1 then
    raise exception 'last coach' using errcode = '22023';
  end if;
  update public.team_members m set role = p_role where m.team_id = p_team and m.user_id = p_user;
end $set_member_role$;
revoke execute on function public.set_member_role(uuid, uuid, text) from public, anon;
grant  execute on function public.set_member_role(uuid, uuid, text) to authenticated;

-- Coaches remove other members. A coach leaves with leave_team instead.
create or replace function public.remove_member(p_team uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $remove_member$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team:' || coalesce(p_team::text, ''), 0));
  if public.my_team_role(p_team) is distinct from 'coach' then
    raise exception 'coaches only' using errcode = '42501';
  end if;
  if p_user is null or p_user = uid then
    raise exception 'use leave_team' using errcode = '22023';
  end if;
  delete from public.team_members m where m.team_id = p_team and m.user_id = p_user;
  if not found then
    raise exception 'no such member' using errcode = 'P0002';
  end if;
end $remove_member$;
revoke execute on function public.remove_member(uuid, uuid) from public, anon;
grant  execute on function public.remove_member(uuid, uuid) to authenticated;

-- dashboard copy: 14e_invites_and_my_teams
-- Coaches replace the invite code, for example after it leaked.
create or replace function public.rotate_invite_code(p_team uuid) returns text
language plpgsql security definer set search_path = '' as $rotate_invite_code$
declare
  uid uuid := auth.uid();
  code text;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if public.my_team_role(p_team) is distinct from 'coach' then
    raise exception 'coaches only' using errcode = '42501';
  end if;
  code := public.new_team_invite_code();
  update public.teams t set invite_code = code where t.id = p_team;
  return code;
end $rotate_invite_code$;
revoke execute on function public.rotate_invite_code(uuid) from public, anon;
grant  execute on function public.rotate_invite_code(uuid) to authenticated;

-- The caller teams. The invite code only for coaches and captains.
create or replace function public.my_teams()
returns table (id uuid, name text, ftc_number integer, region text, role text, members integer, invite_code text)
language plpgsql stable security definer set search_path = '' as $my_teams$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  return query
    select t.id, t.name, t.ftc_number, t.region, m.role,
           (select count(*)::integer from public.team_members x where x.team_id = t.id),
           case when m.role in ('coach', 'captain') then t.invite_code end
      from public.team_members m
      join public.teams t on t.id = m.team_id
     where m.user_id = auth.uid()
     order by m.joined_at;
end $my_teams$;
revoke execute on function public.my_teams() from public, anon;
grant  execute on function public.my_teams() to authenticated;

-- dashboard copy: 14f_overview_and_meetings
-- Everything a member sees on the team page. Members by maker name only.
create or replace function public.team_overview(p_team uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $team_overview$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not public.is_team_member(p_team) then
    raise exception 'not a member' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'team', (select jsonb_build_object('id', t.id, 'name', t.name, 'ftc_number', t.ftc_number, 'region', t.region)
               from public.teams t where t.id = p_team),
    'members', coalesce((select jsonb_agg(jsonb_build_object('user_id', m.user_id, 'maker', u.name, 'role', m.role, 'joined_at', m.joined_at)
                                          order by case m.role when 'coach' then 0 when 'captain' then 1 else 2 end, u.name)
                           from public.team_members m join public.users u on u.id = m.user_id where m.team_id = p_team), '[]'::jsonb),
    'plan', coalesce((select jsonb_build_object('recruitment', p.recruitment, 'succession', p.succession, 'funding', p.funding,
                                                'skills', p.skills, 'mentors', p.mentors, 'updated_at', p.updated_at)
                        from public.team_plans p where p.team_id = p_team),
                     jsonb_build_object('recruitment', '', 'succession', '', 'funding', '', 'skills', '', 'mentors', '', 'updated_at', null)),
    'goals', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'title', g.title, 'area', g.area, 'due_on', g.due_on, 'status', g.status)
                                        order by g.status = 'done', g.due_on nulls last, g.id)
                         from public.team_goals g where g.team_id = p_team), '[]'::jsonb),
    'meetings', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'held_on', x.held_on, 'attendees', x.attendees, 'topics', x.topics)
                                           order by x.held_on desc, x.id desc)
                            from (select * from public.team_meetings mt where mt.team_id = p_team
                                   order by mt.held_on desc, mt.id desc limit 100) x), '[]'::jsonb),
    'skills', coalesce((select jsonb_agg(jsonb_build_object('user_id', s.user_id, 'skill', s.skill, 'level', s.level) order by s.user_id, s.skill)
                          from public.team_skills s where s.team_id = p_team), '[]'::jsonb)
  );
end $team_overview$;
revoke execute on function public.team_overview(uuid) from public, anon;
grant  execute on function public.team_overview(uuid) to authenticated;

-- Members log a meeting. At most 20 per team a day. The date cannot be in the future.
create or replace function public.add_meeting(p_team uuid, p_held_on date, p_attendees integer, p_topics text) returns bigint
language plpgsql security definer set search_path = '' as $add_meeting$
declare
  uid uuid := auth.uid();
  tp text := btrim(coalesce(p_topics, ''));
  new_id bigint;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if not public.is_team_member(p_team) then
    raise exception 'not a member' using errcode = '42501';
  end if;
  if p_held_on is null or p_held_on < date '2020-01-01' or p_held_on > current_date
     or p_attendees is null or p_attendees not between 0 and 200
     or char_length(tp) not between 2 and 500 then
    raise exception 'invalid meeting' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team:' || p_team::text, 0));
  if (select count(*) from public.team_meetings mt where mt.team_id = p_team and mt.created_at > now() - interval '1 day') >= 20 then
    raise exception 'daily limit' using errcode = '54000';
  end if;
  insert into public.team_meetings (team_id, held_on, attendees, topics, created_by)
  values (p_team, p_held_on, p_attendees, tp, uid)
  returning id into new_id;
  return new_id;
end $add_meeting$;
revoke execute on function public.add_meeting(uuid, date, integer, text) from public, anon;
grant  execute on function public.add_meeting(uuid, date, integer, text) to authenticated;

-- dashboard copy: 14g_meeting_delete_and_goals
-- The coach or the member who logged it deletes a meeting.
create or replace function public.delete_meeting(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $delete_meeting$
declare
  uid uuid := auth.uid();
  tid uuid;
  author uuid;
  r text;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  select mt.team_id, mt.created_by into tid, author from public.team_meetings mt where mt.id = p_id;
  if tid is null then
    raise exception 'no such meeting' using errcode = 'P0002';
  end if;
  r := public.my_team_role(tid);
  if r is null or (r <> 'coach' and author is distinct from uid) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.team_meetings mt where mt.id = p_id;
end $delete_meeting$;
revoke execute on function public.delete_meeting(bigint) from public, anon;
grant  execute on function public.delete_meeting(bigint) to authenticated;

-- Members add a goal (p_id null) or edit one of their team. At most 100 goals per team.
create or replace function public.save_goal(p_team uuid, p_id bigint, p_title text, p_area text, p_due_on date, p_status text) returns bigint
language plpgsql security definer set search_path = '' as $save_goal$
declare
  uid uuid := auth.uid();
  ttl text := btrim(coalesce(p_title, ''));
  st text := coalesce(p_status, 'planned');
  gid bigint;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if not public.is_team_member(p_team) then
    raise exception 'not a member' using errcode = '42501';
  end if;
  if char_length(ttl) not between 2 and 120
     or p_area is null or p_area not in ('outreach', 'engineering', 'programming', 'business', 'sustain', 'portfolio')
     or st not in ('planned', 'doing', 'done')
     or (p_due_on is not null and p_due_on < date '2020-01-01') then
    raise exception 'invalid goal' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team:' || p_team::text, 0));
  if p_id is null then
    if (select count(*) from public.team_goals g where g.team_id = p_team) >= 100 then
      raise exception 'too many goals' using errcode = '54000';
    end if;
    insert into public.team_goals (team_id, title, area, due_on, status, created_by)
    values (p_team, ttl, p_area, p_due_on, st, uid)
    returning id into gid;
  else
    update public.team_goals g set title = ttl, area = p_area, due_on = p_due_on, status = st, updated_at = now()
     where g.id = p_id and g.team_id = p_team
    returning g.id into gid;
    if gid is null then
      raise exception 'no such goal' using errcode = 'P0002';
    end if;
  end if;
  return gid;
end $save_goal$;
revoke execute on function public.save_goal(uuid, bigint, text, text, date, text) from public, anon;
grant  execute on function public.save_goal(uuid, bigint, text, text, date, text) to authenticated;

-- dashboard copy: 14h_goal_delete_and_plan
-- A coach, a captain or the member who wrote it deletes a goal.
create or replace function public.delete_goal(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $delete_goal$
declare
  uid uuid := auth.uid();
  tid uuid;
  author uuid;
  r text;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  select g.team_id, g.created_by into tid, author from public.team_goals g where g.id = p_id;
  if tid is null then
    raise exception 'no such goal' using errcode = 'P0002';
  end if;
  r := public.my_team_role(tid);
  if r is null or (r not in ('coach', 'captain') and author is distinct from uid) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.team_goals g where g.id = p_id;
end $delete_goal$;
revoke execute on function public.delete_goal(bigint) from public, anon;
grant  execute on function public.delete_goal(bigint) to authenticated;

-- Coaches and captains write the plan sections. Null means an empty section.
create or replace function public.save_team_plan(p_team uuid, p_recruitment text, p_succession text, p_funding text,
                                                 p_skills text, p_mentors text) returns void
language plpgsql security definer set search_path = '' as $save_team_plan$
declare
  uid uuid := auth.uid();
  a text := btrim(coalesce(p_recruitment, ''));
  b text := btrim(coalesce(p_succession, ''));
  c text := btrim(coalesce(p_funding, ''));
  d text := btrim(coalesce(p_skills, ''));
  e text := btrim(coalesce(p_mentors, ''));
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if coalesce(public.my_team_role(p_team), '') not in ('coach', 'captain') then
    raise exception 'coaches and captains only' using errcode = '42501';
  end if;
  if greatest(char_length(a), char_length(b), char_length(c), char_length(d), char_length(e)) > 2000 then
    raise exception 'invalid plan' using errcode = '22023';
  end if;
  insert into public.team_plans as p (team_id, recruitment, succession, funding, skills, mentors, updated_by, updated_at)
  values (p_team, a, b, c, d, e, uid, now())
  on conflict (team_id) do update set recruitment = excluded.recruitment, succession = excluded.succession,
    funding = excluded.funding, skills = excluded.skills, mentors = excluded.mentors,
    updated_by = excluded.updated_by, updated_at = now();
end $save_team_plan$;
revoke execute on function public.save_team_plan(uuid, text, text, text, text, text) from public, anon;
grant  execute on function public.save_team_plan(uuid, text, text, text, text, text) to authenticated;

-- dashboard copy: 14i_skills
-- Members rate their own skills from 0 to 3, self-assessed.
create or replace function public.set_my_skill(p_team uuid, p_skill text, p_level integer) returns void
language plpgsql security definer set search_path = '' as $set_my_skill$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if not public.is_team_member(p_team) then
    raise exception 'not a member' using errcode = '42501';
  end if;
  if p_skill is null or p_skill not in ('programming', 'mechanical', 'cad', 'electronics', 'outreach', 'business', 'portfolio', 'strategy', 'driving')
     or p_level is null or p_level not between 0 and 3 then
    raise exception 'invalid skill' using errcode = '22023';
  end if;
  insert into public.team_skills (team_id, user_id, skill, level) values (p_team, uid, p_skill, p_level)
  on conflict (team_id, user_id, skill) do update set level = excluded.level;
end $set_my_skill$;
revoke execute on function public.set_my_skill(uuid, text, integer) from public, anon;
grant  execute on function public.set_my_skill(uuid, text, integer) to authenticated;

-- ---------- Level checks are not lessons ----------
-- Level checks are saved as l1-check and so on in ftc_progress. The public numbers count lessons only.
create or replace function public.first_pathway_stats() returns jsonb
language sql stable security definer set search_path = '' as $first_pathway_stats$
  select jsonb_build_object(
    'learners', (select count(*) from (select user_id from public.ftc_progress
                                        union select user_id from public.lab_mastery) s),
    'lessons_passed', (select count(*) from public.ftc_progress where score >= 70 and lesson !~ '-check\Z'),
    'milestones', coalesce((select jsonb_object_agg(milestone, jsonb_build_object('reported', reported, 'verified', verified))
                              from (select milestone, count(*) as reported, count(verified_at) as verified
                                      from public.journey_milestones group by milestone) m), '{}'::jsonb),
    'requests_done', (select count(*) from public.help_requests where status = 'done')
  )
$first_pathway_stats$;
revoke execute on function public.first_pathway_stats() from public;
grant  execute on function public.first_pathway_stats() to anon, authenticated;

create or replace function public.impact_stats() returns jsonb
language sql stable security definer set search_path = '' as $impact_stats$
  select jsonb_build_object(
    'learners', (select count(*) from (select user_id from public.ftc_progress union select user_id from public.lab_mastery) s),
    'lessons_passed', (select count(*) from public.ftc_progress where score >= 70 and lesson !~ '-check\Z'),
    'milestones_verified', (select count(*) from public.journey_milestones where verified_at is not null),
    'events_verified', (select count(*) from public.outreach_events where status = 'verified'),
    'people_reached', (select coalesce(sum(people_reached), 0) from public.outreach_events where status = 'verified'),
    'new_to_first', (select coalesce(sum(new_to_first), 0) from public.outreach_events where status = 'verified'),
    'schools_approved', (select count(*) from public.school_partners where status = 'approved'),
    'mentors_approved', (select count(*) from public.mentor_profiles where status = 'approved'),
    'mentorship_matched', (select count(*) from public.mentorship_requests where status in ('matched', 'done')),
    'help_done', (select count(*) from public.help_requests where status = 'done'),
    'months', (select coalesce(jsonb_agg(jsonb_build_object('month', to_char(m.month, 'YYYY-MM'),
                                                            'events', coalesce(e.events, 0), 'reached', coalesce(e.reached, 0))
                                         order by m.month), '[]'::jsonb)
                 from generate_series(date_trunc('month', current_date) - interval '11 months', date_trunc('month', current_date),
                                      interval '1 month') m(month)
                 left join (select date_trunc('month', held_on) as month, count(*) as events, sum(people_reached) as reached
                              from public.outreach_events where status = 'verified' group by 1) e on e.month = m.month)
  )
$impact_stats$;
revoke execute on function public.impact_stats() from public;
grant  execute on function public.impact_stats() to anon, authenticated;
