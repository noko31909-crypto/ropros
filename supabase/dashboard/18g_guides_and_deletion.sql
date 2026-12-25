-- ropros 18g copy of part of migrations/0013_classes.sql. Run 18a to 18k in order.

-- Assigns a published guide or takes it away. Taking it away also deletes the progress in it.
create or replace function public.set_class_guide(p_class uuid, p_slug text, p_assigned boolean) returns void
language plpgsql security definer set search_path = '' as $set_class_guide$
begin
  perform public.require_class_teacher(p_class);
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if p_assigned is null then
    raise exception 'invalid value' using errcode = '22023';
  end if;
  if not p_assigned then
    delete from public.class_guides g where g.class_id = p_class and g.slug = p_slug;
    return;
  end if;
  if not exists (select 1 from public.projects p where p.slug = p_slug and p.is_published) then
    raise exception 'no such guide' using errcode = 'P0002';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('class:' || p_class::text, 0));
  if exists (select 1 from public.class_guides g where g.class_id = p_class and g.slug = p_slug) then
    return;
  end if;
  if (select count(*) from public.class_guides g where g.class_id = p_class) >= 20 then
    raise exception 'too many guides' using errcode = '54000';
  end if;
  insert into public.class_guides (class_id, slug) values (p_class, p_slug);
end $set_class_guide$;
revoke execute on function public.set_class_guide(uuid, text, boolean) from public, anon;
grant  execute on function public.set_class_guide(uuid, text, boolean) to authenticated;

-- Deletes the class with its students and their progress.
create or replace function public.delete_class(p_class uuid) returns void
language plpgsql security definer set search_path = '' as $delete_class$
begin
  perform public.require_class_teacher(p_class);
  delete from public.classes c where c.id = p_class;
end $delete_class$;
revoke execute on function public.delete_class(uuid) from public, anon;
grant  execute on function public.delete_class(uuid) to authenticated;
