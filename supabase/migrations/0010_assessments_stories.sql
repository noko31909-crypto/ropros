-- ropros 0010: before and after level assessments, school case studies and STEM collaborations.
-- Dashboard copies: supabase/dashboard/15a … 15f, run in order after 14j.
--
-- Data rules:
-- - A pre-assessment (l1-pre … l5-pre in ftc_progress) is saved once, by save_ftc_pre, before the level check.
--   Later attempts never change it, so before and after stay honest. save_ftc_progress refuses -pre ids.
-- - Public numbers count lessons only (no -check, no -pre rows). The assessments block compares the first pre
--   score with the best level check score of the same learner and level.
-- - Case studies and collaborations are written by moderators only and shown only when published.
--   A case study needs an approved school that agreed to be listed. A collaboration needs the partner's consent.
--   Nothing is seeded: every row comes from a real school or partner.

-- ---------- 1. Before and after ----------
-- dashboard copy: 15a_pre_assessments
create or replace function public.save_ftc_progress(p_lesson text, p_score integer) returns void
language plpgsql security definer set search_path = '' as $save_ftc_progress$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_lesson is null or p_lesson !~ '^l[1-5]-[a-z0-9-]{2,40}\Z' or p_lesson ~ '-pre\Z'
     or p_score is null or p_score not between 0 and 100 then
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

-- Saves the first pre-assessment of a level. Returns false when one is already saved, or when the level check
-- was taken first (then it is no longer a before score).
create or replace function public.save_ftc_pre(p_level integer, p_score integer) returns boolean
language plpgsql security definer set search_path = '' as $save_ftc_pre$
declare
  uid uuid := auth.uid();
  pre text;
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_level is null or p_level not between 1 and 5 or p_score is null or p_score not between 0 and 100 then
    raise exception 'invalid assessment' using errcode = '22023';
  end if;
  pre := 'l' || p_level || '-pre';
  perform pg_advisory_xact_lock(hashtextextended('ftc_progress:' || uid::text, 0));
  if exists (select 1 from public.ftc_progress f where f.user_id = uid and f.lesson in (pre, 'l' || p_level || '-check')) then
    return false;
  end if;
  if (select count(*) from public.ftc_progress f where f.user_id = uid) >= 150 then
    raise exception 'too many lessons' using errcode = '54000';
  end if;
  insert into public.ftc_progress (user_id, lesson, score, updated_at) values (uid, pre, p_score, now());
  return true;
end $save_ftc_pre$;
revoke execute on function public.save_ftc_pre(integer, integer) from public, anon;
grant  execute on function public.save_ftc_pre(integer, integer) to authenticated;

-- ---------- 2. School case studies ----------
-- dashboard copy: 15b_case_studies
-- A separate table, so the school that applied does not read drafts through its own application row.
create table if not exists public.school_case_studies (
  partner_id    bigint primary key references public.school_partners (id) on delete cascade,
  case_summary  text not null check (char_length(case_summary) between 20 and 1500),
  outcomes      text not null default '' check (char_length(outcomes) <= 1000),
  published     boolean not null default false,
  updated_by    uuid references public.users (id) on delete set null,
  updated_at    timestamptz not null default now()
);
alter table public.school_case_studies enable row level security;
revoke all on public.school_case_studies from anon, authenticated;

create or replace function public.admin_save_case_study(p_id bigint, p_summary text, p_outcomes text, p_published boolean)
returns void
language plpgsql security definer set search_path = '' as $admin_save_case_study$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_summary is null or char_length(btrim(p_summary)) not between 20 and 1500
     or char_length(coalesce(p_outcomes, '')) > 1000 or p_published is null then
    raise exception 'invalid case study' using errcode = '22023';
  end if;
  if not exists (select 1 from public.school_partners s where s.id = p_id) then
    raise exception 'school not found' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.school_partners s where s.id = p_id and s.status = 'approved' and s.list_publicly) then
    raise exception 'the school is not approved or did not agree to be listed' using errcode = '22023';
  end if;
  insert into public.school_case_studies as c (partner_id, case_summary, outcomes, published, updated_by, updated_at)
  values (p_id, btrim(p_summary), btrim(coalesce(p_outcomes, '')), p_published, auth.uid(), now())
  on conflict (partner_id) do update set case_summary = excluded.case_summary, outcomes = excluded.outcomes,
    published = excluded.published, updated_by = excluded.updated_by, updated_at = now();
