# Area — Database

Supabase Postgres + pgvector + Storage, via Prisma. **Canonical schema:** `database/prisma/schema.prisma` → `npm run sync:schema` copies it to `frontend/prisma/` for deploys.

**Project:** `jhzlyipurjooqclnlijk` (ap-northeast-1).
_Last updated: 2026-07-04._

---

## Built (current state)

- **44 tables** + pgvector + **RLS on all** + Storage bucket `scholr-files` + 20 universities seeded.
- Core models: `User` (plan FREE/PRO) → `StudentProfile` (university, branch, year, **stream**) · `Subject` → `Note`/`File`/`Task`/`AttendanceRecord` · `CommunityFile` · `Subscription` · `WhatsappAccount` · `WaitlistEntry` · AI usage/decks/quizzes · plus reserved Phase-2 tables (lectures, PYQ, OCR, teacher/institution, gamification).
- **`StudentStream` enum:** `ENGINEERING | MEDICAL | COMMERCE (reserved) | OTHER`. `null` stream = "never asked" → treated as OTHER everywhere.

## Changed this cycle (Jul 3–4)

- Migration (#34, additive, pushed via `npm run db:push`): added `StudentStream` enum, `StudentProfile.stream` (nullable), `CommunityFile.stream` + `@@index([stream])`.
- Confirmed `waitlist_entries` table live (founder dashboard reads it).
- Verified FK **cascade**: deleting a `User` removes their `StudentProfile`, subjects, notes, tasks, decks (checked during E2E cleanups).

## To-do

- ⬜ Confirm WhatsApp `WhatsappAccount.verifyCode` / `codeExpiresAt` fields exist when connecting WhatsApp (should be covered by the Jul 3 full-schema push — verify at connect time).
- 🔵 Later: Commerce data paths (enum value exists, un-reserve post-Beta).

## Watch-outs

- **`db:push` is not routine** — only when `database/prisma/schema.prisma` changes; then run `npm run sync:schema` too. It writes to the **live shared DB** — additive/nullable changes only near launch.
