-- Family health tracker: one-time setup in the Supabase SQL editor. Run it as it is.
-- Safe to run again; it only adds what is missing.
-- Access works through private links checked by the health-api Edge Function.
-- These tables have no public access: the page's public key alone reads nothing.

create schema if not exists health;
create extension if not exists pgcrypto;

-- family members (no sign-in accounts)
create table if not exists health.fam(
  id uuid primary key default gen_random_uuid(),
  is_owner boolean not null default false,
  name text,
  answers jsonb,
  created_at timestamptz not null default now()
);
-- only one owner
create unique index if not exists fam_one_owner on health.fam(is_owner) where is_owner;

-- private link keys: only a SHA-256 hash of each secret is stored
create table if not exists health.fkeys(
  hash text primary key,
  member_id uuid not null references health.fam(id) on delete cascade,
  revoked boolean not null default false,
  created_at timestamptz not null default now()
);

-- each person's log: days, weeks, food, photos list and so on
create table if not exists health.fdocs(
  owner uuid not null references health.fam(id) on delete cascade,
  path text not null check (length(path) between 3 and 120),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key(owner, path),
  constraint fdocs_size check (pg_column_size(data) < 200000)
);

-- lock everything: row-level security on, no policies, no grants to the public roles
alter table health.fam enable row level security;
alter table health.fkeys enable row level security;
alter table health.fdocs enable row level security;
revoke all on health.fam, health.fkeys, health.fdocs from anon, authenticated;

-- the health-api function (server side only) does all reads and writes
grant usage on schema health to service_role;
grant select, insert, update, delete on health.fam, health.fkeys, health.fdocs to service_role;

-- private photo storage: 2 MB per photo, images only, no public access
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('health', 'health', false, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

notify pgrst, 'reload schema';
