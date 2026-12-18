-- ropros 13b copy of part of migrations/0008_impact_hub.sql. Run 13a to 13i in order.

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
