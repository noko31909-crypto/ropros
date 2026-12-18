-- ropros 14a copy of part of migrations/0009_team_hub.sql. Run 14a to 14i in order.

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
