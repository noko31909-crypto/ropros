-- ropros 18j copy of part of migrations/0013_classes.sql. Run 18a to 18k in order.

-- What the holder of a key sees: their own class, nickname and progress. Null when the key is wrong or was replaced.
create or replace function public.class_me(p_key text) returns jsonb
language sql stable security definer set search_path = '' as $class_me$
  select jsonb_build_object('class', c.name, 'nickname', s.nickname,
    'guides', coalesce((
      select jsonb_agg(jsonb_build_object('slug', g.slug, 'ticks', to_jsonb(coalesce(p.ticks, '{}'::boolean[])),
               'finished', p.finished_at is not null, 'confirmed', p.confirmed_at is not null) order by g.added_at, g.slug)
        from public.class_guides g left join public.class_progress p on p.student_id = s.id and p.slug = g.slug
       where g.class_id = c.id), '[]'::jsonb))
    from public.class_students s join public.classes c on c.id = s.class_id
   where s.key_hash = sha256(convert_to(upper(btrim(coalesce(p_key, ''))), 'UTF8'))
$class_me$;
revoke execute on function public.class_me(text) from public;
grant  execute on function public.class_me(text) to anon, authenticated;

-- Saves the ticked steps of one assigned guide. Finished once every step is ticked, and it stays finished.
-- The confirmed mark is never touched here. False when the key is wrong or the guide is not assigned.
create or replace function public.save_class_steps(p_key text, p_slug text, p_ticks boolean[]) returns boolean
language plpgsql security definer set search_path = '' as $save_class_steps$
declare
  sid uuid;
  cid uuid;
begin
  if p_ticks is null or array_ndims(p_ticks) is distinct from 1 or cardinality(p_ticks) > 40 or array_position(p_ticks, null) is not null then
    raise exception 'invalid steps' using errcode = '22023';
  end if;
  select s.id, s.class_id into sid, cid from public.class_students s
   where s.key_hash = sha256(convert_to(upper(btrim(coalesce(p_key, ''))), 'UTF8')) for key share;
  if sid is null or not exists (select 1 from public.class_guides g where g.class_id = cid and g.slug = p_slug) then
    return false;
  end if;
  insert into public.class_progress as p (student_id, class_id, slug, ticks, started_at, finished_at)
  values (sid, cid, p_slug, p_ticks, case when true = any (p_ticks) then now() end, case when true = all (p_ticks) then now() end)
  on conflict (student_id, slug) do update set ticks = excluded.ticks, updated_at = now(),
    started_at = coalesce(p.started_at, excluded.started_at), finished_at = coalesce(p.finished_at, excluded.finished_at);
  return true;
end $save_class_steps$;
revoke execute on function public.save_class_steps(text, text, boolean[]) from public;
grant  execute on function public.save_class_steps(text, text, boolean[]) to anon, authenticated;
