-- ropros 13i copy of part of migrations/0008_impact_hub.sql. Run 13a to 13i in order.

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
