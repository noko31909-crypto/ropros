-- ropros 17c copy of part of migrations/0012_official_teams.sql. Run 17a to 17e in order.

-- ---------- 3. Team details (coaches) and the overview ----------
-- Coaches change the name, FTC number, region and public listing. At most 10 edits per team a day.
create or replace function public.update_team(p_team uuid, p_name text, p_ftc_number integer, p_region text, p_list_publicly boolean)
returns void
language plpgsql security definer set search_path = '' as $update_team$
declare
  uid uuid := auth.uid();
  nm text := btrim(coalesce(p_name, ''));
  reg text := nullif(btrim(coalesce(p_region, '')), '');
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if char_length(nm) not between 2 and 80
     or (p_ftc_number is not null and p_ftc_number not between 1 and 99999)
     or (reg is not null and char_length(reg) not between 2 and 80)
     or p_list_publicly is null then
    raise exception 'invalid team' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('team:' || coalesce(p_team::text, ''), 0));
  if public.my_team_role(p_team) is distinct from 'coach' then
    raise exception 'coaches only' using errcode = '42501';
  end if;
  if (select count(*) from public.team_edits e where e.team_id = p_team and e.at > now() - interval '1 day') >= 10 then
    raise exception 'daily limit' using errcode = '54000';
  end if;
  insert into public.team_edits (team_id, user_id) values (p_team, uid);
  update public.teams t
     set name = nm, ftc_number = p_ftc_number, region = reg, list_publicly = p_list_publicly
   where t.id = p_team;
end $update_team$;
revoke execute on function public.update_team(uuid, text, integer, text, boolean) from public, anon;
grant  execute on function public.update_team(uuid, text, integer, text, boolean) to authenticated;

-- Same as 0009, plus the official check: status, season, the official short name and the public listing choice.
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
    'team', (select jsonb_build_object('id', t.id, 'name', t.name, 'ftc_number', t.ftc_number, 'region', t.region,
                                       'official_status', t.official_status, 'official_season', t.official_season,
                                       'official_name', (select coalesce(o.name_short, o.name_full) from public.official_ftc_teams o
                                                          where o.season = t.official_season and o.team_number = t.ftc_number),
                                       'list_publicly', t.list_publicly)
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
