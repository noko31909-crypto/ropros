-- ropros learning tracks and maker pages, part a of 5: Track tables
-- Paste the whole file into the Supabase SQL editor and run it. Parts go in order, 10a first.
-- Safe to run again: anything already there is skipped or replaced.
-- A notice saying a relation already exists is normal, not an error.

-- ---------- 1. Tracks: ordered runs of published guides ----------
-- Written only by migrations or the SQL editor. Anyone can read published tracks.
create table if not exists public.learning_tracks (
  id            uuid primary key default gen_random_uuid(),
  slug          text not null unique check (slug ~ '^[a-z0-9-]{3,64}\Z'),
  xp_bonus      integer not null check (xp_bonus between 0 and 1000),
  is_published  boolean not null default true,
  created_at    timestamptz not null default now()
);
create table if not exists public.learning_track_steps (
  track_id    uuid not null references public.learning_tracks (id) on delete cascade,
  position    smallint not null check (position between 1 and 30),
  project_id  uuid not null references public.projects (id) on delete cascade,
  primary key (track_id, position),
  unique (track_id, project_id)
);
alter table public.learning_tracks      enable row level security;
alter table public.learning_track_steps enable row level security;
revoke all on public.learning_tracks, public.learning_track_steps from anon, authenticated;
grant select on public.learning_tracks, public.learning_track_steps to anon, authenticated;
drop policy if exists tracks_read on public.learning_tracks;
create policy tracks_read on public.learning_tracks for select using (is_published);
drop policy if exists track_steps_read on public.learning_track_steps;
create policy track_steps_read on public.learning_track_steps for select
  using (exists (select 1 from public.learning_tracks t where t.id = learning_track_steps.track_id and t.is_published));

-- ---------- 2. XP for finishing a track ----------
alter table public.xp_events drop constraint if exists xp_events_reason_check;
alter table public.xp_events add constraint xp_events_reason_check
  check (reason in ('simulate', 'complete', 'post', 'post_working', 'track'));
