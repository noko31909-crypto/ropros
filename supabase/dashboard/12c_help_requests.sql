-- ropros 12c copy of part of migrations/0007_first_pathway.sql. Run 12a to 12d in order.

-- ---------- 4. Help requests (mentorship, workshops, starting a team or a school club) ----------
create table if not exists public.help_requests (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.users (id) on delete cascade,
  kind        text not null check (kind in ('join_team', 'start_team', 'school_club', 'mentorship', 'workshop')),
  region      text check (region is null or char_length(region) between 2 and 80),
  message     text not null check (char_length(message) between 10 and 1000),
  contact_ok  boolean not null default false,
  status      text not null default 'new' check (status in ('new', 'in_progress', 'done', 'declined')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists help_requests_user_idx on public.help_requests (user_id, created_at);
alter table public.help_requests enable row level security;
revoke all on public.help_requests from anon, authenticated;
grant select on public.help_requests to authenticated;
drop policy if exists help_requests_read_own on public.help_requests;
create policy help_requests_read_own on public.help_requests for select to authenticated using (user_id = auth.uid());

-- At most 3 requests per maker per day.
create or replace function public.submit_help_request(p_kind text, p_region text, p_message text, p_contact_ok boolean)
returns bigint
language plpgsql security definer set search_path = '' as $submit_help_request$
declare
  uid uuid := auth.uid();
  new_id bigint;
  reg text := nullif(btrim(coalesce(p_region, '')), '');
  msg text := btrim(coalesce(p_message, ''));
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if p_kind is null or p_kind not in ('join_team', 'start_team', 'school_club', 'mentorship', 'workshop')
     or char_length(msg) not between 10 and 1000 or (reg is not null and char_length(reg) not between 2 and 80) then
    raise exception 'invalid request' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('help_requests:' || uid::text, 0));
  if (select count(*) from public.help_requests h where h.user_id = uid and h.created_at > now() - interval '1 day') >= 3 then
    raise exception 'daily limit' using errcode = '54000';
  end if;
  insert into public.help_requests (user_id, kind, region, message, contact_ok)
  values (uid, p_kind, reg, msg, coalesce(p_contact_ok, false))
  returning id into new_id;
  return new_id;
end $submit_help_request$;
revoke execute on function public.submit_help_request(text, text, text, boolean) from public, anon;
grant  execute on function public.submit_help_request(text, text, text, boolean) to authenticated;

-- Moderators: every request, newest first, with the email only when the maker agreed to be contacted.
create or replace function public.admin_help_requests()
returns table (id bigint, kind text, region text, message text, status text, created_at timestamptz,
               maker text, contact_email text)
language plpgsql stable security definer set search_path = '' as $admin_help_requests$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  return query
    select h.id, h.kind, h.region, h.message, h.status, h.created_at, u.name,
           case when h.contact_ok then u.email end
      from public.help_requests h join public.users u on u.id = h.user_id
     order by h.created_at desc
     limit 500;
end $admin_help_requests$;
revoke execute on function public.admin_help_requests() from public, anon;
grant  execute on function public.admin_help_requests() to authenticated;
