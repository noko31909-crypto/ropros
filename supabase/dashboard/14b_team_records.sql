-- ropros 14b copy of part of migrations/0009_team_hub.sql. Run 14a to 14i in order.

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
