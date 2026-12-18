-- ropros 12a copy of part of migrations/0007_first_pathway.sql. Run 12a to 12d in order.

-- ---------- 1. FTC Academy progress ----------
create table if not exists public.ftc_progress (
  user_id     uuid not null references public.users (id) on delete cascade,
  lesson      text not null check (lesson ~ '^l[1-5]-[a-z0-9-]{2,40}\Z'),
  score       smallint not null check (score between 0 and 100),   -- best quiz score, percent
  updated_at  timestamptz not null default now(),
  primary key (user_id, lesson)
);
alter table public.ftc_progress enable row level security;
revoke all on public.ftc_progress from anon, authenticated;
grant select on public.ftc_progress to authenticated;
drop policy if exists ftc_progress_read_own on public.ftc_progress;
create policy ftc_progress_read_own on public.ftc_progress for select to authenticated using (user_id = auth.uid());

-- Saves a quiz result. Keeps the best score. At most 150 lessons per maker.
create or replace function public.save_ftc_progress(p_lesson text, p_score integer) returns void
language plpgsql security definer set search_path = '' as $save_ftc_progress$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_lesson is null or p_lesson !~ '^l[1-5]-[a-z0-9-]{2,40}\Z' or p_score is null or p_score not between 0 and 100 then
    raise exception 'invalid progress' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('ftc_progress:' || uid::text, 0));
  if not exists (select 1 from public.ftc_progress f where f.user_id = uid and f.lesson = p_lesson)
     and (select count(*) from public.ftc_progress f where f.user_id = uid) >= 150 then
    raise exception 'too many lessons' using errcode = '54000';
  end if;
  insert into public.ftc_progress as f (user_id, lesson, score, updated_at)
  values (uid, p_lesson, p_score, now())
  on conflict (user_id, lesson) do update set score = greatest(f.score, excluded.score), updated_at = now();
end $save_ftc_progress$;
revoke execute on function public.save_ftc_progress(text, integer) from public, anon;
grant  execute on function public.save_ftc_progress(text, integer) to authenticated;

-- ---------- 2. Self-declared role ----------
-- Learner, FTC team member, teacher or mentor, as the maker says. Not verified, never shown publicly.
create table if not exists public.member_roles (
  user_id     uuid primary key references public.users (id) on delete cascade,
  role        text not null check (role in ('learner', 'team_member', 'teacher', 'mentor')),
  updated_at  timestamptz not null default now()
);
alter table public.member_roles enable row level security;
revoke all on public.member_roles from anon, authenticated;
grant select on public.member_roles to authenticated;
drop policy if exists member_roles_read_own on public.member_roles;
create policy member_roles_read_own on public.member_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.set_my_role(p_role text) returns void
language plpgsql security definer set search_path = '' as $set_my_role$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if p_role is null or p_role not in ('learner', 'team_member', 'teacher', 'mentor') then
    raise exception 'unknown role' using errcode = '22023';
  end if;
  insert into public.member_roles as r (user_id, role, updated_at) values (uid, p_role, now())
  on conflict (user_id) do update set role = excluded.role, updated_at = now();
end $set_my_role$;
revoke execute on function public.set_my_role(text) from public, anon;
grant  execute on function public.set_my_role(text) to authenticated;
