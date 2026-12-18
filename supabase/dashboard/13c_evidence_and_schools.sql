-- ropros 13c copy of part of migrations/0008_impact_hub.sql. Run 13a to 13i in order.

-- Public evidence: verified events of makers who are not banned. No notes, no emails.
create or replace function public.public_outreach_evidence()
returns table (id bigint, maker text, title text, kind text, held_on date, region text, people_reached integer, new_to_first integer)
language sql stable security definer set search_path = '' as $public_outreach_evidence$
  select e.id, u.name, e.title, e.kind, e.held_on, e.region, e.people_reached, e.new_to_first
    from public.outreach_events e join public.users u on u.id = e.user_id
   where e.status = 'verified' and not u.banned
   order by e.held_on desc, e.id desc
   limit 500
$public_outreach_evidence$;
revoke execute on function public.public_outreach_evidence() from public;
grant  execute on function public.public_outreach_evidence() to anon, authenticated;

-- ---------- 2. School partners ----------
create table if not exists public.school_partners (
  id             bigint generated always as identity primary key,
  user_id        uuid not null references public.users (id) on delete cascade,
  school_name    text not null check (char_length(school_name) between 2 and 120),
  city           text not null check (char_length(city) between 2 and 80),
  country        text not null check (char_length(country) between 2 and 80),
  contact_role   text not null check (contact_role in ('teacher', 'administrator', 'parent', 'student')),
  students_est   integer not null check (students_est between 0 and 5000),
  list_publicly  boolean not null default false,
  message        text not null check (char_length(message) between 10 and 1000),
  contact_ok     boolean not null default false,
  status         text not null default 'new' check (status in ('new', 'approved', 'declined')),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists school_partners_user_idx on public.school_partners (user_id, created_at);
alter table public.school_partners enable row level security;
revoke all on public.school_partners from anon, authenticated;
grant select on public.school_partners to authenticated;
drop policy if exists school_partners_read_own on public.school_partners;
create policy school_partners_read_own on public.school_partners for select to authenticated using (user_id = auth.uid());

-- At most 2 applications per maker per day.
create or replace function public.apply_school_partner(p_school_name text, p_city text, p_country text, p_contact_role text,
                                                       p_students_est integer, p_list_publicly boolean, p_message text,
                                                       p_contact_ok boolean)
returns bigint
language plpgsql security definer set search_path = '' as $apply_school_partner$
declare
  uid uuid := auth.uid();
  new_id bigint;
  sch text := btrim(coalesce(p_school_name, ''));
  cty text := btrim(coalesce(p_city, ''));
  ctr text := btrim(coalesce(p_country, ''));
  msg text := btrim(coalesce(p_message, ''));
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if char_length(sch) not between 2 and 120 or char_length(cty) not between 2 and 80 or char_length(ctr) not between 2 and 80
     or p_contact_role is null or p_contact_role not in ('teacher', 'administrator', 'parent', 'student')
     or p_students_est is null or p_students_est not between 0 and 5000
     or char_length(msg) not between 10 and 1000 then
    raise exception 'invalid application' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('school_partners:' || uid::text, 0));
  if (select count(*) from public.school_partners s where s.user_id = uid and s.created_at > now() - interval '1 day') >= 2 then
    raise exception 'daily limit' using errcode = '54000';
  end if;
  insert into public.school_partners (user_id, school_name, city, country, contact_role, students_est, list_publicly, message, contact_ok)
  values (uid, sch, cty, ctr, p_contact_role, p_students_est, coalesce(p_list_publicly, false), msg, coalesce(p_contact_ok, false))
  returning id into new_id;
  return new_id;
end $apply_school_partner$;
revoke execute on function public.apply_school_partner(text, text, text, text, integer, boolean, text, boolean) from public, anon;
grant  execute on function public.apply_school_partner(text, text, text, text, integer, boolean, text, boolean) to authenticated;
