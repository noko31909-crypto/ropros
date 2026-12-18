-- ropros 14e copy of part of migrations/0009_team_hub.sql. Run 14a to 14i in order.

-- Coaches replace the invite code, for example after it leaked.
create or replace function public.rotate_invite_code(p_team uuid) returns text
language plpgsql security definer set search_path = '' as $rotate_invite_code$
declare
  uid uuid := auth.uid();
  code text;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if public.my_team_role(p_team) is distinct from 'coach' then
    raise exception 'coaches only' using errcode = '42501';
  end if;
  code := public.new_team_invite_code();
  update public.teams t set invite_code = code where t.id = p_team;
  return code;
end $rotate_invite_code$;
revoke execute on function public.rotate_invite_code(uuid) from public, anon;
grant  execute on function public.rotate_invite_code(uuid) to authenticated;

-- The caller teams. The invite code only for coaches and captains.
create or replace function public.my_teams()
returns table (id uuid, name text, ftc_number integer, region text, role text, members integer, invite_code text)
language plpgsql stable security definer set search_path = '' as $my_teams$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  return query
    select t.id, t.name, t.ftc_number, t.region, m.role,
           (select count(*)::integer from public.team_members x where x.team_id = t.id),
           case when m.role in ('coach', 'captain') then t.invite_code end
      from public.team_members m
      join public.teams t on t.id = m.team_id
     where m.user_id = auth.uid()
     order by m.joined_at;
end $my_teams$;
revoke execute on function public.my_teams() from public, anon;
grant  execute on function public.my_teams() to authenticated;
