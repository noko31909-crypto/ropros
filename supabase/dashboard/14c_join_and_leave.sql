-- ropros 14c copy of part of migrations/0009_team_hub.sql. Run 14a to 14i in order.

-- Joins a team by invite code, as a member. An unknown code returns null instead of an error, so the attempt is
-- still counted: at most 10 join attempts a day. Already a member returns the team id.
create or replace function public.join_team(p_code text) returns uuid
language plpgsql security definer set search_path = '' as $join_team$
declare
  uid uuid := auth.uid();
  code text := upper(btrim(coalesce(p_code, '')));
  tid uuid;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team_user:' || uid::text, 0));
  if (select count(*) from public.team_usage u where u.user_id = uid and u.action = 'join' and u.at > now() - interval '1 day') >= 10 then
    raise exception 'daily limit' using errcode = '54000';
  end if;
  insert into public.team_usage (user_id, action) values (uid, 'join');
  if code !~ '^[A-HJ-NP-Z2-9]{8}\Z' then
    return null;
  end if;
  select t.id into tid from public.teams t where t.invite_code = code;
  if tid is null then
    return null;
  end if;
  if exists (select 1 from public.team_members m where m.team_id = tid and m.user_id = uid) then
    return tid;
  end if;
  if (select count(*) from public.team_members m where m.user_id = uid) >= 3 then
    raise exception 'too many teams' using errcode = '54000';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team:' || tid::text, 0));
  if not exists (select 1 from public.teams t where t.id = tid) then
    return null;
  end if;
  if (select count(*) from public.team_members m where m.team_id = tid) >= 40 then
    raise exception 'team full' using errcode = '54000';
  end if;
  insert into public.team_members (team_id, user_id, role) values (tid, uid, 'member');
  return tid;
end $join_team$;
revoke execute on function public.join_team(text) from public, anon;
grant  execute on function public.join_team(text) to authenticated;

-- Leaves a team. The last coach cannot leave while others remain. The last member leaving deletes the team.
create or replace function public.leave_team(p_team uuid) returns void
language plpgsql security definer set search_path = '' as $leave_team$
declare
  uid uuid := auth.uid();
  r text;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team:' || coalesce(p_team::text, ''), 0));
  select m.role into r from public.team_members m where m.team_id = p_team and m.user_id = uid;
  if r is null then
    raise exception 'not a member' using errcode = '42501';
  end if;
  if r = 'coach'
     and (select count(*) from public.team_members m where m.team_id = p_team and m.role = 'coach') = 1
     and (select count(*) from public.team_members m where m.team_id = p_team) > 1 then
    raise exception 'last coach' using errcode = '22023';
  end if;
  delete from public.team_members m where m.team_id = p_team and m.user_id = uid;
  if not exists (select 1 from public.team_members m where m.team_id = p_team) then
    delete from public.teams t where t.id = p_team;
  end if;
end $leave_team$;
revoke execute on function public.leave_team(uuid) from public, anon;
grant  execute on function public.leave_team(uuid) to authenticated;