end $admin_save_case_study$;
revoke execute on function public.admin_save_case_study(bigint, text, text, boolean) from public, anon;
grant  execute on function public.admin_save_case_study(bigint, text, text, boolean) to authenticated;

-- Published case studies of approved schools that agreed to be listed and whose maker is not banned.
create or replace function public.public_case_studies()
returns table (school_name text, city text, country text, case_summary text, outcomes text, case_updated_at timestamptz)
language sql stable security definer set search_path = '' as $public_case_studies$
  select s.school_name, s.city, s.country, c.case_summary, c.outcomes, c.updated_at
    from public.school_case_studies c
    join public.school_partners s on s.id = c.partner_id
    join public.users u on u.id = s.user_id
   where c.published and s.status = 'approved' and s.list_publicly and not u.banned
   order by c.updated_at desc
   limit 200
$public_case_studies$;
revoke execute on function public.public_case_studies() from public;
grant  execute on function public.public_case_studies() to anon, authenticated;

-- dashboard copy: 15c_case_study_list
-- Moderators: every case study with its school, published or not.
create or replace function public.admin_case_studies()
returns table (partner_id bigint, school_name text, case_summary text, outcomes text, published boolean, updated_at timestamptz)
language plpgsql stable security definer set search_path = '' as $admin_case_studies$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select c.partner_id, s.school_name, c.case_summary, c.outcomes, c.published, c.updated_at
      from public.school_case_studies c join public.school_partners s on s.id = c.partner_id
     order by c.updated_at desc
     limit 200;
end $admin_case_studies$;
revoke execute on function public.admin_case_studies() from public, anon;
grant  execute on function public.admin_case_studies() to authenticated;

-- ---------- 3. STEM collaborations ----------
-- dashboard copy: 15d_collaborations
create table if not exists public.stem_collaborations (
  id               bigint generated always as identity primary key,
  partner_name     text not null check (char_length(partner_name) between 2 and 120),
  partner_kind     text not null check (partner_kind in ('engineer', 'scientist', 'company', 'university', 'nonprofit', 'other')),
  activity         text not null check (char_length(activity) between 10 and 1000),
  held_on          date not null check (held_on >= date '2020-01-01'),
  consent_to_list  boolean not null default false,
  published        boolean not null default false,
  created_by       uuid references public.users (id) on delete set null,
  created_at       timestamptz not null default now(),
  check (not published or consent_to_list)
);
alter table public.stem_collaborations enable row level security;
revoke all on public.stem_collaborations from anon, authenticated;

-- Creates (p_id null) or updates a collaboration. Publishing needs the partner consent.
create or replace function public.admin_save_collaboration(p_id bigint, p_partner_name text, p_partner_kind text, p_activity text,
  p_held_on date, p_consent boolean, p_published boolean) returns bigint
language plpgsql security definer set search_path = '' as $admin_save_collaboration$
declare
  new_id bigint;
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_partner_name is null or char_length(btrim(p_partner_name)) not between 2 and 120
     or p_partner_kind is null or p_partner_kind not in ('engineer', 'scientist', 'company', 'university', 'nonprofit', 'other')
     or p_activity is null or char_length(btrim(p_activity)) not between 10 and 1000
     or p_held_on is null or p_held_on < date '2020-01-01' or p_held_on > current_date
     or p_consent is null or p_published is null then
    raise exception 'invalid collaboration' using errcode = '22023';
  end if;
  if p_published and not p_consent then
    raise exception 'publishing needs the partner consent' using errcode = '22023';
  end if;
  if p_id is null then
    insert into public.stem_collaborations (partner_name, partner_kind, activity, held_on, consent_to_list, published, created_by)
    values (btrim(p_partner_name), p_partner_kind, btrim(p_activity), p_held_on, p_consent, p_published, auth.uid())
    returning id into new_id;
    return new_id;
  end if;
  update public.stem_collaborations set partner_name = btrim(p_partner_name), partner_kind = p_partner_kind,
         activity = btrim(p_activity), held_on = p_held_on, consent_to_list = p_consent, published = p_published
   where id = p_id;
  if not found then
    raise exception 'collaboration not found' using errcode = 'P0002';
  end if;
  return p_id;
