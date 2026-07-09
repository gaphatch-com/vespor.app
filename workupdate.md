# Scholr — Work Update Log (for the Ops Google Sheet)

**Every unit of work done on this project, categorized by area, with exactly the
columns Sumayya needs to copy into a Google Sheet** — one tab per section below,
one row per row. Covers the full history: 2026-06-28 (`4b6ab14`, the very first
commit) through 2026-07-10 (today).

> **📋 For Sumayya — how to use this file**
> 1. **Recreate each section below as its own tab** in the ops Google Sheet (e.g. "Bugs Found & Fixed," "Web App Features," "Mobile Apps," "Docs & Decisions" …). The bold column headers under each section are your sheet's header row — copy them exactly.
> 2. **One row in this file = one row in your sheet.** Copy Date/Day/Time/What/Where/Why/By/Ref straight across.
> 3. **This file must always match reality.** Every time anything in the project is **added, changed, updated, or deleted** — a feature ships, a bug is found or fixed, a doc changes, a decision is made — a new row goes here *and* into your sheet, the same day. If you ever find this file behind what's actually in the repo, flag it — it means someone forgot to log a change.
> 4. **Column meaning**, same for every section:
>    - **Date** — `YYYY-MM-DD` it happened.
>    - **Day** — day of the week (helps spot patterns, e.g. weekend work).
>    - **Time** — when that day (24h, local).
>    - **What (Added/Changed/Fixed/Removed)** — the one-line summary; the bold tag tells you which of the four it was.
>    - **Where** — which part of the product/repo (frontend, backend, database, AI, mobile-native, android-native, docs, etc.).
>    - **Why** — the reason it happened (bug found, feature requested, founder decision, security finding, etc.).
>    - **By** — who did it. Almost everything in this project is pair-programmed: **Mohammad Nisham** (founder) working with **Claude** (an AI pair-programmer, various model versions across sessions — Opus 4.8, Fable 5, Sonnet 5). Noted as "Nisham + Claude" unless a row says otherwise.
>    - **Ref** — the git commit hash (and PR number if one exists) so anyone can look up the exact change with `git show <hash>`.
> 5. **Severity/Status columns** (bugs section only) follow the same legend as `docs/team/sumayya/BUG_LOG.md` and `docs/project-space/BUGS.md`: severity 🔴 Blocker · 🟠 Major · 🟡 Minor; status 🆕 Open · 🔧 In progress · ✅ Fixed · ↩️ Reopened.
> 6. **Need the exact commit date/time, push/merge status, review status, or the precise files/folders touched for any row?** Every row's **Ref** column has a commit hash — look it up in the **Appendix** at the bottom of this file, which has one row per commit with exactly that detail (committed date/day/time, pushed-or-merged status, whether it was reviewed, and every file/folder it touched).

---

## Section 1 — Foundation, Scaffold & Repo Setup

**Date | Day | Time | What (Added/Changed/Fixed/Removed) | Where | Why | By | Ref**

| Date | Day | Time | What | Where | Why | By | Ref |
|---|---|---|---|---|---|---|---|
| 2026-06-28 | Sun | 16:54 | **Added** Next.js 14 scaffold — App Router, TypeScript, `src/` dir, Tailwind, shadcn/ui (12 components) themed to MD3 tokens, Manrope+Inter fonts, light/dark theme vars | frontend (whole app) | Day 1 of the build — every later feature needs this foundation | Nisham + Claude Opus 4.8 | `4b6ab14` |
| 2026-06-28 | Sun | 17:05 | **Added** `CLAUDE.md` (repo guide for AI coding sessions); ticked Day 1 done in `BUILD_PLAN.md` | docs | So every future session has working conventions from day one | Nisham + Claude | `934ff50` |
| 2026-06-28 | Sun | 17:24 | **Added** full `README.md`, proprietary `LICENSE`, GitHub Actions CI (lint/typecheck/build), PR + issue templates, `SECURITY.md`, `CONTRIBUTING.md` | repo root, CI | Professional repo hygiene before real feature work | Nisham + Claude | `ea90e30` |
| 2026-06-28 | Sun | 17:37 | **Added** full 44-model `schema.prisma` (5 core + 27 student + 8 teacher/Phase-2 + 4 institution), pgvector support, seed of 20 Indian universities, RLS policy file, storage policy file | database | The DB schema everything else depends on | Nisham + Claude | `9713836` |
| 2026-06-28 | Sun | 17:43 | **Added** Clerk auth scaffold — middleware, sign-in/up pages, webhook → DB user sync, `use-user` hook | frontend, auth | Auth is needed before any user-owned feature | Nisham + Claude | `2667413` |
| 2026-06-28 | Sun | 17:48 | **Added** `docs/KEYS_NEEDED.md` — prioritized credential checklist | docs | So slow-approval services (WhatsApp, Razorpay) get started early | Nisham + Claude | `4c5c3280` |
| 2026-06-28 | Sun | 17:50 | **Changed** reformatted `KEYS_NEEDED.md` with clearer tables | docs | Readability only | Nisham + Claude | `f2aa60f` |
| 2026-06-28 | Sun | 19:35 | **Changed** reset project timeline to MVP Jul 6 / Beta Aug 3 (was Jul 31) | docs (planning) | Founder-stated dates that day (business decision) | Nisham | `dbc4de3` |
| 2026-06-28 | Sun | 19:49 | **Added** `docs/EXECUTION_PLAN.md` — phased MVP (M0–M7) + Beta (B1–B8) plan | docs | Needed a single live plan to build against | Nisham + Claude | `e38c4fe` |
| 2026-06-28 | Sun | 20:39 | **Added** app shell (Sidebar/TopBar/dashboard layout) + 4-step onboarding wizard, built offline (no service keys yet) | frontend | M1 milestone | Nisham + Claude | `7d6b2d5` |
| 2026-06-29 | Mon | 00:06 | **Added** `INVESTOR_OVERVIEW.md`, `TEAM_OVERVIEW.md`, docs index `README.md` | docs | Needed investor + team-facing orientation docs | Nisham + Claude | `9261695` |
| 2026-06-29 | Mon | 16:45 | **Changed** restructured the whole repo into an npm-workspaces monorepo (`frontend/`, `backend/`, `database/`, `ai/`); rewrote CI for the monorepo; added CodeQL/gitleaks/Dependabot/security headers; set up the PWA; wrote every per-person team doc folder + toolkits; added onboarding/codebase-map/investor/product/market/legal docs | whole repo | Needed to separate concerns before the codebase grew further | Nisham + Claude | `b3c8dd0` |
| 2026-06-30 | Tue | 00:49 | **Changed** made `frontend/` deployable standalone on Vercel (schema copy + sync script) | deploy, frontend | First live deploy needed a self-contained build | Nisham + Claude | `98ea11a` |
| 2026-07-01 | Wed | 10:27 | **Changed** logged Supabase connected + first deploy live; Clerk keys flagged as next step | docs | Status tracking | Nisham + Claude | `a8a537d` |

---

## Section 2 — Web App Core Features (Frontend + Backend)

