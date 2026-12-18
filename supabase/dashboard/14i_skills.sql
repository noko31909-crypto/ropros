-- ropros 14i copy of part of migrations/0009_team_hub.sql. Run 14a to 14i in order.

-- Members rate their own skills from 0 to 3, self-assessed.
create or replace function public.set_my_skill(p_team uuid, p_skill text, p_level integer) returns void
language plpgsql security definer set search_path = '' as $set_my_skill$
declare
  uid uuid := auth.uid();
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
  if p_skill is null or p_skill not in ('programming', 'mechanical', 'cad', 'electronics', 'outreach', 'business', 'portfolio', 'strategy', 'driving')
     or p_level is null or p_level not between 0 and 3 then
    raise exception 'invalid skill' using errcode = '22023';
  end if;
  insert into public.team_skills (team_id, user_id, skill, level) values (p_team, uid, p_skill, p_level)
  on conflict (team_id, user_id, skill) do update set level = excluded.level;
end $set_my_skill$;
revoke execute on function public.set_my_skill(uuid, text, integer) from public, anon;
grant  execute on function public.set_my_skill(uuid, text, integer) to authenticated;
