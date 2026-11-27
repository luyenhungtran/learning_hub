-- ===========================================================================
-- Local development compatibility shim (NOT part of the Supabase migrations).
--
-- The local dev backend runs the real migrations against plain PostgreSQL 16
-- (PGlite). Supabase normally provides the `auth` schema, the `auth.uid()`
-- helper and the `anon` / `authenticated` roles — this file recreates just
-- those pieces so the migrations and RLS policies behave identically.
-- ===========================================================================

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin bypassrls;
  end if;
end;
$$;

create schema if not exists auth;

create table if not exists auth.users (
  id         uuid primary key,
  email      text unique,
  created_at timestamptz not null default now()
);

create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

grant usage on schema auth to authenticated, anon;
grant execute on function auth.uid() to authenticated, anon;
