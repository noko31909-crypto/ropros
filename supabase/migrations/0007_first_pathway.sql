-- ropros 0007: FTC Academy progress, self-declared roles, the FIRST journey (milestones and help requests)
-- and the public pathway numbers. Dashboard copies: supabase/dashboard/12a … 12d.
--
-- Dashboard copy 12e holds admin_journey_milestones.
--
-- Data rules:
-- - Everything is written only through the functions below; clients can read only their own rows.
-- - Milestones are self-reported. Only a moderator (is_admin) can mark one verified, so public numbers can keep
--   self-reported and verified counts apart. A page visit never creates a milestone.
-- - Help requests hold no names: a kind, an optional region and a message. Moderators see the account email only
--   when the maker ticked contact_ok.
-- Every limit is enforced under a per-user advisory lock with a fresh count, so parallel requests cannot overshoot.

-- ---------- 1. FTC Academy progress ----------
create table if not exists public.ftc_progress (
  user_id     uuid not null references public.users (id) on delete cascade,
  lesson      text not null check (lesson ~ '^l[1-5]-[a-z0-9-]{2,40}\Z'),
  score       smallint not null check (score between 0 and 100),   -- best quiz score, percent
  updated_at  timestamptz not null default now(),
  primary key (user_id, lesson)
);
alter table public.ftc_progress enable row level security;
revoke all on public.ftc_progress from anon, authenticated;
grant select on public.ftc_progress to authenticated;
drop policy if exists ftc_progress_read_own on public.ftc_progress;
create policy ftc_progress_read_own on public.ftc_progress for select to authenticated using (user_id = auth.uid());

-- Saves a quiz result. Keeps the best score. At most 150 lessons per maker.
create or replace function public.save_ftc_progress(p_lesson text, p_score integer) returns void
language plpgsql security definer set search_path = '' as $save_ftc_progress$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_lesson is null or p_lesson !~ '^l[1-5]-[a-z0-9-]{2,40}\Z' or p_score is null or p_score not between 0 and 100 then
    raise exception 'invalid progress' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('ftc_progress:' || uid::text, 0));
  if not exists (select 1 from public.ftc_progress f where f.user_id = uid and f.lesson = p_lesson)
     and (select count(*) from public.ftc_progress f where f.user_id = uid) >= 150 then
    raise exception 'too many lessons' using errcode = '54000';
  end if;
  insert into public.ftc_progress as f (user_id, lesson, score, updated_at)
  values (uid, p_lesson, p_score, now())
  on conflict (user_id, lesson) do update set score = greatest(f.score, excluded.score), updated_at = now();
end $save_ftc_progress$;
revoke execute on function public.save_ftc_progress(text, integer) from public, anon;
grant  execute on function public.save_ftc_progress(text, integer) to authenticated;

-- ---------- 2. Self-declared role ----------
-- Learner, FTC team member, teacher or mentor, as the maker says. Not verified, never shown publicly.
create table if not exists public.member_roles (
  user_id     uuid primary key references public.users (id) on delete cascade,
  role        text not null check (role in ('learner', 'team_member', 'teacher', 'mentor')),
  updated_at  timestamptz not null default now()
);
alter table public.member_roles enable row level security;
revoke all on public.member_roles from anon, authenticated;
grant select on public.member_roles to authenticated;
drop policy if exists member_roles_read_own on public.member_roles;
create policy member_roles_read_own on public.member_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.set_my_role(p_role text) returns void
language plpgsql security definer set search_path = '' as $set_my_role$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_role is null or p_role not in ('learner', 'team_member', 'teacher', 'mentor') then
    raise exception 'unknown role' using errcode = '22023';
  end if;
  insert into public.member_roles as r (user_id, role, updated_at) values (uid, p_role, now())
  on conflict (user_id) do update set role = excluded.role, updated_at = now();
end $set_my_role$;
revoke execute on function public.set_my_role(text) from public, anon;
grant  execute on function public.set_my_role(text) to authenticated;

