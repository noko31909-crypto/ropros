-- ropros 13h copy of part of migrations/0008_impact_hub.sql. Run 13a to 13i in order.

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
