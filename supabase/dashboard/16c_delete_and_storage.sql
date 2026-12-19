-- ropros 16c copy of part of migrations/0011_team_robots.sql. Run 16a to 16d in order.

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
