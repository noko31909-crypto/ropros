-- ropros 14f copy of part of migrations/0009_team_hub.sql. Run 14a to 14i in order.

-- Everything a member sees on the team page. Members by maker name only.
create or replace function public.team_overview(p_team uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $team_overview$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not public.is_team_member(p_team) then
    raise exception 'not a member' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'team', (select jsonb_build_object('id', t.id, 'name', t.name, 'ftc_number', t.ftc_number, 'region', t.region)
               from public.teams t where t.id = p_team),
    'members', coalesce((select jsonb_agg(jsonb_build_object('user_id', m.user_id, 'maker', u.name, 'role', m.role, 'joined_at', m.joined_at)
                                          order by case m.role when 'coach' then 0 when 'captain' then 1 else 2 end, u.name)
                           from public.team_members m join public.users u on u.id = m.user_id where m.team_id = p_team), '[]'::jsonb),
    'plan', coalesce((select jsonb_build_object('recruitment', p.recruitment, 'succession', p.succession, 'funding', p.funding,
                                                'skills', p.skills, 'mentors', p.mentors, 'updated_at', p.updated_at)
                        from public.team_plans p where p.team_id = p_team),
                     jsonb_build_object('recruitment', '', 'succession', '', 'funding', '', 'skills', '', 'mentors', '', 'updated_at', null)),
    'goals', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'title', g.title, 'area', g.area, 'due_on', g.due_on, 'status', g.status)
                                        order by g.status = 'done', g.due_on nulls last, g.id)
                         from public.team_goals g where g.team_id = p_team), '[]'::jsonb),
    'meetings', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'held_on', x.held_on, 'attendees', x.attendees, 'topics', x.topics)
                                           order by x.held_on desc, x.id desc)
                            from (select * from public.team_meetings mt where mt.team_id = p_team
                                   order by mt.held_on desc, mt.id desc limit 100) x), '[]'::jsonb),
    'skills', coalesce((select jsonb_agg(jsonb_build_object('user_id', s.user_id, 'skill', s.skill, 'level', s.level) order by s.user_id, s.skill)
                          from public.team_skills s where s.team_id = p_team), '[]'::jsonb)
  );
end $team_overview$;
revoke execute on function public.team_overview(uuid) from public, anon;
grant  execute on function public.team_overview(uuid) to authenticated;

-- Members log a meeting. At most 20 per team a day. The date cannot be in the future.
create or replace function public.add_meeting(p_team uuid, p_held_on date, p_attendees integer, p_topics text) returns bigint
language plpgsql security definer set search_path = '' as $add_meeting$
declare
  uid uuid := auth.uid();
  tp text := btrim(coalesce(p_topics, ''));
  new_id bigint;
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
  if p_held_on is null or p_held_on < date '2020-01-01' or p_held_on > current_date
     or p_attendees is null or p_attendees not between 0 and 200
     or char_length(tp) not between 2 and 500 then
    raise exception 'invalid meeting' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team:' || p_team::text, 0));
  if (select count(*) from public.team_meetings mt where mt.team_id = p_team and mt.created_at > now() - interval '1 day') >= 20 then
    raise exception 'daily limit' using errcode = '54000';
  end if;
  insert into public.team_meetings (team_id, held_on, attendees, topics, created_by)
  values (p_team, p_held_on, p_attendees, tp, uid)
  returning id into new_id;
  return new_id;
end $add_meeting$;
revoke execute on function public.add_meeting(uuid, date, integer, text) from public, anon;
grant  execute on function public.add_meeting(uuid, date, integer, text) to authenticated;
