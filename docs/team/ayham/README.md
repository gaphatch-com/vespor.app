# Ayham — Work Playbook (Backend & Database)

**Your job:** own the data and the APIs. Everything the app stores and reads goes through you — including the logic behind the **bunk calculator**.
Part of the Scholr team · See [`../WORK_PLAN.md`](../../WORK_PLAN.md) for the overall plan.

📁 **In this folder:** this playbook · [`TASKS.md`](./TASKS.md) (my tasks) · [`CHEATSHEET.md`](./CHEATSHEET.md) · [`NOTES.md`](./NOTES.md). Shared dev toolkit → [`../dev/`](../dev/).

---

## 1. What you own
- **Database:** the Prisma schema, migrations, and Row-Level Security (RLS) correctness.
- **APIs:** all the backend route handlers — subjects, notes, tasks, attendance, etc.
- **Core logic:** the bunk-calculator math, attendance summaries, data validation.
- **Data integrity & privacy:** one student must *never* read another's data (RLS/IDOR).

## 2. What you use (your tools & tech)
| Area | Tool |
|---|---|
| ORM / schema | **Prisma** (`prisma/schema.prisma`, `npm run db:*`) |
| Database | **Supabase Postgres** (+ pgvector) |
| APIs | **Next.js 14 Route Handlers** (`src/app/api/**/route.ts`) |
| Auth (server) | **Clerk** — `auth()` to get the current user in routes |
| Language | **TypeScript** |
| Data access | **Prisma client** (`src/lib/prisma.ts` singleton) |

## 3. Where you work (files & folders)
```
prisma/
  schema.prisma            ← the 44-table schema (with Sarosh)
src/lib/
  prisma.ts                ← Prisma client singleton (use this)
  bunk-calculator.ts       ← you create this (the ⭐ formula)
src/app/api/
  subjects/route.ts                 ← GET list, POST create
  subjects/[id]/route.ts            ← GET, PUT, DELETE
  notes/…  tasks/…                  ← you create
  attendance/route.ts               ← GET list, POST mark
  attendance/[id]/route.ts          ← PUT, DELETE
  attendance/summary/route.ts       ← GET bunk summary
  onboarding/complete/route.ts      ← exists; verify
  universities/route.ts             ← exists; verify
src/types/index.ts         ← shared types (keep API types here)
```

## 4. What you build — step by step

### M0 — Database (with Sarosh)
- Sarosh runs the migration; you **review `prisma/schema.prisma`** and confirm relations are right. Fix any schema issues, regenerate with `npm run db:generate`.

### M1 — Onboarding APIs
- Verify/finish `POST /api/onboarding/complete` (writes `student_profiles`) and `GET /api/universities`.

### M2 — Subjects + dashboard data
- **Subjects API:** `GET /api/subjects` (list for current user), `POST` (create), `PUT /api/subjects/[id]`, `DELETE`. Always scope to the logged-in user.
- **Dashboard data:** endpoints for streak, subject mastery, and weekly activity (Affan's dashboard reads these).

### M3 — Notes, tasks, files
- **Notes API:** CRUD + autosave + full-text search; store TipTap JSON in `notes`.
- **Tasks API:** CRUD with `due_at`, `priority`, `subject_id`, `completed`.
- **File metadata API:** save uploaded-file records to `storage_files` (Sarosh sets up the bucket; you write the DB side).

### ⭐ M4 — Attendance + bunk calculator (your headline)
1. **Attendance API:** `GET /api/attendance?subjectId=`, `POST` (mark present/absent/late), `PUT /api/attendance/[id]`, `DELETE`. Prevent duplicate marks for the same subject+date.
2. **`src/lib/bunk-calculator.ts`** — the math (full spec + formulas in [`../Scholr_Sprint3_PRD.md`](../../Scholr_Sprint3_PRD.md) Day 16):
   - `canBunk` = how many more classes can be skipped and stay ≥ threshold (default 75%)
   - `mustAttend` = how many to attend to recover if below threshold
   - `projectedPercentage(n)` = % after bunking n more
3. **Summary API:** `GET /api/attendance/summary?subjectId=` returns `{ attended, total, percentage, canBunk, mustAttend }`. Affan's ring chart + WhatsApp bot both use this.
4. Save per-subject `attendance_settings` (threshold %).

### M6 / Beta
- Update the `subscriptions` table from Stripe/Razorpay webhooks (with Nisham). Community-library APIs (Beta).

## 5. How to write an API route (the pattern)
Every route: **(1)** get the user with Clerk `auth()` → if none, return `401`. **(2)** validate the input. **(3)** query with Prisma, **always filtered by the current user's id** (never trust an id from the client without checking ownership — this prevents one user reading another's data). **(4)** return JSON. Keep response shapes in `src/types/index.ts` and share them with Affan *before* he builds the UI.

## 6. When (timeline)
- **M1–M2 early**, **M4 (bunk calc) is the ⭐ MVP demo piece** — get it right, verify the math with pen-and-paper.
- Authoritative schedule: [`../EXECUTION_PLAN.md`](../../EXECUTION_PLAN.md). Target: **MVP July 6**.

## 7. How you work day-to-day
- Branch per task → **PR** → Nisham reviews & merges. Build must be green (`npm run build`).
- Prettier style: **no semicolons, double quotes, 2-space indent.**
- Use the `prisma.ts` singleton — don't `new PrismaClient()` per request.
- Post in daily standup: *done / doing / blocked?*

## 8. Who you coordinate with
- **Sarosh** — he sets up the DB/cloud; agree schema changes together.
- **Affan** — give him the **API request/response shapes first** so he builds UI in parallel against mock data.
- **Nisham** — reviews your PRs; pair on billing/subscriptions (M6).

## 9. Definition of done (every task)
Works on real data · scoped to the right user (no data leaks) · matches PRD acceptance criteria · build green · PR reviewed & merged. For the bunk calc: numbers verified manually.

---

*Scholr · Ayham's Playbook · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
