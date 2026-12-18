-- ropros 12d copy of part of migrations/0007_first_pathway.sql. Run 12a to 12d in order.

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
