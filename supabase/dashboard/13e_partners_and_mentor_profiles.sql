-- ropros 13e copy of part of migrations/0008_impact_hub.sql. Run 13a to 13i in order.

-- Public list: approved schools that agreed to be listed. Since is the approval date.
create or replace function public.public_school_partners()
returns table (school_name text, city text, country text, since date)
language sql stable security definer set search_path = '' as $public_school_partners$
  select s.school_name, s.city, s.country, s.updated_at::date
    from public.school_partners s join public.users u on u.id = s.user_id
   where s.status = 'approved' and s.list_publicly and not u.banned
   order by s.updated_at desc
   limit 500
$public_school_partners$;
revoke execute on function public.public_school_partners() from public;
grant  execute on function public.public_school_partners() to anon, authenticated;

-- ---------- 3. Mentor profiles ----------
create table if not exists public.mentor_profiles (
  user_id          uuid primary key references public.users (id) on delete cascade,
  expertise        text[] not null check (cardinality(expertise) between 1 and 8 and expertise <@ array['programming', 'mechanical', 'cad',
                     'electronics', 'outreach', 'business', 'portfolio', 'strategy']),
  languages        text[] not null check (cardinality(languages) between 1 and 3 and languages <@ array['en', 'ru', 'kk']),
  region           text check (region is null or char_length(region) between 2 and 80),
  bio              text not null check (char_length(bio) between 20 and 500),
  adult_confirmed  boolean not null check (adult_confirmed),
  status           text not null default 'pending' check (status in ('pending', 'approved', 'suspended')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
alter table public.mentor_profiles enable row level security;
revoke all on public.mentor_profiles from anon, authenticated;
grant select on public.mentor_profiles to authenticated;
drop policy if exists mentor_profiles_read_own on public.mentor_profiles;
create policy mentor_profiles_read_own on public.mentor_profiles for select to authenticated using (user_id = auth.uid());

-- Creates or edits the maker own profile. Changed content goes back to pending review. Suspended stays suspended.
create or replace function public.save_mentor_profile(p_expertise text[], p_languages text[], p_region text, p_bio text, p_adult boolean)
returns void
language plpgsql security definer set search_path = '' as $save_mentor_profile$
declare
  uid uuid := auth.uid();
  exp text[];
  lng text[];
  reg text := nullif(btrim(coalesce(p_region, '')), '');
  bio text := btrim(coalesce(p_bio, ''));
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  select array_agg(distinct x order by x) into exp from unnest(coalesce(p_expertise, '{}'::text[])) x;
  select array_agg(distinct x order by x) into lng from unnest(coalesce(p_languages, '{}'::text[])) x;
  if p_adult is not true
     or exp is null or not (exp <@ array['programming', 'mechanical', 'cad', 'electronics', 'outreach', 'business', 'portfolio', 'strategy'])
     or lng is null or not (lng <@ array['en', 'ru', 'kk'])
     or (reg is not null and char_length(reg) not between 2 and 80)
     or char_length(bio) not between 20 and 500 then
    raise exception 'invalid profile' using errcode = '22023';
  end if;
  insert into public.mentor_profiles as m (user_id, expertise, languages, region, bio, adult_confirmed)
  values (uid, exp, lng, reg, bio, true)
  on conflict (user_id) do update
    set expertise = excluded.expertise, languages = excluded.languages, region = excluded.region, bio = excluded.bio,
        status = case
                   when m.status = 'suspended' then 'suspended'
                   when (m.expertise, m.languages, m.region, m.bio) is not distinct from
                        (excluded.expertise, excluded.languages, excluded.region, excluded.bio) then m.status
                   else 'pending'
                 end,
        updated_at = now();
end $save_mentor_profile$;
revoke execute on function public.save_mentor_profile(text[], text[], text, text, boolean) from public, anon;
grant  execute on function public.save_mentor_profile(text[], text[], text, text, boolean) to authenticated;
