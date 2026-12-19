-- ropros 17d copy of part of migrations/0012_official_teams.sql. Run 17a to 17e in order.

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
