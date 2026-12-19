-- ropros 16a copy of part of migrations/0011_team_robots.sql. Run 16a to 16d in order.

-- ---------- 1. Bucket and table ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('team-robots', 'team-robots', false, 26214400,
        array['application/octet-stream', 'model/stl', 'model/obj', 'model/gltf-binary', 'text/plain'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.team_robots (
  id            uuid primary key default gen_random_uuid(),
  team_id       uuid not null references public.teams (id) on delete cascade,
  name          text not null check (char_length(name) between 2 and 60),
  file_path     text not null unique,
  format        text not null check (format in ('stl', 'obj', 'glb')),
  units         text not null default 'mm' check (units in ('mm', 'in', 'm')),
  up_axis       text not null default 'z' check (up_axis in ('y', 'z')),
  rotation_deg  smallint not null default 0 check (rotation_deg in (0, 90, 180, 270)),
  size_bytes    integer not null check (size_bytes between 1 and 26214400),
  uploaded_by   uuid references public.users (id) on delete set null,
  created_at    timestamptz not null default now(),
  check (file_path = team_id::text || '/' || id::text || '.' || format)
);
create index if not exists team_robots_team_idx on public.team_robots (team_id);
create index if not exists team_robots_uploader_idx on public.team_robots (uploaded_by, created_at);
alter table public.team_robots enable row level security;
revoke all on public.team_robots from anon, authenticated;
grant select on public.team_robots to authenticated;
drop policy if exists team_robots_read_member on public.team_robots;
create policy team_robots_read_member on public.team_robots for select to authenticated using (public.is_team_member(team_id));

-- The daily upload limit counts registrations, so deleting a robot does not give an upload back.
alter table public.team_usage drop constraint if exists team_usage_action_check;
alter table public.team_usage add constraint team_usage_action_check check (action in ('create', 'join', 'robot'));
