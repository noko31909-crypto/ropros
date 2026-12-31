-- ropros 0014: one gear machine that every visitor turns together (page /turn).
-- Ten gear pairs, each ten times slower than the one before, so the last wheel needs 10 billion turns.
-- No client role reads or writes the tables. A visitor can only call add_turns() and turn_stats().
-- Nothing about a person is stored: turns are summed per country and per day, and the hash of a network
-- address lives for five minutes, only to cap how fast one network can count.
-- Dashboard copies: supabase/dashboard/19a and 19b, run in order.

-- dashboard copy: 19a_turn_tables
-- ---------- 1. Tables ----------
-- The shard column spreads one hot counter over eight rows, so simultaneous visitors rarely wait for each other.
create table if not exists public.turn_counts (
  country text not null check (country ~ '^[A-Z]{2}\Z'),
  shard   smallint not null check (shard between 0 and 7),
  turns   bigint not null default 0 check (turns >= 0),
  primary key (country, shard)
);
create table if not exists public.turn_days (
  day   date not null,
  shard smallint not null check (shard between 0 and 7),
  turns bigint not null default 0 check (turns >= 0),
  primary key (day, shard)
);
create table if not exists public.turn_limits (
  addr   bytea not null,
  minute timestamptz not null,
  turns  integer not null check (turns > 0),
  primary key (addr, minute)
);
create index if not exists turn_limits_minute_idx on public.turn_limits (minute);
alter table public.turn_counts enable row level security;
alter table public.turn_days   enable row level security;
alter table public.turn_limits enable row level security;
revoke all on public.turn_counts, public.turn_days, public.turn_limits from public, anon, authenticated;

-- dashboard copy: 19b_turn_functions
-- ---------- 2. Functions ----------
-- Everything the page shows: all turns, the turns of the current UTC day and the eight busiest countries.
create or replace function public.turn_stats() returns jsonb
language sql stable security definer set search_path = '' as $turn_stats$
  select jsonb_build_object(
    'total', coalesce((select sum(c.turns) from public.turn_counts c), 0),
    'today', coalesce((select sum(d.turns) from public.turn_days d where d.day = (now() at time zone 'utc')::date), 0),
    'countries', coalesce((
      select jsonb_agg(jsonb_build_object('c', t.country, 'n', t.n) order by t.n desc, t.country)
        from (select c.country, sum(c.turns) as n from public.turn_counts c
               group by c.country order by sum(c.turns) desc, c.country limit 8) t), '[]'::jsonb))
$turn_stats$;
revoke execute on function public.turn_stats() from public;
grant  execute on function public.turn_stats() to anon, authenticated;

-- Adds whole turns. One network can add at most 6000 turns a minute (a full class behind one address), checked by the
-- upsert itself, so parallel calls cannot pass it. A refused batch is not an error: the answer says counted 0.
-- The country comes from the header that Cloudflare sets in front of Supabase, never from the visitor.
create or replace function public.add_turns(p_turns integer) returns jsonb
language plpgsql security definer set search_path = '' as $add_turns$
declare
  land text := 'XX';
  part smallint := floor(random() * 8)::smallint;
  used integer;
begin
  if p_turns is null or p_turns not between 1 and 600 then
    raise exception 'turns must be between 1 and 600' using errcode = '22023';
  end if;
  begin
    land := upper(btrim(coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'cf-ipcountry', 'XX')));
  exception when others then
    land := 'XX';
  end;
  if land !~ '^[A-Z]{2}\Z' then
    land := 'XX';
  end if;
  if random() < 0.05 then
    delete from public.turn_limits l where l.minute < now() - interval '5 minutes';
  end if;
  insert into public.turn_limits as l (addr, minute, turns)
  values (public.class_caller_addr(), date_trunc('minute', now()), p_turns)
  on conflict (addr, minute) do update set turns = l.turns + excluded.turns where l.turns + excluded.turns <= 6000
  returning l.turns into used;
  if used is null then
    return public.turn_stats() || jsonb_build_object('counted', 0);
  end if;
  insert into public.turn_counts as c (country, shard, turns) values (land, part, p_turns)
  on conflict (country, shard) do update set turns = c.turns + excluded.turns;
  insert into public.turn_days as d (day, shard, turns) values ((now() at time zone 'utc')::date, part, p_turns)
  on conflict (day, shard) do update set turns = d.turns + excluded.turns;
  return public.turn_stats() || jsonb_build_object('counted', p_turns);
end $add_turns$;
revoke execute on function public.add_turns(integer) from public;
grant  execute on function public.add_turns(integer) to anon, authenticated;
