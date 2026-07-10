-- Vespor — Row Level Security
-- Run AFTER `prisma migrate dev` (Prisma manages the tables; RLS is applied here).
-- Safe to re-run: idempotent.
--
-- Strategy (Beta V1): Auth is Clerk, not Supabase Auth. All app data access goes
-- through Next.js server routes using Prisma over DIRECT_URL (the `postgres` role,
-- which BYPASSES RLS). RLS here is defense-in-depth for the public/anon supabase-js
-- client: with RLS ON and no permissive policies, the anon key can read/write NOTHING.
-- IDOR protection lives in the route handlers (always filter by the Clerk user's id).
--
-- Day 3 follow-up: once a Clerk JWT template is wired into Supabase, add
-- per-user policies keyed on `auth.jwt() ->> 'sub'` for any direct client reads.

-- 1) Enable RLS (default-deny) on every application table.
do $$
declare
  t text;
  tables text[] := array[
    -- Core
    'users', 'student_profiles', 'universities', 'subscriptions', 'storage_files',
    'processed_webhook_events',
    -- Student
    'subjects', 'notes', 'tasks', 'attendance_records', 'attendance_settings',
    'flashcard_decks', 'flashcards', 'quiz_sessions', 'quiz_questions', 'ai_usage_logs',
    'streaks', 'community_files', 'whatsapp_accounts', 'bot_messages', 'reminders',
    'lectures', 'lecture_segments', 'ocr_captures', 'pyq_papers', 'pyq_questions',
    'document_embeddings', 'ai_conversations', 'forum_posts', 'forum_replies',
    'study_groups', 'group_members', 'achievements',
    -- Teacher (Phase 2)
    'teacher_profiles', 'courses', 'course_materials', 'course_enrollments',
    'assignments', 'submissions', 'timetable_slots', 'announcements',
    -- Institution (Phase 3)
    'institutions', 'departments', 'institution_members', 'institution_analytics',
    -- Waitlist (pre-launch; service-role writes only, no public policies)
    'waitlist_entries'
  ];
begin
  foreach t in array tables loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('alter table public.%I force row level security;', t);
  end loop;
end $$;

-- 2) Public read for the university registry (used by onboarding before auth is fully wired).
drop policy if exists "universities_public_read" on public.universities;
create policy "universities_public_read"
  on public.universities
  for select
  using (true);
