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
| 2026-07-10 | Fri | (this session) | **Fixed** a bug in the batch endpoint above: one of its "3 parallel" queries was dead (`subjectId: { in: [] }`, always empty) while the real query ran again sequentially — defeated the parallelism and tripped a lint error | backend | Found while running `npm run lint` cold, a day after the perf commit shipped | Nisham + Claude Sonnet 5 | uncommitted — `frontend/src/app/api/attendance/summary/route.ts` |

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
| 2026-07-10 | Fri | (this session) | **Fixed** a stray uncommitted edit that changed the Settings "About" version-string fallback from `"0.1.0"` to `"V0.1.0"` (inconsistent with `project.yml` and the release-tag convention) | mobile-native | Found during this session's doc/code sweep — reverted | Nisham + Claude Sonnet 5 | uncommitted — `SettingsView.swift` |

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
| 2026-07-10 | Fri | (this session) | Batch attendance-summary endpoint ran a dead query inside a `Promise.all` (always-empty `subjectId: { in: [] }`) while the real query ran again sequentially — defeated the parallelism, tripped a lint error | backend | 🟡 Minor | ✅ Fixed (uncommitted) | Found running `npm run lint` cold, day after the perf commit shipped | Nisham + Claude Sonnet 5 | uncommitted, `frontend/src/app/api/attendance/summary/route.ts` |
| 2026-07-10 | Fri | (this session) | Stray uncommitted edit changed an iOS version-string fallback to an inconsistent format (`"V0.1.0"`) | mobile-native | 🟡 Minor | ✅ Fixed (uncommitted) | Found in `git status` at start of session | Nisham + Claude Sonnet 5 | uncommitted, `SettingsView.swift` |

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
| 2026-07-10 | Fri | (this session) | **Changed** rewrote root `HANDOFF.md` (was claiming `mobile-native/` uncommitted — false since Jul 8); **fixed** `mobile-native/HANDOFF.md` status table + next-steps; **updated** `TASKS.md`, `FEATURES.md`, `CHANGELOG.md`, `WORKLOG.md`, `areas/frontend.md`, `areas/backend.md`, `areas/database.md`; **added** `ABOUT.md`/`DESIGN_BRIEF.md` to the doc catalogs in `docs/README.md` + `master-overview.md`; **fixed** a stale contradictory closing line in `EXECUTION_PLAN.md`; **updated** root `CLAUDE.md`, `AGENTS.md`, `README.md`, `docs/CODEBASE_MAP.md` status/structure sections | docs (repo-wide) | The Jul 9 work (Android app, perf pass, Capacitor removal, About/design-brief docs) hadn't fully propagated into every tracker | Nisham + Claude Sonnet 5 | uncommitted (doc-only changes) |
| 2026-07-10 | Fri | (this session) | **Added** this file (`workupdate.md`) — the complete categorized work ledger | docs | Requested explicitly, for Sumayya's Google Sheet data entry | Nisham + Claude Sonnet 5 | uncommitted, new file |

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
