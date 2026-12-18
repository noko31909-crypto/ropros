-- ropros 13d copy of part of migrations/0008_impact_hub.sql. Run 13a to 13i in order.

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
