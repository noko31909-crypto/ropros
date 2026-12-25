-- ropros 18h copy of part of migrations/0013_classes.sql. Run 18a to 18k in order.

-- ---------- 4. The teacher: students ----------
-- Renames a student (for example when the nickname is a real name), or removes them when the new name is null.
create or replace function public.edit_class_student(p_class uuid, p_student uuid, p_nickname text) returns void
language plpgsql security definer set search_path = '' as $edit_class_student$
declare
  nick text;
begin
  perform public.require_class_teacher(p_class);
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('class:' || p_class::text, 0));
  if p_nickname is null then
    delete from public.class_students s where s.id = p_student and s.class_id = p_class;
  else
    nick := public.clean_nickname(p_nickname);
    if exists (select 1 from public.class_students s where s.class_id = p_class and s.id <> p_student and lower(s.nickname) = lower(nick)) then
      raise exception 'nickname taken' using errcode = '23505';
    end if;
    update public.class_students s set nickname = nick where s.id = p_student and s.class_id = p_class;
  end if;
  if not found then
    raise exception 'no such student' using errcode = 'P0002';
  end if;
end $edit_class_student$;
revoke execute on function public.edit_class_student(uuid, uuid, text) from public, anon;
grant  execute on function public.edit_class_student(uuid, uuid, text) to authenticated;

-- A new key for a student who lost theirs. The old key stops working at once, because its hash is overwritten.
create or replace function public.reset_student_key(p_class uuid, p_student uuid) returns text
language plpgsql security definer set search_path = '' as $reset_student_key$
declare
  k text := public.class_random_code(12);
begin
  perform public.require_class_teacher(p_class);
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  update public.class_students s set key_hash = sha256(convert_to(k, 'UTF8')) where s.id = p_student and s.class_id = p_class;
  if not found then
    raise exception 'no such student' using errcode = 'P0002';
  end if;
  return k;
end $reset_student_key$;
revoke execute on function public.reset_student_key(uuid, uuid) from public, anon;
grant  execute on function public.reset_student_key(uuid, uuid) to authenticated;
