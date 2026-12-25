-- ropros 18f copy of part of migrations/0013_classes.sql. Run 18a to 18k in order.

-- Replaces the invite code, for example after it leaked. Students who already joined stay.
create or replace function public.rotate_class_code(p_class uuid) returns text
language plpgsql security definer set search_path = '' as $rotate_class_code$
declare
  code text;
begin
  perform public.require_class_teacher(p_class);
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  loop
    code := public.class_random_code(8);
    exit when not exists (select 1 from public.classes c where c.invite_code = code);
  end loop;
  update public.classes c set invite_code = code where c.id = p_class;
  return code;
end $rotate_class_code$;
revoke execute on function public.rotate_class_code(uuid) from public, anon;
grant  execute on function public.rotate_class_code(uuid) to authenticated;

create or replace function public.set_class_joining(p_class uuid, p_open boolean) returns void
language plpgsql security definer set search_path = '' as $set_class_joining$
begin
  perform public.require_class_teacher(p_class);
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if p_open is null then
    raise exception 'invalid value' using errcode = '22023';
  end if;
  update public.classes c set join_open = p_open where c.id = p_class;
end $set_class_joining$;
revoke execute on function public.set_class_joining(uuid, boolean) from public, anon;
grant  execute on function public.set_class_joining(uuid, boolean) to authenticated;
