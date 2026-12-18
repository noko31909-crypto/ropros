-- ropros 13f copy of part of migrations/0008_impact_hub.sql. Run 13a to 13i in order.

-- Public mentors: approved profiles of makers who are not banned. The maker name only, never an email.
create or replace function public.public_mentors()
returns table (maker text, expertise text[], languages text[], region text, bio text)
language sql stable security definer set search_path = '' as $public_mentors$
  select u.name, m.expertise, m.languages, m.region, m.bio
    from public.mentor_profiles m join public.users u on u.id = m.user_id
   where m.status = 'approved' and not u.banned
   order by m.updated_at desc
   limit 500
$public_mentors$;
revoke execute on function public.public_mentors() from public;
grant  execute on function public.public_mentors() to anon, authenticated;

create or replace function public.admin_mentor_profiles()
returns table (user_id uuid, maker text, expertise text[], languages text[], region text, bio text, status text, updated_at timestamptz)
language plpgsql stable security definer set search_path = '' as $admin_mentor_profiles$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select m.user_id, u.name, m.expertise, m.languages, m.region, m.bio, m.status, m.updated_at
      from public.mentor_profiles m join public.users u on u.id = m.user_id
     order by m.status <> 'pending', m.updated_at desc
     limit 500;
end $admin_mentor_profiles$;
revoke execute on function public.admin_mentor_profiles() from public, anon;
grant  execute on function public.admin_mentor_profiles() to authenticated;
