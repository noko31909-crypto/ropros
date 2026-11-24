-- ropros learning tracks and maker pages, part c of 5: Maker pages
-- Paste the whole file into the Supabase SQL editor and run it. Parts go in order, 10a first.
-- Safe to run again: anything already there is skipped or replaced.

-- ---------- 5. Public maker pages ----------
-- Only what the feed already shows, name, level, XP and join date, plus counts of visible builds.
-- Banned makers have no page and hidden posts are not counted.
create or replace function public.maker_profile(p_name text)
returns table (id uuid, name text, level integer, xp integer, joined_at timestamptz, builds integer, working integer)
language sql stable security definer set search_path = '' as $maker_profile$
  select u.id, u.name, u.level, u.xp, u.created_at,
         (select count(*) from public.community_posts p where p.user_id = u.id and not p.hidden)::integer,
         (select count(*) from public.community_posts p
           where p.user_id = u.id and not p.hidden and p.status = 'working')::integer
    from public.users u
   where p_name ~ '^[A-Za-z0-9_.]{3,24}\Z' and lower(u.name) = lower(p_name) and not u.banned
$maker_profile$;
revoke execute on function public.maker_profile(text) from public;
grant  execute on function public.maker_profile(text) to anon, authenticated;
