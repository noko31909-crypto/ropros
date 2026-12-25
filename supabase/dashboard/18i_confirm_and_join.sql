-- ropros 18i copy of part of migrations/0013_classes.sql. Run 18a to 18k in order.

-- The teacher marks that the build of a student works, or takes the mark back.
create or replace function public.confirm_class_build(p_class uuid, p_student uuid, p_slug text, p_works boolean) returns void
language plpgsql security definer set search_path = '' as $confirm_class_build$
begin
  perform public.require_class_teacher(p_class);
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if p_works is null then
    raise exception 'invalid value' using errcode = '22023';
  end if;
  if not exists (select 1 from public.class_students s where s.id = p_student and s.class_id = p_class)
     or not exists (select 1 from public.class_guides g where g.class_id = p_class and g.slug = p_slug) then
    raise exception 'no such student or guide' using errcode = 'P0002';
  end if;
  insert into public.class_progress as p (student_id, class_id, slug, confirmed_at)
  values (p_student, p_class, p_slug, case when p_works then now() end)
  on conflict (student_id, slug) do update set confirmed_at = case when p_works then coalesce(p.confirmed_at, now()) end;
end $confirm_class_build$;
revoke execute on function public.confirm_class_build(uuid, uuid, text, boolean) from public, anon;
grant  execute on function public.confirm_class_build(uuid, uuid, text, boolean) to authenticated;

-- ---------- 5. The student ----------
-- Joins with the invite code and a nickname, and returns the personal key, once. A wrong code returns null instead of
-- an error, so the miss is counted: after 100 misses in 10 minutes the address must wait, even with a correct code.
create or replace function public.join_class(p_code text, p_nickname text) returns text
language plpgsql security definer set search_path = '' as $join_class$
declare
  code text := upper(btrim(coalesce(p_code, '')));
  who bytea := public.class_caller_addr();
  nick text;
  cid uuid;
  is_open boolean;
  k text;
begin
  perform pg_advisory_xact_lock(hashtextextended('class_addr:' || encode(who, 'hex'), 0));
  if (select count(*) from public.class_code_misses m where m.addr = who and m.at > now() - interval '10 minutes') >= 100 then
    raise exception 'too many wrong codes' using errcode = '54000', hint = 'wait';
  end if;
  delete from public.class_code_misses m where m.at <= now() - interval '10 minutes';
  select c.id into cid from public.classes c where c.invite_code = code;
  if cid is null then
    insert into public.class_code_misses (addr) values (who);
    return null;
  end if;
  nick := public.clean_nickname(p_nickname);
  perform pg_advisory_xact_lock(hashtextextended('class:' || cid::text, 0));
  select c.join_open and not u.banned into is_open
    from public.classes c join public.users u on u.id = c.teacher_id where c.id = cid and c.invite_code = code;
  if is_open is not true then
    raise exception 'joining is closed' using errcode = '42501';
  end if;
  if exists (select 1 from public.class_students s where s.class_id = cid and lower(s.nickname) = lower(nick)) then
    raise exception 'nickname taken' using errcode = '23505';
  end if;
  if (select count(*) from public.class_students s where s.class_id = cid) >= 40 then
    raise exception 'class full' using errcode = '54000', hint = 'full';
  end if;
  k := public.class_random_code(12);
  insert into public.class_students (class_id, nickname, key_hash) values (cid, nick, sha256(convert_to(k, 'UTF8')));
  return k;
end $join_class$;
revoke execute on function public.join_class(text, text) from public;
grant  execute on function public.join_class(text, text) to anon, authenticated;
