-- ropros 0006: Switch Lab mastery. One row per maker and skill, 0 to 100, written only by save_lab_mastery().
-- Dashboard copy: supabase/dashboard/11a_lab_mastery.sql.

create table if not exists public.lab_mastery (
  user_id     uuid not null references public.users (id) on delete cascade,
  skill       text not null check (skill ~ '^[a-z0-9-]{3,40}\Z'),
  mastery     smallint not null check (mastery between 0 and 100),
  updated_at  timestamptz not null default now(),
  primary key (user_id, skill)
);
alter table public.lab_mastery enable row level security;
revoke all on public.lab_mastery from anon, authenticated;
grant select on public.lab_mastery to authenticated;
drop policy if exists lab_mastery_read_own on public.lab_mastery;
create policy lab_mastery_read_own on public.lab_mastery for select to authenticated using (user_id = auth.uid());

-- Saves the signed-in maker's mastery of one skill. At most 20 skills per maker: a per-maker lock, then a fresh count.
create or replace function public.save_lab_mastery(p_skill text, p_mastery integer)
returns void
language plpgsql security definer set search_path = '' as $save_lab_mastery$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_skill is null or p_skill !~ '^[a-z0-9-]{3,40}\Z' or p_mastery is null or p_mastery not between 0 and 100 then
    raise exception 'invalid mastery' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('lab_mastery:' || uid::text, 0));
  if not exists (select 1 from public.lab_mastery m where m.user_id = uid and m.skill = p_skill)
     and (select count(*) from public.lab_mastery m where m.user_id = uid) >= 20 then
    raise exception 'too many skills' using errcode = '54000';
  end if;
  insert into public.lab_mastery as m (user_id, skill, mastery, updated_at)
  values (uid, p_skill, p_mastery, now())
  on conflict (user_id, skill) do update set mastery = excluded.mastery, updated_at = now();
end $save_lab_mastery$;
revoke execute on function public.save_lab_mastery(text, integer) from public, anon;
grant  execute on function public.save_lab_mastery(text, integer) to authenticated;
