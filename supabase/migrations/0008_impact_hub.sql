-- ropros 0008: outreach evidence, school partners, the mentorship hub and the public impact numbers.
-- Dashboard copies: supabase/dashboard/13a to 13i, run in order.
--
-- Data rules:
-- - Everything is written only through the functions below. Clients read only their own rows.
-- - Outreach events are self-reported. Only a moderator marks one verified, and public numbers count verified events only.
-- - Schools are listed publicly only when a moderator approved them and the applicant agreed to the listing.
-- - Mentors must confirm they are adults. Profiles are public only after a moderator approves them, and show the maker
--   name, never an email. Mentorship requests go to moderators, who match a mentor: there is no direct messaging.
-- - Saving a mentor profile with changed content sends it back to review (pending). A suspended profile stays suspended.
-- Every limit is enforced under a per-user advisory lock with a fresh count, so parallel requests cannot overshoot.

-- dashboard copy: 13a_outreach_events
-- ---------- 1. Outreach events ----------
create table if not exists public.outreach_events (
  id              bigint generated always as identity primary key,
  user_id         uuid not null references public.users (id) on delete cascade,
  title           text not null check (char_length(title) between 3 and 120),
  kind            text not null check (kind in ('workshop', 'demo', 'school_visit', 'competition', 'online', 'other')),
  held_on         date not null check (held_on >= date '2020-01-01'),
  region          text check (region is null or char_length(region) between 2 and 80),
  people_reached  integer not null check (people_reached between 0 and 10000),
  new_to_first    integer not null check (new_to_first between 0 and 10000 and new_to_first <= people_reached),
  notes           text check (notes is null or char_length(notes) <= 1000),
  status          text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  verified_by     uuid references public.users (id) on delete set null,
  verified_at     timestamptz,
  created_at      timestamptz not null default now()
);
create index if not exists outreach_events_user_idx on public.outreach_events (user_id, created_at);
create index if not exists outreach_events_status_idx on public.outreach_events (status, held_on);
alter table public.outreach_events enable row level security;
revoke all on public.outreach_events from anon, authenticated;
grant select on public.outreach_events to authenticated;
drop policy if exists outreach_events_read_own on public.outreach_events;
create policy outreach_events_read_own on public.outreach_events for select to authenticated using (user_id = auth.uid());

-- At most 10 events per maker per day. The date cannot be in the future.
create or replace function public.submit_outreach_event(p_title text, p_kind text, p_held_on date, p_region text,
                                                        p_people_reached integer, p_new_to_first integer, p_notes text)
returns bigint
language plpgsql security definer set search_path = '' as $submit_outreach_event$
declare
  uid uuid := auth.uid();
  new_id bigint;
  ttl text := btrim(coalesce(p_title, ''));
  reg text := nullif(btrim(coalesce(p_region, '')), '');
  nts text := nullif(btrim(coalesce(p_notes, '')), '');
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if char_length(ttl) not between 3 and 120
     or p_kind is null or p_kind not in ('workshop', 'demo', 'school_visit', 'competition', 'online', 'other')
     or p_held_on is null or p_held_on < date '2020-01-01' or p_held_on > current_date
     or (reg is not null and char_length(reg) not between 2 and 80)
     or p_people_reached is null or p_people_reached not between 0 and 10000
     or p_new_to_first is null or p_new_to_first not between 0 and 10000 or p_new_to_first > p_people_reached
     or (nts is not null and char_length(nts) > 1000) then
    raise exception 'invalid event' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('outreach_events:' || uid::text, 0));
  if (select count(*) from public.outreach_events e where e.user_id = uid and e.created_at > now() - interval '1 day') >= 10 then
    raise exception 'daily limit' using errcode = '54000';
  end if;
  insert into public.outreach_events (user_id, title, kind, held_on, region, people_reached, new_to_first, notes)
  values (uid, ttl, p_kind, p_held_on, reg, p_people_reached, p_new_to_first, nts)
  returning id into new_id;
  return new_id;