| Date | Day | Time | What | Where | Why | By | Ref |
|---|---|---|---|---|---|---|---|
| 2026-06-29 | Mon | 16:55 | **Added** dashboard (live stats, weekly chart, mastery widget) + subject library CRUD | frontend, backend | M2 milestone | Nisham + Claude | `5306a40` |
| 2026-07-01 | Wed | 10:39 | **Added** auto-provisioning of the DB user row from Clerk on first access (fallback if the webhook hasn't landed yet) | backend, auth | Fixed a 404-right-after-signup race; also — Clerk keys wired in, auth went live for the first time | Nisham + Claude | `3ac2dbd` |
| 2026-07-01 | Wed | 11:03 | **Added** task tracker (CRUD, priority, overdue) **and** attendance + **bunk calculator ⭐** (the flagship feature) | frontend, backend | M3/M4 milestones | Nisham + Claude | `8da0620` |
| 2026-07-01 | Wed | 11:08 | **Added** investor-quality landing page (hero, features, pricing, testimonials) | frontend | M7 milestone | Nisham + Claude | `d7ef81c` |
| 2026-07-01 | Wed | 11:18 | **Added** notes (TipTap rich editor, autosave) and file upload (Supabase Storage, plan-based size limits) | frontend, backend | M3 milestone | Nisham + Claude | `96a29f2` |
| 2026-07-01 | Wed | 15:29 | **Added** Settings, Community placeholder, Pricing, Contact pages (closed two dead nav links); Tasks got List/Board/Calendar views; AI got a concept explainer + mind-map generator | frontend, ai | Found feature gaps benchmarking a competitor | Nisham + Claude | `7d1135c` |
| 2026-07-01 | Wed | 15:40 | **Changed** UI "premium makeover" — animated aurora background, dark-by-default theme, circular stat rings, serif accent font | frontend (design) | Visual polish pass | Nisham + Claude | `464c2d1` |
| 2026-07-02 | Thu | 12:40 | **Added** subject detail `[id]` page (header, notes, tasks, files, attendance link) | frontend, backend | Closed an M2 scope gap | Nisham + Claude | `a3cb8e3` (#22) |
| 2026-07-02 | Thu | 12:42 | **Added** idempotent demo-seed script (Pro demo user: 5 subjects, 15 notes, 10 tasks, ~150 attendance rows, decks, quizzes, community files) + `docs/WALKTHROUGH.md` | database, docs | Needed a realistic demo account for investor/team walkthroughs | Nisham + Claude | `6bcd9ad` (#23) |
| 2026-07-03 | Fri | 12:11 | **Added** public waitlist page + landing CTA swap (behind `NEXT_PUBLIC_WAITLIST_MODE`) | frontend, backend | Founder decision (Jul 3): India-only launch, Engineering/Medical modes, Beta moved to Aug 1 — Clerk sign-up wasn't live yet so CTAs point to a waitlist instead | Nisham + Claude | `0794947` (#30) |
| 2026-07-03 | Fri | 19:37 | **Changed** marked `scholr-phi-opal.vercel.app` (the Git-connected project) canonical; fixed Vercel framework/root-dir config via API | deploy | The manually-deployed `frontend` project was drifting from the real one | Nisham + Claude | `9021b74` (#33) |

---

## Section 3 — AI

| Date | Day | Time | What | Where | Why | By | Ref |
|---|---|---|---|---|---|---|---|
| 2026-07-01 | Wed | 11:28 | **Added** AI flashcards + quiz generation (first provider: Claude Haiku), rate-limited (3/day free) | ai, backend | M5 milestone | Nisham + Claude | `de9dbe0` |
| 2026-07-01 | Wed | 11:43 | **Changed** swapped AI provider from Claude SDK to **NVIDIA NIM** (Llama 3.3 70B, free tier) | ai | Cost — NVIDIA's free tier was viable at the time | Nisham + Claude | `e2d0fca` |
| 2026-07-01 | Wed | 15:50 | **Added** streaming AI chat copilot (`/ai/chat`, Claude.ai-style UI); **changed** theme to true-black + warm coral accent | ai, frontend | Rounding out the AI suite with a chat interface | Nisham + Claude | `6c8571b` |
| 2026-07-04 | Sat | 01:46 | **Changed** added upstream (NVIDIA) error logging to AI routes | ai, backend | Production 502s weren't diagnosable from logs — pre-MVP E2E pass found the outage | Nisham + Claude | `dc916aa` (#41) |
| 2026-07-04 | Sat | 02:23 | **Fixed** AI calls had no timeout and could hang ~300s to a 504 — added a 45s abort guard | ai, backend | Bug found during the production AI outage investigation | Nisham + Claude | `c8dc2d4` (#42) |
| 2026-07-04 | Sat | 03:05 | **Changed** swapped AI provider a second time, **NVIDIA → Groq** (Llama 3.3 70B `versatile`) — current provider | ai | NVIDIA authenticated but hung on every completion, even after a key refresh; Groq is a genuine drop-in (OpenAI-compatible) | Nisham + Claude | `d01ed12` (#43) |

---

## Section 4 — Billing & Monetization

| Date | Day | Time | What | Where | Why | By | Ref |
|---|---|---|---|---|---|---|---|
| 2026-07-02 | Thu | 11:29 | **Added** Stripe billing — checkout, customer portal, signature-verified webhook, plan-gate rules; also enforced the previously-unenforced free-tier 5-subject cap | backend, billing | M6 milestone | Nisham + Claude | `9978d6d` (#11) |
| 2026-07-02 | Thu | 12:29 | **Added** Razorpay (India/UPI) billing alongside Stripe — HMAC-verified webhook | backend, billing | B2 milestone — India-first payment method | Nisham + Claude | `d1ecb25` (#17) |

---

## Section 5 — Community Library

| Date | Day | Time | What | Where | Why | By | Ref |
|---|---|---|---|---|---|---|---|
| 2026-07-02 | Thu | 12:29 | **Added** real community library (browse/upload/download, Pro-gated upload, university filter) replacing the "coming soon" placeholder | frontend, backend | B1 milestone | Nisham + Claude | `a9a74f2` (#16) |

---

## Section 6 — WhatsApp Bot ⭐

| Date | Day | Time | What | Where | Why | By | Ref |
|---|---|---|---|---|---|---|---|
| 2026-07-02 | Thu | 12:29 | **Added** WhatsApp Cloud API bot — signature-verified webhook, link/help/save/ask/bunk commands | backend, whatsapp | B3 milestone | Nisham + Claude | `ac16468` (#18) |
| 2026-07-02 | Thu | 12:29 | **Added** WhatsApp link UI + storage-usage bar in Settings | frontend | B4 milestone | Nisham + Claude | `4eb9cf6` (#19) |

---

## Section 7 — Email & Monitoring

| Date | Day | Time | What | Where | Why | By | Ref |
|---|---|---|---|---|---|---|---|
| 2026-07-02 | Thu | 12:30 | **Added** Resend transactional emails — welcome, upgrade confirmation, task-digest cron | backend, email | B6 milestone | Nisham + Claude | `b0cf1f7` (#20) |
| 2026-07-02 | Thu | 12:36 | **Added** Sentry (errors) + PostHog (analytics), both guarded/no-op until keys exist | backend, frontend, monitoring | B7 milestone | Nisham + Claude | `f1fafde` (#21) |

---

## Section 8 — Admin Dashboard

| Date | Day | Time | What | Where | Why | By | Ref |
|---|---|---|---|---|---|---|---|
| 2026-07-03 | Fri | 12:17 | **Added** founder dashboard `/admin` — waitlist stats, product usage, sales pipeline (initially password-gated) | frontend, backend | Founder needed one screen for launch metrics | Nisham + Claude | `3004889` (#32) |
| 2026-07-04 | Sat | 00:44 | **Changed** replaced the shared admin password with a **Clerk email allowlist** (`ADMIN_EMAILS`) | backend, security | Security review flagged the shared password as weak/brute-forceable | Nisham + Claude | `151650b` (#39) |

---

## Section 9 — Student Streams Feature (Engineering / Medical modes)

*One cohesive 4-PR feature stack, shipped together Jul 3.*

| Date | Day | Time | What | Where | Why | By | Ref |
|---|---|---|---|---|---|---|---|
| 2026-07-03 | Fri | 23:31 | **Added** `StudentStream` enum + `StudentProfile.stream` + `CommunityFile.stream` columns (PR 1/4 — schema foundation) | database | Founder decision: Engineering (MVP) + Medical (Beta) student modes | Nisham + Claude | `491d04d` (#34) |
| 2026-07-03 | Fri | 23:33 | **Added** onboarding stream-picker step + settings stream selector (PR 2/4) | frontend, backend | Users need to declare/change their stream | Nisham + Claude | `22c23e0` (#38) |
| 2026-07-03 | Fri | 23:34 | **Added** community file stream-stamping + stream filter + badge (PR 3/4) | frontend, backend | Community content should be filterable by stream | Nisham + Claude | `ef4950e` (#36) |
| 2026-07-03 | Fri | 23:35 | **Added** stream-aware AI personas across all 5 AI routes (PR 4/4) | ai | AI tone/examples should match the student's stream (engineering vs. medical) | Nisham + Claude | `994639c` (#37) |

---

## Section 10 — Database & Schema Changes (standalone, cross-cutting)

*Feature-specific schema changes are logged in their own section above (e.g. Streams §9, Perf §11). This section is for schema changes not tied to one feature.*

| Date | Day | Time | What | Where | Why | By | Ref |
|---|---|---|---|---|---|---|---|
| 2026-06-28 | Sun | 17:37 | **Added** the original 44-model schema — see Section 1, same commit | database | Foundational | Nisham + Claude | `9713836` |

---

## Section 11 — Performance & Infrastructure

| Date | Day | Time | What | Where | Why | By | Ref |
|---|---|---|---|---|---|---|---|
| 2026-07-09 | Thu | 02:21 | **Added** API `Cache-Control` headers on every GET route; a 5-min in-memory auth cache (skips ~95% of DB user lookups); new batch endpoint `GET /api/attendance/summary`; 4 composite DB indexes (`AttendanceRecord`, `Task`, `Subject`, `Note`); iOS `URLCache` (10MB) + in-memory response cache; a matching `useAttendanceSummary()` frontend hook | frontend, backend, database, mobile-native | Both native apps were doing N+1 attendance calls with no caching — this was the fix | Nisham + Claude | `6d8ef9a` |
| 2026-07-10 | Fri | (this session) | **Fixed** a bug in the batch endpoint above: one of its "3 parallel" queries was dead (`subjectId: { in: [] }`, always empty) while the real query ran again sequentially — defeated the parallelism and tripped a lint error | backend | Found while running `npm run lint` cold, a day after the perf commit shipped | Nisham + Claude Sonnet 5 | `785359e` |

---

## Section 12 — Mobile: Capacitor App (historical — removed 2026-07-09)

*This whole app no longer exists. Kept here for history only — do not treat any row below as current state.*

| Date | Day | Time | What | Where | Why | By | Ref |
|---|---|---|---|---|---|---|---|
| 2026-07-02 | Thu | 11:36 | **Added** Capacitor workspace scaffold (`mobile/`) for iOS + Android WebView wrappers | mobile | Cheapest way to get a mobile shell around the existing web app | Nisham + Claude | `42af3ce` (#12) |
| 2026-07-02 | Thu | 11:44 | **Added** generated native iOS (Xcode) + Android (Gradle) Capacitor shells | mobile | Needed real native projects to build/run | Nisham + Claude | `668e6ea` (#14) |
| 2026-07-04 | Sat | 01:14 | **Fixed** the WebView was pointed at a deprecated, stale deployment URL | mobile | Repointed to the canonical URL so mobile wasn't showing old code | Nisham + Claude | `aede80e` |
| 2026-07-06 | Mon | 11:04 | **Changed** repointed the WebView at the new primary MVP URL (`scholr-in.vercel.app`) | mobile | URL changed for the MVP launch | Nisham + Claude | `66b41d2` |
| 2026-07-06 | Mon | 11:14 | **Fixed** BUG-014 — app rendered blank because the WebView blocked Clerk's cross-domain auth handshake redirect | mobile | See Section 13 (Bugs Found & Fixed), BUG-014, for full detail | Nisham + Claude | `1b2c5d8` |
| 2026-07-09 | Thu | 10:23 | **Removed** the entire Capacitor `mobile/` app (iOS + Android shells) and its npm workspace entry | mobile | Superseded by the native `mobile-native/` (iOS) and `android-native/` (Android) apps, both built and verified | Nisham + Claude | `8e983e7` |

---

## Section 13 — Mobile: Native iOS App (`mobile-native/`)

| Date | Day | Time | What | Where | Why | By | Ref |
|---|---|---|---|---|---|---|---|
| 2026-07-08 | Wed | 22:07 | **Added** ground-up native SwiftUI iOS app — Dashboard, Subjects, Attendance+bunk calculator, Tasks, Notes, Settings; native Clerk iOS SDK auth. Along the way, **fixed** an unsigned-build bug where Clerk couldn't write its Keychain token (every sign-in → 401); **removed** a duplicate `onOpenURL` handler | mobile-native | Wanted a fast, native (no-WebView) mobile experience | Nisham + Claude Opus 4.8 | `a8b066e` |
| 2026-07-09 | Thu | 00:36 | **Changed** set the Clerk publishable key (was empty); **added** request timeouts, a 45s JWT cache, a 3s splash timeout, instant-tab-switch caching on all 5 view models | mobile-native | Perf/UX pass right after the first build | Nisham + Claude | `11027ea` |
| 2026-07-09 | Thu | 09:21 | **Added** `Support/DataStore.swift` — a centralized SwiftUI data store (SWR caching, optimistic mutations, request dedup, prefetch) — **not yet wired into any view** (still true as of Jul 10) | mobile-native | Scaffolded for a future data-layer consolidation pass | Nisham + Claude Sonnet 5 | `66f30a2` |
| 2026-07-09 | Thu | 02:21 | **Added** `URLCache` (10MB, disk-backed) + in-memory response cache; attendance overview switched to the new batch summary endpoint | mobile-native | Part of the cross-platform perf pass — see Section 11 | Nisham + Claude | `6d8ef9a` |
| 2026-07-10 | Fri | (this session) | **Fixed** a stray uncommitted edit that changed the Settings "About" version-string fallback from `"0.1.0"` to `"V0.1.0"` (inconsistent with `project.yml` and the release-tag convention) | mobile-native | Found during this session's doc/code sweep — reverted | Nisham + Claude Sonnet 5 | `785359e` |

---

## Section 14 — Mobile: Native Android App (`android-native/`)

| Date | Day | Time | What | Where | Why | By | Ref |
|---|---|---|---|---|---|---|---|
| 2026-07-09 | Thu | 02:03 | **Added** ground-up native Kotlin + Jetpack Compose (Material 3) Android app — mirrors the iOS app at core-surface parity; official Clerk Android SDK; verified `assembleDebug` green + installs/launches on an API-35 emulator | android-native | Android counterpart to the iOS native app | Nisham + Claude Opus 4.8 | `ef55ea0` |

---

## Section 15 — Bugs Found & Fixed

*Same severity/status legend as `docs/project-space/BUGS.md` — cross-reference the `BUG-###` IDs there.*

| Date | Day | Time | What (bug → fix) | Where | Severity | Status | Why / how found | By | Ref |
|---|---|---|---|---|---|---|---|---|---|
| 2026-07-02 | Thu | 12:51 | WhatsApp OTP used `Math.random()` (not cryptographically secure) → switched to `crypto.randomInt` | backend, whatsapp, security | 🟠 Major | ✅ Fixed | Security review finding | Nisham + Claude | `3dda86a` (#24) |
| 2026-07-02 | Thu | 22:29 | File upload didn't verify the uploader owned the target subject (IDOR) → scoped lookup to current user | backend, security | 🟠 Major | ✅ Fixed | Security review finding — **BUG-010** | Nisham + Claude | `4d02755` (#25) |
| 2026-07-02 | Thu | 22:32 | gitleaks CI check failed 403 (missing token permission) → granted `pull-requests: read` | ci | 🟡 Minor | ✅ Fixed | CI red — **BUG-011** | Nisham + Claude | `bbbd730` (#26) |
| 2026-07-02 | Thu | 23:31 | `/settings` prerender crashed in CI with no Clerk key (unconditional `SignOutButton`) → guarded it | frontend, ci | 🟡 Minor | ✅ Fixed | CI red — **BUG-012** | Nisham + Claude | `0a9397d` (#29) |
| 2026-07-04 | Sat | 01:30 | Community stream filter's default value could be an unreachable/disabled option (`COMMERCE`), rendering a blank controlled `<select>` → default now only picks a selectable stream | frontend | 🟡 Minor | ✅ Fixed | `/code-review high` finding on the streams diff — **BUG-002** | Nisham + Claude | `b606ae0` (#40) |
| 2026-07-06 | Mon | 11:14 | Capacitor iOS app rendered **blank** — WebView blocked Clerk's cross-domain auth-handshake redirect and kicked it to Safari → allowed the Clerk/OAuth domains in `server.allowNavigation` | mobile (Capacitor, now removed) | 🟠 Major | ✅ Fixed | Found rebuilding for the new MVP URL — **BUG-014** | Nisham + Claude | `1b2c5d8` |
| 2026-07-10 | Fri | (this session) | Batch attendance-summary endpoint ran a dead query inside a `Promise.all` (always-empty `subjectId: { in: [] }`) while the real query ran again sequentially — defeated the parallelism, tripped a lint error | backend | 🟡 Minor | ✅ Fixed | Found running `npm run lint` cold, day after the perf commit shipped | Nisham + Claude Sonnet 5 | `785359e` |
| 2026-07-10 | Fri | (this session) | Stray uncommitted edit changed an iOS version-string fallback to an inconsistent format (`"V0.1.0"`) | mobile-native | 🟡 Minor | ✅ Fixed | Found in `git status` at start of session | Nisham + Claude Sonnet 5 | `785359e` |

---

## Section 16 — CI/CD & DevOps

| Date | Day | Time | What | Where | Why | By | Ref |
|---|---|---|---|---|---|---|---|
| 2026-07-02 | Thu | 12:29 | **Added** `docs/lifecycle/` — 21 documents across all 5 product-lifecycle phases + master index | docs | Wanted a narrative why/what/how/after layer on top of the PRD | Nisham + Claude Opus 4.8 | `3f13424` (#10) |
| 2026-07-02 | Thu | 22:39 | **Added** `CRON_SECRET` documentation in env templates | docs, ci | Was missing, needed by the digest cron | Nisham + Claude | `390274a` (#27) |
| 2026-07-02 | Thu | 22:43 | **Added** tracking of outstanding CI/deploy follow-ups | docs | Kept a running list of red CI checks + Vercel fixes | Nisham + Claude | `3f80d6c` (#28) |
| 2026-07-02 | Thu | 12:29 | **Changed** synced `BUILD_PLAN.md`/`EXECUTION_PLAN.md` to actual reality (were showing day 2 as "next" while much more was built) | docs | Docs had drifted from the real build state | Nisham + Claude | `f935f2f` (#15) |

---

## Section 17 — Documentation, Planning, Team & Business Decisions

| Date | Day | Time | What | Where | Why | By | Ref |
|---|---|---|---|---|---|---|---|
| 2026-07-04 | Sat | 00:31 | **Added** the first `master-overview.md` — single-file map of status/stack/services/roadmap/team | docs | Needed one place that explains everything | Nisham + Claude | `df12a6b` |
| 2026-07-04 | Sat | 01:05 | **Changed** moved `master-overview.md` into `docs/` | docs | Organization | Nisham + Claude | `c9ea430` |
| 2026-07-04 | Sat | 01:08 | **Changed** replaced the terse doc-map with a full categorized catalog of every `docs/` file | docs | Doc folder had grown large enough to need a real index | Nisham + Claude | `473446b` |
| 2026-07-04 | Sat | 01:11 | **Changed** swept the Beta date **Aug 3 → Aug 1** and the old Vercel URL → canonical, across 32 files | docs | Founder-decision date change + deploy consolidation, needed everywhere | Nisham + Claude | `f2678e1` |
| 2026-07-04 | Sat | 01:21 | **Changed** recorded that the old `frontend` Vercel project was actually deleted | docs, deploy | Consolidating to one deployment | Nisham + Claude | `7f77d92` |
| 2026-07-04 | Sat | 03:34 | **Added** the `docs/project-space/` tracking hub from scratch (`FEATURES.md`, `TASKS.md`, `BUGS.md`, `CHANGELOG.md`, `WORKLOG.md`, `FEEDBACK.md`, per-area files) | docs | Needed a founder-owned, populated, living tracking system | Nisham + Claude | `6a58889` |
| 2026-07-04 | Sat | 10:41 | **Added** `ROADMAP.md`, `WIREFRAMES.md`, `DECISIONS.md`, `RISKS.md`, `LAUNCH_CHECKLIST.md`, `GLOSSARY.md` | docs | Rounding out the tracking hub with standard PM artifacts | Nisham + Claude | `2a0f15a` |
| 2026-07-04 | Sat | 11:10 | **Changed** swept 8 docs that still named NVIDIA as the AI provider after the Groq swap | docs | Docs drift after the provider change (#43) | Nisham + Claude | `291d5e7` |
| 2026-07-04 | Sat | 11:16 | **Changed** rewrote every team member's `TASKS.md` to reflect actual current state | docs, team | Original sprint plans were all-unchecked even though the work was built | Nisham + Claude | `83fb731` |
| 2026-07-06 | Mon | 10:55 | **Changed** logged MVP-day state across 10 files: new primary URL, 10/10 E2E, production Clerk formally deferred to Beta | docs | MVP shipped — needed a full status snapshot | Nisham + Claude | `4871f5f` |
| 2026-07-06 | Mon | 11:15 | **Added** BUG-014 log entry | docs | Bug tracking | Nisham + Claude | `0900086` |
| 2026-07-08 | Wed | 14:30 | **Changed** full doc sync — fixed trackers still describing pre-Jul-3 state ("Clerk keys are the blocker"), missing commits, stale dates — 15 files | docs | Docs had drifted again over a multi-day gap | Nisham + Claude Sonnet 5 | `664c10e` |
| 2026-07-08 | Wed | 14:45 | **Added** a log entry confirming the doc-sync deploy + a mobile re-verification | docs | Closing the loop on the previous entry | Nisham + Claude Sonnet 5 | `12c10a4` |
| 2026-07-09 | Thu | 09:21 | **Added** `docs/ABOUT.md` (public About-page content) + `docs/DESIGN_BRIEF.md` (design-tool prompt, exact brand tokens + screen checklist) | docs | Needed source content for the public site + a design brief for cross-platform consistency | Nisham + Claude Sonnet 5 | `66f30a2` |
| 2026-07-10 | Fri | (this session) | **Changed** rewrote root `HANDOFF.md` (was claiming `mobile-native/` uncommitted — false since Jul 8); **fixed** `mobile-native/HANDOFF.md` status table + next-steps; **updated** `TASKS.md`, `FEATURES.md`, `CHANGELOG.md`, `WORKLOG.md`, `areas/frontend.md`, `areas/backend.md`, `areas/database.md`; **added** `ABOUT.md`/`DESIGN_BRIEF.md` to the doc catalogs in `docs/README.md` + `master-overview.md`; **fixed** a stale contradictory closing line in `EXECUTION_PLAN.md`; **updated** root `CLAUDE.md`, `AGENTS.md`, `README.md`, `docs/CODEBASE_MAP.md` status/structure sections | docs (repo-wide) | The Jul 9 work (Android app, perf pass, Capacitor removal, About/design-brief docs) hadn't fully propagated into every tracker | Nisham + Claude Sonnet 5 | `785359e` |
| 2026-07-10 | Fri | (this session) | **Added** this file (`workupdate.md`) — the complete categorized work ledger | docs | Requested explicitly, for Sumayya's Google Sheet data entry | Nisham + Claude Sonnet 5 | `785359e` |

---

## Appendix — Commit-by-Commit Detail (Committed / Pushed / Reviewed / Files & Folders)

**This is the master lookup table** — every commit that has ever landed on `main` (77 build/doc commits + this session's `785359e`), one row each, with exactly when it was committed, when/how it was pushed or merged, whether it went through any review, and every file/folder path it touched. Cross-reference it from any section above via the **Ref** column (commit hash).

- **"Pushed / Merged to `main`"**: from `2026-07-02` onward (commit `#25` in this list, PR #10) the team used GitHub Pull Requests — that column shows the exact PR number and merge timestamp (pulled from GitHub via `gh pr list`, converted UTC → IST). Everything before that, and a handful of docs-only commits afterward, went straight to `main` with no PR (solo local commit + `git push`) — shown as "Direct push to `main` (no PR)." In both cases the push happened the same session as the commit (this is a single-checkout, single-contributor-plus-AI workflow — there's no meaningful gap between "committed" and "pushed" to report beyond what's already in the Date/Day/Time columns).
- **"Reviewed?"**: `gh pr list` shows **zero** GitHub PR-review threads (approve/request-changes) across all 44 pull requests ever opened on this repo — this project has never used GitHub's review feature. The handful of rows marked "✅ Yes" below went through an **ad-hoc review inside a Claude Code session** instead — `/code-review` and/or `/security-review`, run against the diff directly, not as a GitHub PR review. Everything else is marked "— none," meaning no dedicated review pass ran (per `docs/BUILD_PLAN.md`'s own §4 admission that most of the sprint-end "Adversarial Review" slots were never run standalone).
  - \* **Streams-diff review** — 2026-07-04: `/security-review` (clean) + `/code-review high` (1 finding) ran once across all four streams PRs (`#34`, `#38`, `#36`, `#37`) together, not once per PR.
  - † **Sprint-4 security review** — an ad-hoc `/security-review` covering the whole Sprint-4 diff (community, Razorpay, WhatsApp, profile, emails, monitoring); found only the WhatsApp OTP issue.
- **"Files & Folders Touched"**: condensed to a readable depth (long/generated paths — e.g. inside `mobile/android/`, `node_modules`-adjacent lockfiles — are abbreviated with `…`); the exact full file list for any commit is always `git show --stat <hash>`.

| # | Committed (Date · Day · Time IST) | Pushed / Merged to `main` | Reviewed? | Files & Folders Touched | Commit |
|---|---|---|---|---|---|
| 1 | 2026-06-28 · Sunday · 16:54 | Direct push to `main` (no PR) | — none | .env.example; .eslintrc.json; .gitignore; .prettierignore; .prettierrc; README.md; components.json; docs/BUILD_PLAN.md; docs/Scholr_PRD_BetaV1.md; docs/Scholr_PRD_BetaV1.pdf … (+37 more) (47 files) | `4b6ab14` — D1: Next.js 14 scaffold — design system, app shell foundation |
| 2 | 2026-06-28 · Sunday · 17:05 | Direct push to `main` (no PR) | — none | CLAUDE.md; docs/BUILD_PLAN.md (2 files) | `934ff50` — docs: add CLAUDE.md; refresh BUILD_PLAN §0 + tick Day 1 |
| 3 | 2026-06-28 · Sunday · 17:24 | Direct push to `main` (no PR) | — none | .github/ISSUE_TEMPLATE/bug_report.md; .github/ISSUE_TEMPLATE/feature_request.md; .github/PULL_REQUEST_TEMPLATE.md; .github/workflows/ci.yml; CONTRIBUTING.md; LICENSE; README.md; SECURITY.md (8 files) | `ea90e30` — docs: professional repo setup — README, LICENSE, CI, issue/PR templates |
| 4 | 2026-06-28 · Sunday · 17:37 | Direct push to `main` (no PR) | — none | docs/BUILD_PLAN.md; docs/Scholr_PRD_BetaV1.md; package-lock.json; package.json; prisma/rls.sql; prisma/schema.prisma; prisma/seed.ts; prisma/storage.sql; src/lib/prisma.ts (9 files) | `9713836` — D2: Prisma schema (44 models) + seed, RLS, storage, db scripts |
| 5 | 2026-06-28 · Sunday · 17:43 | Direct push to `main` (no PR) | — none | docs/BUILD_PLAN.md; package-lock.json; package.json; src/app/(auth)/layout.tsx; src/app/(auth)/sign-in/…; src/app/(auth)/sign-up/…; src/app/api/user/…; src/app/api/webhooks/…; src/app/page.tsx; src/components/shared/auth-not-configured.tsx … (+2 more) (12 files) | `2667413` — D3: Clerk auth — middleware, sign-in/up, webhook sync, use-user |
| 6 | 2026-06-28 · Sunday · 17:48 | Direct push to `main` (no PR) | — none | docs/KEYS_NEEDED.md (1 files) | `4c5c328` — docs: add KEYS_NEEDED.md — prioritized credential checklist |
| 7 | 2026-06-28 · Sunday · 17:50 | Direct push to `main` (no PR) | — none | docs/KEYS_NEEDED.md (1 files) | `f2aa60f` — docs: reformat KEYS_NEEDED.md with ASCII box tables |
| 8 | 2026-06-28 · Sunday · 19:35 | Direct push to `main` (no PR) | — none | CLAUDE.md; docs/BUILD_PLAN.md; docs/Scholr_PRD_BetaV1.md; docs/Scholr_Sprint5_PRD.md; docs/scholr_roadmaps.md (5 files) | `dbc4de3` — docs: reset timeline — MVP Jul 6, Beta V1 Aug 3 (was Jul 31) |
| 9 | 2026-06-28 · Sunday · 19:49 | Direct push to `main` (no PR) | — none | docs/EXECUTION_PLAN.md (1 files) | `e38c4fe` — docs: add EXECUTION_PLAN.md — MVP-first plan + done-list |
| 10 | 2026-06-28 · Sunday · 20:39 | Direct push to `main` (no PR) | — none | docs/EXECUTION_PLAN.md; src/app/(dashboard)/dashboard/…; src/app/(dashboard)/layout.tsx; src/app/(onboarding)/onboarding/…; src/app/api/onboarding/…; src/app/api/universities/…; src/components/layout/sidebar-nav.tsx; src/components/layout/sidebar.tsx; src/components/layout/theme-toggle.tsx; src/components/layout/topbar.tsx … (+3 more) (13 files) | `7d6b2d5` — M1: app shell + onboarding UI (offline) |
| 11 | 2026-06-29 · Monday · 00:06 | Direct push to `main` (no PR) | — none | docs/INVESTOR_OVERVIEW.md; docs/README.md; docs/TEAM_OVERVIEW.md (3 files) | `9261695` — docs: add investor + team overviews and docs index |
| 12 | 2026-06-29 · Monday · 16:45 | Direct push to `main` (no PR) | — none | .github/dependabot.yml; .github/workflows/ci.yml; .github/workflows/codeql.yml; .github/workflows/secret-scan.yml; .gitignore; AGENTS.md; README.md; START_HERE.md; ai/README.md; ai/package.json … (+126 more) (166 files) | `b3c8dd0` — Restructure to monorepo + CI/CD, security, PWA, and full team/docs setup |
| 13 | 2026-06-29 · Monday · 16:55 | Direct push to `main` (no PR) | — none | frontend/package.json; frontend/src/app/(dashboard)/…; frontend/src/app/api/…; frontend/src/components/dashboard/…; frontend/src/components/subjects/…; frontend/src/hooks/use-subjects.ts; frontend/src/lib/api-auth.ts; package-lock.json (11 files) | `5306a40` — feat(day4): dashboard + subject library (CRUD) |
| 14 | 2026-06-30 · Tuesday · 00:49 | Direct push to `main` (no PR) | — none | frontend/.gitignore; frontend/package.json; frontend/prisma/schema.prisma; package-lock.json; package.json (5 files) | `98ea11a` — chore(deploy): make frontend deployable standalone on Vercel |
| 15 | 2026-07-01 · Wednesday · 10:27 | Direct push to `main` (no PR) | — none | CLAUDE.md; docs/EXECUTION_PLAN.md (2 files) | `a8a537d` — docs: update status — Supabase connected + deployed; Clerk = last M0 step |
| 16 | 2026-07-01 · Wednesday · 10:39 | Direct push to `main` (no PR) | — none | frontend/src/app/api/…; frontend/src/lib/api-auth.ts (3 files) | `3ac2dbd` — feat(auth): auto-provision DB user from Clerk on first access |
| 17 | 2026-07-01 · Wednesday · 11:03 | Direct push to `main` (no PR) | — none | frontend/src/app/(dashboard)/…; frontend/src/app/api/…; frontend/src/components/attendance/…; frontend/src/components/layout/…; frontend/src/components/onboarding/…; frontend/src/components/tasks/…; frontend/src/components/ui/…; frontend/src/hooks/use-attendance.ts; frontend/src/hooks/use-tasks.ts; frontend/src/lib/api-auth.ts … (+3 more) (27 files) | `8da0620` — feat(m3-m4): tasks tracker + attendance & bunk calculator |
| 18 | 2026-07-01 · Wednesday · 11:08 | Direct push to `main` (no PR) | — none | frontend/src/app/page.tsx (1 files) | `d7ef81c` — feat(m7): investor-quality landing page |
| 19 | 2026-07-01 · Wednesday · 11:18 | Direct push to `main` (no PR) | — none | frontend/package.json; frontend/src/app/(dashboard)/…; frontend/src/app/api/…; frontend/src/components/notes/…; frontend/src/hooks/use-files.ts; frontend/src/hooks/use-notes.ts; frontend/src/lib/nav.ts; package-lock.json (14 files) | `96a29f2` — feat(m3): notes (TipTap) + file upload |
| 20 | 2026-07-01 · Wednesday · 11:28 | Direct push to `main` (no PR) | — none | frontend/package.json; frontend/src/app/(dashboard)/…; frontend/src/app/api/…; frontend/src/hooks/use-ai.ts; frontend/src/lib/ai-rate-limit.ts; frontend/src/lib/anthropic.ts; package-lock.json (15 files) | `de9dbe0` — feat(m5): AI study tools — flashcards + quiz (Claude) |
| 21 | 2026-07-01 · Wednesday · 11:43 | Direct push to `main` (no PR) | — none | frontend/src/lib/anthropic.ts (1 files) | `e2d0fca` — feat(m5): wire AI study tools to NVIDIA NIM (Llama 3.3 70B, free tier) |
| 22 | 2026-07-01 · Wednesday · 15:29 | Direct push to `main` (no PR) | — none | frontend/src/app/(dashboard)/…; frontend/src/app/api/…; frontend/src/app/contact/…; frontend/src/app/page.tsx; frontend/src/app/pricing/…; frontend/src/components/ai/…; frontend/src/components/tasks/…; frontend/src/hooks/use-ai.ts (14 files) | `7d1135c` — feat: settings, community, pricing, contact + tasks views + AI explainer/mindmap |
| 23 | 2026-07-01 · Wednesday · 15:40 | Direct push to `main` (no PR) | — none | frontend/src/app/(dashboard)/…; frontend/src/app/globals.css; frontend/src/app/layout.tsx; frontend/src/app/page.tsx; frontend/src/components/dashboard/…; frontend/src/components/layout/… (9 files) | `464c2d1` — feat(ui): premium makeover — aurora background, dark default, stat rings, serif accent |
| 24 | 2026-07-01 · Wednesday · 15:50 | Direct push to `main` (no PR) | — none | frontend/src/app/(dashboard)/…; frontend/src/app/api/…; frontend/src/app/globals.css; frontend/src/app/layout.tsx; frontend/src/components/layout/…; frontend/src/lib/ai-rate-limit.ts; frontend/src/lib/anthropic.ts; frontend/src/lib/nav.ts (9 files) | `6c8571b` — feat: Claude-style AI chat copilot + true-black theme |
| 25 | 2026-07-02 · Thursday · 10:57 | PR #10 merged 2026-07-02 10:57 IST | — none | CLAUDE.md; docs/README.md; docs/lifecycle/01-before-building/ARCHITECTURE_DESIGN.md; docs/lifecycle/01-before-building/PERSONAS_AND_JOURNEYS.md; docs/lifecycle/01-before-building/PROBLEM_STATEMENT.md; docs/lifecycle/01-before-building/REQUIREMENTS_SPEC.md; docs/lifecycle/01-before-building/VISION_AND_GOALS.md; docs/lifecycle/02-after-building/API_REFERENCE.md; docs/lifecycle/02-after-building/ARCHITECTURE_AS_BUILT.md; docs/lifecycle/02-after-building/DATA_MODEL.md … (+14 more) (24 files) | `3f13424` — docs: add lifecycle documentation set (problem → build → launch → after) (#10) |
| 26 | 2026-07-02 · Thursday · 11:29 | PR #11 merged 2026-07-02 11:29 IST | — none | frontend/package.json; frontend/src/app/(dashboard)/…; frontend/src/app/api/…; frontend/src/components/shared/…; frontend/src/lib/plan-gate.ts; frontend/src/lib/stripe.ts; package-lock.json (10 files) | `9978d6d` — feat(m6): Stripe billing — checkout, portal, webhook + plan-gate (#11) |
| 27 | 2026-07-02 · Thursday · 11:36 | PR #12 merged 2026-07-02 11:36 IST | — none | mobile/.gitignore; mobile/README.md; mobile/capacitor.config.ts; mobile/package.json; package-lock.json; package.json (6 files) | `42af3ce` — feat(mobile): add Capacitor workspace for iOS/iPad/Android (#12) |
| 28 | 2026-07-02 · Thursday · 11:44 | PR #14 merged 2026-07-02 11:44 IST | — none | mobile/.gitignore; mobile/android/.gitignore; mobile/android/app/.gitignore; mobile/android/app/build.gradle; mobile/android/app/capacitor.build.gradle; mobile/android/app/proguard-rules.pro; mobile/android/app/src/…; mobile/android/build.gradle; mobile/android/capacitor.settings.gradle; mobile/android/gradle.properties … (+12 more) (72 files) | `668e6ea` — feat(mobile): generate native iOS and Android projects (#14) |
| 29 | 2026-07-02 · Thursday · 12:29 | PR #15 merged 2026-07-02 12:29 IST | — none | docs/BUILD_PLAN.md; docs/EXECUTION_PLAN.md (2 files) | `f935f2f` — docs: sync BUILD_PLAN + EXECUTION_PLAN to actual build state (#15) |
| 30 | 2026-07-02 · Thursday · 12:29 | PR #16 merged 2026-07-02 12:29 IST | — none | frontend/src/app/(dashboard)/…; frontend/src/app/api/…; frontend/src/hooks/use-community.ts (4 files) | `a9a74f2` — feat(community): real community library (B1) (#16) |
| 31 | 2026-07-02 · Thursday · 12:29 | PR #17 merged 2026-07-02 12:29 IST | — none | frontend/package.json; frontend/src/app/api/…; frontend/src/components/shared/…; frontend/src/lib/razorpay.ts; package-lock.json (6 files) | `d1ecb25` — feat(billing): Razorpay (India/UPI) subscription + webhook (B2) (#17) |
| 32 | 2026-07-02 · Thursday · 12:29 | PR #18 merged 2026-07-02 12:29 IST | — none | database/prisma/schema.prisma; frontend/prisma/schema.prisma; frontend/src/app/api/…; frontend/src/lib/whatsapp-bot.ts; frontend/src/lib/whatsapp.ts (6 files) | `ac16468` — feat(whatsapp): WhatsApp Cloud API bot — link, commands, webhook (B3) (#18) |
| 33 | 2026-07-02 · Thursday · 12:29 | PR #19 merged 2026-07-02 12:29 IST | — none | frontend/src/app/(dashboard)/…; frontend/src/components/shared/…; frontend/src/hooks/use-whatsapp.ts (3 files) | `4eb9cf6` — feat(settings): WhatsApp link + storage bar in Settings (B4) (#19) |
| 34 | 2026-07-02 · Thursday · 12:30 | PR #20 merged 2026-07-02 12:30 IST | — none | frontend/package.json; frontend/src/app/api/…; frontend/src/lib/email.ts; package-lock.json (6 files) | `b0cf1f7` — feat(email): Resend transactional emails (B6) (#20) |
| 35 | 2026-07-02 · Thursday · 12:36 | PR #21 merged 2026-07-02 12:36 IST | — none | frontend/instrumentation.ts; frontend/next.config.mjs; frontend/package.json; frontend/src/components/layout/…; frontend/src/components/shared/…; frontend/src/lib/analytics.ts; package-lock.json (8 files) | `f1fafde` — feat(monitoring): Sentry + PostHog, guarded (B7) (#21) |
| 36 | 2026-07-02 · Thursday · 12:40 | PR #22 merged 2026-07-02 12:40 IST | — none | frontend/src/app/(dashboard)/…; frontend/src/app/api/…; frontend/src/components/subjects/… (3 files) | `a3cb8e3` — feat(subjects): subject detail [id] page (closes M2 gap) (#22) |
| 37 | 2026-07-02 · Thursday · 12:42 | PR #23 merged 2026-07-02 12:42 IST | — none | database/package.json; database/prisma/demo-seed.ts; docs/WALKTHROUGH.md; package.json (4 files) | `6bcd9ad` — feat(demo): demo-seed script + walkthrough (D33) (#23) |
| 38 | 2026-07-02 · Thursday · 12:51 | PR #24 merged 2026-07-02 12:51 IST | ✅ Yes — Sprint-4 security review† | docs/BUILD_PLAN.md; docs/EXECUTION_PLAN.md; frontend/src/app/api/… (3 files) | `3dda86a` — fix(security): CSPRNG for WhatsApp OTP + re-sync plan docs (#24) |
| 39 | 2026-07-02 · Thursday · 22:29 | PR #25 merged 2026-07-02 22:29 IST | — none | frontend/src/app/api/… (1 files) | `4d02755` — fix(security): verify subject ownership on file upload (#25) |
| 40 | 2026-07-02 · Thursday · 22:32 | PR #26 merged 2026-07-02 22:32 IST | — none | .github/workflows/secret-scan.yml (1 files) | `bbbd730` — ci: grant gitleaks pull-requests read permission (#26) |
| 41 | 2026-07-02 · Thursday · 22:39 | PR #27 merged 2026-07-02 22:39 IST | — none | .env.example; database/.env.example; frontend/.env.example (3 files) | `390274a` — chore: document CRON_SECRET in env templates (#27) |
| 42 | 2026-07-02 · Thursday · 22:43 | PR #28 merged 2026-07-02 22:43 IST | — none | docs/REMAINING_SETUP.md (1 files) | `3f80d6c` — docs: track remaining CI/deploy setup follow-ups (#28) |
| 43 | 2026-07-02 · Thursday · 23:31 | PR #29 merged 2026-07-02 23:31 IST | — none | .github/workflows/ci.yml; frontend/src/app/(dashboard)/… (2 files) | `0a9397d` — fix(ci): guard SignOutButton on /settings + make audit check report-only (#29) |
| 44 | 2026-07-03 · Friday · 12:11 | PR #30 merged 2026-07-03 12:11 IST | — none | .env.example; CLAUDE.md; database/prisma/rls.sql; database/prisma/schema.prisma; docs/EXECUTION_PLAN.md; frontend/.env.example; frontend/prisma/schema.prisma; frontend/src/app/api/…; frontend/src/app/page.tsx; frontend/src/app/waitlist/… … (+1 more) (11 files) | `0794947` — feat(waitlist): pre-launch waitlist page + landing CTA swap (#30) |
| 45 | 2026-07-03 · Friday · 12:17 | PR #32 merged 2026-07-03 12:17 IST | — none | .env.example; docs/REMAINING_SETUP.md; frontend/.env.example; frontend/src/app/admin/…; frontend/src/app/api/…; frontend/src/components/admin/…; frontend/src/lib/admin-auth.ts; frontend/src/lib/admin-stats.ts (15 files) | `3004889` — feat(admin): founder dashboard — waitlist, usage, sales pipeline (#32) |
| 46 | 2026-07-03 · Friday · 19:37 | PR #33 merged 2026-07-03 19:37 IST | — none | CLAUDE.md; docs/REMAINING_SETUP.md (2 files) | `9021b74` — docs: scholr-phi-opal.vercel.app is canonical; Vercel fixes applied via API (#33) |
| 47 | 2026-07-03 · Friday · 23:31 | PR #34 merged 2026-07-03 23:31 IST | ✅ Yes — streams-diff review* | database/prisma/schema.prisma; frontend/prisma/schema.prisma; frontend/src/app/api/…; frontend/src/hooks/use-user.ts; frontend/src/lib/api-auth.ts (5 files) | `491d04d` — feat(streams): StudentStream enum + profile/community columns + plumbing (PR 1/4) (#34) |
| 48 | 2026-07-03 · Friday · 23:33 | PR #38 merged 2026-07-03 23:33 IST | ✅ Yes — streams-diff review* | frontend/src/app/(dashboard)/…; frontend/src/app/api/…; frontend/src/components/onboarding/…; frontend/src/components/shared/… (4 files) | `22c23e0` — feat(streams): onboarding stream step + settings selector (PR 2/4) (#38) |
| 49 | 2026-07-03 · Friday · 23:34 | PR #36 merged 2026-07-03 23:34 IST | ✅ Yes — streams-diff review* | frontend/src/app/(dashboard)/…; frontend/src/app/api/…; frontend/src/hooks/use-community.ts (3 files) | `ef4950e` — feat(streams): community stream stamping + filter (PR 3/4) (#36) |
| 50 | 2026-07-03 · Friday · 23:35 | PR #37 merged 2026-07-03 23:35 IST | ✅ Yes — streams-diff review* | frontend/src/app/api/…; frontend/src/lib/stream-persona.ts (6 files) | `994639c` — feat(streams): stream-aware AI personas (PR 4/4) (#37) |
| 51 | 2026-07-04 · Saturday · 00:31 | Direct push to `main` (no PR) | — none | master-overview.md (1 files) | `df12a6b` — docs: master-overview.md — single-file project map (status, stack, services, roadmap) |
| 52 | 2026-07-04 · Saturday · 00:44 | PR #39 merged 2026-07-04 00:44 IST | — none | .env.example; frontend/src/app/admin/…; frontend/src/app/api/…; frontend/src/components/admin/…; frontend/src/lib/admin-auth.ts; master-overview.md (9 files) | `151650b` — feat(admin): gate /admin with a Clerk email allowlist, drop the shared password (#39) |
| 53 | 2026-07-04 · Saturday · 01:05 | Direct push to `main` (no PR) | — none | docs/master-overview.md (1 files) | `c9ea430` — docs: move master-overview.md into docs/ |
| 54 | 2026-07-04 · Saturday · 01:08 | Direct push to `main` (no PR) | — none | docs/master-overview.md (1 files) | `473446b` — docs(master-overview): full categorized catalog of every docs/ .md file |
| 55 | 2026-07-04 · Saturday · 01:11 | Direct push to `main` (no PR) | — none | docs/BUILD_PLAN.md; docs/EXECUTION_PLAN.md; docs/INVESTOR_OVERVIEW.md; docs/README.md; docs/STARTER_TASKS.md; docs/Scholr_PRD_BetaV1.md; docs/Scholr_Sprint5_PRD.md; docs/TEAM.md; docs/TEAM_KICKOFF.md; docs/TEAM_OVERVIEW.md … (+22 more) (32 files) | `f2678e1` — docs: sweep Beta date Aug 3 → Aug 1 and old Vercel URL → canonical |
| 56 | 2026-07-04 · Saturday · 01:14 | Direct push to `main` (no PR) | — none | AGENTS.md; mobile/capacitor.config.ts (2 files) | `aede80e` — fix(mobile): point Capacitor server.url at canonical URL; docs Aug 3 → Aug 1 |
| 57 | 2026-07-04 · Saturday · 01:21 | Direct push to `main` (no PR) | — none | CLAUDE.md; docs/REMAINING_SETUP.md; docs/master-overview.md (3 files) | `7f77d92` — docs: mark old frontend Vercel project as deleted |
| 58 | 2026-07-04 · Saturday · 01:30 | PR #40 merged 2026-07-04 01:30 IST | ✅ Yes — this fix *is* that review's 1 finding | frontend/src/app/(dashboard)/… (1 files) | `b606ae0` — fix(community): stream filter falls back to All for non-selectable streams (#40) |
| 59 | 2026-07-04 · Saturday · 01:46 | PR #41 merged 2026-07-04 01:46 IST | — none | frontend/src/app/api/…; frontend/src/lib/anthropic.ts (2 files) | `dc916aa` — chore(ai): log upstream provider errors to diagnose 502s (#41) |
| 60 | 2026-07-04 · Saturday · 02:23 | PR #42 merged 2026-07-04 02:23 IST | — none | frontend/src/lib/anthropic.ts (1 files) | `c8dc2d4` — fix(ai): abort stuck provider calls at 45s instead of hanging to the function limit (#42) |
| 61 | 2026-07-04 · Saturday · 03:05 | PR #43 merged 2026-07-04 03:05 IST | — none | .env.example; docs/master-overview.md; frontend/src/app/api/…; frontend/src/lib/anthropic.ts (4 files) | `d01ed12` — feat(ai): switch provider to Groq (drop-in, OpenAI-compatible) (#43) |
| 62 | 2026-07-04 · Saturday · 03:34 | Direct push to `main` (no PR) | — none | docs/README.md; docs/project-space/BUGS.md; docs/project-space/CHANGELOG.md; docs/project-space/FEATURES.md; docs/project-space/FEEDBACK.md; docs/project-space/README.md; docs/project-space/TASKS.md; docs/project-space/WORKLOG.md; docs/project-space/areas/ai.md; docs/project-space/areas/backend.md … (+4 more) (14 files) | `6a58889` — docs: add project-space tracking hub (features, tasks, bugs, changelog, worklog, feedback, per-area) |
| 63 | 2026-07-04 · Saturday · 10:41 | Direct push to `main` (no PR) | — none | docs/project-space/DECISIONS.md; docs/project-space/GLOSSARY.md; docs/project-space/LAUNCH_CHECKLIST.md; docs/project-space/README.md; docs/project-space/RISKS.md; docs/project-space/ROADMAP.md; docs/project-space/WIREFRAMES.md; docs/project-space/master-overview.md (8 files) | `2a0f15a` — docs(project-space): add roadmap, wireframes, decisions, risks, launch checklist, glossary |
| 64 | 2026-07-04 · Saturday · 11:10 | Direct push to `main` (no PR) | — none | docs/BUILD_PLAN.md; docs/EXECUTION_PLAN.md; docs/REMAINING_SETUP.md; docs/WALKTHROUGH.md; docs/lifecycle/01-before-building/ARCHITECTURE_DESIGN.md; docs/lifecycle/02-after-building/API_REFERENCE.md; docs/lifecycle/02-after-building/ARCHITECTURE_AS_BUILT.md; docs/lifecycle/03-before-launch/LAUNCH_READINESS_CHECKLIST.md (8 files) | `291d5e7` — docs: sweep AI provider NVIDIA → Groq across planning/lifecycle docs |
| 65 | 2026-07-04 · Saturday · 11:16 | Direct push to `main` (no PR) | — none | docs/team/README.md; docs/team/affan/TASKS.md; docs/team/ayham/TASKS.md; docs/team/nisham/TASKS.md; docs/team/sarosh/TASKS.md; docs/team/sumayya/TASKS.md (6 files) | `83fb731` — docs(team): update every member's TASKS to current state + link project-space |
| 66 | 2026-07-06 · Monday · 10:55 | Direct push to `main` (no PR) | — none | CLAUDE.md; docs/project-space/CHANGELOG.md; docs/project-space/DECISIONS.md; docs/project-space/LAUNCH_CHECKLIST.md; docs/project-space/README.md; docs/project-space/RISKS.md; docs/project-space/ROADMAP.md; docs/project-space/TASKS.md; docs/project-space/WORKLOG.md; docs/project-space/master-overview.md … (+1 more) (11 files) | `4871f5f` — docs: MVP status — live on scholr-in.vercel.app (dev Clerk); prod Clerk → Beta |
| 67 | 2026-07-06 · Monday · 11:04 | Direct push to `main` (no PR) | — none | mobile/capacitor.config.ts (1 files) | `66b41d2` — chore(mobile): point Capacitor server.url at scholr-in.vercel.app |
| 68 | 2026-07-06 · Monday · 11:14 | Direct push to `main` (no PR) | — none | mobile/capacitor.config.ts (1 files) | `1b2c5d8` — fix(mobile): allow Clerk/OAuth domains in WebView so the app doesn't go blank |
| 69 | 2026-07-06 · Monday · 11:15 | Direct push to `main` (no PR) | — none | docs/project-space/BUGS.md (1 files) | `0900086` — docs(bugs): log BUG-014 — iOS blank (Clerk handshake kicked to Safari), fixed |
| 70 | 2026-07-08 · Wednesday · 14:30 | Direct push to `main` (no PR) | — none | CLAUDE.md; README.md; docs/BUILD_PLAN.md; docs/EXECUTION_PLAN.md; docs/PLATFORMS.md; docs/project-space/BUGS.md; docs/project-space/CHANGELOG.md; docs/project-space/DECISIONS.md; docs/project-space/LAUNCH_CHECKLIST.md; docs/project-space/RISKS.md … (+5 more) (15 files) | `664c10e` — docs: full sync — mobile fixes into trackers, purge stale Clerk-blocker framing |
| 71 | 2026-07-08 · Wednesday · 14:45 | Direct push to `main` (no PR) | — none | docs/project-space/BUGS.md; docs/project-space/CHANGELOG.md; docs/project-space/WORKLOG.md; docs/project-space/areas/mobile.md; docs/project-space/master-overview.md (5 files) | `12c10a4` — docs(project-space): log doc-sync commit + live/mobile re-verification |
| 72 | 2026-07-08 · Wednesday · 22:07 | Direct push to `main` (no PR) | — none | HANDOFF.md; mobile-native/.gitignore; mobile-native/HANDOFF.md; mobile-native/README.md; mobile-native/Scholr/Assets.xcassets/AccentColor.colorset/…; mobile-native/Scholr/Assets.xcassets/AppIcon.appiconset/…; mobile-native/Scholr/Assets.xcassets/Contents.json; mobile-native/Scholr/Auth/RootView.swift; mobile-native/Scholr/Auth/SetupGateView.swift; mobile-native/Scholr/Features/Attendance/… … (+15 more) (30 files) | `a8b066e` — feat(mobile-native): native SwiftUI iOS app (core surface, Clerk + shared API) |
| 73 | 2026-07-09 · Thursday · 00:36 | Direct push to `main` (no PR) | — none | mobile-native/Scholr/Auth/RootView.swift; mobile-native/Scholr/Features/Attendance/…; mobile-native/Scholr/Features/Dashboard/…; mobile-native/Scholr/Features/Notes/…; mobile-native/Scholr/Features/Subjects/…; mobile-native/Scholr/Features/Tasks/…; mobile-native/Scholr/Support/APIClient.swift; mobile-native/project.yml (8 files) | `11027ea` — perf(mobile-native): Clerk key + request timeouts + token cache + smart loading |
| 74 | 2026-07-09 · Thursday · 02:03 | Direct push to `main` (no PR) | — none | android-native/.gitignore; android-native/HANDOFF.md; android-native/README.md; android-native/app/build.gradle.kts; android-native/app/proguard-rules.pro; android-native/app/src/main/…; android-native/build.gradle.kts; android-native/gradle.properties; android-native/gradle/libs.versions.toml; android-native/gradle/wrapper/gradle-wrapper.jar … (+8 more) (45 files) | `ef55ea0` — feat(android-native): native Kotlin/Compose Android app (core surface, Clerk + shared API) |
| 75 | 2026-07-09 · Thursday · 02:21 | Direct push to `main` (no PR) | — none | database/prisma/schema.prisma; frontend/prisma/schema.prisma; frontend/src/app/api/…; frontend/src/hooks/use-attendance.ts; frontend/src/hooks/use-subjects.ts; frontend/src/lib/api-auth.ts; mobile-native/Scholr/Features/Attendance/…; mobile-native/Scholr/Support/APIClient.swift; mobile-native/Scholr/Support/Models.swift (14 files) | `6d8ef9a` — perf: API cache headers + auth cache + DB indexes + batch attendance + iOS response cache |
| 76 | 2026-07-09 · Thursday · 09:21 | Direct push to `main` (no PR) | — none | docs/ABOUT.md; docs/DESIGN_BRIEF.md; mobile-native/Scholr/Support/DataStore.swift (3 files) | `66f30a2` — docs: add public About page + cross-platform design brief; wip iOS DataStore |
| 77 | 2026-07-09 · Thursday · 10:23 | Direct push to `main` (no PR) | — none | CLAUDE.md; README.md; docs/BUILD_PLAN.md; docs/EXECUTION_PLAN.md; docs/PLATFORMS.md; docs/project-space/DECISIONS.md; docs/project-space/FEATURES.md; docs/project-space/README.md; docs/project-space/areas/mobile.md; docs/project-space/master-overview.md … (+26 more) (86 files) | `8e983e7` — chore: remove Capacitor WebView app, replace with native mobile |
| 78 | 2026-07-10 · Friday · 00:39 | Direct push to `main` (no PR) | — none | AGENTS.md; CLAUDE.md; HANDOFF.md; README.md; docs/CODEBASE_MAP.md; docs/EXECUTION_PLAN.md; docs/README.md; docs/project-space/…; frontend/src/app/api/attendance/summary/route.ts; mobile-native/HANDOFF.md; workupdate.md (18 files) | `785359e` — fix(attendance): dead-parallel-query bug + full doc sweep post-native-apps |

---

## Keeping this file alive

This is a **living document** — it is only useful if it stays exactly in sync
with the repo. The rule, from here on:

> **Every time anything is added, changed, updated, or removed anywhere in the
> project — code, a doc, a decision, a bug, a feature — a new row goes in the
> matching section above, the same day, before the session ends.**

If a change doesn't fit an existing section, add a new section rather than
mis-filing it — that keeps Sumayya's sheet tabs clean. If you regenerate the
underlying commit data yourself, this pulls it:

```bash
git log --reverse --date=format:'%Y-%m-%d|%H:%M|%A' --pretty=format:'%H|%ad|%an|%s' 
```

Related trackers (shorter, differently-angled views of the same history):
`docs/project-space/CHANGELOG.md` (PR/date list), `docs/project-space/WORKLOG.md`
(narrative journal), `docs/project-space/BUGS.md` (bug log only),
`docs/project-space/DECISIONS.md` (decisions only), `HANDOFF.md` (forward-looking,
not history).
