-- ropros 18a copy of part of migrations/0013_classes.sql. Run 18a to 18k in order.

-- ---------- 1. Tables ----------
create table if not exists public.classes (
  id           uuid primary key default gen_random_uuid(),
  teacher_id   uuid not null references public.users (id) on delete cascade,
  name         text not null check (char_length(name) between 2 and 60),
  invite_code  text not null unique check (invite_code ~ '^[A-HJ-NP-Z2-9]{8}\Z'),
  join_open    boolean not null default true,
  created_at   timestamptz not null default now()
);
create index if not exists classes_teacher_idx on public.classes (teacher_id);
create table if not exists public.class_guides (
  class_id  uuid not null references public.classes (id) on delete cascade,
  slug      text not null check (slug ~ '^[a-z0-9-]{3,64}\Z'),
  added_at  timestamptz not null default now(),
  primary key (class_id, slug)
);
create table if not exists public.class_students (
  id         uuid primary key default gen_random_uuid(),
  class_id   uuid not null references public.classes (id) on delete cascade,
  nickname   text not null check (char_length(nickname) between 2 and 20),
  key_hash   bytea not null unique,
  joined_at  timestamptz not null default now(),
  unique (id, class_id)
);
create unique index if not exists class_students_nickname_idx on public.class_students (class_id, lower(nickname));
create table if not exists public.class_progress (
  student_id    uuid not null,
  class_id      uuid not null,
  slug          text not null,
  ticks         boolean[] not null default '{}' check (cardinality(ticks) <= 40),
  started_at    timestamptz,
  finished_at   timestamptz,
  confirmed_at  timestamptz,   -- the teacher saw the build work
  updated_at    timestamptz not null default now(),
  primary key (student_id, slug),
  foreign key (student_id, class_id) references public.class_students (id, class_id) on delete cascade,
  foreign key (class_id, slug) references public.class_guides (class_id, slug) on delete cascade
);
create index if not exists class_progress_guide_idx on public.class_progress (class_id, slug);
-- New classes per teacher, for the daily limit.
create table if not exists public.class_usage (
  id       bigint generated always as identity primary key,
  user_id  uuid not null references public.users (id) on delete cascade,
  at       timestamptz not null default now()
);
create index if not exists class_usage_user_idx on public.class_usage (user_id, at);
-- Wrong invite codes per network address.
create table if not exists public.class_code_misses (
  id    bigint generated always as identity primary key,
  addr  bytea not null,
  at    timestamptz not null default now()
);
create index if not exists class_code_misses_addr_idx on public.class_code_misses (addr, at);
create index if not exists class_code_misses_at_idx on public.class_code_misses (at);
alter table public.classes enable row level security;
alter table public.class_guides enable row level security;
alter table public.class_students enable row level security;
alter table public.class_progress enable row level security;
alter table public.class_usage enable row level security;
alter table public.class_code_misses enable row level security;
revoke all on public.classes, public.class_guides, public.class_students, public.class_progress, public.class_usage, public.class_code_misses from anon, authenticated;
