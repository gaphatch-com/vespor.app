# Features Registry

Every feature and its journey: **requested → planned → built → shipped**. Scope authority is the PRD; this tracks status + history.

**Status:** ⬜ To do · 🔄 Doing · 👀 Review · ✅ Done (built) · 🚀 Shipped (live in prod) · ⛔ Blocked
_Last updated: 2026-07-28._

---

## MVP feature set (target 2026-07-06)

| ID | Feature | Area | Status | Planned | Shipped | Ref |
|---|---|---|---|---|---|---|
| FEAT-001 | Auth + onboarding wizard | frontend/backend | 🚀 Shipped | Sprint 1 | 2026-07-03 | streams added a 5th step (#38); **grew to 9 steps on 2026-07-28** — it now provisions the account (grade scale, attendance rule, term, subjects, timetable) instead of only recording demographics, and the college is typed rather than picked from a seeded list. BUG-037/038, DEC-037/038 |
| FEAT-002 | App shell (Sidebar / TopBar / dashboard layout) | frontend | 🚀 Shipped | Sprint 1 | — | |
| FEAT-003 | Dashboard (stats, streak, mastery, weekly chart, task widget) | frontend | 🚀 Shipped | Sprint 2 | — | |
| FEAT-004 | Subjects — CRUD + free-tier 5-subject gate + detail page | frontend/backend | 🚀 Shipped | Sprint 2 | — | |
| FEAT-005 | Notes (TipTap rich editor) | frontend/backend | 🚀 Shipped | Sprint 2 | — | |
| FEAT-006 | Files (Supabase Storage upload) | frontend/backend | 🚀 Shipped | Sprint 2 | — | ownership check #25 |
| FEAT-007 | Tasks tracker | frontend/backend | 🚀 Shipped | Sprint 2 | — | |
| FEAT-008 | ⭐ Attendance + bunk calculator | frontend/backend | 🚀 Shipped | Sprint 3 | — | |
| FEAT-009 | ⭐ AI study tools — flashcards, quiz, explainer, mindmap, chat | frontend/backend/ai | 🚀 Shipped | Sprint 3 | 2026-07-04 | provider now DeepSeek (#43) |
| FEAT-010 | Stripe billing (checkout, portal, webhook, plan-gate) | backend | ✅ Done (guarded) | Sprint 4 | — | needs live keys |
| FEAT-011 | Landing + pricing + contact + settings pages | frontend | 🚀 Shipped | Sprint 5 | — | |
| FEAT-012 | Native mobile apps (SwiftUI iOS + Kotlin/Compose Android) | mobile-native | ✅ Done | Sprint 5 | — | Capacitor removed Jul 9 |

## Beta feature set (target 2026-08-01)

| ID | Feature | Area | Status | Planned | Shipped | Ref |
|---|---|---|---|---|---|---|
| FEAT-013 | Community library (browse, search, university filter, Pro upload) | frontend/backend | 🚀 Shipped | Sprint 4 | 2026-07-03 | streams filter added #36 |
| FEAT-014 | Razorpay (India/UPI) billing | backend | ✅ Done (guarded) | Sprint 4 | — | ⛔ awaiting account approval + keys |
| FEAT-015 | ⭐ WhatsApp bot (link/help/save/ask/bunk) | backend | ✅ Done (guarded) — **moved to v1.1** | Sprint 4 | — | ⛔ awaiting Meta approval + keys; DB verifyCode fields. **Not in v1** (DEC-041, 2026-07-28) — Meta Business verification cannot complete before Aug 1. Public-site copy corrected the same day so the bot is no longer advertised as shipped (BUG-043, `2431b8c`); `/features` keeps it behind a "Coming next" badge. |
| FEAT-015a | ⭐ Telegram bot (universal channel, free + Pro) | backend | ✅ Done (guarded) — **moved to v1.1** | 2026-07-14 | — | Built `1e2f0f9`-era (DEC-017); needs a bot token + a public webhook. **Not in v1** (DEC-041). Was listed as a **Free-tier perk** on `/pricing` while returning 503 — removed 2026-07-28 (BUG-043). Supersedes the Telegram half of the FEAT-106 backlog row. |
| FEAT-016 | Resend emails (welcome/upgrade/digest + cron) | backend | ✅ Done (guarded) | Sprint 5 | — | needs key + domain + CRON_SECRET |
| FEAT-017 | Monitoring — Sentry + PostHog | infra | ✅ Done (guarded) | Sprint 5 | — | needs DSNs/keys |
| FEAT-018 | ⭐ Habit tracker (daily habit CRUD, SRS-style repeats) | frontend/backend | 🚀 Shipped | Post-Beta | 2026-07-28 | Merged PR #164 (`bb7ecc8`); undoneHabits in digest (all 3 renders); 61 tables RLS'd on prod |

## Ported from the v1 rethink (2026-07-27, branch `feat/v1-port`)

Source and provenance: `docs/v1-rethink/README.md`. Built and green on lint + build + `prisma validate`; **migrations generated but not yet applied to production**, so these are ✅ Done rather than 🚀 Shipped.

| ID | Feature | Area | Status | Requested | Shipped | Ref |
|---|---|---|---|---|---|---|
| FEAT-044 | **Marks & CGPA** — `Assessment` + `SubjectResult` + `Semester`, `/marks`, internal/external (CIE/SEE) columns, inline mark entry, final-grade picker with an internals-based suggestion, per-subject CGPA exclusion | frontend/backend/database | ✅ Done | 2026-07-27 | — | DEC-032/033; `lib/marks.ts` |
| FEAT-045 | **Multi-country grade scales** — `GradeScale`/`GradeScaleEntry`, 6 seeded system scales (IN 10-point, US 4.0, CA 4.3, DE inverted 5.0, UK classification, percentage), country defaults, scale snapshotted per result | backend/database | ✅ Done | 2026-07-27 | — | `lib/grade-scales.ts`; seed |
| FEAT-046 | **CSV marks import** — two-phase with a mandatory preview; header aliasing, subject matching that rejects ambiguity, per-row reasons; commit re-parses server-side | frontend/backend | ✅ Done | 2026-07-27 | — | DEC-034; `lib/import-marks.ts`, `lib/csv.ts` |
| FEAT-047 | **Session-backed attendance** — sessions generated from `ClassSlot`, unmarked ≠ absent, `EXCUSED`, cancelled classes excluded, catch-up strip, tick strip, status bands + margin sentence | frontend/backend/database | ✅ Done | 2026-07-27 | — | DEC-030/031; `lib/sessions.ts` |
| FEAT-048 | **Daily briefing (digest v2)** — hourly timezone-aware cron, `NotificationPref` + `PushToken`, `/digest` screen, settings panel, one payload rendered to email/text/push | frontend/backend/database | ✅ Done | 2026-07-27 | — | DEC-035; supersedes the nightly task-digest |
| FEAT-049 | **Command palette + global search** — `/api/search` across subjects/tasks/notes/assessments/files, arrow-key navigation, topbar affordance | frontend/backend | ✅ Done | 2026-07-27 | — | DEC-036; no `cmdk` dependency |

## Recently shipped (this cycle, 2026-07-17)

| ID | Feature | Area | Status | Requested | Shipped | Ref |
|---|---|---|---|---|---|---|
| FEAT-050 | **Kinso-style Join CTA component** — new `components/landing/join-cta.tsx` floating counter card. Displays "Join / N / others on the waitlist" (comma-formatted, live-updated every 30s). Placed on landing hero. | frontend | 🚀 Shipped | 2026-07-16 | 2026-07-17 | `3b6ea18` |
| FEAT-051 | **Hideable sidebar (desktop)** — new PanelLeft toggle in topbar; desktop sidebar now collapses/expands. User preference persisted via Zustand `skipHydration` to avoid hydration mismatch. New shared `components/layout/app-shell.tsx` for dashboard sidebar state + layout delegation. | frontend | 🚀 Shipped | 2026-07-16 | 2026-07-17 | `3b6ea18` |
| FEAT-052 | **Landing hero simplified** — Join CTA stack moved directly under buttons; "Launching soon · Early access · N already in line" microcopy removed. Final CTA now headline + Join button only. Deployed `dpl_4uTfhD4BNHUU9YsSd2W7P8aqheeN`. | frontend | 🚀 Shipped | 2026-07-16 | 2026-07-17 | `f38afc9` |
| FEAT-053 | **Launch-countdown mobile fix** — digit tiles resized for 375px viewport (removed 21px overflow); verified via Playwright mobile screenshots. | frontend | 🚀 Shipped | 2026-07-16 | 2026-07-17 | `e43a183` |
| FEAT-054 | **Compact LaunchCountdown variant** — new compact countdown component placed under landing hero Join stack AND under the waitlist join card for consistency. | frontend | 🚀 Shipped | 2026-07-17 | 2026-07-17 | `9b71d84` |
| FEAT-055 | **Live-pulse counter on Join CTA** — `JoinCta` number now pulses with opacity+scale loop animation (reduced-motion gated); polling interval improved from 30s → **10s** for more live feel. Deployed `dpl_6fc17FzM5PJVErCpumKwfipFBJ5E`. | frontend | 🚀 Shipped | 2026-07-17 | 2026-07-17 | `9b71d84` |
| FEAT-056 | **Landing hero countdown centered** — countdown tiles shifted from left-aligned to center-aligned under the Join stack for visual balance. Mobile (375px) + desktop (1440px) verified via Playwright; 0px horizontal overflow on both. | frontend | 🚀 Shipped | 2026-07-17 | 2026-07-17 | `c3019f2` |

## Recently shipped (prior cycle, 2026-07-16)

| ID | Feature | Area | Status | Requested | Shipped | Ref |
|---|---|---|---|---|---|---|
| FEAT-044 | **"Ember" design system — final cross-platform language** (dark-orange premium: warm near-black #121009 + burnt-orange hsl(14 68% 46%), Space Grotesk + DM Sans, `.ember-glow` signature in 3 places, kinso.ai-register landing). Supersedes "Warm Paper", "Control Room", Linear-register passes. | frontend | 🚀 Shipped | 2026-07-16 | 2026-07-16 | `fdd348e` |
| FEAT-045 | **Waitlist live-count endpoint + shared counter component** — public `GET /api/waitlist`; 30s polling on landing hero + eyebrow; `WaitlistCount` component. | frontend/backend | 🚀 Shipped | 2026-07-16 | 2026-07-16 | `39c1e6c` |
| FEAT-046 | **Waitlist page rebuild (kinso-style)** — Typeform single-question form; floating glass island header; stream+college fields optional in API (removed from UI). | frontend | 🚀 Shipped | 2026-07-16 | 2026-07-16 | `39c1e6c` |
| FEAT-047 | **Floating header pattern on landing** — extracted `components/landing/marketing-page.tsx` shared by `/` + `/landing` (latter no longer redirects); `/landing` now live. | frontend | 🚀 Shipped | 2026-07-16 | 2026-07-16 | `39c1e6c` |
| FEAT-048 | **Launch-countdown mobile fix** — digit tiles resized for 375px viewport (removed 21px overflow); verified via Playwright mobile screenshots. | frontend | 🚀 Shipped | 2026-07-16 | 2026-07-16 | (in working tree) |
| FEAT-049 | **Waitlist queue-position base offset** — `WAITLIST_BASE=9268` applied to both GET count and POST queue-position so landing hero, eyebrow, and success card all agree. | frontend | 🚀 Shipped | 2026-07-16 | 2026-07-16 | (in working tree) |

## Recently shipped (prior cycle)

| ID | Feature | Area | Status | Requested | Shipped | Ref |
|---|---|---|---|---|---|---|
| FEAT-018 | Pre-launch waitlist page + landing CTA swap | frontend | 🚀 Shipped | 2026-07-03 | 2026-07-03 | #30 |
| FEAT-019 | Founder/admin dashboard (waitlist, usage, sales pipeline) | frontend/backend | 🚀 Shipped | 2026-07-03 | 2026-07-03 | #32 |
| FEAT-020 | ⭐ Student streams — Engineering/Medical modes (4-PR stack) | full-stack | 🚀 Shipped | 2026-07-03 | 2026-07-04 | #34 · #38 · #36 · #37 |
| FEAT-020a | └ StudentStream enum + profile/community columns + plumbing | database/backend | 🚀 Shipped | — | 2026-07-03 | #34 |
| FEAT-020b | └ Onboarding stream step + settings stream selector | frontend | 🚀 Shipped | — | 2026-07-04 | #38 |
| FEAT-020c | └ Community stream stamping + filter + badge | frontend/backend | 🚀 Shipped | — | 2026-07-04 | #36 |
| FEAT-020d | └ Stream-aware AI personas (all 5 AI routes) | ai | 🚀 Shipped | — | 2026-07-04 | #37 |
| FEAT-021 | Admin → Clerk email allowlist (dropped shared password) | backend | 🚀 Shipped | 2026-07-04 | 2026-07-04 | #39 |
| FEAT-022 | AI provider swap NVIDIA → DeepSeek (+ 45s timeout guard, logging) | ai | 🚀 Shipped | 2026-07-04 | 2026-07-04 | #43 · #42 · #41 |
| FEAT-023 | Native Android app (Kotlin/Compose, core-surface parity with iOS) | android-native | 🚀 Shipped | 2026-07-09 | 2026-07-09 | `ef55ea0` |
| FEAT-024 | Perf pass: API cache headers, auth cache, batch attendance endpoint, composite DB indexes, iOS response cache | frontend/backend/mobile-native | 🚀 Shipped | 2026-07-09 | 2026-07-09 | `6d8ef9a` |
| FEAT-025 | Public About page content + cross-platform design brief | docs | ✅ Done | 2026-07-09 | 2026-07-09 | `66f30a2` |
| FEAT-026 | Capacitor `mobile/` app removed (superseded by native iOS + Android) | mobile | 🚀 Shipped | 2026-07-09 | 2026-07-09 | `8e983e7` |
| FEAT-027 | **Vespor rebrand — all 7 phases** (web UI, email/WhatsApp, domain strings, npm packages, docs sweep, mobile rename iOS+Android, final sweep) | repo-wide | 🚀 Shipped | 2026-07-10 | 2026-07-10 | `548fe0f`–`f9068b6` |
| FEAT-028 | **vespor.app domain live** — DNS, SSL, primary URL migrated to https://vespor.app | infra/deploy | 🚀 Shipped | 2026-07-10 | 2026-07-10 | `d001a71` |
| FEAT-029 | **Waitlist animation layer** — full orchestration (staggered page load, split-flap digit reveal, tear/drop transition, micro-interactions on stream picker + inputs, ambient counter-notice texture). All animation gated by `prefers-reduced-motion`. Builds on the queue-token aesthetic from FEAT-030. | frontend | 🚀 Shipped | 2026-07-14 | 2026-07-14 | `0477000` |
| FEAT-030 | **Searchable college dropdown + nationwide universities registry** — replaced free-text college field with `ComboBox` picker over 65 Indian universities (expanded from 20), backed by `/api/universities`. Top matches on focus, filters as you type, falls back to free text if offline. Covers deep Karnataka + all underrepresented states + all major IITs/NITs. | frontend/database | 🚀 Shipped | 2026-07-14 | 2026-07-14 | `4734916` · `0b0da9c` |
| FEAT-031 | **"Warm Paper" design system — cross-platform unified language** — new `globals.css` tokens (cream #FAF9F5 / warm-charcoal #1F1E1D surfaces, coral #C96442 primary, 6-color subject palette), display font swapped Manrope → **Fraunces** serif, new `.warm-shadow`/`.pressable`/`.tilt-hover` utilities | frontend | 🔄 Doing | 2026-07-14 | — | WIP (in working tree) |
| FEAT-032 | **Floating capsule mobile bottom-nav with center AI sparkle button** — mirror iOS nav pattern; framer-motion page transitions | frontend | 🔄 Doing | 2026-07-14 | — | WIP: `components/layout/bottom-nav.tsx`, `page-transition.tsx` |
| FEAT-033 | **Focus timer (Pomodoro)** — `/focus` page, logs `StudySession` model (userId, minutes, date), confetti burst on completion | frontend/backend | 🔄 Doing | 2026-07-14 | — | WIP: `StudySession` model added to schema, `/focus` page + `study-sessions` API routes |
| FEAT-034 | **SRS flashcard review system** — `Flashcard` extended with `dueDate`, `intervalDays`, `ease`, `reps`; SM-2 grading via new `lib/srs.ts`; `/review` page for cross-deck review | frontend/backend | 🔄 Doing | 2026-07-14 | — | WIP: SRS fields in schema, `/flashcards/review` + `/flashcards/[id]/review` routes, `lib/srs.ts`, `/review` page |
| FEAT-035 | **Study heatmap** — 15-week dataviz on dashboard showing daily study minutes; coral ramp visualization | frontend/backend | 🔄 Doing | 2026-07-14 | — | WIP: heatmap component, data derived from `StudySession` |
| FEAT-036 | **Mastery rings** — per-subject mastery score + ring visualization on dashboard + subject cards | frontend/backend | 🔄 Doing | 2026-07-14 | — | WIP: `shared/mastery-ring.tsx` component |
| FEAT-037 | **Subject modules + lessons** — course structure CRUD; `/modules` + `/lessons` pages; cheat sheet (KaTeX formulas); progress bars in subject detail | frontend/backend | 🔄 Doing | 2026-07-14 | — | WIP: `Module`, `Lesson`, `Formula` models; API routes; subject-detail integration |
| FEAT-038 | **Weekly timetable UI** — `/timetable` grid CRUD for personal `ClassSlot` per subject (distinct from Course layer `TimetableSlot`) | frontend/backend | 🔄 Doing | 2026-07-14 | — | WIP: `ClassSlot` model in schema, `class-slots` API routes, `/timetable` page + components |
| FEAT-039 | **Planner + weakness radar** — derive daily plan from tasks + SRS-due + attendance; recharts radar chart per `dataviz` skill | frontend/backend | 🔄 Doing | 2026-07-14 | — | WIP: `/planner` page + `components/planner/` (radar chart logic + KPI derivation) |
| FEAT-040 | **Reference toolbox** — `/toolbox` page with ASCII/Big-O/resistor/SI-prefixes/unit-converter (pure frontend, zero schema) | frontend | 🔄 Doing | 2026-07-14 | — | WIP: `/toolbox` page + `components/toolbox/` helpers |
| FEAT-041 | **AI chat entity-creation actions** — `/api/ai/chat/action` intent detection for subject/task/note creation; `components/ai/action-confirm.tsx` confirm-to-create UI | frontend/backend/ai | 🔄 Doing | 2026-07-14 | — | WIP: new API route, confirmation dialog component |
| FEAT-042 | **Note checklists** — enable TipTap `TaskList` extension in rich-text editor | frontend | 🔄 Doing | 2026-07-14 | — | WIP: `@tiptap/extension-task-list`, `@tiptap/extension-task-item` added to deps |
| FEAT-043 | **New dependencies for redesign phase** — `framer-motion`, `katex`, `canvas-confetti`, `@tiptap/extension-task-list`, `@tiptap/extension-task-item` | frontend | 🔄 Doing | 2026-07-14 | — | WIP: added to `frontend/package.json` |

## Backlog / post-Beta (Phase 2+ — schema already supports)

| ID | Feature | Status | Notes |
|---|---|---|---|
| FEAT-100 | Lecture recording + Whisper transcription | ⬜ To do | tables exist |
| FEAT-101 | PYQ (past-year-question) intelligence | ⬜ To do | |
| FEAT-102 | Screenshot OCR | ⬜ To do | |
| FEAT-103 | AI tutor / RAG over own material | ⬜ To do | pgvector ready. Sike's "AI study assistant" (2026-07-28 v2 list) maps here — chat/flashcards/quiz/explainer already ship in v1; this row is the RAG-over-your-own-notes upgrade. |
| FEAT-104 | Commerce stream mode (currently reserved/disabled) | ⬜ To do | enum value exists; UI disabled |
| FEAT-105 | Teacher mode · Institution mode | ⬜ To do | tables exist |
| FEAT-106 | Gamification | ⬜ To do | The Telegram bot half of this row is obsolete — it was **built** on 2026-07-14 and now tracks as **FEAT-015a**, deferred to **v1.1** (DEC-041). Sike's "Badges / achievements" and "Points / leaderboard" (2026-07-28 v2 list) both fold into this row. |
| FEAT-107 | Expenses tracker — log spend, weekly/monthly bar chart + category pie chart, AI spend summary | ✅ Done (unmigrated) | Built 2026-07-28 on `feat/expenses`: `Expense` model, `/api/expenses` CRUD + `/summary`, `/api/ai/expenses/summarize` (DeepSeek), `/expenses` page. Schema not yet migrated to any real DB (no credentials in build sandbox) — needs `npm run db:migrate` + `sync:schema` before merge. |
| FEAT-108 | Smart schedule optimizer | ✅ Done (unmigrated) | Built 2026-07-29 on `feat/smart-scheduler`: `ScheduleBlock` model (GENERATED vs MANUAL source) + a pure heuristic in `lib/schedule-optimizer.ts` — computes free windows between a day's `ClassSlot`s, ranks open `Task`s by urgency (priority + due-date proximity + how weak the task's subject mastery is, via the existing `Subject.masteryScore`), and drops them into free windows as timed blocks; falls back to "deep work on your weakest subject" filler blocks once tasks run out. `/api/schedule` (+ `/[id]`) for manual CRUD + complete-toggle, `/api/schedule/generate` runs the optimizer for one day (regenerate only ever replaces GENERATED blocks, never MANUAL ones). `/schedule` page: day-by-day timeline merging fixed class slots with schedule blocks, Generate button, Add-block dialog. Distinct from the existing Planner ("Today's plan"), which only ranks what's due — this places actual timed blocks. Extras beyond a bare optimizer: (1) weak-subject-aware ranking reusing `masteryScore` rather than only due-date/priority, (2) manual blocks living alongside generated ones in the same timeline, (3) non-destructive regenerate. Verified with a real `tsc --noEmit` pass — caught and fixed one genuine bug (a `[...map.entries()]` spread needing `Array.from`, same class of issue as the FEAT-107 Expenses fix); all remaining errors trace to the single expected gap (Prisma client predates `ScheduleBlock`). Not migrated — no DB credentials in the build sandbox. |
| FEAT-109 | Share notes directly with classmates (peer-to-peer, not public) | ✅ Done (unmigrated) | Built 2026-07-29 on `feat/note-sharing`: `NoteShare` model — one row per share, either a direct classmate (by email lookup) or a whole study group (reuses the existing `StudyGroup`/`GroupMember` schema from FEAT-110), view-only (no edit/collab tier — that's real-time-editing territory). `/api/notes/[id]/share` (+ `/[shareId]`) for the owner to add/list/revoke shares, `/api/shared-notes` (+ `/[id]`) for the recipient side — permission-checked against direct shares OR group membership. `NoteEditor` gained an `editable` prop (defaults true) so the same TipTap component renders read-only for shared notes without a second implementation. New `/shared-notes` list + read-only detail page, a "Share" button + dialog on the existing note editor page, nav entry. Verified clean with a real `tsc --noEmit` pass — all errors trace to the single expected gap (Prisma client predates `NoteShare` until `npx prisma generate` runs); no separate logic bugs found. Not migrated — no DB credentials in the build sandbox. |
| FEAT-110 | Class group chat / forum | ✅ Done (unmigrated) | Built 2026-07-28 on `feat/forum-groups`: reused existing `ForumPost`/`ForumReply`/`StudyGroup`/`GroupMember` schema (previously unused — no API/UI touched it) + a new `GroupMessage` model for polling-based (4s interval, no websockets) in-group chat. `/api/forum` (+ `/[id]`, `/[id]/replies`, `/[id]/vote`) and `/api/study-groups` (+ `/[id]`, `/[id]/join`, `/[id]/messages`), `/forum` page with Q&A + Study groups tabs. Known gaps: vote is a blunt increment (no per-user vote ledger, so repeat-voting isn't blocked), replies can't be deleted or marked "accepted" yet despite the schema supporting it. Not migrated — no DB credentials in the build sandbox. |
| FEAT-111 | Friend streak comparison | ✅ Done (unmigrated) | Built 2026-07-29 on `feat/friend-streaks`: `Friendship` model — the minimal social graph this needed (requester/addressee, PENDING/ACCEPTED), scoped to streak comparison only rather than a general friends feature. Compares each `User.streak` field already used for the study-streak heatmap, not a new streak concept. `/api/friends` (list accepted + pending in/out), `/api/friends/request` (by email), `/api/friends/[id]/accept`, `/api/friends/[id]` (decline/cancel/unfriend). `/friends` page: add-by-email, pending requests, and a leaderboard (`lib/streak-compare.ts`, pure ranking). Extras beyond a bare comparison: (1) mutual-request auto-accept — sending a request to someone who already requested you accepts immediately instead of creating a mirrored duplicate, (2) a "closest rival" callout (the friend nearest to overtaking you), (3) per-friend delta-vs-you badges (+N ahead / N behind / tied) alongside standard competition ranking (ties share a rank). Verified with a real `tsc --noEmit` pass — all errors trace to the single expected gap (Prisma client predates `Friendship`), same cascade pattern as prior features; no separate logic bugs found. Not migrated — no DB credentials in the build sandbox. |
| FEAT-112 | Internship / placement tracker | ✅ Done (unmigrated) | Built 2026-07-29 on `feat/placement-tracker`: `ApplicationStage` enum + `InternshipApplication` model (company, role, stage, applied date, deadline, location, job URL, notes, per-stage `order`), `/api/internship-applications` (+ `/[id]`) CRUD with per-stage order auto-increment on create. `/placements` page: drag-and-drop Kanban board (`application-board.tsx`, mirrors the existing `task-board.tsx` native-HTML5-DnD pattern) with 6 visible columns (Wishlist/Applied/OA/Interview/Offer/Rejected); Withdrawn is deliberately not a column — it's an edit-only end state, reachable from the add/edit dialog (`application-dialog.tsx`). Verified clean with a real `tsc --noEmit` pass except the expected gap: the Prisma client predates this model until `npx prisma generate` is run. Not migrated — no DB credentials in the build sandbox. |
| FEAT-113 | Resume builder | ✅ Done (unmigrated) | Built 2026-07-29 on `feat/resume-builder`: `ResumeProfile`/`ResumeEducation`/`ResumeExperience`/`ResumeProject` models, `/api/resume/*` CRUD, `/resume` page. Pulls Skill/Certification (FEAT-114) in at export time rather than duplicating them. PDF export via `@react-pdf/renderer` (new dependency — not yet `npm install`ed) renders a single-column, ATS-safe PDF (real selectable text, no tables/images) server-side; no LaTeX involved per 2026-07-29 decision (server has no LaTeX toolchain, and an in-browser WASM engine couldn't be verified in the build sandbox). Verified clean with tsc except the expected gaps: `@react-pdf/renderer` isn't installed yet and the Prisma client predates these 4 models — both resolve on the next `npm install` / `npx prisma generate`. |
| FEAT-114 | Skills / certifications log | ✅ Done (unmigrated) | Built 2026-07-29 on `feat/skills-certs`: `Skill` (name + level enum, unique per user) and `Certification` (issuer, issue/expiry dates, credential URL) models, `/api/skills` (+ `/[id]`) and `/api/certifications` (+ `/[id]`), `/skills` page — skill chips with an inline level picker, certifications list with a derived valid/expiring/expired status (`lib/certifications.ts`). Not migrated — no DB credentials in the build sandbox. |
| FEAT-115 | Per-subject resource links | ✅ Done (unmigrated) | Built 2026-07-28 on `feat/resource-links`: `ResourceLink` model, `/api/resource-links` (+ `/[id]`) CRUD, UI panel on the subject detail page. Verified clean with a real `tsc --noEmit` pass. Not migrated — no DB credentials in the build sandbox. |
| FEAT-116 | Library due-date tracker | ✅ Done (unmigrated) | Built 2026-07-29 on `feat/library-tracker`: `LibraryItemStatus` enum (Wishlist/Borrowed/Returned/Lost) + `LibraryItem` model, `/api/library-items` (+ `/[id]`) CRUD. Added 3 extras beyond a bare due-date list: (1) a Wishlist stage for books you plan to borrow next, (2) one-click Renew (extends due date 14 days, tracks `renewalCount`, soft-warns past the typical 2-renewal library policy without hard-blocking it), (3) a per-book + total estimated-fine calculator (`lib/library-items.ts`, pure functions, unit-testable) driven by an optional per-day fine rate. `/library` page: Borrowed section sorted overdue-first, Want-to-borrow section, collapsible History; summary cards for borrowed count, overdue count, total estimated fines. Verified clean with a real `tsc --noEmit` pass — caught and fixed one genuine bug (an update-input type didn't allow `null` for clearing author/library/notes) before this landed clean. Only expected gap: Prisma client predates this model until `npx prisma generate` runs. Not migrated — no DB credentials in the build sandbox. |
| FEAT-117 | Custom dashboard / widget layout | ⬜ To do | New, requested 2026-07-28. Depends on existing Dashboard (FEAT-003); needs a persisted layout model per user. |

> **Note on Sike's 2026-07-28 v2 list:** two of the fifteen requested items are **already shipped in v1**, not v2 — "Flashcards / spaced repetition" (§5 of `VERSION_CHECKLIST.md`, built as FEAT-034) and "Revision planner" (the existing Planner, also §5). Confirm whether the intent was a v2-specific evolution of either (e.g. smarter revision scheduling — see FEAT-108) or if they were listed by mistake.
