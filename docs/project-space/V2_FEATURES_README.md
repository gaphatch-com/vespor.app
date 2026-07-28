# v2+ feature batch — what got built, and what's next

**Built:** 2026-07-28 → 2026-07-29
**Status:** 11/11 features from Sike's v2+ list coded and committed. None migrated, none deployed, none tested end-to-end.

This document is the one-stop summary of everything built in this batch: what each feature is, where the code lives, what's genuinely done vs. still needed before it's real, and — at the bottom — the recommended next steps.

---

## How this batch was built

Every feature was built **one at a time**, in full (Prisma schema → API routes → hooks → UI → nav entry), then verified with a real `tsc --noEmit` pass (scoped to just the new files, since a full-repo check times out in the build sandbox), then committed to its **own branch**, stacked on the previous one. Nothing was migrated against a live database and nothing was deployed — there were no DB credentials or `vercel` access in the build sandbox, and that was the explicit brief from the start (code it for real, don't fake-deploy it).

Branch stack, oldest to newest:

```
feat/resource-links
  └─ feat/expenses
       └─ feat/forum-groups
            └─ feat/skills-certs
                 └─ feat/resume-builder
                      └─ feat/placement-tracker
                           └─ feat/library-tracker
                                └─ feat/note-sharing
                                     └─ feat/smart-scheduler
                                          └─ feat/friend-streaks
                                               └─ feat/custom-dashboard   ← current
```

Each branch is independently reviewable (its own commit, its own diff) but depends on the one before it, since later features occasionally reused schema or components an earlier one introduced (e.g. the note-sharing feature reuses the `StudyGroup`/`GroupMember` models the forum feature added).

---

## The 11 features

### 1. Per-subject resource links — FEAT-115 · `feat/resource-links`
Add links (readings, videos, past papers) to a subject, shown on that subject's detail page.
- `ResourceLink` model · `/api/resource-links` (+ `/[id]`) · panel on the subject detail page.

### 2. Expenses tracker — FEAT-107 · `feat/expenses`
Log spending, see it broken down weekly/monthly and by category, get an AI-written summary of where the money's going.
- `Expense` model · `/api/expenses` + `/summary` · `/api/ai/expenses/summarize` (DeepSeek) · `/expenses` page with bar + pie charts.

### 3. Class forum & study groups — FEAT-110 · `feat/forum-groups`
A Q&A forum plus study groups with a simple polling-based group chat (no websockets).
- Reused the existing (previously unused) `ForumPost`/`ForumReply`/`StudyGroup`/`GroupMember` schema, added `GroupMessage` for chat · `/forum` page with two tabs.
- **Known gap:** voting is a blunt increment (no per-user vote ledger, so repeat-voting isn't blocked); replies can't be deleted or marked "accepted" yet.

### 4. Skills & certifications log — FEAT-114 · `feat/skills-certs`
A running list of skills (with a level picker) and certifications (with issue/expiry dates and a derived valid/expiring/expired status).
- `Skill` + `Certification` models · `/api/skills`, `/api/certifications` · `/skills` page.

### 5. Resume builder — FEAT-113 · `feat/resume-builder`
Fill in profile/education/experience/projects once, export an ATS-friendly PDF.
- `ResumeProfile`/`ResumeEducation`/`ResumeExperience`/`ResumeProject` models · `/api/resume/*` CRUD · PDF export via `@react-pdf/renderer` (single-column, real selectable text, no tables/images) · `/resume` page.
- **Decision made along the way:** originally scoped as "LaTeX with a PDF fallback," but there's no LaTeX toolchain on the server and no way to verify a browser-side WASM LaTeX engine in this sandbox — Sike explicitly said to drop LaTeX and go PDF-only, which is what got built.
- **New dependency, not yet installed:** `@react-pdf/renderer` is in `package.json` but `npm install` hasn't run in this sandbox.

### 6. Internship / placement tracker — FEAT-112 · `feat/placement-tracker`
A Kanban board for tracking applications through Wishlist → Applied → OA → Interview → Offer/Rejected.
- `InternshipApplication` model · `/api/internship-applications` (+ `/[id]`) · drag-and-drop board on `/placements`.

### 7. Library due-date tracker — FEAT-116 · `feat/library-tracker`
Track borrowed library books and due dates, plus three extras: a "want to borrow" wishlist stage, one-click renew (extends the due date, tracks a renewal count), and a fine estimator (per-book and total, driven by an optional per-day rate).
- `LibraryItem` model · `/api/library-items` (+ `/[id]`) · `lib/library-items.ts` pure helpers · `/library` page.

### 8. Share notes with classmates — FEAT-109 · `feat/note-sharing`
Share a note (view-only) with one classmate by email, or with a whole study group.
- `NoteShare` model · `/api/notes/[id]/share` (owner side) + `/api/shared-notes` (recipient side) · `NoteEditor` gained a read-only mode · `/shared-notes` page.

### 9. Smart schedule optimizer — FEAT-108 · `feat/smart-scheduler`
Distinct from the existing Planner (which just lists what's due) — this actually places timed study blocks into the free gaps between your classes, prioritizing overdue work, high-priority tasks, and subjects where your mastery score is weakest.
- `ScheduleBlock` model · `lib/schedule-optimizer.ts` (pure heuristic, unit-testable) · `/api/schedule/generate` + manual CRUD · `/schedule` day-timeline page.
- Extras: manual blocks living alongside generated ones, non-destructive regenerate (never touches blocks you added by hand).

### 10. Friend streak comparison — FEAT-111 · `feat/friend-streaks`
A minimal friend graph (just enough for this — not a general friends feature) and a leaderboard comparing your daily streak against friends.
- `Friendship` model · `/api/friends` + `/request` + `/[id]/accept` · `lib/streak-compare.ts` (ranking) · `/friends` page.
- Extras: sending a request to someone who already requested you auto-accepts instead of creating a duplicate; a "closest rival" callout; delta-vs-you badges per friend.

### 11. Custom dashboard / widget layout — FEAT-117 · `feat/custom-dashboard`
Reorder or hide sections of the main dashboard.
- `DashboardWidget` model (per-user order + visibility) · the 7 existing dashboard sections extracted into standalone components with no behavioral change · a Customize dialog (reorder via up/down, show/hide, reset to default).
- **Known simplification:** two sections (Agenda, Subjects) used to sit side-by-side in a 2-column row; since either can now be reordered or hidden independently, both render full-width instead.

---

## What's real vs. what's still needed

**Genuinely done, for real, in this sandbox:**
- All the code: Prisma models, API routes with auth + rate-limiting + Zod validation, TanStack Query hooks, full UI pages, nav entries.
- A real `tsc --noEmit` type-check pass on every feature (scoped, since a full-repo check times out here) — this caught and fixed **three actual bugs** along the way (a `Map` iterator spread that needed `Array.from`, two recharts `Tooltip` type mismatches, one update-input type that didn't allow `null`).
- FEATURES.md kept up to date after every feature, with an honest note on what's known-incomplete in each one.

**Not done — genuinely can't be done from this sandbox:**
- **No database migration.** Nothing has been run against a real Postgres/Supabase instance. Every new table exists only in `schema.prisma`, not in any actual database.
- **No `npm install`.** The build sandbox's npm registry access is blocked (403), so `@react-pdf/renderer` (added for the resume builder) has never actually been installed here.
- **No `npx prisma generate`.** Prisma's engine-binary download is also blocked (403) in this sandbox. Every `tsc` pass tolerated a consistent, single category of error — "property X does not exist on PrismaClient" — for every new model, because the installed Prisma Client predates all 11 new schemas.
- **No lint pass.** `eslint` hung past the tool timeout on every attempt; never got a clean run.
- **No runtime testing.** Nothing has actually been clicked, loaded in a browser, or exercised against real data.

---

## Next best course of action

In order:

1. **Pull all 11 branches locally and merge them in stack order** (`feat/resource-links` → … → `feat/custom-dashboard`), or rebase them onto `main` one at a time. They're stacked, not independent, so merge order matters if you don't just fast-forward the whole chain.
2. **Run `npm install`** in `frontend/` — this pulls in `@react-pdf/renderer` and clears most of the residual "module not found" noise.
3. **Fill in `DATABASE_URL` / `DIRECT_URL`** in your `.env.local` files, then run `npx prisma generate` followed by `npm run db:migrate` (or your usual migration command). This is the single step that resolves every "property does not exist on PrismaClient" error left over from this batch — all 11 features are blocked on it in the same way.
4. **Run `npm run dev` and click through each feature once**, in roughly this priority order, since earlier ones are simpler and more likely to surface a real usage bug before you're deep into ones with more moving parts:
   - Resource links, Skills/certifications, Library tracker (simple CRUD, lowest risk)
   - Expenses, Placement tracker (CRUD + a bit of client logic)
   - Forum/groups, Note sharing (multi-user permission checks — worth deliberately testing with two accounts)
   - Resume builder (PDF export — check the actual PDF opens and looks right)
   - Smart scheduler, Friend streaks, Custom dashboard (the most novel logic — worth the closest look)
5. **Run `npm run lint`** yourself — this never got a clean pass in the build sandbox (eslint hung every time), so it's unverified.
6. **Decide on the two documented simplifications** before shipping to real users:
   - Forum voting (blunt increment, no repeat-vote guard) — worth a real per-user vote ledger if this ships broadly.
   - Dashboard Agenda/Subjects now render full-width instead of side-by-side — cosmetic, easy to revisit if you want the 2-column layout back for whichever pair of widgets ends up adjacent.
7. **Only after that — consider more features.** The original v2+ list (all 15 items Sike gave) is now fully built; anything past this is new scope, not backlog cleanup.

Everything above is written down in more granular form in `docs/project-space/FEATURES.md`, with a per-feature note on exactly what's unmigrated and why.
