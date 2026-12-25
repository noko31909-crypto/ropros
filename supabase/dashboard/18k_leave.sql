-- ropros 18k copy of part of migrations/0013_classes.sql. Run 18a to 18k in order.

-- The student deletes themselves from the class, with all their progress.
create or replace function public.leave_class(p_key text) returns boolean
language plpgsql security definer set search_path = '' as $leave_class$
begin
  delete from public.class_students s where s.key_hash = sha256(convert_to(upper(btrim(coalesce(p_key, ''))), 'UTF8'));
  return found;
end $leave_class$;
revoke execute on function public.leave_class(text) from public;
grant  execute on function public.leave_class(text) to anon, authenticated;
