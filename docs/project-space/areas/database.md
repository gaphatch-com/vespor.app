# Area — Database

Supabase Postgres + pgvector + Storage, via Prisma. **Canonical schema:** `database/prisma/schema.prisma` → `npm run sync:schema` copies it to `frontend/prisma/` for deploys.

**Project:** `jhzlyipurjooqclnlijk` (ap-northeast-1).
_Last updated: 2026-07-14._

---

## Built (current state)

- **46 tables** + pgvector + **RLS on all** + Storage bucket `vespor-files` + 65 universities seeded (expanded Jul 14 from 20 nationwide coverage).
- Core models: `User` (plan FREE/PRO) → `StudentProfile` (university, branch, year, **stream**) · `Subject` → `Note`/`File`/`Task`/`AttendanceRecord` · `CommunityFile` · `Subscription` · `WhatsappAccount` · `WaitlistEntry` · AI usage/decks/quizzes · plus reserved Phase-2 tables (lectures, PYQ, OCR, teacher/institution, gamification).
- **`StudentStream` enum:** `ENGINEERING | MEDICAL | COMMERCE (reserved) | OTHER`. `null` stream = "never asked" → treated as OTHER everywhere.

## Changed this cycle (Jul 3–4)

- Migration (#34, additive, pushed via `npm run db:push`): added `StudentStream` enum, `StudentProfile.stream` (nullable), `CommunityFile.stream` + `@@index([stream])`.
- Confirmed `waitlist_entries` table live (founder dashboard reads it).
- Verified FK **cascade**: deleting a `User` removes their `StudentProfile`, subjects, notes, tasks, decks (checked during E2E cleanups).

## Changed Jul 14 — universities registry expanded

- **Universities seed expanded from 20 → 65** (`0b0da9c`): added deep Karnataka coverage (13 major colleges: RVCE, PES, BMSCE, MSRIT, NITK Surathkal, IIIT Bangalore, VTU, Bangalore University, Christ, Jain, Mangalore University, Yenepoya, MITE) plus filled in all underrepresented states (Kerala, Gujarat, Punjab, Odisha, Assam, Jharkhand, Uttarakhand, Andhra Pradesh, Goa, Chhattisgarh, J&K) and missing IITs/NITs (Kharagpur, Roorkee, Guwahati, BHU Varanasi, Hyderabad, Patna, Warangal, Rourkela, Calicut, MNIT Jaipur, MANIT Bhopal). Seeded via `npm run db:seed`, confirmed all 65 resolving through `/api/universities` API. Supports the new searchable college picker on the waitlist form.

## Changed Jul 9 — perf pass (`6d8ef9a`)

- **4 new composite indexes** on hot query patterns: `AttendanceRecord(userId, subjectId, date)`, `Task(userId, completed, dueAt)`, `Subject(userId, createdAt)`, `Note(userId, pinned, updatedAt)`. Additive-only migration; both `database/prisma/schema.prisma` and `frontend/prisma/schema.prisma` updated (kept in sync per `npm run sync:schema`).

## To-do

- ✅ **`TelegramAccount` model added + `db:push` applied** (Jul 14) — `telegram_accounts` table live on Supabase (`chatId`, `verifyCode`, `codeExpiresAt`); `BotPlatform` enum now `{ TELEGRAM, WHATSAPP }`. `WhatsappAccount` retained (Pro channel).
- 🔵 Later: Commerce data paths (enum value exists, un-reserve post-Beta).

## Watch-outs

- **`db:push` is not routine** — only when `database/prisma/schema.prisma` changes; then run `npm run sync:schema` too. It writes to the **live shared DB** — additive/nullable changes only near launch.
