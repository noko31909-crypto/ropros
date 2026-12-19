-- ropros 0012: the official FTC team list (from the FIRST Tech Challenge Events API) and moderator-checked Team Hub teams.
-- Dashboard copies: supabase/dashboard/17a to 17e, run in order.
--
-- Data rules:
-- - official_ftc_teams holds public FIRST data (team number, names, city, country, rookie year) copied from the FTC Events
--   API by a moderator through the sync route. Anyone may read it. Only admin_sync_official_teams() writes it, and that
--   function checks is_admin() itself.
-- - The current season is the latest season that has been synced.
-- - A Team Hub team whose FTC number is in the current season list is matched automatically. Only a moderator turns a
--   match into verified (or rejected). Any change of the number resets the check: the team is matched again or not at all.
-- - A team appears as on ropros on the public list only when it is verified AND its coach chose to list it publicly.
--   The public list never shows ropros team names, members or makers.
-- - Limits: 5000 official teams per sync call, 10 team detail edits per team a day (under an advisory lock with a fresh count).

-- dashboard copy: 17a_official_teams
-- ---------- 1. Official teams, sync log, verification columns ----------
create table if not exists public.official_ftc_teams (
  season       integer not null check (season between 2015 and 2100),
  team_number  integer not null check (team_number between 1 and 99999),
  name_short   text check (name_short is null or char_length(name_short) <= 120),
  name_full    text check (name_full is null or char_length(name_full) <= 300),
  city         text check (city is null or char_length(city) <= 80),
  state_prov   text check (state_prov is null or char_length(state_prov) <= 80),
  country      text check (country is null or char_length(country) <= 80),
  rookie_year  integer check (rookie_year is null or rookie_year between 1989 and 2100),
  synced_at    timestamptz not null default now(),
  primary key (season, team_number)
);
alter table public.official_ftc_teams enable row level security;
revoke all on public.official_ftc_teams from anon, authenticated;
grant select on public.official_ftc_teams to anon, authenticated;
drop policy if exists official_ftc_teams_read_all on public.official_ftc_teams;
create policy official_ftc_teams_read_all on public.official_ftc_teams for select to anon, authenticated using (true);

-- One row per sync, for the moderators page. Never readable by clients.
create table if not exists public.official_team_syncs (
  id         bigint generated always as identity primary key,
  season     integer not null,
  received   integer not null,
  upserted   integer not null,
  removed    integer not null,
  synced_by  uuid references public.users (id) on delete set null,
  synced_at  timestamptz not null default now()
);
alter table public.official_team_syncs enable row level security;
revoke all on public.official_team_syncs from anon, authenticated;

alter table public.teams add column if not exists official_status text not null default 'none'
  check (official_status in ('none', 'matched', 'verified', 'rejected'));
alter table public.teams add column if not exists official_season integer;
alter table public.teams add column if not exists verified_by uuid references public.users (id) on delete set null;
alter table public.teams add column if not exists verified_at timestamptz;
alter table public.teams add column if not exists list_publicly boolean not null default false;
create index if not exists teams_official_idx on public.teams (official_status, ftc_number);

-- Team detail edits, for the daily limit. Never readable by clients.
create table if not exists public.team_edits (
  id       bigint generated always as identity primary key,
  team_id  uuid not null references public.teams (id) on delete cascade,
  user_id  uuid references public.users (id) on delete set null,
  at       timestamptz not null default now()
);
create index if not exists team_edits_team_idx on public.team_edits (team_id, at);
alter table public.team_edits enable row level security;
revoke all on public.team_edits from anon, authenticated;

-- Matching. Runs before a team is written: a new team, or a change of its FTC number, is matched against the latest
-- synced season, and any earlier moderator decision is cleared.
create or replace function public.teams_match_official() returns trigger
language plpgsql security definer set search_path = '' as $teams_match_official$
declare
  cur integer;
