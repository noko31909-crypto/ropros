-- ropros 0013: Classes. A teacher creates a class, students join with a code and a nickname, without an account.
-- Dashboard copies: supabase/dashboard/18a to 18k, run in order.
--
-- Data rules:
-- - A student is a nickname inside one class. No email, no real name, no photo, no link to a ropros account, no XP.
-- - A student proves who they are with a personal key of 12 characters (60 random bits). Only its SHA-256 hash is stored.
-- - No client role can read or write these tables. Row level security is on with no policies, and every read and write
--   goes through the functions below, which check the teacher session or the student key.
-- - The confirmed mark (the build works) is written only by the teacher of the class.
-- - Wrong invite codes are counted per network address: 100 in 10 minutes. Correct codes are never counted, so a whole
--   class behind one school address can join at once. The address is stored only as a hash and removed after 10 minutes,
--   at the next join attempt.
-- - Limits: 10 classes per teacher, 3 new classes a day, 40 students and 20 guides per class. Each limit is checked under
--   an advisory lock with a fresh count, so parallel requests cannot overshoot.
-- - Deleting a class, or the account of its teacher, deletes its students and their progress.

-- dashboard copy: 18a_tables
-- ---------- 1. Tables ----------
create table if not exists public.classes (
  id           uuid primary key default gen_random_uuid(),
  teacher_id   uuid not null references public.users (id) on delete cascade,
  name         text not null check (char_length(name) between 2 and 60),
  invite_code  text not null unique check (invite_code ~ '^[A-HJ-NP-Z2-9]{8}\Z'),
  join_open    boolean not null default true,
  created_at   timestamptz not null default now()
);
create index if not exists classes_teacher_idx on public.classes (teacher_id);
create table if not exists public.class_guides (
  class_id  uuid not null references public.classes (id) on delete cascade,
  slug      text not null check (slug ~ '^[a-z0-9-]{3,64}\Z'),
  added_at  timestamptz not null default now(),
  primary key (class_id, slug)
);
create table if not exists public.class_students (
  id         uuid primary key default gen_random_uuid(),
  class_id   uuid not null references public.classes (id) on delete cascade,
  nickname   text not null check (char_length(nickname) between 2 and 20),
  key_hash   bytea not null unique,
  joined_at  timestamptz not null default now(),
  unique (id, class_id)
);
create unique index if not exists class_students_nickname_idx on public.class_students (class_id, lower(nickname));
create table if not exists public.class_progress (
  student_id    uuid not null,
  class_id      uuid not null,
  slug          text not null,
  ticks         boolean[] not null default '{}' check (cardinality(ticks) <= 40),
  started_at    timestamptz,
  finished_at   timestamptz,
  confirmed_at  timestamptz,   -- the teacher saw the build work
  updated_at    timestamptz not null default now(),
  primary key (student_id, slug),
  foreign key (student_id, class_id) references public.class_students (id, class_id) on delete cascade,
  foreign key (class_id, slug) references public.class_guides (class_id, slug) on delete cascade
);
create index if not exists class_progress_guide_idx on public.class_progress (class_id, slug);
-- New classes per teacher, for the daily limit.
create table if not exists public.class_usage (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references public.users (id) on delete cascade,
  at       timestamptz not null default now()
);
create index if not exists class_usage_user_idx on public.class_usage (user_id, at);
-- Wrong invite codes per network address.
create table if not exists public.class_code_misses (
  id    bigint generated always as identity primary key,
  addr  bytea not null,
  at    timestamptz not null default now()
);
create index if not exists class_code_misses_addr_idx on public.class_code_misses (addr, at);
create index if not exists class_code_misses_at_idx on public.class_code_misses (at);
alter table public.classes enable row level security;
alter table public.class_guides enable row level security;
alter table public.class_students enable row level security;
alter table public.class_progress enable row level security;
alter table public.class_usage enable row level security;
alter table public.class_code_misses enable row level security;
revoke all on public.classes, public.class_guides, public.class_students, public.class_progress, public.class_usage, public.class_code_misses from anon, authenticated;

-- dashboard copy: 18b_helpers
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

-- dashboard copy: 18c_more_helpers
-- A clean nickname, or an error. At most 4 digits, so a phone number does not fit, and no at sign, so an email does not.
create or replace function public.clean_nickname(p_nickname text) returns text
language plpgsql immutable security definer set search_path = '' as $clean_nickname$
declare
  nick text := btrim(regexp_replace(coalesce(p_nickname, ''), '\s+', ' ', 'g'));
begin
  if char_length(nick) not between 2 and 20
     or nick ~ '[@/\\<>[:cntrl:]\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]'
     or char_length(regexp_replace(nick, '[^0-9]', '', 'g')) > 4 then
    raise exception 'invalid nickname' using errcode = '22023';
  end if;
  return nick;
end $clean_nickname$;
revoke execute on function public.clean_nickname(text) from public, anon, authenticated;

-- Hash of the caller network address. Cloudflare, in front of Supabase, sets cf-connecting-ip itself, so a client cannot
-- choose it. IPv6 is cut to its /64 network, because one customer owns all of it.
create or replace function public.class_caller_addr() returns bytea
language plpgsql stable security definer set search_path = '' as $class_caller_addr$
declare
  h json;
  raw text;
  a inet;
begin
  begin
    h := nullif(current_setting('request.headers', true), '')::json;
    raw := btrim(coalesce(h ->> 'cf-connecting-ip', split_part(h ->> 'x-forwarded-for', ',', 1)));
    a := raw::inet;
    if family(a) = 6 then
      a := network(set_masklen(a, 64));
    end if;
  exception when others then
    a := null;
  end;
  return sha256(convert_to(coalesce(a::text, 'unknown'), 'UTF8'));
end $class_caller_addr$;
revoke execute on function public.class_caller_addr() from public, anon, authenticated;

-- dashboard copy: 18d_create_and_list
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

-- dashboard copy: 18e_board_and_totals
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

-- dashboard copy: 18f_code_and_joining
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

-- dashboard copy: 18g_guides_and_deletion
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

-- dashboard copy: 18h_teacher_and_students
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

-- dashboard copy: 18i_confirm_and_join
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

-- dashboard copy: 18j_student_view_and_steps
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

-- dashboard copy: 18k_leave
-- The student deletes themselves from the class, with all their progress.
create or replace function public.leave_class(p_key text) returns boolean
language plpgsql security definer set search_path = '' as $leave_class$
begin
  delete from public.class_students s where s.key_hash = sha256(convert_to(upper(btrim(coalesce(p_key, ''))), 'UTF8'));
  return found;
end $leave_class$;
revoke execute on function public.leave_class(text) from public;
grant  execute on function public.leave_class(text) to anon, authenticated;