end $admin_save_collaboration$;
revoke execute on function public.admin_save_collaboration(bigint, text, text, text, date, boolean, boolean) from public, anon;
grant  execute on function public.admin_save_collaboration(bigint, text, text, text, date, boolean, boolean) to authenticated;

create or replace function public.admin_delete_collaboration(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $admin_delete_collaboration$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  delete from public.stem_collaborations where id = p_id;
  if not found then
    raise exception 'collaboration not found' using errcode = 'P0002';
  end if;
end $admin_delete_collaboration$;
revoke execute on function public.admin_delete_collaboration(bigint) from public, anon;
grant  execute on function public.admin_delete_collaboration(bigint) to authenticated;

-- dashboard copy: 15e_collaboration_lists
create or replace function public.admin_collaborations()
returns table (id bigint, partner_name text, partner_kind text, activity text, held_on date, consent_to_list boolean,
               published boolean, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $admin_collaborations$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select c.id, c.partner_name, c.partner_kind, c.activity, c.held_on, c.consent_to_list, c.published, c.created_at
      from public.stem_collaborations c order by c.held_on desc, c.id desc limit 500;
end $admin_collaborations$;
revoke execute on function public.admin_collaborations() from public, anon;
grant  execute on function public.admin_collaborations() to authenticated;

create or replace function public.public_collaborations()
returns table (partner_name text, partner_kind text, activity text, held_on date)
language sql stable security definer set search_path = '' as $public_collaborations$
  select c.partner_name, c.partner_kind, c.activity, c.held_on
    from public.stem_collaborations c
   where c.published and c.consent_to_list
   order by c.held_on desc, c.id desc
   limit 500
$public_collaborations$;
revoke execute on function public.public_collaborations() from public;
grant  execute on function public.public_collaborations() to anon, authenticated;

-- ---------- 4. Public numbers ----------
-- dashboard copy: 15f_stats
create or replace function public.first_pathway_stats() returns jsonb
language sql stable security definer set search_path = '' as $first_pathway_stats$
  select jsonb_build_object(
    'learners', (select count(*) from (select user_id from public.ftc_progress
                                        union select user_id from public.lab_mastery) s),
    'lessons_passed', (select count(*) from public.ftc_progress where score >= 70 and lesson !~ '-(check|pre)\Z'),
    'milestones', coalesce((select jsonb_object_agg(milestone, jsonb_build_object('reported', reported, 'verified', verified))
                              from (select milestone, count(*) as reported, count(verified_at) as verified
                                      from public.journey_milestones group by milestone) m), '{}'::jsonb),
    'requests_done', (select count(*) from public.help_requests where status = 'done')
  )
$first_pathway_stats$;
revoke execute on function public.first_pathway_stats() from public;
grant  execute on function public.first_pathway_stats() to anon, authenticated;

create or replace function public.impact_stats() returns jsonb
language sql stable security definer set search_path = '' as $impact_stats$
  select jsonb_build_object(
    'learners', (select count(*) from (select user_id from public.ftc_progress union select user_id from public.lab_mastery) s),
    'lessons_passed', (select count(*) from public.ftc_progress where score >= 70 and lesson !~ '-(check|pre)\Z'),
    'milestones_verified', (select count(*) from public.journey_milestones where verified_at is not null),
    'events_verified', (select count(*) from public.outreach_events where status = 'verified'),
    'people_reached', (select coalesce(sum(people_reached), 0) from public.outreach_events where status = 'verified'),
    'new_to_first', (select coalesce(sum(new_to_first), 0) from public.outreach_events where status = 'verified'),
    'schools_approved', (select count(*) from public.school_partners where status = 'approved'),
    'mentors_approved', (select count(*) from public.mentor_profiles where status = 'approved'),
    'mentorship_matched', (select count(*) from public.mentorship_requests where status in ('matched', 'done')),
    'help_done', (select count(*) from public.help_requests where status = 'done'),
    'assessments', (select jsonb_build_object('pairs', count(*), 'avg_pre', coalesce(round(avg(p.score)), 0)::int,
                                              'avg_post', coalesce(round(avg(c.score)), 0)::int)
                      from public.ftc_progress p
                      join public.ftc_progress c on c.user_id = p.user_id and c.lesson = left(p.lesson, 2) || '-check'
                     where p.lesson ~ '^l[1-5]-pre\Z'),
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
