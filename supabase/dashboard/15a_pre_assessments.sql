-- ropros 15a. Pre assessments saved once and lesson progress that refuses pre ids. Run after the previous dashboard file.
create or replace function public.save_ftc_progress(p_lesson text, p_score integer) returns void
language plpgsql security definer set search_path = '' as $save_ftc_progress$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_lesson is null or p_lesson !~ '^l[1-5]-[a-z0-9-]{2,40}\Z' or p_lesson ~ '-pre\Z'
     or p_score is null or p_score not between 0 and 100 then
    raise exception 'invalid progress' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('ftc_progress:' || uid::text, 0));
  if not exists (select 1 from public.ftc_progress f where f.user_id = uid and f.lesson = p_lesson)
     and (select count(*) from public.ftc_progress f where f.user_id = uid) >= 150 then
    raise exception 'too many lessons' using errcode = '54000';
  end if;
  insert into public.ftc_progress as f (user_id, lesson, score, updated_at)
  values (uid, p_lesson, p_score, now())
  on conflict (user_id, lesson) do update set score = greatest(f.score, excluded.score), updated_at = now();
end $save_ftc_progress$;
revoke execute on function public.save_ftc_progress(text, integer) from public, anon;
grant  execute on function public.save_ftc_progress(text, integer) to authenticated;

-- Saves the first pre-assessment of a level. Returns false when one is already saved, or when the level check
-- was taken first (then it is no longer a before score).
create or replace function public.save_ftc_pre(p_level integer, p_score integer) returns boolean
language plpgsql security definer set search_path = '' as $save_ftc_pre$
declare
  uid uuid := auth.uid();
  pre text;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_level is null or p_level not between 1 and 5 or p_score is null or p_score not between 0 and 100 then
    raise exception 'invalid assessment' using errcode = '22023';
  end if;
  pre := 'l' || p_level || '-pre';
  perform pg_advisory_xact_lock(hashtextextended('ftc_progress:' || uid::text, 0));
  if exists (select 1 from public.ftc_progress f where f.user_id = uid and f.lesson in (pre, 'l' || p_level || '-check')) then
    return false;
  end if;
  if (select count(*) from public.ftc_progress f where f.user_id = uid) >= 150 then
    raise exception 'too many lessons' using errcode = '54000';
  end if;
  insert into public.ftc_progress (user_id, lesson, score, updated_at) values (uid, pre, p_score, now());
  return true;
end $save_ftc_pre$;
revoke execute on function public.save_ftc_pre(integer, integer) from public, anon;
grant  execute on function public.save_ftc_pre(integer, integer) to authenticated;
