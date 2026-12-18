-- ropros 14h copy of part of migrations/0009_team_hub.sql. Run 14a to 14i in order.

-- A coach, a captain or the member who wrote it deletes a goal.
create or replace function public.delete_goal(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $delete_goal$
declare
  uid uuid := auth.uid();
  tid uuid;
  author uuid;
  r text;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  select g.team_id, g.created_by into tid, author from public.team_goals g where g.id = p_id;
  if tid is null then
    raise exception 'no such goal' using errcode = 'P0002';
  end if;
  r := public.my_team_role(tid);
  if r is null or (r not in ('coach', 'captain') and author is distinct from uid) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.team_goals g where g.id = p_id;
end $delete_goal$;
revoke execute on function public.delete_goal(bigint) from public, anon;
grant  execute on function public.delete_goal(bigint) to authenticated;

-- Coaches and captains write the plan sections. Null means an empty section.
create or replace function public.save_team_plan(p_team uuid, p_recruitment text, p_succession text, p_funding text,
                                                 p_skills text, p_mentors text) returns void
language plpgsql security definer set search_path = '' as $save_team_plan$
declare
  uid uuid := auth.uid();
  a text := btrim(coalesce(p_recruitment, ''));
  b text := btrim(coalesce(p_succession, ''));
  c text := btrim(coalesce(p_funding, ''));
  d text := btrim(coalesce(p_skills, ''));
  e text := btrim(coalesce(p_mentors, ''));
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if coalesce(public.my_team_role(p_team), '') not in ('coach', 'captain') then
    raise exception 'coaches and captains only' using errcode = '42501';
  end if;
  if greatest(char_length(a), char_length(b), char_length(c), char_length(d), char_length(e)) > 2000 then
    raise exception 'invalid plan' using errcode = '22023';
  end if;
  insert into public.team_plans as p (team_id, recruitment, succession, funding, skills, mentors, updated_by, updated_at)
  values (p_team, a, b, c, d, e, uid, now())
  on conflict (team_id) do update set recruitment = excluded.recruitment, succession = excluded.succession,
    funding = excluded.funding, skills = excluded.skills, mentors = excluded.mentors,
    updated_by = excluded.updated_by, updated_at = now();
end $save_team_plan$;
revoke execute on function public.save_team_plan(uuid, text, text, text, text, text) from public, anon;
grant  execute on function public.save_team_plan(uuid, text, text, text, text, text) to authenticated;
