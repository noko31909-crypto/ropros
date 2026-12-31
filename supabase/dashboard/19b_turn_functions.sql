-- ropros 19b copy of part of migrations/0014_turn_machine.sql. Run 19a, then 19b.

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
