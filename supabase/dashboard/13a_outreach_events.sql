-- ropros 13a copy of part of migrations/0008_impact_hub.sql. Run 13a to 13i in order.

-- ---------- 1. Outreach events ----------
create table if not exists public.outreach_events (
  id              bigint generated always as identity primary key,
  user_id         uuid not null references public.users (id) on delete cascade,
  title           text not null check (char_length(title) between 3 and 120),
  kind            text not null check (kind in ('workshop', 'demo', 'school_visit', 'competition', 'online', 'other')),
  held_on         date not null check (held_on >= date '2020-01-01'),
  region          text check (region is null or char_length(region) between 2 and 80),
  people_reached  integer not null check (people_reached between 0 and 10000),
  new_to_first    integer not null check (new_to_first between 0 and 10000 and new_to_first <= people_reached),
  notes           text check (notes is null or char_length(notes) <= 1000),
  status          text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  verified_by     uuid references public.users (id) on delete set null,
  verified_at     timestamptz,
  created_at      timestamptz not null default now()
);
create index if not exists outreach_events_user_idx on public.outreach_events (user_id, created_at);
create index if not exists outreach_events_status_idx on public.outreach_events (status, held_on);
alter table public.outreach_events enable row level security;
revoke all on public.outreach_events from anon, authenticated;
grant select on public.outreach_events to authenticated;
drop policy if exists outreach_events_read_own on public.outreach_events;
create policy outreach_events_read_own on public.outreach_events for select to authenticated using (user_id = auth.uid());

-- At most 10 events per maker per day. The date cannot be in the future.
create or replace function public.submit_outreach_event(p_title text, p_kind text, p_held_on date, p_region text,
                                                        p_people_reached integer, p_new_to_first integer, p_notes text)
returns bigint
language plpgsql security definer set search_path = '' as $submit_outreach_event$
declare
  uid uuid := auth.uid();
  new_id bigint;
  ttl text := btrim(coalesce(p_title, ''));
  reg text := nullif(btrim(coalesce(p_region, '')), '');
  nts text := nullif(btrim(coalesce(p_notes, '')), '');
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if public.is_banned() then
    raise exception 'banned' using errcode = '42501';
  end if;
  if char_length(ttl) not between 3 and 120
     or p_kind is null or p_kind not in ('workshop', 'demo', 'school_visit', 'competition', 'online', 'other')
     or p_held_on is null or p_held_on < date '2020-01-01' or p_held_on > current_date
     or (reg is not null and char_length(reg) not between 2 and 80)
     or p_people_reached is null or p_people_reached not between 0 and 10000
     or p_new_to_first is null or p_new_to_first not between 0 and 10000 or p_new_to_first > p_people_reached
     or (nts is not null and char_length(nts) > 1000) then
    raise exception 'invalid event' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('outreach_events:' || uid::text, 0));
  if (select count(*) from public.outreach_events e where e.user_id = uid and e.created_at > now() - interval '1 day') >= 10 then
    raise exception 'daily limit' using errcode = '54000';
  end if;
  insert into public.outreach_events (user_id, title, kind, held_on, region, people_reached, new_to_first, notes)
  values (uid, ttl, p_kind, p_held_on, reg, p_people_reached, p_new_to_first, nts)
  returning id into new_id;
  return new_id;
end $submit_outreach_event$;
revoke execute on function public.submit_outreach_event(text, text, date, text, integer, integer, text) from public, anon;
grant  execute on function public.submit_outreach_event(text, text, date, text, integer, integer, text) to authenticated;