begin
  if tg_op = 'UPDATE' and new.ftc_number is not distinct from old.ftc_number then
    return new;
  end if;
  select max(o.season) into cur from public.official_ftc_teams o;
  new.verified_by := null;
  new.verified_at := null;
  if new.ftc_number is not null and cur is not null
     and exists (select 1 from public.official_ftc_teams o where o.season = cur and o.team_number = new.ftc_number) then
    new.official_status := 'matched';
    new.official_season := cur;
  else
    new.official_status := 'none';
    new.official_season := null;
  end if;
  return new;
end $teams_match_official$;
revoke execute on function public.teams_match_official() from public, anon, authenticated;
drop trigger if exists teams_match_official on public.teams;
create trigger teams_match_official before insert or update of ftc_number on public.teams
  for each row execute function public.teams_match_official();

-- dashboard copy: 17b_sync
-- ---------- 2. Sync (moderators only) ----------
-- Upserts one season of official teams. p_teams is a JSON array of objects with team_number, name_short, name_full,
-- city, state_prov, country and rookie_year. Text is trimmed and cut to the column limits. With p_replace, teams of that
-- season missing from the payload are removed. Afterwards unchecked Team Hub teams are matched again.
create or replace function public.admin_sync_official_teams(p_season integer, p_teams jsonb, p_replace boolean default false)
returns jsonb
language plpgsql security definer set search_path = '' as $admin_sync_official_teams$
declare
  uid uuid := auth.uid();
  n integer;
  up integer := 0;
  gone integer := 0;
  cur integer;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not public.is_admin() then
    raise exception 'moderators only' using errcode = '42501';
  end if;
  if p_season is null or p_season not between 2015 and 2100 or p_teams is null or jsonb_typeof(p_teams) <> 'array' then
    raise exception 'invalid sync' using errcode = '22023';
  end if;
  n := jsonb_array_length(p_teams);
  if n > 5000 then
    raise exception 'too many teams' using errcode = '54000';
  end if;
  if exists (select 1 from jsonb_array_elements(p_teams) e
              where jsonb_typeof(e) <> 'object'
                 or jsonb_typeof(e -> 'team_number') is distinct from 'number'
                 or case when (e ->> 'team_number') ~ '^[0-9]{1,5}\Z'
                         then (e ->> 'team_number')::integer not between 1 and 99999 else true end
                 or (e ? 'rookie_year' and jsonb_typeof(e -> 'rookie_year') not in ('number', 'null'))) then
    raise exception 'invalid team row' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('official_teams_sync', 0));

  with rows as (
    select distinct on ((e ->> 'team_number')::integer)
           (e ->> 'team_number')::integer as team_number,
           nullif(left(btrim(e ->> 'name_short'), 120), '') as name_short,
           nullif(left(btrim(e ->> 'name_full'), 300), '') as name_full,
           nullif(left(btrim(e ->> 'city'), 80), '') as city,
           nullif(left(btrim(e ->> 'state_prov'), 80), '') as state_prov,
           nullif(left(btrim(e ->> 'country'), 80), '') as country,
           case when (e ->> 'rookie_year') ~ '^[0-9]{4}\Z' and (e ->> 'rookie_year')::integer between 1989 and 2100
                then (e ->> 'rookie_year')::integer end as rookie_year
      from jsonb_array_elements(p_teams) e
  ), ins as (
    insert into public.official_ftc_teams as o (season, team_number, name_short, name_full, city, state_prov, country, rookie_year, synced_at)
    select p_season, r.team_number, r.name_short, r.name_full, r.city, r.state_prov, r.country, r.rookie_year, now() from rows r
    on conflict (season, team_number) do update
      set name_short = excluded.name_short, name_full = excluded.name_full, city = excluded.city,
          state_prov = excluded.state_prov, country = excluded.country, rookie_year = excluded.rookie_year, synced_at = excluded.synced_at
    returning 1
  )
  select count(*)::integer into up from ins;

  if p_replace then
    delete from public.official_ftc_teams o
     where o.season = p_season
       and not exists (select 1 from jsonb_array_elements(p_teams) e where (e ->> 'team_number')::integer = o.team_number);
    get diagnostics gone = row_count;
  end if;

  -- Rematch teams no moderator has decided on yet. Verified and rejected teams keep the decision.
  select max(o.season) into cur from public.official_ftc_teams o;
  update public.teams t
     set official_status = case when x.hit then 'matched' else 'none' end,
         official_season = case when x.hit then cur end
    from (select t2.id, (t2.ftc_number is not null and exists (select 1 from public.official_ftc_teams o
                          where o.season = cur and o.team_number = t2.ftc_number)) as hit
            from public.teams t2 where t2.official_status in ('none', 'matched')) x
   where t.id = x.id
     and (t.official_status <> case when x.hit then 'matched' else 'none' end
          or t.official_season is distinct from case when x.hit then cur end);

  insert into public.official_team_syncs (season, received, upserted, removed, synced_by) values (p_season, n, up, gone, uid);
  return jsonb_build_object('season', p_season, 'received', n, 'upserted', up, 'removed', gone,
                            'total', (select count(*) from public.official_ftc_teams o where o.season = p_season));
