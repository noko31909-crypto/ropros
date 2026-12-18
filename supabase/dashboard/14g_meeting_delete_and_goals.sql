-- ropros 14g copy of part of migrations/0009_team_hub.sql. Run 14a to 14i in order.

-- The coach or the member who logged it deletes a meeting.
create or replace function public.delete_meeting(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $delete_meeting$
declare
  uid uuid := auth.uid();
  tid uuid;
  author uuid;
  r text;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  select mt.team_id, mt.created_by into tid, author from public.team_meetings mt where mt.id = p_id;
  if tid is null then
    raise exception 'no such meeting' using errcode = 'P0002';
  end if;
  r := public.my_team_role(tid);
  if r is null or (r <> 'coach' and author is distinct from uid) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.team_meetings mt where mt.id = p_id;
end $delete_meeting$;
revoke execute on function public.delete_meeting(bigint) from public, anon;
grant  execute on function public.delete_meeting(bigint) to authenticated;

-- Members add a goal (p_id null) or edit one of their team. At most 100 goals per team.
create or replace function public.save_goal(p_team uuid, p_id bigint, p_title text, p_area text, p_due_on date, p_status text) returns bigint
language plpgsql security definer set search_path = '' as $save_goal$
declare
  uid uuid := auth.uid();
  ttl text := btrim(coalesce(p_title, ''));
  st text := coalesce(p_status, 'planned');
  gid bigint;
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
  if char_length(ttl) not between 2 and 120
     or p_area is null or p_area not in ('outreach', 'engineering', 'programming', 'business', 'sustain', 'portfolio')
     or st not in ('planned', 'doing', 'done')
     or (p_due_on is not null and p_due_on < date '2020-01-01') then
    raise exception 'invalid goal' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team:' || p_team::text, 0));
  if p_id is null then
    if (select count(*) from public.team_goals g where g.team_id = p_team) >= 100 then
      raise exception 'too many goals' using errcode = '54000';
    end if;
    insert into public.team_goals (team_id, title, area, due_on, status, created_by)
    values (p_team, ttl, p_area, p_due_on, st, uid)
    returning id into gid;
  else
    update public.team_goals g set title = ttl, area = p_area, due_on = p_due_on, status = st, updated_at = now()
     where g.id = p_id and g.team_id = p_team
    returning g.id into gid;
    if gid is null then
      raise exception 'no such goal' using errcode = 'P0002';
    end if;
  end if;
  return gid;
end $save_goal$;
revoke execute on function public.save_goal(uuid, bigint, text, text, date, text) from public, anon;
grant  execute on function public.save_goal(uuid, bigint, text, text, date, text) to authenticated;
