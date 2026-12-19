-- ropros 17e copy of part of migrations/0012_official_teams.sql. Run 17a to 17e in order.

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
