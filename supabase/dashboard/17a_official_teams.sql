-- ropros 17a copy of part of migrations/0012_official_teams.sql. Run 17a to 17e in order.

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
