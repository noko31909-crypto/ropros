-- ropros 15d. STEM collaborations table, moderator save and delete. Run after the previous dashboard file.
create table if not exists public.stem_collaborations (
  id               bigint generated always as identity primary key,
  partner_name     text not null check (char_length(partner_name) between 2 and 120),
  partner_kind     text not null check (partner_kind in ('engineer', 'scientist', 'company', 'university', 'nonprofit', 'other')),
  activity         text not null check (char_length(activity) between 10 and 1000),
  held_on          date not null check (held_on >= date '2020-01-01'),
  consent_to_list  boolean not null default false,
  published        boolean not null default false,
  created_by       uuid references public.users (id) on delete set null,
  created_at       timestamptz not null default now(),
  check (not published or consent_to_list)
);
alter table public.stem_collaborations enable row level security;
revoke all on public.stem_collaborations from anon, authenticated;

-- Creates (p_id null) or updates a collaboration. Publishing needs the partner consent.
create or replace function public.admin_save_collaboration(p_id bigint, p_partner_name text, p_partner_kind text, p_activity text,
  p_held_on date, p_consent boolean, p_published boolean) returns bigint
language plpgsql security definer set search_path = '' as $admin_save_collaboration$
declare
  new_id bigint;
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_partner_name is null or char_length(btrim(p_partner_name)) not between 2 and 120
     or p_partner_kind is null or p_partner_kind not in ('engineer', 'scientist', 'company', 'university', 'nonprofit', 'other')
     or p_activity is null or char_length(btrim(p_activity)) not between 10 and 1000
     or p_held_on is null or p_held_on < date '2020-01-01' or p_held_on > current_date
     or p_consent is null or p_published is null then
    raise exception 'invalid collaboration' using errcode = '22023';
  end if;
  if p_published and not p_consent then
    raise exception 'publishing needs the partner consent' using errcode = '22023';
  end if;
  if p_id is null then
    insert into public.stem_collaborations (partner_name, partner_kind, activity, held_on, consent_to_list, published, created_by)
    values (btrim(p_partner_name), p_partner_kind, btrim(p_activity), p_held_on, p_consent, p_published, auth.uid())
    returning id into new_id;
    return new_id;
  end if;
  update public.stem_collaborations set partner_name = btrim(p_partner_name), partner_kind = p_partner_kind,
         activity = btrim(p_activity), held_on = p_held_on, consent_to_list = p_consent, published = p_published
   where id = p_id;
  if not found then
    raise exception 'collaboration not found' using errcode = 'P0002';
  end if;
  return p_id;
end $admin_save_collaboration$;
revoke execute on function public.admin_save_collaboration(bigint, text, text, text, date, boolean, boolean) from public, anon;
grant  execute on function public.admin_save_collaboration(bigint, text, text, text, date, boolean, boolean) to authenticated;

create or replace function public.admin_delete_collaboration(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $admin_delete_collaboration$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  delete from public.stem_collaborations where id = p_id;
  if not found then
    raise exception 'collaboration not found' using errcode = 'P0002';
  end if;
end $admin_delete_collaboration$;
revoke execute on function public.admin_delete_collaboration(bigint) from public, anon;
grant  execute on function public.admin_delete_collaboration(bigint) to authenticated;