end $admin_sync_official_teams$;
revoke execute on function public.admin_sync_official_teams(integer, jsonb, boolean) from public, anon;
grant  execute on function public.admin_sync_official_teams(integer, jsonb, boolean) to authenticated;

-- The last sync and the counts, for the moderators page.
create or replace function public.admin_official_teams_status() returns jsonb
language plpgsql stable security definer set search_path = '' as $admin_official_teams_status$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not public.is_admin() then
    raise exception 'moderators only' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'season', (select max(o.season) from public.official_ftc_teams o),
    'teams', (select count(*) from public.official_ftc_teams o where o.season = (select max(o2.season) from public.official_ftc_teams o2)),
    'last', (select jsonb_build_object('season', s.season, 'received', s.received, 'upserted', s.upserted, 'removed', s.removed,
                                       'synced_at', s.synced_at, 'by', u.name)
               from public.official_team_syncs s left join public.users u on u.id = s.synced_by
              order by s.synced_at desc, s.id desc limit 1),
    'matched', (select count(*) from public.teams t where t.official_status = 'matched'),
    'verified', (select count(*) from public.teams t where t.official_status = 'verified'),
    'rejected', (select count(*) from public.teams t where t.official_status = 'rejected')
  );
end $admin_official_teams_status$;
revoke execute on function public.admin_official_teams_status() from public, anon;
grant  execute on function public.admin_official_teams_status() to authenticated;

-- dashboard copy: 17c_update_team
-- ---------- 3. Team details (coaches) and the overview ----------
-- Coaches change the name, FTC number, region and public listing. At most 10 edits per team a day.
create or replace function public.update_team(p_team uuid, p_name text, p_ftc_number integer, p_region text, p_list_publicly boolean)
returns void
language plpgsql security definer set search_path = '' as $update_team$
declare
  uid uuid := auth.uid();
  nm text := btrim(coalesce(p_name, ''));
  reg text := nullif(btrim(coalesce(p_region, '')), '');
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if char_length(nm) not between 2 and 80
     or (p_ftc_number is not null and p_ftc_number not between 1 and 99999)
     or (reg is not null and char_length(reg) not between 2 and 80)
     or p_list_publicly is null then
    raise exception 'invalid team' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team:' || coalesce(p_team::text, ''), 0));
  if public.my_team_role(p_team) is distinct from 'coach' then
    raise exception 'coaches only' using errcode = '42501';
  end if;
  if (select count(*) from public.team_edits e where e.team_id = p_team and e.at > now() - interval '1 day') >= 10 then
    raise exception 'daily limit' using errcode = '54000';
  end if;
  insert into public.team_edits (team_id, user_id) values (p_team, uid);
  update public.teams t
     set name = nm, ftc_number = p_ftc_number, region = reg, list_publicly = p_list_publicly
   where t.id = p_team;
end $update_team$;
revoke execute on function public.update_team(uuid, text, integer, text, boolean) from public, anon;
grant  execute on function public.update_team(uuid, text, integer, text, boolean) to authenticated;

