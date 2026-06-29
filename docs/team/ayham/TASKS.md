# Ayham — My Tasks

**My personal task list** (backend & database). Mirrors the board; tick as you go. Full context: [`README.md`](./README.md).

**Status:** ⬜ To do · 🔄 Doing · 👀 In review · ✅ Done · ⛔ Blocked
**Rule:** every query is scoped to the current user — never leak another user's data.

---

## 🔴 M0 — Database
- [ ] Review `prisma/schema.prisma` with Sarosh; confirm relations; `npm run db:generate`

## 🟡 M1 — Onboarding APIs
- [ ] Verify `POST /api/onboarding/complete` (writes `student_profiles`)
- [ ] Verify `GET /api/universities`

## 🟢 M2 — Subjects + dashboard data
- [ ] Subjects API — `GET/POST /api/subjects`, `PUT/DELETE /api/subjects/[id]` (user-scoped)
- [ ] Dashboard data endpoints — streak, mastery %, weekly activity
- [ ] Agree API shapes with Affan (types in `src/types`)

## 🟢 M3 — Notes + tasks + files
- [ ] Notes API — CRUD + full-text search (store TipTap JSON)
- [ ] Tasks API — CRUD (due_at, priority, subject_id, completed)
- [ ] File metadata API — save to `storage_files`

## ⭐ M4 — Attendance + bunk calculator
- [ ] Attendance API — mark/list/edit/delete; no duplicate per subject+date
- [ ] `src/lib/bunk-calculator.ts` — canBunk / mustAttend / projectedPercentage (verify by hand)
- [ ] Attendance summary API — `GET /api/attendance/summary?subjectId=`
- [ ] Save `attendance_settings` (threshold %)

## 🚀 M7 / Beta
- [ ] Demo account seed data (with Sumayya) — 5 subjects + notes + attendance + flashcards
- [ ] Subscriptions table updates from webhooks (with Nisham) — Beta
- [ ] Community-library APIs — Beta

---

> Every route: Clerk `auth()` → validate input → Prisma query **filtered by userId** → JSON. Share response shapes with Affan first.
