-- ropros 12e copy of part of migrations/0007_first_pathway.sql. Run after 12d.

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