end $submit_outreach_event$;
revoke execute on function public.submit_outreach_event(text, text, date, text, integer, integer, text) from public, anon;
grant  execute on function public.submit_outreach_event(text, text, date, text, integer, integer, text) to authenticated;

-- dashboard copy: 13b_outreach_moderation
-- Moderators: events to check, pending first, newest first.
create or replace function public.admin_outreach_events()
returns table (id bigint, maker text, title text, kind text, held_on date, region text, people_reached integer,
               new_to_first integer, notes text, status text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $admin_outreach_events$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select e.id, u.name, e.title, e.kind, e.held_on, e.region, e.people_reached, e.new_to_first, e.notes, e.status, e.created_at
      from public.outreach_events e join public.users u on u.id = e.user_id
     order by e.status <> 'pending', e.created_at desc
     limit 200;
end $admin_outreach_events$;
revoke execute on function public.admin_outreach_events() from public, anon;
grant  execute on function public.admin_outreach_events() to authenticated;

create or replace function public.verify_outreach_event(p_id bigint, p_status text) returns void
language plpgsql security definer set search_path = '' as $verify_outreach_event$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('pending', 'verified', 'rejected') then
    raise exception 'unknown status' using errcode = '22023';
  end if;
  update public.outreach_events
     set status = p_status,
         verified_by = case when p_status = 'pending' then null else auth.uid() end,
         verified_at = case when p_status = 'pending' then null else now() end
   where id = p_id;
  if not found then
    raise exception 'event not found' using errcode = 'P0002';
  end if;
end $verify_outreach_event$;
revoke execute on function public.verify_outreach_event(bigint, text) from public, anon;
grant  execute on function public.verify_outreach_event(bigint, text) to authenticated;

-- dashboard copy: 13c_evidence_and_schools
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

-- dashboard copy: 13d_school_moderation
-- Moderators: applications, new first, with the email only when the applicant agreed to be contacted.
create or replace function public.admin_school_partners()
returns table (id bigint, maker text, school_name text, city text, country text, contact_role text, students_est integer,
               list_publicly boolean, message text, email text, status text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $admin_school_partners$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select s.id, u.name, s.school_name, s.city, s.country, s.contact_role, s.students_est, s.list_publicly, s.message,
           case when s.contact_ok then u.email end, s.status, s.created_at
      from public.school_partners s join public.users u on u.id = s.user_id
     order by s.status <> 'new', s.created_at desc
     limit 500;
end $admin_school_partners$;
revoke execute on function public.admin_school_partners() from public, anon;
grant  execute on function public.admin_school_partners() to authenticated;

create or replace function public.set_school_partner_status(p_id bigint, p_status text) returns void
language plpgsql security definer set search_path = '' as $set_school_partner_status$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('new', 'approved', 'declined') then
    raise exception 'unknown status' using errcode = '22023';
  end if;
  update public.school_partners set status = p_status, updated_at = now() where id = p_id;
  if not found then
    raise exception 'application not found' using errcode = 'P0002';
  end if;
end $set_school_partner_status$;
revoke execute on function public.set_school_partner_status(bigint, text) from public, anon;
grant  execute on function public.set_school_partner_status(bigint, text) to authenticated;

-- dashboard copy: 13e_partners_and_mentor_profiles
-- Public list: approved schools that agreed to be listed. Since is the approval date.
create or replace function public.public_school_partners()
returns table (school_name text, city text, country text, since date)
language sql stable security definer set search_path = '' as $public_school_partners$
  select s.school_name, s.city, s.country, s.updated_at::date
    from public.school_partners s join public.users u on u.id = s.user_id
   where s.status = 'approved' and s.list_publicly and not u.banned
   order by s.updated_at desc
   limit 500
$public_school_partners$;
revoke execute on function public.public_school_partners() from public;
grant  execute on function public.public_school_partners() to anon, authenticated;

-- ---------- 3. Mentor profiles ----------
create table if not exists public.mentor_profiles (
  user_id          uuid primary key references public.users (id) on delete cascade,
  expertise        text[] not null check (cardinality(expertise) between 1 and 8 and expertise <@ array['programming', 'mechanical', 'cad',
                     'electronics', 'outreach', 'business', 'portfolio', 'strategy']),
  languages        text[] not null check (cardinality(languages) between 1 and 3 and languages <@ array['en', 'ru', 'kk']),
  region           text check (region is null or char_length(region) between 2 and 80),
  bio              text not null check (char_length(bio) between 20 and 500),
  adult_confirmed  boolean not null check (adult_confirmed),
  status           text not null default 'pending' check (status in ('pending', 'approved', 'suspended')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
alter table public.mentor_profiles enable row level security;
revoke all on public.mentor_profiles from anon, authenticated;
grant select on public.mentor_profiles to authenticated;
drop policy if exists mentor_profiles_read_own on public.mentor_profiles;
create policy mentor_profiles_read_own on public.mentor_profiles for select to authenticated using (user_id = auth.uid());

-- Creates or edits the maker own profile. Changed content goes back to pending review. Suspended stays suspended.
create or replace function public.save_mentor_profile(p_expertise text[], p_languages text[], p_region text, p_bio text, p_adult boolean)
returns void
language plpgsql security definer set search_path = '' as $save_mentor_profile$
declare
  uid uuid := auth.uid();
  exp text[];
  lng text[];
  reg text := nullif(btrim(coalesce(p_region, '')), '');
  bio text := btrim(coalesce(p_bio, ''));
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  select array_agg(distinct x order by x) into exp from unnest(coalesce(p_expertise, '{}'::text[])) x;
  select array_agg(distinct x order by x) into lng from unnest(coalesce(p_languages, '{}'::text[])) x;
  if p_adult is not true
     or exp is null or not (exp <@ array['programming', 'mechanical', 'cad', 'electronics', 'outreach', 'business', 'portfolio', 'strategy'])
     or lng is null or not (lng <@ array['en', 'ru', 'kk'])
     or (reg is not null and char_length(reg) not between 2 and 80)
     or char_length(bio) not between 20 and 500 then
    raise exception 'invalid profile' using errcode = '22023';
  end if;
  insert into public.mentor_profiles as m (user_id, expertise, languages, region, bio, adult_confirmed)
  values (uid, exp, lng, reg, bio, true)
  on conflict (user_id) do update
    set expertise = excluded.expertise, languages = excluded.languages, region = excluded.region, bio = excluded.bio,
        status = case
                   when m.status = 'suspended' then 'suspended'
                   when (m.expertise, m.languages, m.region, m.bio) is not distinct from
                        (excluded.expertise, excluded.languages, excluded.region, excluded.bio) then m.status
                   else 'pending'
                 end,
        updated_at = now();
end $save_mentor_profile$;
revoke execute on function public.save_mentor_profile(text[], text[], text, text, boolean) from public, anon;
grant  execute on function public.save_mentor_profile(text[], text[], text, text, boolean) to authenticated;

-- dashboard copy: 13f_mentor_lists
-- Public mentors: approved profiles of makers who are not banned. The maker name only, never an email.
create or replace function public.public_mentors()
returns table (maker text, expertise text[], languages text[], region text, bio text)
language sql stable security definer set search_path = '' as $public_mentors$
  select u.name, m.expertise, m.languages, m.region, m.bio
    from public.mentor_profiles m join public.users u on u.id = m.user_id
   where m.status = 'approved' and not u.banned
   order by m.updated_at desc
   limit 500
$public_mentors$;
revoke execute on function public.public_mentors() from public;
grant  execute on function public.public_mentors() to anon, authenticated;

create or replace function public.admin_mentor_profiles()
returns table (user_id uuid, maker text, expertise text[], languages text[], region text, bio text, status text, updated_at timestamptz)
language plpgsql stable security definer set search_path = '' as $admin_mentor_profiles$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select m.user_id, u.name, m.expertise, m.languages, m.region, m.bio, m.status, m.updated_at
      from public.mentor_profiles m join public.users u on u.id = m.user_id
     order by m.status <> 'pending', m.updated_at desc
     limit 500;
end $admin_mentor_profiles$;
revoke execute on function public.admin_mentor_profiles() from public, anon;
grant  execute on function public.admin_mentor_profiles() to authenticated;

-- dashboard copy: 13g_mentor_status_and_requests
create or replace function public.set_mentor_status(p_user uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $set_mentor_status$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('pending', 'approved', 'suspended') then
    raise exception 'unknown status' using errcode = '22023';
  end if;
  update public.mentor_profiles set status = p_status, updated_at = now() where user_id = p_user;
  if not found then
    raise exception 'profile not found' using errcode = 'P0002';
  end if;
end $set_mentor_status$;
revoke execute on function public.set_mentor_status(uuid, text) from public, anon;
grant  execute on function public.set_mentor_status(uuid, text) to authenticated;

-- ---------- 4. Mentorship requests (matched by moderators, no direct messages) ----------
create table if not exists public.mentorship_requests (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.users (id) on delete cascade,
  topic       text not null check (topic in ('programming', 'mechanical', 'cad', 'electronics', 'outreach', 'business', 'portfolio', 'strategy')),
  language    text not null check (language in ('en', 'ru', 'kk')),
  message     text not null check (char_length(message) between 10 and 1000),
  status      text not null default 'new' check (status in ('new', 'matched', 'done', 'declined')),
  mentor_id   uuid references public.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists mentorship_requests_user_idx on public.mentorship_requests (user_id, created_at);
alter table public.mentorship_requests enable row level security;
revoke all on public.mentorship_requests from anon, authenticated;
grant select on public.mentorship_requests to authenticated;
drop policy if exists mentorship_requests_read_own on public.mentorship_requests;
create policy mentorship_requests_read_own on public.mentorship_requests for select to authenticated using (user_id = auth.uid());

-- At most 3 requests per maker per day.
create or replace function public.request_mentorship(p_topic text, p_language text, p_message text) returns bigint
language plpgsql security definer set search_path = '' as $request_mentorship$
declare
  uid uuid := auth.uid();
  new_id bigint;
  msg text := btrim(coalesce(p_message, ''));
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if p_topic is null or p_topic not in ('programming', 'mechanical', 'cad', 'electronics', 'outreach', 'business', 'portfolio', 'strategy')
     or p_language is null or p_language not in ('en', 'ru', 'kk')
     or char_length(msg) not between 10 and 1000 then
    raise exception 'invalid request' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('mentorship_requests:' || uid::text, 0));
  if (select count(*) from public.mentorship_requests r where r.user_id = uid and r.created_at > now() - interval '1 day') >= 3 then
    raise exception 'daily limit' using errcode = '54000';
  end if;
  insert into public.mentorship_requests (user_id, topic, language, message) values (uid, p_topic, p_language, msg)
  returning id into new_id;
  return new_id;
end $request_mentorship$;
revoke execute on function public.request_mentorship(text, text, text) from public, anon;
grant  execute on function public.request_mentorship(text, text, text) to authenticated;

-- dashboard copy: 13h_mentorship_moderation
create or replace function public.admin_mentorship_requests()
returns table (id bigint, maker text, topic text, language text, message text, status text, mentor text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $admin_mentorship_requests$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select r.id, u.name, r.topic, r.language, r.message, r.status, mu.name, r.created_at
      from public.mentorship_requests r
      join public.users u on u.id = r.user_id
      left join public.users mu on mu.id = r.mentor_id
     order by r.status <> 'new', r.created_at desc
     limit 500;
end $admin_mentorship_requests$;
revoke execute on function public.admin_mentorship_requests() from public, anon;
grant  execute on function public.admin_mentorship_requests() to authenticated;

-- The mentor must be an approved mentor, and cannot be the maker who asked.
create or replace function public.set_mentorship_request(p_id bigint, p_status text, p_mentor uuid) returns void
language plpgsql security definer set search_path = '' as $set_mentorship_request$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('new', 'matched', 'done', 'declined') then
    raise exception 'unknown status' using errcode = '22023';
  end if;
  if p_mentor is not null and not exists (
       select 1 from public.mentor_profiles m join public.users u on u.id = m.user_id
        where m.user_id = p_mentor and m.status = 'approved' and not u.banned) then
    raise exception 'not an approved mentor' using errcode = '22023';
  end if;
  update public.mentorship_requests set status = p_status, mentor_id = p_mentor, updated_at = now()
   where id = p_id and (p_mentor is null or user_id <> p_mentor);
  if not found then
    raise exception 'request not found' using errcode = 'P0002';
  end if;
end $set_mentorship_request$;
revoke execute on function public.set_mentorship_request(bigint, text, uuid) from public, anon;
grant  execute on function public.set_mentorship_request(bigint, text, uuid) to authenticated;

-- dashboard copy: 13i_impact_numbers
-- ---------- 5. Impact numbers ----------
-- Aggregates only. Outreach counts use verified events only. A page visit is never counted as anything.
create or replace function public.impact_stats() returns jsonb
language sql stable security definer set search_path = '' as $impact_stats$
  select jsonb_build_object(
    'learners', (select count(*) from (select user_id from public.ftc_progress union select user_id from public.lab_mastery) s),
    'lessons_passed', (select count(*) from public.ftc_progress where score >= 70),
    'milestones_verified', (select count(*) from public.journey_milestones where verified_at is not null),
    'events_verified', (select count(*) from public.outreach_events where status = 'verified'),
    'people_reached', (select coalesce(sum(people_reached), 0) from public.outreach_events where status = 'verified'),
    'new_to_first', (select coalesce(sum(new_to_first), 0) from public.outreach_events where status = 'verified'),
    'schools_approved', (select count(*) from public.school_partners where status = 'approved'),
    'mentors_approved', (select count(*) from public.mentor_profiles where status = 'approved'),
    'mentorship_matched', (select count(*) from public.mentorship_requests where status in ('matched', 'done')),
    'help_done', (select count(*) from public.help_requests where status = 'done'),
    'months', (select coalesce(jsonb_agg(jsonb_build_object('month', to_char(m.month, 'YYYY-MM'),
                                                            'events', coalesce(e.events, 0), 'reached', coalesce(e.reached, 0))
                                         order by m.month), '[]'::jsonb)
                 from generate_series(date_trunc('month', current_date) - interval '11 months', date_trunc('month', current_date),
                                      interval '1 month') m(month)
                 left join (select date_trunc('month', held_on) as month, count(*) as events, sum(people_reached) as reached
                              from public.outreach_events where status = 'verified' group by 1) e on e.month = m.month)
  )
$impact_stats$;
revoke execute on function public.impact_stats() from public;
grant  execute on function public.impact_stats() to anon, authenticated;

-- Moderators: how much is waiting for review.
create or replace function public.admin_impact_queue() returns jsonb
language plpgsql stable security definer set search_path = '' as $admin_impact_queue$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'events_pending', (select count(*) from public.outreach_events where status = 'pending'),
    'schools_new', (select count(*) from public.school_partners where status = 'new'),
    'mentors_pending', (select count(*) from public.mentor_profiles where status = 'pending'),
    'mentorship_new', (select count(*) from public.mentorship_requests where status = 'new'),
    'help_new', (select count(*) from public.help_requests where status = 'new'),
    'milestones_unverified', (select count(*) from public.journey_milestones where verified_at is null and milestone <> 'learned_about_first')
  );
end $admin_impact_queue$;
revoke execute on function public.admin_impact_queue() from public, anon;
grant  execute on function public.admin_impact_queue() to authenticated;
