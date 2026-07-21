-- Vespor — Row Level Security
-- Applied as a migration (prisma/migrations/*_init_rls). Safe to re-run: idempotent.
--
-- Strategy (Beta V1): Auth is Clerk, not Supabase Auth. All app data access goes
-- through Next.js server routes using Prisma over DIRECT_URL (the `postgres` role,
-- which BYPASSES RLS). RLS here is defense-in-depth for the public/anon supabase-js
-- client: with RLS ON and no permissive policies, the anon key can read/write NOTHING.
-- IDOR protection lives in the route handlers (always filter by the Clerk user's id).
--
-- WHY THIS ENUMERATES INSTEAD OF LISTING TABLES:
-- This file used to carry a hardcoded array of table names. It fell 6 tables behind
-- the schema (telegram_accounts, study_sessions, modules, lessons, formulas,
-- class_slots) — production had RLS on them via some out-of-band path, but a
-- database rebuilt from this repo would have come up with those tables UNPROTECTED,
-- readable by anyone holding the anon key that ships in the browser bundle.
-- A list that must be updated by hand will drift again. Enumerating pg_tables
-- cannot. Add to EXCLUDED below only with a written reason.

do $$
declare
  t record;
  excluded text[] := array[
    -- Prisma's own migration ledger. Not application data; the postgres role
    -- needs unrestricted access to it and the anon key never touches it.
    '_prisma_migrations'
  ];
  n int := 0;
begin
  for t in
    select tablename
    from pg_tables
    where schemaname = 'public'
      and tablename <> all (excluded)
  loop
    execute format('alter table public.%I enable row level security;', t.tablename);
    execute format('alter table public.%I force row level security;', t.tablename);
    n := n + 1;
  end loop;
  raise notice 'RLS enabled + forced on % table(s) in public.', n;
end $$;

-- Public read for the university registry (used by onboarding before auth is
-- fully wired). This is the ONLY permissive policy in the system — everything
-- else is deny-by-default with no policy at all.
drop policy if exists "universities_public_read" on public.universities;
create policy "universities_public_read"
  on public.universities
  for select
  using (true);

-- Guard: fail loudly if any public table escaped RLS. A silent partial apply is
-- exactly the failure this file is meant to prevent.
do $$
declare
  unprotected text;
begin
  select string_agg(c.relname, ', ')
    into unprotected
  from pg_class c
  join pg_namespace ns on ns.oid = c.relnamespace
  where ns.nspname = 'public'
    and c.relkind = 'r'
    and c.relname <> '_prisma_migrations'
    and not c.relrowsecurity;

  if unprotected is not null then
    raise exception 'RLS missing on: %', unprotected;
  end if;
end $$;

-- ── Supabase Storage ─────────────────────────────────────────────────────────
-- Guarded: the `storage` schema only exists on Supabase. On a plain Postgres
-- (CI shadow, local scratch) this block is skipped so `migrate deploy` stays
-- portable instead of failing on a Supabase-only object.
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public)
    values ('scholr-files', 'scholr-files', false)
    on conflict (id) do nothing;
    raise notice 'storage bucket scholr-files ensured.';
  else
    raise notice 'no storage schema (not Supabase) — skipping bucket creation.';
  end if;
end $$;
