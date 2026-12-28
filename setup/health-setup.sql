-- Family health tracker: one-time setup in the Supabase SQL editor.
-- Run it as it is: accounts are made later from the tracker page (Set up admin, then Family accounts).
-- Safe to run again; it only adds what is missing.

-- 1. Schema and tables
create schema if not exists health;

create table if not exists health.allow(
  email text primary key,
  is_owner boolean not null default false
);

create table if not exists health.members(
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  name text,
  is_owner boolean not null default false,
  answers jsonb,
  created_at timestamptz not null default now()
);

create table if not exists health.docs(
  owner uuid not null references auth.users(id) on delete cascade,
  path text not null check (length(path) between 3 and 120),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key(owner, path),
  constraint docs_size check (pg_column_size(data) < 200000)
);

-- 2. Who may use the tracker. Rows are added by the health-admin function from the page.
alter table health.allow add column if not exists user_id uuid;
-- Old example rows from earlier versions of this file:
delete from health.allow where email like '%@example.com';

-- 3. Helper: is the signed-in person on the family list?
create or replace function health.is_member() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists(select 1 from health.allow a where lower(a.email) = lower(coalesce(auth.jwt()->>'email',''))) $$;

-- members: email and owner flag always come from the sign-in, never from the page
create or replace function health.members_guard() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.email := lower(coalesce(auth.jwt()->>'email',''));
    new.user_id := auth.uid();
  else
    new.email := old.email;
    new.user_id := old.user_id;
  end if;
  new.is_owner := coalesce((select a.is_owner from health.allow a where lower(a.email) = new.email), false);
  return new;
end $$;
drop trigger if exists members_guard on health.members;
create trigger members_guard before insert or update on health.members
  for each row execute function health.members_guard();

-- 4. Row-level security: family members read everything, each writes only their own rows
alter table health.allow enable row level security;
alter table health.members enable row level security;
alter table health.docs enable row level security;

drop policy if exists members_read on health.members;
create policy members_read on health.members for select to authenticated using (health.is_member());
drop policy if exists members_add on health.members;
create policy members_add on health.members for insert to authenticated with check (health.is_member() and user_id = auth.uid());
drop policy if exists members_edit on health.members;
create policy members_edit on health.members for update to authenticated using (user_id = auth.uid() and health.is_member()) with check (user_id = auth.uid());

drop policy if exists docs_read on health.docs;
create policy docs_read on health.docs for select to authenticated using (health.is_member());
drop policy if exists docs_add on health.docs;
create policy docs_add on health.docs for insert to authenticated with check (owner = auth.uid() and health.is_member());
drop policy if exists docs_edit on health.docs;
create policy docs_edit on health.docs for update to authenticated using (owner = auth.uid() and health.is_member()) with check (owner = auth.uid());
drop policy if exists docs_remove on health.docs;
create policy docs_remove on health.docs for delete to authenticated using (owner = auth.uid() and health.is_member());
-- health.allow has no policies, so the page can't read or change it.

-- 5. Grants for the Data API (needed since the Oct 2026 grants change)
revoke all on all tables in schema health from anon;
grant usage on schema health to authenticated;
grant select, insert, update on health.members to authenticated;
grant select, insert, update, delete on health.docs to authenticated;
grant execute on function health.is_member() to authenticated;
-- the health-admin function (server side only) manages the family list and accounts
grant usage on schema health to service_role;
grant select, insert, update, delete on health.allow to service_role;
grant select on health.members to service_role;

-- 6. Live updates between your two phones
do $$ begin
  alter publication supabase_realtime add table health.docs;
exception when duplicate_object then null; end $$;

-- 7. Private photo storage: 2 MB per photo, images only
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('health', 'health', false, 2097152, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists health_photos_read on storage.objects;
create policy health_photos_read on storage.objects for select to authenticated
  using (bucket_id = 'health' and health.is_member());
drop policy if exists health_photos_add on storage.objects;
create policy health_photos_add on storage.objects for insert to authenticated
  with check (bucket_id = 'health' and health.is_member() and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists health_photos_remove on storage.objects;
create policy health_photos_remove on storage.objects for delete to authenticated
  using (bucket_id = 'health' and health.is_member() and (storage.foldername(name))[1] = auth.uid()::text);

notify pgrst, 'reload schema';
