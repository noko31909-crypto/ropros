-- ropros 14d copy of part of migrations/0009_team_hub.sql. Run 14a to 14i in order.

-- Coaches set roles. The last coach cannot be demoted.
create or replace function public.set_member_role(p_team uuid, p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = '' as $set_member_role$
declare
  uid uuid := auth.uid();
  cur text;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if p_role is null or p_role not in ('coach', 'captain', 'member') then
    raise exception 'invalid role' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team:' || coalesce(p_team::text, ''), 0));
  if public.my_team_role(p_team) is distinct from 'coach' then
    raise exception 'coaches only' using errcode = '42501';
  end if;
  select m.role into cur from public.team_members m where m.team_id = p_team and m.user_id = p_user;
  if cur is null then
    raise exception 'no such member' using errcode = 'P0002';
  end if;
  if cur = 'coach' and p_role <> 'coach'
     and (select count(*) from public.team_members m where m.team_id = p_team and m.role = 'coach') = 1 then
    raise exception 'last coach' using errcode = '22023';
  end if;
  update public.team_members m set role = p_role where m.team_id = p_team and m.user_id = p_user;
end $set_member_role$;
revoke execute on function public.set_member_role(uuid, uuid, text) from public, anon;
grant  execute on function public.set_member_role(uuid, uuid, text) to authenticated;

-- Coaches remove other members. A coach leaves with leave_team instead.
create or replace function public.remove_member(p_team uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $remove_member$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team:' || coalesce(p_team::text, ''), 0));
  if public.my_team_role(p_team) is distinct from 'coach' then
    raise exception 'coaches only' using errcode = '42501';
  end if;
  if p_user is null or p_user = uid then
    raise exception 'use leave_team' using errcode = '22023';
  end if;
  delete from public.team_members m where m.team_id = p_team and m.user_id = p_user;
  if not found then
    raise exception 'no such member' using errcode = 'P0002';
  end if;
end $remove_member$;
revoke execute on function public.remove_member(uuid, uuid) from public, anon;
grant  execute on function public.remove_member(uuid, uuid) to authenticated;
