# Task Tracker

What's done, what's in progress, what's left — grouped by milestone. Detailed feature history is in [`FEATURES.md`](./FEATURES.md); this is the actionable board.

**Status:** ⬜ To do · 🔄 Doing · 👀 Review · ✅ Done · ⛔ Blocked
_Last updated: 2026-12-04._

## 🔄 Web beta — 1 January 2027 (mobile app 31 January)

Scope: [`../Vespor_PRD_WebBeta.md`](../Vespor_PRD_WebBeta.md). Tickets live on the Jira VAS board. Sections below are history.

- ✅ File upload and AI tools hidden for the beta (#250)
- ✅ Web onboarding merged (#252)
- ⬜ Browser-check onboarding, then open `/onboarding` in production
- ⬜ Validate and open student pages (VAS-59)
- 🔄 Account relink and uninvited denial on production (VAS-8)
- ⬜ Decide how the cohort signs up (VAS-62); open `/sign-up` for them
- ⬜ Account deletion control in the web workspace
- ⬜ Update privacy and terms for the beta scope; add a feedback route beyond email
- ⬜ Verify analytics and error monitoring
- ⬜ Set the `CRON_SECRET` GitHub secret
- ⬜ Security pass before launch

## 🔄 Beta V1 restart — launch Oct 15, 2026 (DEC-054, started 2026-09-30)

Full plan: phases 0–3 (housekeeping → launch-critical → landing redesign → AI upgrade).

- 🔄 **Phase 0 — housekeeping:** ✅ launch date → Oct 15 · ✅ Dependabot ignores majors of pinned stack · ✅ stale tasks closed · ⬜ merge #196 (BUG-031/032/033) + #195 (deps) · ⬜ close #180–183 (majors)
- ⬜ **Phase 1a — production Clerk** (DNS first; migrate users by verified email + relink fallback in `getOrCreateCurrentUser()`; CSP for `clerk.vespor.app`)
- ⬜ **Phase 1b — free-only launch:** Pro shows "coming soon" when no payment provider configured
- ⬜ **Phase 1c — Sentry + PostHog** keys (incl. server `SENTRY_DSN`, missing from `.env.example`)
- ⬜ **Phase 1d — launch gate → env flag** in `middleware.ts` **and** `app/page.tsx`
- ⬜ **Phase 1e — verification:** human sign-up on prod, `VERSION_CHECKLIST.md` §1–§7, digest cron, Lighthouse ≥ 85
- ⬜ **Phase 2 — landing full visual redesign** (drop duplicate `/landing` → redirect `/`)
- ⬜ **Phase 3 — AI upgrade (post-launch):** generate from notes/files → streaming → persistence → RAG tutor

## ✅ Done — frontend rebuild merged to main · session-end docs sync · deployed (2026-08-02)

- ✅ **Frontend rebuild complete and merged** — all 17 commits from `feat/frontend-rebuild` (3c7ac29 through 060b24c) merged to `main` on 2026-08-02 and deployed to production via `vercel deploy --prod` once. Nine unowned surfaces rebuilt (Study/Life/Campus/Career clusters) with graceful error handling on 11 hooks. 15 live bugs fixed (BUG-058…072), all root cause: swallowed 404/401/503 rendered as facts about the student.
- ✅ **Session-end docs sync** — HANDOFF.md updated with 2026-08-02 section, workupdate.md snapshot updated, TASKS.md/FEATURES.md completed, daily updates refreshed. Ledger maintenance per standing rule.
- ✅ **Launch date moved to 2026-08-10** — was 08-01. One-week buffer for verification and key arrivals. Every public-facing date now reads from `launch-date.ts` (single source).
- ✅ **Design elevation across 51 files** — token migration, card/panel unification, iOS zoom fix, input styling completed. Ember tokens fully app-wide.
- ✅ **Pre-launch security fixes** — stopped publishing admin allowlist, closed exploitable pre-launch findings (`a4b7875`, `d4c7066`).
- ✅ **A11y + UI fixes** — closed mobile menu nav tab-order leak, iOS viewport zoom on inputs (`9ea9935`, `c3fbc42`).
- ⚠️ **NOT verified in a browser** — all commits passed lint + tsc + build; Clerk's Turnstile blocks headless walkthrough. Signed-in walkthrough is next highest-value action.
- ⛔ **Production Clerk (pk_test, dev instance) is still #1 launch blocker** — every existing dev-instance account becomes unreachable on launch day. Plan for account migration.

## ✅ Done — habits tracker merged, migrated, deployed + marketing copy fix (2026-07-28, cont'd)

- ✅ **Habit tracker shipped** — PR #164 merged as `bb7ecc8`: Habits tab (4th view on `/tasks`), `undoneHabits` in digest (all 3 renders + `/digest` screen), 16 files, **11 tsc errors cleared**. Migrations `20260728120000_habit_tracker` + `20260728120100_rls_refresh_habits` deployed to prod via `npm run db:deploy` (61 tables, RLS 61/61, `db:diff` clean). Deployed to vespor.app, `/api/habits` 401 (route live).
- ✅ **Marketing copy fix deployed** — PR #164 committed `2431b8c`, bot listing removed from Free tier, marked "coming next" on Pro, WhatsApp card behind "Coming next" badge on `/features`. **Not yet deployed to vespor.app** — next `vercel deploy --prod`.
- ✅ **Deployed to production (earlier)** — `c4f4c14` shipped as `dpl_4CGWAeb9rsvCtkRXGdcjoLWdnbwN`, live on https://vespor.app. Verified after: public pages 200, every authenticated API route 401 unauthenticated, `/api/cron/digest` 401, protected routes 307 to the Clerk dev-instance handshake (a bare `fetch` reports 404 there — known artifact, not a failure).
- ✅ **Retracted the BUG-041 production-outage claim** (`4d04ad1`). It had been written into BUGS, CHANGELOG, LAUNCH_CHECKLIST, HANDOFF and a commit message on the strength of `vercel env pull` returning `DEEPSEEK_MODEL=""`. Vercel `sensitive` vars are unreadable and pull as `""` whatever they contain — `DEEPSEEK_API_KEY` reads identically and is certainly set. The outage was never demonstrated and now cannot be: the original value was deleted during the investigation. **Lesson recorded as DEC-042.**
- ✅ **`DEEPSEEK_MODEL` = `deepseek-v4-flash` on production + preview**, recreated as type `encrypted` so it can be read back and audited (verified via `vercel env pull`). The in-code default is the same string.
- ✅ **The site stopped advertising the chat bots as shipped** (`2431b8c`) — the Telegram bot was a **Free-tier perk** and both bots were **Pro perks** on `/pricing` while returning 503, so the ₹99 upgrade was partly sold on a feature that does not exist. BUG-043, DEC-041, RISK-20. **Live** — shipped as part of the `526ccd4` deploy.
- ✅ **`VERSION_CHECKLIST.md` created** (repo root) — the launch instrument: ~74 unticked verification boxes across §1–§10 organised by what a student does, plus §11 (22 feature areas, 19 in v1) and §12 (the same scope in the student's own words).
- ✅ **Branch hygiene** — deleted two fully-merged stale branches (`chore/post-review-cleanup`, `feat/onboarding-setup-and-v1-parity`), verified by tree comparison because squash merges defeat `git branch --merged`. **Fast-forwarded the six per-area branches** (`ai`, `backend`, `database`, `frontend`, `mobile-native`, `android-native`) from `810cf02` → `3f2ee38`; they had been 182 commits behind, 0 ahead, frozen since 2026-07-13. Kept deliberately — refresh with `git merge --ff-only origin/main`.
- ✅ **GitHub milestones, projects and issue triage** — new `v1.1 — Post-Launch Features` milestone; #101/#102/#103 → Beta V1, #98 → Services & Keys, #47/#48/#49/#94 → Post-Beta, #132 + #136–#142 → v1.1. All three Projects got accurate READMEs; **Vespor Sprint Roadmap is now flagged historical** (its S1 D7 / S2 D14 framing was overtaken weeks ago — the Beta V1 milestone is the real blocker list). Closed #161, #162, **#48** (BUG-009 was Groq's free tier; the provider became DeepSeek 2026-07-14) and **#115** (native apps built and committed; store submission is not a Beta blocker). Comments added to #157, #158.
- ✅ **Deployed — twice more.** `bb7ecc8` (habits + the bot-copy fix) went out in the afternoon, `380f4df` (the redesign) in the evening; `main` == production.
- ⬜ **Walk `VERSION_CHECKLIST.md` §1–§7 on production** — untickable until the launch gate lifts (#158). This is the actual go/no-go.

## 🔄 Doing — premium app redesign (branch `feat/app-redesign-premium`, PR #165 OPEN)

**Status: ✅ MERGED as `380f4df` and DEPLOYED to production 2026-07-28 evening. Browser-verified before merge; design-audit run incomplete (session limits — 7 areas still to run).** Collapsible sidebar rail (240↔64px, ⌘B shortcut), active location bar, PageHeader on 4 pages + planned for 14 total (4 deliberately skipped as structurally different), date eyebrow on dashboard, focus-ring sweep (−31 net lines), stat tiles deep-link, keyboard accessibility (flashcard flip, planner past-class filter, skip-to-content, bottom nav pill), mobile improvements (nav sheet scrollable, SheetTitle), reduced-motion compliance. All on main branch before landing. Branch carries its own edits to DECISIONS.md (DEC-043), CHANGELOG.md, and todayworkupdate.md — **pending conflict when merged**.

- 🔄 **Design audit ran twice** — first attempt all 12 agents hit session limits (reset 4pm IST), re-run completed 5/12 areas before fresh limit (resets 9pm IST). 7 areas never ran: ui-primitives, control-shared, tasks-attendance, ai-community-digest, settings-onboarding-admin, a11y, states. Re-run scheduled for post-9pm IST.
- 🔄 **Browser walkthrough passed** — `feat/app-redesign-premium` checked out, ⌘B round-trip tested, sidebar expand/collapse live, onboarding wizard re-passed end-to-end, 0 console/API errors.
- ⛔ **Known open bugs, deferred to next tranche** — all in `docs/DESIGN_AUDIT_2026-07-28.md` on the branch: Sunday classes save but never render on timetable grid; dashboard verdict/agenda flash false empty states during load; notes/files unreachable for subject assignment (UI path doesn't exist); notes title/tags/search lack visible focus indicator; subjects/[id] avatar ink fails WCAG AA on light theme.
- ⬜ **Re-run the 7 audit areas** after 9pm IST session reset; merge the redesign; tackle the known bugs one by one.

## 👀 Review — onboarding provisioning + v1 parity gaps (2026-07-28, branch `feat/onboarding-setup-and-v1-parity`, MERGED)

**Why this exists:** diffing this codebase against `vespor-v1` surfaced four things the port dropped. Fixing them turned up two more defects that only a running browser could find.

**Status: ✅ MERGED to `main` as `8ecb48e` (PR #156), after a documented pre-launch review, and ✅ DEPLOYED to production 2026-07-28 as `c4f4c14`** (`dpl_4CGWAeb9rsvCtkRXGdcjoLWdnbwN`). Git auto-deploy does not fire — it went out with `vercel deploy --prod`, and the same is true of every ship after it.

- ✅ **Onboarding provisions the account** — 5 → 9 steps (grading scale + attendance rule, term, subjects, timetable); the route creates Semester + Subjects + ClassSlots in one transaction, guarded against duplicate runs. BUG-038, DEC-038.
- ✅ **Colleges are typed, not picked** — 65 seeded universities removed from `seed.ts`; rows created on first use, matched case-insensitively. Fixes `universityName` being accepted and discarded. BUG-037, DEC-037.
- ✅ **Manual attendance carry-over is writable** — new fields on `POST /api/attendance/settings` + `CarriedAttendance` control. BUG-036, and the page/summary disagreement it exposed (BUG-035).
- ✅ **Classes + assessments back on planner and dashboard** — BUG-034.
- ✅ **First-login 500 fixed** — `getOrCreateCurrentUser()` P2002 race. BUG-039.
- ✅ **"No attendance requirement set" lie fixed** — BUG-040.
- ✅ **Walked the wizard in a real browser** — Playwright + Chromium against a scratch Postgres on :5433, all nine steps, 0 console/API errors. Result: 1 user, 1 typed college, 1 term, 3 subjects, 3 class slots, 7 auto-materialised attendance sessions.
- ⬜ **Delete the 65 seeded universities from production** (**#157**) — deliberately NOT done: `onDelete: SetNull` would blank `universityId` on existing profiles and community files. Needs a founder call on whether to migrate or leave them as legitimate user-visible suggestions.
- ✅ **Decide on `weekStartDay` and `country`** (**#160**) — **decided 2026-09-30: deliberately inert for Beta V1.** Both stay on `StudentProfile`, unread and not asked in onboarding; revisit post-launch if a feature needs them (DEC-054).
- ⬜ **Sign-up itself is still unwalked** (**#159**) — Cloudflare Turnstile on Clerk's sign-up form cannot be cleared headlessly, so the walkthrough entered via a Backend-API sign-in ticket. The `/sign-up` form renders correctly but the submit path is unverified by machine.
- ⬜ **Launch gate blocks all non-admin accounts** (**#158**) — `middleware.ts` redirects every signed-in user who isn't in `ADMIN_EMAILS` to `/launching-soon`. Correct pre-launch, but it means onboarding is currently unreachable in production; it must be lifted (or the whitelist widened) on launch day. **This is one of two switches** — `NEXT_PUBLIC_WAITLIST_MODE=false` is the other, and flipping either alone breaks the funnel. See RISK-18 and `LAUNCH_CHECKLIST.md`.

## 🔄 Doing — v1-rethink port (2026-07-27, branch `feat/v1-port`)

**Status: shipped. PR #152 merged as `15eb836`, the four review fixes merged as `302c4a5` (PR #154), the cron fix as `e94101b` (PR #155) — all deployed to production 2026-07-27. `main` no longer carries the attendance bug.**

- ✅ **Applied the migrations to production** — `npm run db:deploy` ran `20260727090000_v1_port_marks_sessions_digest` then `20260727090100_rls_refresh` (verified: 59/59 RLS, 6 scales seeded, existing data intact).
- ✅ **Seeded the grade scales** — `npm run db:seed` upserted 6 system scales by `key`.
- ✅ **Merged PR #154** (`302c4a5`) — four fixes: unordered `findFirst` on attendance (optional `slotId`), assessments ceiling check, digest cursor pagination, CSV transaction. **Three deferred items remain open:** digest UTC midnight (BUG-031), clamp >100% (BUG-032, since downgraded to partly-fixed), scale snapshot rendering (BUG-033).
- ✅ **Deployed to production** (`e94101b`, PR #155) — `/marks` and `/digest` were 404 on the live site until this deploy, because the #152 merge never triggered one.
- ⬜ **Restore the hourly digest cron.** `frontend/vercel.json` runs `30 1 * * *` (daily, 07:00 IST) because Vercel's Hobby plan refuses sub-daily crons *and fails the whole deploy* when it sees one. DEC-035's hourly design is intact in the handler — only the schedule is degraded, so non-IST users only get a briefing if their hour coincides. Fix by moving to a plan that allows it (`0 * * * *`), or by driving `/api/cron/digest` from a GitHub Actions `schedule` with `CRON_SECRET` (free; the endpoint is already idempotent on the user's local date). **Must land before `RESEND_API_KEY`/`FCM_SERVER_KEY` do** — until then the digest cannot send and this is academic.
- 🔄 **Walk it manually** — *the onboarding → dashboard → planner → attendance path was walked in a real browser on 2026-07-28 (see the section above); everything below is still unexercised.* Mark Present/Absent/Excused, cancel one, leave one unmarked, confirm the unmarked and cancelled ones move neither numerator nor denominator. Add internal + external assessments, confirm the total stays blank until both are graded, then edit the subject's credits and confirm CGPA does **not** move. Import `SAMPLE_CSV`, then break a subject name and confirm that row is skipped with a reason rather than guessed. ⌘K. `/digest` + the settings panel. (No longer blocked — PR #154 merged; the attendance bug is off `main`.)
- ⬜ **Exercise the cron** — `curl -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/cron/digest?dry=1`. Confirm 401 without the header, `wrong-hour` for a user off their digest hour, `already-sent` on a second run the same local day, and that an empty digest is suppressed.
- ✅ **Fix false comment in `(dashboard)/layout.tsx`** — _closed 2026-09-30: stale. `middleware.ts` now protects every non-public path by default, so the layout comment is accurate._ Original: it claims "Route protection is handled by middleware.ts" but `/marks`, `/digest`, and every other `(dashboard)` path sit outside the middleware matcher (only `/dashboard(.*)` and `/onboarding(.*)` are listed) — these are client shells fed by auth-guarded routes. No exposure, but the comment will mislead whoever first adds a server-rendered page there.
- ✅ **Decide on `weekStartDay` and `country`** — duplicate of #160 above; decided inert for Beta V1 (2026-09-30).

## 🔄 Doing — iOS-parity feature integration + "Warm Paper" redesign (Jul 14–ongoing, working tree)

⚠️ **This is founder-directed scope BEYOND the Beta V1 PRD.** Track separately; does NOT redefine "Beta V1 done" (Aug 1 launch blockers: prod Clerk P1, payments, legal — all unaffected). Phases 1–4 planned per `docs/IOS_PARITY_REDESIGN_PLAN.md`; currently in **Phase 1 (Foundation)** + **Phase 2 (Data features)** — schema committed, APIs in working tree, pages being built. 

**Phase 1 — Foundation (in progress):**
- 🔄 **New `globals.css` tokens** — Warm Paper palette (cream surface, warm-charcoal text, coral primary, 6-color subject palette). Display font swapped Manrope → **Fraunces** serif. New `.warm-shadow`/`.pressable`/`.tilt-hover` utilities.
- 🔄 **Redesign app shell** — floating capsule mobile bottom-nav with AI sparkle button (mirror iOS); desktop sidebar; framer-motion page transitions.
- 🔄 **Restyle all 14 authenticated pages** to new design system (delete Register/glass remnants).

**Phase 2 — Data features (in progress):**
- ✅ **Schema batch 1 committed** — +5 models (`StudySession`, `Module`, `Lesson`, `Formula`, `ClassSlot`), SRS fields on `Flashcard` (`dueDate`, `intervalDays`, `ease`, `reps`). Synced to Supabase via `db:push` (2026-07-14).
- 🔄 **New API routes** (13 total, all follow the route recipe: userId-scoped, strict Zod, security-reviewed clean):
  - `study-sessions` (create/get/list)
  - `flashcards/review` + `flashcards/[id]/review` (SM-2 via `lib/srs.ts`)
  - `class-slots` + `class-slots/[id]` (personal timetable CRUD)
  - `modules` + `modules/[id]` (course structure)
  - `lessons` + `lessons/[id]`
  - `formulas` + `formulas/[id]` (LaTeX cheat-sheet)
  - `ai/chat/action` (non-streaming intent detection for entity creation)
- 🔄 **New pages**:
  - `/focus` (Pomodoro timer, confetti, logs `StudySession`)
  - `/review` (cross-deck SRS with 3D flip card)
  - `/timetable` (weekly grid CRUD for personal `ClassSlot`)
  - `/toolbox` (ASCII/Big-O/resistor/SI-prefixes/unit-converter reference, pure frontend)
  - `/planner` (client-derived today-plan + recharts weakness radar)
  - Dashboard **study heatmap** (15-week coral ramp) + **mastery rings**
- 🔄 **Subject-detail integration** — modules/lessons + cheat-sheet (KaTeX)
- 🔄 **Note checklists** — TipTap TaskList extension
- 🔄 **AI chat entity-creation** — confirm-to-create subject/task/note via `action-confirm.tsx`
- 🔄 **New deps**: `framer-motion`, `katex`, `canvas-confetti`, `@tiptap/extension-task-list`, `@tiptap/extension-task-item`
- 🔄 **Nav update** — added Timetable (Study group) + Focus/Planner/Review/Toolbox (new Practice group) in `lib/nav.ts`

**Quality gates (in progress):**
- ⏳ `npm run lint` (not yet run on full working tree)
- ⏳ `tsc --noEmit` (pending)
- ⏳ `npm run build` (pending)
- ⏳ Adversarial review: `security-review` + `code-review` (deferred to end of feature phase)

**Deferred intentionally (Phase 3+ / optional):**
- PDF editor (deferred — heavy, annotation is separate product)
- Whiteboard/drawing canvas (deferred — Phase 3)

---

## ✅ Done — session (Jul 14, Telegram/DeepSeek + reconciliation + db:push)

- ✅ **AI Groq → DeepSeek** (`deepseek-chat`, OpenAI-compatible) — resolves BUG-009.
- ✅ **Telegram bot** added (universal, free + Pro) + **WhatsApp** made **Pro-only** (link route 403 + settings gate; `PLAN_LIMITS.telegramBot` both, `whatsappBot` Pro). Bot API base configurable (`TELEGRAM_API_BASE_URL`) for self-hosting `tdlib/telegram-bot-api`.
- ✅ **`db:push` applied** — `telegram_accounts` table created on Supabase (verified "in sync"). Bot just needs a token to go live.
- ✅ **Reconciled onto the parallel `main` redesign** (rebase, not force-push) — kept its CSP fixes + glass shell + public pages, layered on the verdict-hero dashboard + grouped sidebar + backend + `/refund`·`/about`. Unified on one `PageHeader`. Shipped to prod.
- ✅ **iOS + Android API base → `vespor.app`** (was `scholr-in.vercel.app`).
- ✅ **`database/tsconfig.json` hardened** (Node `lib`/`types`, `resolveJsonModule`, consistent-casing).

## ✅ Done — session (Jul 14, "The Register" app redesign)

- ✅ **Full authenticated-app redesign — "The Register"** (all 16 pages + shell). New identity: the app as a student's living academic register, extending the public-page document language inward. Foundation (`globals.css` ledger motifs + `components/register/{register-header,ledger-row,verdict}`), sidebar rebuilt as a grouped register index with coral binding-tab, mono `Register / <section>` breadcrumb in top/admin bars. Signature: **bunk-verdict hero** on the dashboard (SAFE/ATTEND stamp + "skip N more", from `useAttendanceSummary`) replacing the generic stat rings. `RegisterHeader` applied to every page. lint + tsc + build all clean. Not yet committed/deployed.

## ✅ Done — session (Jul 14, legal/about pages + integration prep)

- ✅ **Public legal + About pages built** — `/privacy`, `/terms`, `/refund`, `/about` (shared `components/legal/legal-layout.tsx`, academic-document identity). Wired into all public footers (home, pricing, contact) + added to middleware launch-whitelist. Content drawn from `docs/legal/*` + `docs/ABOUT.md`. **Legal pages still need lawyer review before public launch** (registered address, grievance officer, dates are default/known values). Unblocks Razorpay/Stripe onboarding (both require public policy URLs). lint + tsc + build clean.
- ✅ **Task-digest cron wired** — added `frontend/vercel.json` with the daily `0 3 * * *` schedule the `/api/cron/task-digest` route documented (inert until `CRON_SECRET` + Resend land).
- ✅ **WhatsApp env-name bug fixed** — `lib/whatsapp.ts` read `WHATSAPP_TOKEN` but every doc + `.env.example` uses `WHATSAPP_ACCESS_TOKEN`; the bot would have failed to configure at key-drop. Code now matches the canonical name.
- ✅ **`DEEPSEEK_API_KEY` added to `.env.example`** — the active AI provider was undocumented in the template.

---

## ✅ Done

- ✅ Monorepo scaffold (Next.js 14, TS, Tailwind, shadcn, CI) — Sprint 1
- ✅ Supabase connected: 45 tables + pgvector + RLS + storage + 65 universities (expanded from 20 nationwide coverage)
- ✅ Clerk auth wired (middleware, webhook → user sync, `useUser`)
- ✅ Onboarding + app shell + dashboard
- ✅ Subjects / Notes / Files / Tasks (CRUD)
- ✅ Attendance + bunk calculator ⭐
- ✅ AI study tools (flashcards/quiz/explainer/mindmap/chat) ⭐
- ✅ Stripe billing (code, guarded)
- ✅ Community library + Razorpay + WhatsApp bot + Resend + monitoring (all built, guarded)
- ✅ Waitlist page + landing CTA (#30)
- ✅ Founder/admin dashboard (#32)
- ✅ Canonical Vercel project fixed; old `frontend` project deleted (#33 + Jul 4)
- ✅ **Student streams feature** — 4 PRs (#34, #38, #36, #37), verified E2E
- ✅ **Admin → Clerk email allowlist** (#39), verified E2E
- ✅ Security review (clean) + code review high (1 finding → fixed #40)
- ✅ Docs swept: Beta date Aug 3→Aug 1, old URL → canonical
- ✅ Production E2E pass (10/11 flows working)
- ✅ **AI provider NVIDIA → Groq** (#43), verified generating on prod
- ✅ AI upstream timeout guard (#42) + error logging (#41)
- ✅ Dependabot triage — 4 incompatible majors closed
- ✅ **Native SwiftUI iOS app** (`mobile-native/`) committed — Dashboard, Subjects, Attendance+bunk, Tasks, Notes, Settings
- ✅ **Native Kotlin/Compose Android app** (`android-native/`) built + committed — parity with iOS
- ✅ **Capacitor `mobile/` app removed** (Jul 9) — native apps are the mobile path now
- ✅ **Perf pass**: API cache headers, auth cache, 4 composite DB indexes, batch `/api/attendance/summary` endpoint, iOS URLCache + response cache
- ✅ `docs/ABOUT.md` (public About page content) + `docs/DESIGN_BRIEF.md` (cross-platform design brief)
- ✅ Fixed a lint/logic bug in `/api/attendance/summary` (dead parallel query, sequential real query) — reworked to fetch settings correctly in parallel
- ✅ GitHub Actions dependency bumps merged: `actions/checkout` 4→7 (#4), `actions/setup-node` 4→6 (#1), `github/codeql-action` 3→4 (#2), `gitleaks/gitleaks-action` 2→3 (#3) — build/lint/gitleaks/audit all green; one real merge conflict in `ci.yml` resolved along the way
- ✅ Added a standalone `/landing` route (`frontend/src/app/landing/page.tsx`, a copy of the homepage) at explicit request
- ✅ **Vespor rebrand complete** — all 7 phases (web UI, email/WhatsApp, domain strings, npm packages, docs sweep, mobile rename iOS+Android, final sweep) committed and pushed. vespor.app domain live at https://vespor.app with DNS + SSL.
- ✅ **Logo & LogoMark component** (Jul 14, `9232281`) — new ticket-stub tile design with punch-notch + pen-stroke V (deployed).
- ✅ **Clerk auth pages redesigned** (Jul 14, `f99d646`) — themed via CSS-variable-backed appearance config + admit-card-style wrappers (deployed).
- ✅ **Auth overlap fixed** (Jul 14, `e07ff19`, `35838d3`) — Clerk `<SignIn>` card overflow by 49px fixed (widened to `max-w-md` + CSS-object card appearance for Clerk CSS-in-JS specificity) + aurora background revealed + floating particles + card hover glow (deployed).
- ✅ **Favicon regenerated** (Jul 14, `c0e504d`, `2256255`) — terracotta V logo, proper SVG/ICO + metadata (deployed).
- ✅ **Security audit** (Jul 14, `ee23dd8`–`ab2334b`) — 4-dimension review: 13 findings, all critical/medium fixed (IDOR, TOCTOU, rate-limit, CSP, TanStack cross-user cache). Launch-gating + `/launching-soon` page. (deployed)
- ✅ **Primary color → orange + theme fixes** (Jul 14, `3239df5`) — light mode primary blue→coral (#C97254), forced dark theme, SSR-safe countdown timer, sign-out redirect fix. (deployed `dpl_EZDVcQcEfBfhCfod1zjENz3RiLKU`)
- ✅ **Landing page redesigned** (Jul 14, `27840ac`) — notebook-cover hero, margin rule, subject-code feature tiles, student-ID pricing, margin-note testimonials, real interactive bunk-calculator widget (deployed).
- ✅ **Waitlist page redesigned** (Jul 14, `42d5787`) — enrollment-form aesthetic, stream picker, perforated dividers, Student ID card success state (deployed).
- ✅ **GitHub org migration** (Jul 14) — `devcnisham` → `gaphatch-com/vespor.app`, 4 collaborators invited, `.github/CODEOWNERS` + `.github/workflows/auto-assign.yml`, 6 long-lived branches, 3 GitHub Projects, all issues/features/tasks migrated.
- ✅ **Waitlist animation orchestration** (Jul 14, `0477000`) — full layer (staggered page load, split-flap digit reveal, tear/drop transition, micro-interactions on stream picker + inputs). All animation gated by `prefers-reduced-motion`. Deployed to prod.
- ✅ **Searchable college dropdown** (Jul 14, `4734916`) — replaced free-text college field with `ComboBox` picker backed by `/api/universities`. Shows top matches on focus, filters as you type, falls back to free text if offline. Deployed to prod.
- ✅ **Universities registry expanded to 65** (Jul 14, `0b0da9c`) — deep Karnataka coverage (13 colleges) + nationwide spread (all underrepresented states + major IITs/NITs). Seeded via `npm run db:seed`, verified through `/api/universities` API.
- ✅ **App icon/favicon swapped to new terracotta V logo** (Jul 14, `2256255`) — replaced the old indigo mark (was rendering dark/indistinct at 16px, mistaken for the Vercel logo) with a vector rebuild of the user-supplied logo (`#C97254`, same rounded-square + notch mask technique). Deployed to prod.

## 🔴 To do — before MVP (2026-07-06)

- ⛔ **AI: [DONE] provider swapped Groq → DeepSeek** (Jul 14) — code done; ⚠️ needs `DEEPSEEK_API_KEY` set in Vercel or AI is guarded/down.
- ✅ **Full authenticated E2E re-run** — 10/10 on prod (Jul 6), AI live
- ✅ Live on **vespor-in.vercel.app** (dev Clerk — fine for MVP)
- ⬜ **Demo video + one-pager**
- ⬜ **Decide waitlist vs open sign-up** for launch day (`NEXT_PUBLIC_WAITLIST_MODE`)
- ↪ Production Clerk + `CLERK_WEBHOOK_SECRET` → **moved to Beta**

## 🟡 To do — before Beta (2026-08-01)

- ⬜ **Production Clerk instance** — Clerk prod instance, `pk_live`/`sk_live`, `CLERK_WEBHOOK_SECRET`. (The `vespor.ed.co` custom domain plan was dropped 2026-07-14 — `vespor.app` is the only production domain, no DNS work needed here.)
- ⬜ **Razorpay** — start account/KYC application (slow approval) → keys + webhook
- ↪ **WhatsApp Cloud API → v1.1, not Beta** (DEC-041) — start Meta Business verification anyway (it is the long pole); then keys + confirm the DB `verifyCode` fields. Same for the **Telegram bot** (token + public webhook). Neither is advertised on the site any more (BUG-043).
- ⬜ **Resend** — key + verified domain + `CRON_SECRET` (✅ `vercel.json` cron entry now added)
- ⬜ **Sentry + PostHog** — DSNs/keys
- ⬜ Lighthouse ≥ 85 perf pass · cross-browser QA
- ⬜ Medical-mode content polish · pick beachhead college/city (founder decision)

## 🔵 Track B — Vespor rebrand external (needs dashboard access)

- ⬜ **Clerk rename** — fold into the already-planned prod-Clerk + custom-domain migration, don't do it twice
- ⬜ **Supabase display name** — rename `scholr-beta`→`vespor-beta` (cosmetic)
- ⬜ **Resend** — set up `mail.vespor.app` fresh (**priority** — `EMAIL_FROM` already points at `hello@vespor.app`)
- ⬜ **Stripe/Razorpay** — name the product "Vespor Student Pro" when connecting (not connected yet — zero migration cost)
- ⬜ **WhatsApp Cloud API** — set Business profile display name to "Vespor" (not connected yet)
- ⬜ **GitHub** — optionally `gh repo rename devcnisham/scholr vespor` (changes clone URL)
- ⬜ **scholr-files Supabase storage bucket rename** — needs actual bucket migration, not a text edit. Deferred.

## 🟢 Backlog — post-Beta (Phase 2+)

- ⬜ Lecture + Whisper · PYQ intelligence · screenshot OCR · AI tutor/RAG
- ⬜ Commerce stream mode (un-reserve) · Teacher mode · Institution mode
- ✅ Telegram bot (built Jul 14 — free + Pro; awaiting bot token) · ⬜ gamification
- ✅ _(superseded 2026-09-30 by #195 minor/patch group; majors now ignored in `dependabot.yml`)_ Housekeeping: rebase + merge Dependabot #45 (minor-and-patch group, 14 updates) — GH-Actions bumps (#1–#4) already merged
- ✅ **Wired `DataStore.swift` into the iOS app** (Jul 14) — replaced the 5 per-view ViewModels + `SessionStore` with the shared `DataStore` (owned by `MainTabView`, injected via `.environment`, `prefetchAll()` on sign-in for instant tab-switches + optimistic mutations + SWR caching). Added `LoadState` projections so views were near drop-in. Attendance tab now derives each bunk verdict locally from prefetched data (dropped the per-tab `/api/attendance/summary` call). Deleted `SubjectsViewModel.swift`, `TasksViewModel.swift`, `AttendanceViewModel.swift`; regenerated the Xcode project; **`xcodebuild` BUILD SUCCEEDED** on the iOS 26 Simulator SDK.
- ⬜ Native mobile feature parity: AI tools, community, billing, WhatsApp on both `mobile-native/` + `android-native/`
- ⬜ Native mobile store submission (App Store / Play Store) — signing, listings, review

---

_Source: `master-overview.md` §8–§9 + `../EXECUTION_PLAN.md`. When a task moves, update it here **and** the relevant `areas/` file._
