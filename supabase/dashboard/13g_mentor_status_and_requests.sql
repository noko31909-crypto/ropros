-- ropros 13g copy of part of migrations/0008_impact_hub.sql. Run 13a to 13i in order.

create or replace function public.set_mentor_status(p_user uuid, p_status text) returns void
language plpgsql security definer set search_path = '' as $set_mentor_status$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('pending', 'approved', 'suspended') then
    raise exception 'unknown status' using errcode = '22023';
  end if;
  update public.mentor_profiles set status = p_status, updated_at = now() where user_id = p_user;
  if not found then
    raise exception 'profile not found' using errcode = 'P0002';
  end if;
end $set_mentor_status$;
revoke execute on function public.set_mentor_status(uuid, text) from public, anon;
grant  execute on function public.set_mentor_status(uuid, text) to authenticated;

-- ---------- 4. Mentorship requests (matched by moderators, no direct messages) ----------
create table if not exists public.mentorship_requests (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.users (id) on delete cascade,
  topic       text not null check (topic in ('programming', 'mechanical', 'cad', 'electronics', 'outreach', 'business', 'portfolio', 'strategy')),
  language    text not null check (language in ('en', 'ru', 'kk')),
  message     text not null check (char_length(message) between 10 and 1000),
  status      text not null default 'new' check (status in ('new', 'matched', 'done', 'declined')),
  mentor_id   uuid references public.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists mentorship_requests_user_idx on public.mentorship_requests (user_id, created_at);
alter table public.mentorship_requests enable row level security;
revoke all on public.mentorship_requests from anon, authenticated;
grant select on public.mentorship_requests to authenticated;
drop policy if exists mentorship_requests_read_own on public.mentorship_requests;
create policy mentorship_requests_read_own on public.mentorship_requests for select to authenticated using (user_id = auth.uid());

-- At most 3 requests per maker per day.
create or replace function public.request_mentorship(p_topic text, p_language text, p_message text) returns bigint
language plpgsql security definer set search_path = '' as $request_mentorship$
declare
  uid uuid := auth.uid();
  new_id bigint;
  msg text := btrim(coalesce(p_message, ''));
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if p_topic is null or p_topic not in ('programming', 'mechanical', 'cad', 'electronics', 'outreach', 'business', 'portfolio', 'strategy')
     or p_language is null or p_language not in ('en', 'ru', 'kk')
     or char_length(msg) not between 10 and 1000 then
    raise exception 'invalid request' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('mentorship_requests:' || uid::text, 0));
  if (select count(*) from public.mentorship_requests r where r.user_id = uid and r.created_at > now() - interval '1 day') >= 3 then
    raise exception 'daily limit' using errcode = '54000';
  end if;
  insert into public.mentorship_requests (user_id, topic, language, message) values (uid, p_topic, p_language, msg)
  returning id into new_id;
  return new_id;
end $request_mentorship$;
revoke execute on function public.request_mentorship(text, text, text) from public, anon;
grant  execute on function public.request_mentorship(text, text, text) to authenticated;
