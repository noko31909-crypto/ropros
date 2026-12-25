-- ropros 18e copy of part of migrations/0013_classes.sql. Run 18a to 18k in order.

-- Everything the teacher sees: the class with its code, the guides, the students and where each one is.
create or replace function public.class_board(p_class uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $class_board$
begin
  perform public.require_class_teacher(p_class);
  return (
    select jsonb_build_object(
      'id', c.id, 'name', c.name, 'join_open', c.join_open, 'invite_code', c.invite_code,
      'guides', coalesce((select jsonb_agg(g.slug order by g.added_at, g.slug) from public.class_guides g where g.class_id = c.id), '[]'::jsonb),
      'students', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', s.id, 'nickname', s.nickname, 'joined_at', s.joined_at,
          'progress', coalesce((
            select jsonb_agg(jsonb_build_object(
              'slug', p.slug,
              'step', coalesce(array_position(p.ticks, false), cardinality(p.ticks)),
              'steps', cardinality(p.ticks),
              'started', p.started_at is not null,
              'finished', p.finished_at is not null,
              'confirmed', p.confirmed_at is not null))
              from public.class_progress p where p.student_id = s.id), '[]'::jsonb)
        ) order by lower(s.nickname)) from public.class_students s where s.class_id = c.id), '[]'::jsonb))
      from public.classes c where c.id = p_class);
end $class_board$;
revoke execute on function public.class_board(uuid) from public, anon;
grant  execute on function public.class_board(uuid) to authenticated;

-- Totals for the CSV export. Numbers only: nobody is named.
create or replace function public.class_totals(p_class uuid)
returns table (joined integer, started integer, finished_any integer, finished_all integer, teacher_confirmed integer)
language plpgsql stable security definer set search_path = '' as $class_totals$
declare
  n integer;
begin
  perform public.require_class_teacher(p_class);
  select count(*) into n from public.class_guides g where g.class_id = p_class;
  return query
    select count(*)::integer,
           (count(*) filter (where x.st > 0))::integer,
           (count(*) filter (where x.fi > 0))::integer,
           (count(*) filter (where n > 0 and x.fi = n))::integer,
           (count(*) filter (where x.co > 0))::integer
      from (select s.id, count(p.started_at) as st, count(p.finished_at) as fi, count(p.confirmed_at) as co
              from public.class_students s left join public.class_progress p on p.student_id = s.id
             where s.class_id = p_class group by s.id) x;
end $class_totals$;
revoke execute on function public.class_totals(uuid) from public, anon;
grant  execute on function public.class_totals(uuid) to authenticated;
