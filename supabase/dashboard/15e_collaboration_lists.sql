-- ropros 15e. Moderator and public lists of collaborations. Run after the previous dashboard file.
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
