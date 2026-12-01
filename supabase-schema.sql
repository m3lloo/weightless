-- Weightless: complete Supabase schema.
-- Paste this whole file into Supabase > SQL Editor > New query, then Run. Safe to re-run.
-- The Flask API uses the service-role key, which bypasses RLS. RLS is enabled with no
-- policies, so the public anon key can read and write nothing.

create table if not exists public.global_stat (
  id                   smallint primary key default 1 check (id = 1),
  total_words_released bigint not null default 0
);
insert into public.global_stat (id) values (1) on conflict do nothing;

-- Journal text is never stored. Only the shape of a release is kept.
create table if not exists public.release (
  id            bigint generated always as identity primary key,
  word_count    integer not null check (word_count between 1 and 20000),
  mood_before   text check (mood_before in ('Heavy', 'Sharp', 'Noisy', 'Empty')),
  mood_after    text check (mood_after in ('Lighter', 'Quieter', 'Stronger', 'Tired')),
  echo_fragment text not null,
  created_at    timestamptz not null default now()
);
create index if not exists release_created_at_idx on public.release (created_at desc);

create table if not exists public.gratitude_entry (
  id         bigint generated always as identity primary key,
  item_1     text not null check (char_length(item_1) between 1 and 500),
  item_2     text not null check (char_length(item_2) between 1 and 500),
  item_3     text not null check (char_length(item_3) between 1 and 500),
  created_at timestamptz not null default now()
);

create table if not exists public.grounding_entry (
  id               bigint generated always as identity primary key,
  technique        text not null check (char_length(technique) between 1 and 100),
  duration_seconds integer not null default 0 check (duration_seconds >= 0),
  created_at       timestamptz not null default now()
);

create table if not exists public.support_check_in (
  id              bigint generated always as identity primary key,
  personal_safety text not null check (personal_safety in ('safe', 'concerning', 'crisis')),
  created_at      timestamptz not null default now()
);

-- Atomic counter bump, so concurrent releases never lose a count.
create or replace function public.add_words(n integer)
returns bigint
language sql
security definer
set search_path = public
as $$
  update public.global_stat
     set total_words_released = total_words_released + greatest(n, 0)
   where id = 1
  returning total_words_released;
$$;
revoke all on function public.add_words(integer) from public, anon, authenticated;
grant execute on function public.add_words(integer) to service_role;

alter table public.global_stat      enable row level security;
alter table public.release          enable row level security;
alter table public.gratitude_entry  enable row level security;
alter table public.grounding_entry  enable row level security;
alter table public.support_check_in enable row level security;

-- Let the server (service_role) use the tables. Newer Supabase projects do not grant this
-- automatically for tables created in the SQL editor, which shows up as
-- "permission denied for table ..." from the API.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