-- ---------- 3. FIRST journey milestones ----------
create table if not exists public.journey_milestones (
  user_id      uuid not null references public.users (id) on delete cascade,
  milestone    text not null check (milestone in ('learned_about_first', 'interested_in_joining', 'joined_team',
                                                  'started_team', 'attended_event', 'started_school_club')),
  reported_at  timestamptz not null default now(),
  verified_at  timestamptz,
  verified_by  uuid references public.users (id) on delete set null,
  primary key (user_id, milestone)
);
alter table public.journey_milestones enable row level security;
revoke all on public.journey_milestones from anon, authenticated;
grant select on public.journey_milestones to authenticated;
drop policy if exists journey_milestones_read_own on public.journey_milestones;
create policy journey_milestones_read_own on public.journey_milestones for select to authenticated using (user_id = auth.uid());

-- The maker reports a milestone (idempotent). Reporting again keeps the first date and any verification.
create or replace function public.report_journey_milestone(p_milestone text) returns void
language plpgsql security definer set search_path = '' as $report_journey_milestone$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if p_milestone is null or p_milestone not in ('learned_about_first', 'interested_in_joining', 'joined_team',
                                                'started_team', 'attended_event', 'started_school_club') then
    raise exception 'unknown milestone' using errcode = '22023';
  end if;
  insert into public.journey_milestones (user_id, milestone) values (uid, p_milestone)
  on conflict (user_id, milestone) do nothing;
end $report_journey_milestone$;
revoke execute on function public.report_journey_milestone(text) from public, anon;
grant  execute on function public.report_journey_milestone(text) to authenticated;

-- A moderator marks a reported milestone verified (after checking it, e.g. with the team or school), or clears it.
create or replace function public.verify_journey_milestone(p_user uuid, p_milestone text, p_verified boolean) returns void
language plpgsql security definer set search_path = '' as $verify_journey_milestone$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.journey_milestones
     set verified_at = case when p_verified then now() end,
         verified_by = case when p_verified then auth.uid() end
   where user_id = p_user and milestone = p_milestone;
  if not found then
    raise exception 'milestone not found' using errcode = 'P0002';
  end if;
end $verify_journey_milestone$;
revoke execute on function public.verify_journey_milestone(uuid, text, boolean) from public, anon;
grant  execute on function public.verify_journey_milestone(uuid, text, boolean) to authenticated;

