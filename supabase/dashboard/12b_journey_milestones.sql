-- ropros 12b copy of part of migrations/0007_first_pathway.sql. Run 12a to 12d in order.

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
