-- ropros 17b copy of part of migrations/0012_official_teams.sql. Run 17a to 17e in order.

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
