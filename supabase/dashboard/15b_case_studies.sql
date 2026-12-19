-- ropros 15b. School case studies table, the moderator save and the public list. Run after the previous dashboard file.
-- A separate table, so the school that applied does not read drafts through its own application row.
create table if not exists public.school_case_studies (
  partner_id    bigint primary key references public.school_partners (id) on delete cascade,
  case_summary  text not null check (char_length(case_summary) between 20 and 1500),
  outcomes      text not null default '' check (char_length(outcomes) <= 1000),
  published     boolean not null default false,
  updated_by    uuid references public.users (id) on delete set null,
  updated_at    timestamptz not null default now()
);
alter table public.school_case_studies enable row level security;
revoke all on public.school_case_studies from anon, authenticated;

create or replace function public.admin_save_case_study(p_id bigint, p_summary text, p_outcomes text, p_published boolean)
returns void
language plpgsql security definer set search_path = '' as $admin_save_case_study$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_summary is null or char_length(btrim(p_summary)) not between 20 and 1500
     or char_length(coalesce(p_outcomes, '')) > 1000 or p_published is null then
    raise exception 'invalid case study' using errcode = '22023';
  end if;
  if not exists (select 1 from public.school_partners s where s.id = p_id) then
    raise exception 'school not found' using errcode = 'P0002';
  end if;
  if not exists (select 1 from public.school_partners s where s.id = p_id and s.status = 'approved' and s.list_publicly) then
    raise exception 'the school is not approved or did not agree to be listed' using errcode = '22023';
  end if;
  insert into public.school_case_studies as c (partner_id, case_summary, outcomes, published, updated_by, updated_at)
  values (p_id, btrim(p_summary), btrim(coalesce(p_outcomes, '')), p_published, auth.uid(), now())
  on conflict (partner_id) do update set case_summary = excluded.case_summary, outcomes = excluded.outcomes,
    published = excluded.published, updated_by = excluded.updated_by, updated_at = now();
end $admin_save_case_study$;
revoke execute on function public.admin_save_case_study(bigint, text, text, boolean) from public, anon;
grant  execute on function public.admin_save_case_study(bigint, text, text, boolean) to authenticated;

-- Published case studies of approved schools that agreed to be listed and whose maker is not banned.
create or replace function public.public_case_studies()
returns table (school_name text, city text, country text, case_summary text, outcomes text, case_updated_at timestamptz)
language sql stable security definer set search_path = '' as $public_case_studies$
  select s.school_name, s.city, s.country, c.case_summary, c.outcomes, c.updated_at
    from public.school_case_studies c
    join public.school_partners s on s.id = c.partner_id
    join public.users u on u.id = s.user_id
   where c.published and s.status = 'approved' and s.list_publicly and not u.banned
   order by c.updated_at desc
   limit 200
$public_case_studies$;
revoke execute on function public.public_case_studies() from public;
grant  execute on function public.public_case_studies() to anon, authenticated;
