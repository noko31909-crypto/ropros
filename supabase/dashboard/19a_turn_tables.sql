-- ropros 19a copy of part of migrations/0014_turn_machine.sql. Run 19a, then 19b.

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
