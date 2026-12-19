-- ropros 15c. Moderator list of case studies. Run after the previous dashboard file.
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
