-- Vespor — Supabase Storage setup
-- Creates the private `scholr-files` bucket. Run in Supabase SQL Editor, OR create
-- the bucket via Dashboard → Storage → New bucket (name: scholr-files, Public: OFF).
-- Safe to re-run: idempotent.
--
-- The bucket is PRIVATE. Uploads/downloads go through Next.js server routes that use
-- the service-role key (and/or short-lived signed URLs), so no public storage policies
-- are granted to the anon role. This keeps students' files inaccessible to other users.

insert into storage.buckets (id, name, public)
values ('scholr-files', 'scholr-files', false)
on conflict (id) do nothing;

-- No permissive storage.objects policies for anon/authenticated by design (deny-by-default).
-- Add Clerk-JWT-scoped policies on Day 3+ if direct client-side access is ever needed.