-- ---------- 4. Help requests (mentorship, workshops, starting a team or a school club) ----------
create table if not exists public.help_requests (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.users (id) on delete cascade,
  kind        text not null check (kind in ('join_team', 'start_team', 'school_club', 'mentorship', 'workshop')),
  region      text check (region is null or char_length(region) between 2 and 80),
  message     text not null check (char_length(message) between 10 and 1000),
  contact_ok  boolean not null default false,
  status      text not null default 'new' check (status in ('new', 'in_progress', 'done', 'declined')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists help_requests_user_idx on public.help_requests (user_id, created_at);
alter table public.help_requests enable row level security;
revoke all on public.help_requests from anon, authenticated;
grant select on public.help_requests to authenticated;
drop policy if exists help_requests_read_own on public.help_requests;
create policy help_requests_read_own on public.help_requests for select to authenticated using (user_id = auth.uid());

-- At most 3 requests per maker per day.
create or replace function public.submit_help_request(p_kind text, p_region text, p_message text, p_contact_ok boolean)
returns bigint
language plpgsql security definer set search_path = '' as $submit_help_request$
declare
  uid uuid := auth.uid();
  new_id bigint;
  reg text := nullif(btrim(coalesce(p_region, '')), '');
  msg text := btrim(coalesce(p_message, ''));
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if p_kind is null or p_kind not in ('join_team', 'start_team', 'school_club', 'mentorship', 'workshop')
     or char_length(msg) not between 10 and 1000 or (reg is not null and char_length(reg) not between 2 and 80) then
    raise exception 'invalid request' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('help_requests:' || uid::text, 0));
  if (select count(*) from public.help_requests h where h.user_id = uid and h.created_at > now() - interval '1 day') >= 3 then
    raise exception 'daily limit' using errcode = '54000';
  end if;
  insert into public.help_requests (user_id, kind, region, message, contact_ok)
  values (uid, p_kind, reg, msg, coalesce(p_contact_ok, false))
  returning id into new_id;
  return new_id;
end $submit_help_request$;
revoke execute on function public.submit_help_request(text, text, text, boolean) from public, anon;
grant  execute on function public.submit_help_request(text, text, text, boolean) to authenticated;

-- Moderators: every request, newest first, with the email only when the maker agreed to be contacted.
create or replace function public.admin_help_requests()
returns table (id bigint, kind text, region text, message text, status text, created_at timestamptz,
               maker text, contact_email text)
language plpgsql stable security definer set search_path = '' as $admin_help_requests$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select h.id, h.kind, h.region, h.message, h.status, h.created_at, u.name,
           case when h.contact_ok then u.email end
      from public.help_requests h join public.users u on u.id = h.user_id
     order by h.created_at desc
     limit 500;
end $admin_help_requests$;
revoke execute on function public.admin_help_requests() from public, anon;
grant  execute on function public.admin_help_requests() to authenticated;

create or replace function public.set_help_request_status(p_id bigint, p_status text) returns void
language plpgsql security definer set search_path = '' as $set_help_request_status$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('new', 'in_progress', 'done', 'declined') then
    raise exception 'unknown status' using errcode = '22023';
  end if;
  update public.help_requests set status = p_status, updated_at = now() where id = p_id;
  if not found then
    raise exception 'request not found' using errcode = 'P0002';
  end if;
end $set_help_request_status$;
revoke execute on function public.set_help_request_status(bigint, text) from public, anon;
grant  execute on function public.set_help_request_status(bigint, text) to authenticated;

-- ---------- 5. Public pathway numbers ----------
-- Aggregates only, never a row about a person. Self-reported and verified milestones are counted apart.
-- learners: makers with any FTC Academy or Switch Lab progress. lessons_passed: FTC lesson quizzes at 70 percent or more.
create or replace function public.first_pathway_stats() returns jsonb
language sql stable security definer set search_path = '' as $first_pathway_stats$
  select jsonb_build_object(
    'learners', (select count(*) from (select user_id from public.ftc_progress
                                        union select user_id from public.lab_mastery) s),
    'lessons_passed', (select count(*) from public.ftc_progress where score >= 70),
    'milestones', coalesce((select jsonb_object_agg(milestone, jsonb_build_object('reported', reported, 'verified', verified))
                              from (select milestone, count(*) as reported, count(verified_at) as verified
                                      from public.journey_milestones group by milestone) m), '{}'::jsonb),
    'requests_done', (select count(*) from public.help_requests where status = 'done')
  )
$first_pathway_stats$;
revoke execute on function public.first_pathway_stats() from public;
grant  execute on function public.first_pathway_stats() to anon, authenticated;

-- Moderators: reported milestones, newest first, to check and verify.
create or replace function public.admin_journey_milestones()
returns table (user_id uuid, maker text, milestone text, reported_at timestamptz, verified_at timestamptz)
language plpgsql stable security definer set search_path = '' as $admin_journey_milestones$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select m.user_id, u.name, m.milestone, m.reported_at, m.verified_at
      from public.journey_milestones m join public.users u on u.id = m.user_id
     where m.milestone <> 'learned_about_first'
     order by m.verified_at is not null, m.reported_at desc
     limit 500;
end $admin_journey_milestones$;
revoke execute on function public.admin_journey_milestones() from public, anon;
grant  execute on function public.admin_journey_milestones() to authenticated;
