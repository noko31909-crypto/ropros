-- ropros 18b copy of part of migrations/0013_classes.sql. Run 18a to 18k in order.

-- ---------- 2. Helpers, not callable by clients ----------
-- Random characters without look-alikes, at most 12. Bytes 6 and 8 of a v4 uuid carry fixed bits, so they are skipped.
create or replace function public.class_random_code(p_length integer) returns text
language plpgsql volatile security definer set search_path = '' as $class_random_code$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  places constant integer[] := array[0, 1, 2, 3, 4, 5, 7, 9, 10, 11, 12, 13];
  b bytea := uuid_send(gen_random_uuid());
  code text := '';
  i integer;
begin
  if p_length is null or p_length not between 1 and 12 then
    raise exception 'invalid length' using errcode = '22023';
  end if;
  foreach i in array places[1:p_length] loop
    code := code || substr(alphabet, (get_byte(b, i) % 32) + 1, 1);
  end loop;
  return code;
end $class_random_code$;
revoke execute on function public.class_random_code(integer) from public, anon, authenticated;

-- Stops unless the caller is the teacher of the class. A missing class and a class of someone else look the same.
create or replace function public.require_class_teacher(p_class uuid) returns void
language plpgsql stable security definer set search_path = '' as $require_class_teacher$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not exists (select 1 from public.classes c where c.id = p_class and c.teacher_id = auth.uid()) then
    raise exception 'not your class' using errcode = '42501';
  end if;
end $require_class_teacher$;
revoke execute on function public.require_class_teacher(uuid) from public, anon, authenticated;
