-- ropros 18d copy of part of migrations/0013_classes.sql. Run 18a to 18k in order.

-- ---------- 3. The teacher: classes ----------
create or replace function public.create_class(p_name text) returns uuid
language plpgsql security definer set search_path = '' as $create_class$
declare
  uid uuid := auth.uid();
  nm text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  code text;
  cid uuid;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if char_length(nm) not between 2 and 60 then
    raise exception 'invalid name' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('class_user:' || uid::text, 0));
  if (select count(*) from public.classes c where c.teacher_id = uid) >= 10 then
    raise exception 'too many classes' using errcode = '54000';
  end if;
  if (select count(*) from public.class_usage u where u.user_id = uid and u.at > now() - interval '1 day') >= 3 then
    raise exception 'daily limit' using errcode = '54000';
  end if;
  insert into public.class_usage (user_id) values (uid);
  loop
    code := public.class_random_code(8);
    exit when not exists (select 1 from public.classes c where c.invite_code = code);
  end loop;
  insert into public.classes (teacher_id, name, invite_code) values (uid, nm, code) returning id into cid;
  return cid;
end $create_class$;
revoke execute on function public.create_class(text) from public, anon;
grant  execute on function public.create_class(text) to authenticated;

create or replace function public.my_classes()
returns table (id uuid, name text, join_open boolean, students integer, guides integer, created_at timestamptz)
language sql stable security definer set search_path = '' as $my_classes$
  select c.id, c.name, c.join_open,
         (select count(*)::integer from public.class_students s where s.class_id = c.id),
         (select count(*)::integer from public.class_guides g where g.class_id = c.id),
         c.created_at
    from public.classes c where c.teacher_id = auth.uid() order by c.created_at desc
$my_classes$;
revoke execute on function public.my_classes() from public, anon;
grant  execute on function public.my_classes() to authenticated;
