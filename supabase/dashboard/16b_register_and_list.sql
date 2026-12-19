-- ropros 16b copy of part of migrations/0011_team_robots.sql. Run 16a to 16d in order.

-- ---------- 2. Functions ----------
-- Registers a robot for upload and returns its id and Storage path. Members only, not banned.
create or replace function public.register_team_robot(p_team uuid, p_name text, p_format text, p_units text,
                                                      p_up_axis text, p_rotation integer, p_size integer)
returns table (id uuid, file_path text)
language plpgsql security definer set search_path = '' as $register_team_robot$
declare
  uid uuid := auth.uid();
  nm text := btrim(coalesce(p_name, ''));
  rid uuid := gen_random_uuid();
  fp text;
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
  if char_length(nm) not between 2 and 60
     or p_format is null or p_format not in ('stl', 'obj', 'glb')
     or p_units is null or p_units not in ('mm', 'in', 'm')
     or p_up_axis is null or p_up_axis not in ('y', 'z')
     or p_rotation is null or p_rotation not in (0, 90, 180, 270)
     or p_size is null or p_size not between 1 and 26214400 then
    raise exception 'invalid robot' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team_user:' || uid::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('team:' || p_team::text, 0));
  if (select count(*) from public.team_usage u where u.user_id = uid and u.action = 'robot' and u.at > now() - interval '1 day') >= 5 then
    raise exception 'daily limit' using errcode = '54000';
  end if;
  if (select count(*) from public.team_robots r where r.team_id = p_team) >= 10 then
    raise exception 'too many robots' using errcode = '54000';
  end if;
  fp := p_team::text || '/' || rid::text || '.' || p_format;
  insert into public.team_usage (user_id, action) values (uid, 'robot');
  insert into public.team_robots (id, team_id, name, file_path, format, units, up_axis, rotation_deg, size_bytes, uploaded_by)
  values (rid, p_team, nm, fp, p_format, p_units, p_up_axis, p_rotation, p_size, uid);
  return query select rid, fp;
end $register_team_robot$;
revoke execute on function public.register_team_robot(uuid, text, text, text, text, integer, integer) from public, anon;
grant  execute on function public.register_team_robot(uuid, text, text, text, text, integer, integer) to authenticated;

-- The robots of a team, newest first, with the uploader maker name and whether the file has arrived. Members only.
create or replace function public.team_robots(p_team uuid)
returns table (id uuid, name text, file_path text, format text, units text, up_axis text, rotation_deg integer,
               size_bytes integer, uploader text, mine boolean, uploaded boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $team_robots$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not public.is_team_member(p_team) then
    raise exception 'not a member' using errcode = '42501';
  end if;
  return query
    select r.id, r.name, r.file_path, r.format, r.units, r.up_axis, r.rotation_deg::integer, r.size_bytes,
           coalesce(u.name, ''), r.uploaded_by = auth.uid(),
           exists (select 1 from storage.objects o where o.bucket_id = 'team-robots' and o.name = r.file_path),
           r.created_at
      from public.team_robots r
      left join public.users u on u.id = r.uploaded_by
     where r.team_id = p_team
     order by r.created_at desc;
end $team_robots$;
revoke execute on function public.team_robots(uuid) from public, anon;
grant  execute on function public.team_robots(uuid) to authenticated;