-- Same as 0009, plus the official check: status, season, the official short name and the public listing choice.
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
    'team', (select jsonb_build_object('id', t.id, 'name', t.name, 'ftc_number', t.ftc_number, 'region', t.region,
                                       'official_status', t.official_status, 'official_season', t.official_season,
                                       'official_name', (select coalesce(o.name_short, o.name_full) from public.official_ftc_teams o
                                                          where o.season = t.official_season and o.team_number = t.ftc_number),
                                       'list_publicly', t.list_publicly)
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

-- dashboard copy: 17d_verification
-- ---------- 4. Moderator check ----------
-- Teams waiting for a check, and the decided ones. Coaches by maker name only.
create or replace function public.admin_team_verifications()
returns table (team_id uuid, team_name text, ftc_number integer, official_status text, official_season integer,
               official_name text, official_city text, official_country text, coaches text[], members integer,
               list_publicly boolean, verified_at timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $admin_team_verifications$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not public.is_admin() then
    raise exception 'moderators only' using errcode = '42501';
  end if;
  return query
    select t.id, t.name, t.ftc_number, t.official_status, t.official_season,
           coalesce(o.name_short, o.name_full), o.city, o.country,
           coalesce((select array_agg(u.name order by u.name) from public.team_members m join public.users u on u.id = m.user_id
                      where m.team_id = t.id and m.role = 'coach'), array[]::text[]),
           (select count(*)::integer from public.team_members m where m.team_id = t.id),
           t.list_publicly, t.verified_at, t.created_at
      from public.teams t
      left join public.official_ftc_teams o on o.season = t.official_season and o.team_number = t.ftc_number
     where t.official_status in ('matched', 'verified', 'rejected')
     order by t.official_status <> 'matched', t.created_at desc
     limit 500;
end $admin_team_verifications$;
revoke execute on function public.admin_team_verifications() from public, anon;
grant  execute on function public.admin_team_verifications() to authenticated;

-- A moderator confirms or rejects a matched team. Only one team per number and season can be verified.
create or replace function public.admin_verify_team(p_team uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $admin_verify_team$
declare
  uid uuid := auth.uid();
  t record;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not public.is_admin() then
    raise exception 'moderators only' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('verified', 'rejected') then
    raise exception 'invalid status' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('official_team_verify', 0));
  select x.id, x.ftc_number, x.official_status, x.official_season into t from public.teams x where x.id = p_team for update;
  if t.id is null then
    raise exception 'no such team' using errcode = 'P0002';
  end if;
  if t.official_status = 'none' or t.ftc_number is null or t.official_season is null then
    raise exception 'not matched' using errcode = '22023';
  end if;
  if p_status = 'verified' and exists (select 1 from public.teams y where y.id <> t.id and y.official_status = 'verified'
                                          and y.ftc_number = t.ftc_number and y.official_season = t.official_season) then
    raise exception 'number already verified for another team' using errcode = '23505';
  end if;
  update public.teams x set official_status = p_status, verified_by = uid, verified_at = now() where x.id = t.id;
end $admin_verify_team$;
revoke execute on function public.admin_verify_team(uuid, text) from public, anon;
grant  execute on function public.admin_verify_team(uuid, text) to authenticated;

-- dashboard copy: 17e_public_teams
-- ---------- 5. Public list ----------
-- The official teams of a season (the latest when p_season is null). on_ropros is true only for a team that a moderator
-- verified and whose coach chose to list it. No ropros names, members or makers.
create or replace function public.public_teams(p_season integer default null)
returns table (team_number integer, name_short text, city text, country text, rookie_year integer, on_ropros boolean, synced_at timestamptz)
language sql stable security definer set search_path = '' as $public_teams$
  with s as (select coalesce(p_season, (select max(o.season) from public.official_ftc_teams o)) as season)
  select o.team_number, coalesce(o.name_short, o.name_full), o.city, o.country, o.rookie_year,
         exists (select 1 from public.teams t where t.ftc_number = o.team_number and t.official_season = o.season
                    and t.official_status = 'verified' and t.list_publicly),
         o.synced_at
    from public.official_ftc_teams o, s
   where o.season = s.season
   order by o.team_number
   limit 5000
$public_teams$;
revoke execute on function public.public_teams(integer) from public;
grant  execute on function public.public_teams(integer) to anon, authenticated;
