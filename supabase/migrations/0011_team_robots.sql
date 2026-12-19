-- ropros 0011: team robots, CAD bodies (STL, OBJ or GLB) a team shares with its members for the FTC simulator.
-- Dashboard copies: supabase/dashboard/16a to 16d, run in order.
--
-- Data rules:
-- - The files live in the private Storage bucket team-robots at <team id>/<robot id>.<format>. Only members of that team
--   can read them, through short-lived signed URLs.
-- - Uploads are registered first: register_team_robot() checks membership, bans and the limits, writes the row and returns
--   the path. Storage accepts an insert only at a registered path, by the maker who registered it, while they are still
--   an unbanned member. Nothing can be uploaded anywhere else in the bucket.
-- - A coach, a captain or the uploader can delete a robot: the client removes the file through the Storage API (the
--   delete policy below), then calls delete_team_robot() for the row.
-- - Limits: 10 robots per team and 5 uploads per maker a day, both checked under advisory locks with fresh counts.
--   Per-maker locks are taken before per-team locks, as in 0009.

-- dashboard copy: 16a_team_robots
-- ---------- 1. Bucket and table ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('team-robots', 'team-robots', false, 26214400,
        array['application/octet-stream', 'model/stl', 'model/obj', 'model/gltf-binary', 'text/plain'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.team_robots (
  id            uuid primary key default gen_random_uuid(),
  team_id       uuid not null references public.teams (id) on delete cascade,
  name          text not null check (char_length(name) between 2 and 60),
  file_path     text not null unique,
  format        text not null check (format in ('stl', 'obj', 'glb')),
  units         text not null default 'mm' check (units in ('mm', 'in', 'm')),
  up_axis       text not null default 'z' check (up_axis in ('y', 'z')),
  rotation_deg  smallint not null default 0 check (rotation_deg in (0, 90, 180, 270)),
  size_bytes    integer not null check (size_bytes between 1 and 26214400),
  uploaded_by   uuid references public.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  check (file_path = team_id::text || '/' || id::text || '.' || format)
);
create index if not exists team_robots_team_idx on public.team_robots (team_id);
create index if not exists team_robots_uploader_idx on public.team_robots (uploaded_by, created_at);
alter table public.team_robots enable row level security;
revoke all on public.team_robots from anon, authenticated;
grant select on public.team_robots to authenticated;
drop policy if exists team_robots_read_member on public.team_robots;
create policy team_robots_read_member on public.team_robots for select to authenticated using (public.is_team_member(team_id));

-- The daily upload limit counts registrations, so deleting a robot does not give an upload back.
alter table public.team_usage drop constraint if exists team_usage_action_check;
alter table public.team_usage add constraint team_usage_action_check check (action in ('create', 'join', 'robot'));

-- dashboard copy: 16b_register_and_list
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

-- dashboard copy: 16c_delete_and_storage
-- Deletes a robot row. Coach, captain or the uploader. The client removes the file through the Storage API first.
create or replace function public.delete_team_robot(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $delete_team_robot$
declare
  uid uuid := auth.uid();
  r public.team_robots;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  select * into r from public.team_robots t where t.id = p_id;
  if not found or not public.is_team_member(r.team_id) then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  if r.uploaded_by is distinct from uid and coalesce(public.my_team_role(r.team_id), '') not in ('coach', 'captain') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.team_robots t where t.id = p_id;
end $delete_team_robot$;
revoke execute on function public.delete_team_robot(uuid) from public, anon;
grant  execute on function public.delete_team_robot(uuid) to authenticated;

-- True when the caller may upload to this Storage path: a registered robot of theirs, in a team they still belong to, not banned.
create or replace function public.team_robot_upload_allowed(p_name text) returns boolean
language sql stable security definer set search_path = '' as $team_robot_upload_allowed$
  select auth.uid() is not null and not public.is_banned()
     and exists (select 1 from public.team_robots r
                  where r.file_path = p_name and r.uploaded_by = auth.uid() and public.is_team_member(r.team_id))
$team_robot_upload_allowed$;
revoke execute on function public.team_robot_upload_allowed(text) from public, anon;
grant  execute on function public.team_robot_upload_allowed(text) to authenticated;

-- dashboard copy: 16d_storage_policies
-- The team id from a Storage path, or null when the first folder is not a uuid, so a stray name never raises an error.
create or replace function public.team_robot_folder(p_name text) returns uuid
language sql immutable set search_path = '' as $team_robot_folder$
  select case when split_part(p_name, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\Z'
              then split_part(p_name, '/', 1)::uuid end
$team_robot_folder$;

-- ---------- 3. Storage policies (last: these need ownership of storage.objects) ----------
drop policy if exists team_robots_read on storage.objects;
create policy team_robots_read on storage.objects for select to authenticated
  using (bucket_id = 'team-robots' and public.is_team_member(public.team_robot_folder(name)));
drop policy if exists team_robots_upload on storage.objects;
create policy team_robots_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'team-robots' and public.team_robot_upload_allowed(name));
drop policy if exists team_robots_delete on storage.objects;
create policy team_robots_delete on storage.objects for delete to authenticated
  using (bucket_id = 'team-robots' and public.team_robot_folder(name) is not null
         and (owner = (select auth.uid())
              or exists (select 1 from public.team_robots r where r.file_path = objects.name and r.uploaded_by = (select auth.uid()))
              or coalesce(public.my_team_role(public.team_robot_folder(name)), '') in ('coach', 'captain')));
