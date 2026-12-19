-- ropros 16d copy of part of migrations/0011_team_robots.sql. Run 16a to 16d in order.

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
