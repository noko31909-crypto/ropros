-- ropros learning tracks and maker pages, part b of 5: Track bonus and track progress
-- Paste the whole file into the Supabase SQL editor and run it. Parts go in order, 10a first.
-- Safe to run again: anything already there is skipped or replaced.

-- ---------- 3. Track bonus ----------
-- Every step completed: the bonus of the track is paid once, and at most one track bonus a day.
-- A capped claim can be made again on a later day. Status is incomplete, claimed, awarded or capped.
create or replace function public.claim_track_bonus(p_track text)
returns table (status text, xp integer, level integer)
language plpgsql security definer set search_path = '' as $claim_track_bonus$
#variable_conflict use_column
declare
  uid       uuid := auth.uid();
  v_track   uuid;
  v_bonus   integer;
  v_missing integer;
  v_status  text;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  select t.id, t.xp_bonus into v_track, v_bonus
    from public.learning_tracks t where t.slug = p_track and t.is_published;
  if v_track is null or not exists (select 1 from public.learning_track_steps s where s.track_id = v_track) then
    raise exception 'track not found' using errcode = 'P0002';
  end if;

  select count(*) into v_missing
    from public.learning_track_steps s
   where s.track_id = v_track
     and not exists (select 1 from public.user_progress up
                      where up.user_id = uid and up.project_id = s.project_id and up.status = 'completed');

  if v_missing > 0 then
    v_status := 'incomplete';
  elsif exists (select 1 from public.xp_events e where e.user_id = uid and e.reason = 'track' and e.ref_id = v_track) then
    v_status := 'claimed';
  else
    perform public.award_xp_capped(uid, 'track', v_track, v_bonus, 1);
    v_status := case when exists (select 1 from public.xp_events e
                                   where e.user_id = uid and e.reason = 'track' and e.ref_id = v_track)
                     then 'awarded' else 'capped' end;
  end if;
  return query select v_status, u.xp, u.level from public.users u where u.id = uid;
end $claim_track_bonus$;
revoke execute on function public.claim_track_bonus(text) from public, anon;
grant  execute on function public.claim_track_bonus(text) to authenticated;

-- ---------- 4. Track progress ----------
-- Security invoker, so it reads only what row level security already lets the maker read.
drop function if exists public.my_track_progress();
create function public.my_track_progress()
returns table (slug text, total integer, done integer, claimed boolean, done_guides text[])
language sql stable set search_path = '' as $my_track_progress$
  select t.slug,
         count(s.project_id)::integer,
         count(up.project_id)::integer,
         exists (select 1 from public.xp_events e
                  where e.user_id = auth.uid() and e.reason = 'track' and e.ref_id = t.id),
         coalesce(array_agg(p.slug order by s.position) filter (where up.project_id is not null and p.slug is not null), '{}')
    from public.learning_tracks t
    join public.learning_track_steps s on s.track_id = t.id
    left join public.projects p on p.id = s.project_id
    left join public.user_progress up
      on up.project_id = s.project_id and up.user_id = auth.uid() and up.status = 'completed'
   where t.is_published
   group by t.id, t.slug
$my_track_progress$;
revoke execute on function public.my_track_progress() from public, anon;
grant  execute on function public.my_track_progress() to authenticated;
