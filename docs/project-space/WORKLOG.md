# Work Log

A dated journal of work sessions — what was done, decided, found, and what's next. The narrative behind the changelog. Newest first.

## 2026-12-03 — Review audit, account enumeration fix, working-tree recovery

PR #239 merged and deployed. 454 tracked files vanished from the main checkout (cause unknown); restored and merged via #237. #241, #242, #243 merged and deployed. #245 (home page image sizes) merged and deployed. Details in `summarizechat.md`.

## 2026-08-19 — iOS device signing; real-device prep

**Automatic signing with a personal team (`1f9b60b`).** `ios-native/project.yml` gained `CODE_SIGN_STYLE: Automatic` + the personal Apple team id `W5Y853TQYX` (nishhaamm@icloud.com), so `xcodebuild` can install the app to a physical iPhone instead of simulators only. One caveat surfaced: Xcode's account store must be signed in once through the GUI before CLI builds can fetch signing profiles — no profiles fetched yet, so real-device installs wait on that one-time manual step.

**Simulator verification, two form factors.** Built, installed, and launched on the iPhone 16 Pro and iPad Pro 11-inch (M4) simulators — the iPad run exercises the family-2 layout added yesterday. iPhone 15 Pro Max is connected and ready; device install pending the Xcode GUI sign-in.

Deploy state: no web deploy — native-only commits. `main` == `1f9b60b`; prod still serving `vespor-8j0orhxwe` (`2cf1bbe`, PR #190).

## 2026-08-18 — Codebase reorganization (PR #190); iOS iPad support

**PR #190 (`2cf1bbe`) merged + deployed — the codebase reorganization: features own their code.** Every feature now owns its UI + data + feature-scoped logic under `frontend/src/features/*` (25 feature folders); `lib/` was split into 8 domain subfolders — `lib/auth`, `lib/ai` (the DeepSeek client, now `ai/client.ts`), `lib/attendance`, `lib/time`, `lib/payments`, `lib/notifications`, `lib/integrations`, `lib/motion` — plus 9 cross-cutting files that stay at `lib/` root. `components/` shrank to shared-only units, `hooks/` to 3 cross-cutting hooks, and `app/` was left untouched: pure Next routing. Pure restructure per `docs/superpowers/specs/2026-08-17-codebase-organization-design.md`, executed with `git mv` + import rewrites and **zero frontend logic change** — verified by a 1,729-line pairwise diff, clean `tsc`, per-phase task reviews, and a final whole-branch review. The docs system caught up: `docs/README.md` index, `CODEBASE_MAP.md` as the stranger-meets-repo entry point ("where does feature X live" answers itself), and 6 superseded docs archived to `docs/archive/`. Decision DEC-053. Deployed `vespor-8j0orhxwe` → vespor.app.

**iOS iPad support (`54b3470`).** `ios-native/project.yml` `TARGETED_DEVICE_FAMILY` `"1,2"` — the app now builds for and runs on iPad. Verified on the iPad Pro 11-inch (M4) simulator.

Deploy state: `vespor-8j0orhxwe` (`2cf1bbe`, PR #190) live on vespor.app; `main` == production.

## 2026-08-17 (cont'd, PM) — iOS review passes; Android rebuilt in place; first native emulator walkthrough

**PR #187 (`fb4a958`) merged + deployed — the ios-native rebuild, all six phases.** Then two review agents ran against the merge: security (no Highs; six Medium/Low) and code (12 findings, 3 HIGH). Every finding was fixed across two commits (`f977630` security, `7dfed11` code): the 3 HIGHs were (1) the onboarding gate read `onboardingCompleted` — a field the API doesn't return, so the wizard would have forced every launch; now a persisted per-user flag with a subjects-count fallback, (2) `APIClient.patch` used against PUT-only `tasks/[id]`/`notes/[id]` — task toggle and note save were 405ing; switched to `put`, (3) `Note.content` is TipTap JSON on web notes — a `String` decode threw on every web-created note; NoteContent now decodes string or doc (text extracted) and the editor warns before overwriting with plain text. Plus: digest `undoneHabits` objects and nullable task subject, bare-array decodes for `/api/universities` + `/api/grade-scales`, typed-but-not-picked college sent as `universityName`, creditHours rounded to int (Zod `.int()` rejects decimals), slot HH:MM validation, explainer levels cut to the two the server understands, `recordAiTokens` now increments so multi-spend routes count fully, AiUsageLog reserved only after form validation so garbage uploads can't burn quota, PDF text-layer match array capped at 50k, multipart CR/LF + boundary sanitization, per-account cache keys + `resetCaches()` on sign-in/sign-out, and the OCR→note path writes the minimal TipTap doc so the web editor renders it. Redeployed (`vespor-koi9armr7`).

**Android rebuilt in place (`e87c08f` + `5bc97f8`)** — founder decision: replace `android-native/`, not side-by-side. Same spec as iOS: Ember v2 light+dark tokens (hsl-exact), six bundled TTFs, an account-scoped ApiClient (PUT for tasks/notes, multipart sanitization, 300s call timeout, plan-limit + 429 surfacing), the full DTO set (TipTap-doc note decoding, digest object shapes, bare-array decodes), a **correct bunk-calculator port** — the old one only counted PRESENT/LATE; CANCELLED and unmarked now count toward neither, with summarize + marginSentence — a MarksCalculator port, and every screen: 9-step onboarding, Today, Subjects, Notes, Files, Tasks, Attendance+bunk, Marks/GPA, AI hub, Library, Digest, Voice (MediaRecorder), PYQ (upload + practice-set generate), OCR, Profile. Two build lessons: **system JDK 25 breaks Gradle 8.11** ("What went wrong: 25.0.1") — Android Studio's bundled JBR 21 fixes it; and font filenames in `res/font/` must be lowercase.

**First native walkthrough — on the Android emulator, against prod, with a real signed-in account.** Every tab renders real data (Today gauge "Data Structure 100% · 1 class to spare · Requirement 85%", AI badge "3 of 3 generations left today", community files, profile). Marking a class Present live-updated the bunk verdict (0→1 class to spare); task creation POSTed and persisted across relaunch. Two defects found and fixed (`52580bf`): a transient 401 on cold start — the cached JWT (~60s lifetime) can expire inside the 45s token-cache window, so both clients now retry once on 401 with a forced-fresh token — and Android had five screens (Notes/Files/Tasks/Attendance/Marks) with no navigation path; Today gained a quick-links row and all five gained back buttons. The iOS simulator walkthrough still needs a human sign-in (Clerk Turnstile can't be automated).

_Add an entry at the end of each work session._
_Last updated: 2026-08-19._

---

## 2026-08-17 — Query keys are identity-free; the Today screen's attendance is one round-trip

**All 34 hooks under `frontend/src/hooks/` dropped `user?.id` from their React Query keys.** Keys carrying the Clerk user id looked like cache isolation, but Clerk hydrates asynchronously: the first render keyed off `undefined`, the fetch went out, Clerk resolved, the key changed — and every query on the page refetched. That doubled every request on every cold load. Keys are now identity-free, so a load fires each request exactly once. Touched: `use-ai`, `use-attendance`, `use-certifications`, `use-class-slots`, `use-community`, `use-dashboard-layout`, `use-digest`, `use-expenses`, `use-files`, `use-formulas`, `use-forum`, `use-friends`, `use-habits`, `use-internship-applications`, `use-library-items`, `use-marks`, `use-modules`, `use-note-shares`, `use-notes`, `use-resource-links`, `use-resume`, `use-review`, `use-schedule`, `use-shared-notes`, `use-skills`, `use-study-groups`, `use-study-sessions`, `use-subjects`, `use-tasks`, `use-telegram`, `use-user`, `use-whatsapp` — and the rest.

**Cache isolation moved into one mounted component.** New `frontend/src/components/layout/query-identity-reset.tsx`, mounted inside `ClerkProvider` via `providers.tsx` (only when the Clerk publishable key exists, so the app still builds before auth is wired). It watches the signed-in identity and calls `queryClient.clear()` when that identity actually changes — an account switch or a sign-out. The **first** known id is deliberately NOT cleared: that is the initial sign-in, not a switch, and clearing there would throw away the in-flight results the cold load just paid for. This component replaces per-key user ids as the isolation mechanism. Decision: DEC-051.

**New `GET /api/attendance/day?date=yyyy-mm-dd` — one round-trip for a whole day.** `frontend/src/app/api/attendance/day/route.ts` returns every attendance record on a single day across all subjects. The Today screen previously called `/api/attendance?subjectId=…` once per distinct timetable subject, and each call returned that subject's ENTIRE history just so the component could find today's row — N requests plus a full history download to render N tick marks. The route follows the standard recipe: `serviceConfigured()` guard → `getCurrentUserId()` → `checkRateLimit` against `RATE_LIMITS.read` → regex validation of the date param (400 on anything but `yyyy-mm-dd`) → userId-scoped Prisma query → `Cache-Control: private, max-age=15`. Read-only on purpose: session rows are materialised lazily by `lib/sessions.ts` via the existing summary/unmarked endpoints the Today screen already renders. `use-attendance.ts` was rewritten around the day endpoint (day records carry `slotId`, which the per-subject shape omits — the Today screen needs it to tell a lecture from a lab), and `today-classes.tsx` fetches the day once instead of per-subject history.

**Also on the branch:** the duplicate CodeQL workflow removed (`3a02a9e` — the branch's committed head); `VERSION_CHECKLIST.md` gained a "Sign up with email" row in the onboarding section (plus formatting fixes); week-of-Aug-11 plans landed in `docs/team/{affan,nisham,sumayya}/TASKS.md` — production Clerk key swap, CI-green verification, authenticated E2E pass with Sumayya, service-key flips.

**Deploy state (as of the morning):** everything above was **uncommitted** on branch `chore/remove-duplicate-codeql` (42 modified + 2 new files in the working tree) — nothing merged or deployed at that point; `main` = `f67aa7f` (PR #177, TipTap v3 — landed 2026-08-06). All of it merged and deployed later the same day — see the (cont'd) section below.

## 2026-08-17 (cont'd) — Merged, walked against production, deployed; native iOS rebuild

**The morning branch landed as PR #184 (`7d43479`)** — identity-free keys, `/api/attendance/day`, the duplicate-CodeQL removal, and the checklist/team-plan docs. Then the signed-in production walkthrough finally happened — the thing every session since 07-31 had listed as the highest-value next step. Two real accounts, Playwright + Chromium, sign-in via Clerk Backend-API tickets (Turnstile still blocks headless sign-up): every query fired exactly once on cold load, `/api/attendance/day` came back in one round-trip, and an A→B account switch cleared cleanly. The walkthrough earned its keep — the **first-known-id guard in `QueryIdentityReset` had captured the pre-hydration `null`**, so `null → user` looked like an identity switch and refired all ten dashboard queries ~1.3s after the sign-in landing: the exact doubling the refactor was built to kill, moved ~1.3s later. PR #185 (`09b01c5`) makes the guard ignore the null→user case — only real switches clear, and sign-out still clears so a later sign-in has nothing stale to drop. DEC-051 carries the refinement.

**PR #186 (`5d6385e`) — AI chat on the Life hub.** `/life` drops the Attendance card (attendance stays in subject-detail tabs + the standalone `/attendance` page) and gains an "Ask Vespor" HubSection carrying the full chat, extracted verbatim from `/ai/chat` into `frontend/src/components/ai/chat-panel.tsx` with a `compact` prop (max-h-96, internal scroll). The chat logic is byte-identical to the page — no fork to drift.

**The deploy saga — three failures taught the lesson that became DEC-052.** (1) `missing_archive`: the upload from disk — native apps incl. DerivedData, `.claude/worktrees`, `docs/` — exceeded Vercel's 15000-file upload cap. A new root `.vercelignore` pins the upload to the four npm workspaces plus root config; native apps and docs never reach the deploy. (2) `npm run build` exit 1 on Vercel while local passed: Vercel's fresh install resolves a newer TypeScript than local `node_modules` and rejected `segments?: unknown` in `frontend/src/lib/groq.ts` — a file that was untracked in git but uploaded from the working tree, which is exactly why CI could never have caught it. The cast is now typed and the file committed (`bcad4c9`). (3) Success, three deploys all Ready and aliased vespor.app: `vespor-azj08u1vz` (refactor + #185), `vespor-bjv3aodsv` (groq fix), `vespor-9xizirz4n` (#186).

**Native iOS rebuild on `feat/ios-native-rebuild` (`8b8818b`, ahead of main)** — `ios-native/` tracked at last: nine-step onboarding flow, AI hub (flashcards/quiz/explainer), chat, attendance, RootView auth gate, and an APIClient sending the Clerk bearer to the same Next.js API routes. Build fixes this session: xcodegen regen (the AI feature files were missing from `Vespor.xcodeproj` — "cannot find AiHomeView"), QuizView "New quiz" let-shadowing + completedView parameter reference, and the onboarding-workspace bug — `OnboardingFlow` is presented inline, so `dismiss()` was a no-op after Finish and the user stayed stuck on setup; it now takes an `onFinished` closure and RootView flips its onboarding flag to land in `MainTabView` (BUG-082). Plus `4a5432e` on mobile-native: DashboardView `ForEach` collections mapped for stable identity.

**Deploy state (end of day):** `main` = `5d6385e` (PR #186) == production (deployment `vespor-9xizirz4n`, aliased vespor.app). `feat/ios-native-rebuild` carries `8b8818b` + `4a5432e` ahead of main.

## 2026-08-06 — Tailwind v4 and TipTap v3 migrated (PRs #176/#177)

**Tailwind v3.4 → v4 (PR #176, merged `4ae65f1`).** Dependabot #173 bumped `tailwindcss` 3.4.19 → 4.3.3 and the build broke on `darkMode: ["class"]` no longer being a valid config type. That was not a bump, it was a migration: v4 replaces the JS config with CSS. `tailwind.config.ts` is gone; its theme is an `@theme` block in `globals.css` with all 47 colour tokens plus every radius/font token carried over (checked by diffing the token names out of both files, not by eye). `darkMode: ["class"]` became `@custom-variant dark`, the container config became `@utility container`, `postcss.config.mjs` uses `@tailwindcss/postcss` (postcss-import and autoprefixer are built into v4 and were dropped), and `tailwindcss-animate` loads via `@plugin` instead of the config's plugins array. Ran with the official `@tailwindcss/upgrade` codemod, then reviewed — it renamed utilities in ~130 of the app's 245 components across 91 files (+1120/−1104). The codemod got three things wrong, all the same mistake: `outline` is both a Tailwind utility and a shadcn Button variant, so `variant="outline"` was rewritten to `variant="outline-solid"` in three files and broke the type-check; reverted those (the one real class usage kept the rename). Verified: lint clean; production build passes both with Clerk keys and with `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` empty (what CI does); landing and waitlist render correctly in a browser with the custom palette, serif accents, cards and countdown intact; the dark variant applies.

**TipTap v2 → v3 (PR #177, merged `f67aa7f`).** Dependabot #170 and #172 each bumped one `@tiptap/*` package to v3 and both failed TS2769. Neither was wrong about the version — TipTap requires every `@tiptap/*` package on a matching major, and bumping one while the rest stayed on v2 produces a mismatched schema whose types do not line up. Split across two PRs, neither could ever pass. Bumping all five together — react, starter-kit, pm, extension-task-item, extension-task-list — compiles with no source change at all: only one file imports TipTap, and every API it uses (`useEditor`, `EditorContent`, the `toggle*` chain commands, `isActive`) is unchanged in v3. The real risk was never the types but whether notes already in the database still parse. v3's StarterKit adds link, underline and list-keymap and drops nothing this editor produces; verified rather than assumed: building the v3 schema from the exact extension list this component uses registers every node and mark the toolbar can create (heading, bulletList, orderedList, listItem, taskList, taskItem, blockquote, codeBlock, horizontalRule, hardBreak), and a representative stored document round-trips through `nodeFromJSON` and passes `check()` with its text intact. Lint clean; production build passes with and without Clerk keys. **NOT verified: the editor driven by hand** — /notes is behind auth, so nobody has typed into it under v3; the schema check is evidence the content model survives, not that the toolbar feels right.

**Deploy state:** `main` = `f67aa7f` (PR #177, TipTap v3). Both migrations passed lint + the production build; deployment state that day was not recorded. (Backfilled 2026-08-17 — these merges had never been logged; the gap is now closed.)

## 2026-08-02 — Email service is OFF for launch

**The Resend decision was finalized.** A `RESEND_API_KEY` was created for testing, connected to `.env.local`, then deliberately REMOVED from Vercel production. The reason: Resend's free tier allows one domain (`gaphatch.com`), which means `vespor.app` cannot be verified. A key with an unverified domain 403s on every send; no key means the `sendEmail()` guard closes cleanly and the cron + transactional emails no-op. The cost is no welcome/upgrade/waitlist-invite email. The benefit is no 403 errors, no support tickets, no failed scheduled tasks. **This is a DECISION** (DEC-049) and a **RISK** (RISK-22: invitees never get the URL, so "waitlist gets in first" has no delivery mechanism). The gap is acceptable for a launch where the real entrypoint is `/waitlist` (students sign up and wait; nothing mailed). Ref `fb5360a`.

**Deploy state:** `main` = `fb5360a`, production = `fb5360a` (same). Working tree clean.

## 2026-08-01 (cont'd) — Pre-launch security review and production database fixed

**Whole-project security review completed.** Six exploitable findings, all fixed same day: (1) **HIGH**: Group-note exposure — shared-note access checked membership at read-time, so joining any group by ID retroactively unlocked every note ever shared to it. Fixed with `NoteShare.createdAt >= GroupMember.joinedAt` gate. (2) **HIGH**: Study-group listing took `universityId` from query string (enumeration across every campus); now from caller's profile. (3) **HIGH**: `/dashboard` protected only the route group, not 20+ pages underneath; now deny-by-default (pages 307 to sign-in, API 401). (4) **MEDIUM**: CSV formula injection in admin waitlist export (payload from public form executes in admin spreadsheet); escaped. (5) Unescaped Clerk-supplied names in welcome/upgrade emails; now via `escapeHtml()`. (6) `NEXT_PUBLIC_ADMIN_EMAILS` shipped in the client bundle; replaced with `GET /api/admin/me`. (7) Account-existence oracle on friend requests and note shares; both now 202 uniformly. All five webhook signings verified, NEXT_PUBLIC_ secrets verified, AI rate-limit bypass verified across 7 routes, ~40 routine ID IDOR routes verified, Zod `.strict()` verified, XSS verified. Fixes from `a4b7875` + `d4c7066`.

**Production database was missing 15 tables.** The v2 feature batch (expenses, forum, skills, resume, placements, schedule, friends, library, shared-notes plus supporting tables) added models to schema.prisma and never ran a migration. The DB and the migration history agreed (both behind schema), so `prisma migrate status` reported "up to date" — only `migrate diff` saw the drift. `/api/expenses` returned "public.expenses does not exist" (164 such errors across the session). Fixed by migrations `20260801120000_v2_feature_batch` + `20260801120100_rls_refresh_v2` (commit `12ad5b6`); applied to prod; `db:diff` reports clean. This is a BUG (BUG-063 — status command cannot see drift) and a RISK (production can get ahead of the schema while everything reports healthy). Ref `12ad5b6`.

**Whole-project design elevation — 51 files, all surfaces touched.** Parallel work across six UI clusters (Today, Subjects/records, Study, Life/Career/Campus, Onboarding/Settings/Admin, Marketing). Design tokens frozen (globals.css, tailwind.config, PageHeader, components/ui untouched) to preserve native-app parity and DEC-027. Visible changes: new `MarginMeter` primitive; `/focus` became an instrument; marketing hero became the bunk-calculator question with a live widget answering it. Verified by driving all 26 routes signed-in; 0 errors. Ref `ebe3a6c`.

**Launch date moved from Aug 1 to Aug 10** (founder call). `LAUNCH_DATE`, `LAUNCH_LABEL`, `LAUNCH_LABEL_SHORT` in `frontend/src/lib/marketing.ts` are now the single source; nine literal prose dates replaced with computed strings (CLAUDE.md + master-overview.md updated same pass). This is DEC-050. Ref `b5840ef`.

**Bug fixes (secondary):** iOS zooming on dialog input (`12f383e`), mobile menu nav-order a11y (`9ea9935`), nine unowned surfaces now distinguish error state vs. "no data" (`9e9063c`).

**New feature:** Product Hunt mechanics on `/board` — upvoteable feature ideas on a vote ledger keyed `[userId, ideaId, date]` so one vote per student per feature per day. Ref `600ba0a`.

**Decisions logged (2 new):** DEC-049 (Resend OFF for launch); DEC-050 (launch date Aug 1 → Aug 10).

**Risks updated:** RISK-21 logged (nine unowned surfaces carry the error-swallowing bug; NINE.md). RISK-20 status updated (mitigation: `VERSION_CHECKLIST.md` §8 check). RISK-22 logged (waitlist invitees never get email without Resend).

**Deploy state:** `main` = `b5840ef`, production = `b5840ef` (same — db migrations applied; `db:diff` clean). Working tree has ~22 uncommitted files (parallel a11y/legal fix session in progress, unrelated).

## 2026-08-01 — Frontend rebuild complete; launch prep begins

**Frontend rebuild (Plans 11–15): NINE unowned surfaces rebuilt**, carrying forward 13 hooks + 18 query functions. The spec was `docs/superpowers/specs/2026-07-31-nine-surfaces-rebuild-design.md`; plans in `docs/superpowers/plans/2026-07-31-rebuild-{11..15}-*.md`. Every one of them shared one defect: rendered "no data" when a fetch failed, so a 503 told a student they had no expenses/friends/applications. All now have four-state rendering (`<QueryState>`: loading spinner, error card with retry, empty state, data). Commits: degraded envelope (`3c7ac29`), Study (`02d408f`), Life (`c958e8f`), Campus (`3a45853`), Career (`db33306`). All verified by lighthouse gate; all merged to `feat/frontend-rebuild` then to `main` as `2a53599`. This closes RISK-21 mitigation path.

## 2026-07-31 — Frontend rebuild plans 03/04/06/09/10 complete; plan 07 partial

**Executed the rebuild plan corpus** (docs/superpowers/plans/2026-07-29-rebuild-*.md). Five of six plans **COMPLETE**; one **PARTIAL**.

**Done:** Plan 03 (Today) — one scrollable timeline (verdict → classes → tasks → briefing, 809 lines of widget/customize system deleted); Plan 04 (Subjects & Life) — six-tab hub, ?subject= scoping on /marks and /attendance; Plan 06 (Onboarding) — 9-step wizard with localStorage draft, step rail with jump-back, timetable paint grid, FinishSetupInvite overlay; Plan 09 (Subjects list/card/dialog) — mastery meter held (no write path, so every card would render 0% failure); Plan 10 (Settings & Library) — ?tab= deep links, four-state loading/error (fixes 3 live bugs where 503 read as entitlement facts). 

**Partial:** Plan 07 (Marketing) — Task 1 done (LAUNCH_DATE constant), Task 5 (waitlist stream/college fields), Task 7 (marketing features whitelist), and half of Task 4 (privacy policy AI subprocessor fix, colleges-count claim fix). **Held:** the Telegram → WhatsApp rename (Task 4 balance, DEC-045) — Telegram is **built and shipped**; WhatsApp is **not connected** and is Pro-gated in plan-gate.ts. Rename would point copy at non-functioning feature. Needs founder call. **Outstanding:** Tasks 2 (delete MarketingPage, rebuild on shared shell, blocks mobile menu), 3 (homepage rebuild), 6 (visual/copy sweep).

**28 commits, all pushed.** Branch `feat/frontend-rebuild`, HEAD `829e260` (fix(marketing): correct AI subprocessor, drop false colleges claim, route CTAs). Every commit passed lint + tsc + build. **DEPLOYED to production** via `vercel deploy --prod` (twice this session — `vespor-jy1bacgrs`, then `vespor-b8se2kvu8` after the marketing fixes). vespor.app verified 200 on `/`, `/pricing`, `/privacy`, `/features`, `/news`, `/waitlist`; the privacy policy verified serving "DeepSeek" live. **The pre-launch gate is intact and that is deliberate** — `middleware.ts` still redirects signed-in non-`ADMIN_EMAILS` users to `/launching-soon`, so the rebuilt app is running in production but only the founder can reach it. Deployed ≠ exposed to students. ⚠️ **Nothing here has been run in a browser** — 28 commits of green gates prove it compiles, not that it works.

**Bugs fixed along the way (15 live production defects):** Four swallowed 401/404/503 read as account facts (no /subjects error state, /community upload gate inferred from fetch failure, /settings Pro storage ceiling substituted on 503, /settings Storage panel had no error state). Onboarding claimed "Saved — will sync when DB connects" on 503, then navigated to /dashboard with nothing written. Onboarding discarded every 400's error string (bare throw). Onboarding lost all 9 steps on refresh (useState only, no draft). Onboarding's defaultTermDates() used toISOString() (UTC), so every IST student before 05:30 got YESTERDAY. /attendance reset to first subject on every visit (useState, not URL). /timetable had DAY_COLUMNS MON–SAT only, so Sunday classes never appeared. /tasks had no error state. Privacy policy named wrong AI subprocessor (Groq in §4, should be DeepSeek since DEC-016). Marketing claimed "65+ colleges" (false since DEC-037). /features and /news hardcoded wrong CTAs during launch gating. Same two pages were missing from middleware whitelist.

**Decisions logged (5 new):** DEC-044 (mastery meter held, not rebuilt); DEC-045 (Telegram/WhatsApp rename held for founder call); DEC-046 (subject-color token migration at source, no DB backfill); DEC-047 (swatch ring/outline focus distinction); DEC-048 (component-local useMutation in file upload, fold post-rebuild).

**Risks/Open:** (1) NOTHING HAS RUN IN A BROWSER — lint + tsc + build pass, which proves it compiles, not works. Clerk Turnstile can't be cleared headlessly; one signed-in walkthrough is highest-value next step, higher than finishing plan 07. (2) Plan 07 tasks 2/3/6 outstanding; MarketingPage still the live homepage (no mobile menu). (3) NINE unowned surfaces remain (/expenses, /forum, /friends, /library, /placements, /resume, /schedule, /shared-notes, /skills) — their 13 hooks still swallow status, carrying the same class of bug fixed this session. (4) Digest cron mismatch persists (daily, not hourly). (5) Production still runs dev Clerk instance.

**Deploy state:** npm run lint 0 errors (one pre-existing in /friends, unowned); tsc --noEmit clean; npm run build clean. Middleware gate INTACT. vespor.app serving public pages 200 (verified with cookie jar; protected routes 307 into Clerk dev handshake, expected).

## 2026-07-28 (cont'd) — Shipped it, then had to take a claim back

**The deploy.** `c4f4c14` went out as `dpl_4CGWAeb9rsvCtkRXGdcjoLWdnbwN` and is live on https://vespor.app — the four merges of the morning, including the 9-step onboarding. Verified after rather than assumed: public pages 200, every authenticated API route 401 unauthenticated, `/api/cron/digest` 401, protected routes 307 into the Clerk dev-instance handshake. That last one is worth remembering, because a bare `fetch` reports **404** there and a previous handoff recorded the 404 as the truth — probe auth with browser headers or don't probe it.

**Then the correction, which is the real content of this entry.** Earlier in the day I reported that `DEEPSEEK_MODEL` was empty in Vercel and that AI had therefore been broken in production for four days. It was in BUGS.md, CHANGELOG.md, LAUNCH_CHECKLIST.md, HANDOFF.md and a commit message before anyone questioned it. **It was wrong.** The variable was Vercel type `sensitive`, and sensitive vars are unreadable — they pull as `""` whether or not they hold a value. `DEEPSEEK_API_KEY` reads exactly the same way and is obviously set, which should have been the tell. The outage was never demonstrated, and it can never be demonstrated now, because the original value was deleted during the investigation.

What is worth keeping is the shape of the mistake: an empty string was treated as an observation when it was an absence of observation, and the conclusion then propagated into five files in under an hour because each one cited the last. The fix is not "be more careful" — it is **DEC-042**: config values that are operational facts (model names, flags, URLs, IDs) go in as `encrypted`, not `sensitive`, so they can be read back and audited. `DEEPSEEK_MODEL` is now `deepseek-v4-flash` on production and preview, recreated as `encrypted`, and `vercel env pull` returns it. The in-code default is the same string, so behaviour was correct either way — which is precisely why nobody would have noticed the error without checking.

**A second honesty problem, in the product this time.** The public site advertised a **WhatsApp bot** and a **Telegram bot**. Both return 503; both need someone else's approval (Meta Business verification, a public Telegram webhook) that will not land by 1 Aug. That would be a copy nit if it stopped at description — it did not. On `/pricing` the Telegram bot was listed as a **Free-tier perk**, both bots as **Student Pro perks**, and the hero leaned on them. The site was selling a ₹99/mo upgrade partly on a feature that does not exist. Corrected in `2431b8c`: the bot showcase card became a **Marks & CGPA** card, the Free perk became "Marks, grades & CGPA", Pro keeps the bots but explicitly as "coming next" and last, `/features` keeps the WhatsApp card behind a "Coming next" badge, and the marquee, FAQ, waitlist and footer stopped naming them. `/about`'s line about notes getting lost in WhatsApp *groups* stayed — that is the problem Vespor exists to solve, not a claim about what it does. **The bots are v1.1, not v1** (DEC-041), and the general failure mode — the site running ahead of what six keyless integrations can actually do — is now RISK-20, with `VERSION_CHECKLIST.md` §8 as the recurring check.

**`VERSION_CHECKLIST.md`.** A launch instrument, at the repo root, organised by what a *student* does rather than by module: ~74 verification boxes across §1–§10, all deliberately unticked because "built and deployed" and "works for a student on vespor.app" are different claims and only the second one matters on 1 Aug. §11 states the scope call — 22 top-level feature areas, **19 in v1**, three out (billing, the bots, the mobile apps), each out for a reason no amount of coding fixes. §12 says the same thing in the student's voice, which is a better test of whether a feature is real: "Know exactly how many classes I can skip before I'm in trouble."

**Housekeeping.** Two fully-merged branches deleted — verified by tree comparison, because squash merges make `git branch --merged` report them as unmerged and the flag would have talked me out of it. The six per-area branches (`ai`, `backend`, `database`, `frontend`, `mobile-native`, `android-native`) were **182 commits behind and 0 ahead**, frozen since 2026-07-13; fast-forwarded to `3f2ee38`. They exist because Nisham works areas separately, so they will drift again the moment `main` moves — `git merge --ff-only origin/main`. GitHub got a `v1.1 — Post-Launch Features` milestone and honest Project READMEs, including flagging **Vespor Sprint Roadmap as historical**: its S1 D7 / S2 D14 framing was overtaken weeks ago, and pretending otherwise makes it a worse blocker list than the Beta V1 milestone. Closed #161, #162, #48 (BUG-009 was about Groq's free tier; the provider became DeepSeek on 2026-07-14) and #115 (both native apps are built and committed; store submission is not a Beta blocker).

**State at close (superseded later the same day, see the two entries below).** `main` = `2431b8c`, production = `c4f4c14` at the time this paragraph was written. The habits work referenced below as "a parallel session's, untouched here" was merged later this same day as PR #164 (`bb7ecc8`) — see the habits + redesign entry that follows.

## 2026-07-28 (cont'd, III) — Habits and the premium redesign merged and deployed

**Habits landed.** PR #164 merged as `bb7ecc8`: the tasks page gained a 4th "Habits" view, the digest gained an `undoneHabits` section (all three renders plus the `/digest` screen), and two migrations — `20260728120000_habit_tracker`, `20260728120100_rls_refresh_habits` — went to production via `npm run db:deploy`. Verified: 61 tables (was 59), RLS 61/61, existing data (9 users/9 subjects/163 attendance rows) untouched. The 11 `tsc` errors from the earlier "parallel session" state are gone — `sync:schema` was run as part of merging.

**Then the master redesign brief.** A full app-wide premium-redesign prompt (Linear/Stripe/Vercel-tier, functionality untouched) landed as two PRs. **PR #165 → `380f4df`**: collapsible sidebar rail (⌘B, persisted), `PageHeader` unified across 14/18 pages, focus-visible sweep, dashboard fixes (stat tiles as links, an invalid-CSS `hsl()+hex-alpha` bug, false-empty loading flashes), marks page delete-confirmation dialog, a `useId()` fix for a real form-id collision in `final-grade-picker`, and a hover-action reachability sweep. Verified in a real browser: rail + expanded screenshots, ⌘B round-trip, 0 console/API errors.

**PR #166 → `526ccd4` (current HEAD)** finished the design audit: fixed the Sunday-timetable bug (slots saved fine, but `DAY_COLUMNS` only listed MON–SAT so a Sunday class never rendered anywhere), the dashboard/attendance false-empty flashes, and the 7 of 12 audit areas that had died on subagent session limits twice before — missing range-slider thumbs (both sliders in the app had none, a genuinely invisible drag handle), a first-ever `app/(dashboard)/error.tsx` boundary, mobile-safe dialog sizing, `focus:`→`focus-visible:` fixes, badge de-interactivization, and more. **All 12 audit areas are now complete** — ledger in `docs/DESIGN_AUDIT_2026-07-28.md`, including a Round 3 list of 9 structural items (QueryState wrapper, Button loading prop, input consolidation, ArcRing primitive, ⌘K ARIA, label sweep, admin dark-lock leak, chat height calc, task-board keyboard alternative) that is documented but not started.

**Final state at close.** `main` == production == `526ccd4`, deployed via `vercel deploy --prod --yes` to `vespor-wexc9bpmd-nishams-projects-12e66ec9.vercel.app`, aliased to vespor.app, verified live (`/` 200, `/pricing` 200, `/api/habits` 401). Zero open PRs. Working tree clean. This deploy carries every commit before it, including the marketing-copy fix (`2431b8c`) that the earlier paragraph in this entry said was still pending — it is not; it's live.

## 2026-07-28 — Diffed the port against `vespor-v1`, then actually ran the thing

**Why.** Yesterday's port landed marks, session attendance, digest v2 and ⌘K, and the session note ended with "nothing has been exercised against a running app". Today started as a question — *does this codebase have everything v1 had?* — and ended with the wizard being driven in a real browser.

**The diff.** By surface area the answer was an easy yes: 38 pages and 66 API routes here against v1's 13 pages and 1 route, with Notes, Files, Focus, Review, AI, Community, billing, admin and two native apps that v1 explicitly deferred. All ten of v1's locked MVP features exist. The gaps were all *inside* features:

- **Onboarding had lost five of six steps.** v1 asked `Who you are · How you're graded · Attendance · This term · Subjects · Timetable`. The port kept the first. `/api/onboarding/complete` wrote `student_profiles` and nothing else, so a new student finished the wizard and landed on a dashboard with no subjects, no timetable, no grade scale and no attendance rule — every downstream feature reading as broken until they went and filled it all in by hand.
- **The free-text college was a lie.** `universityName` was in the route's Zod body and never read. Anyone whose college wasn't one of the 65 seeded rows typed it, saw the UI accept it, and got a profile with no college.
- **Manual attendance carry-over was unreachable.** The columns shipped, the summary and the digest read them, no route wrote them.
- **Planner and dashboard had dropped today's classes** — even though timetable data was already there materialising attendance sessions.

**Then the founder changed the shape of one of them.** Mid-session: Vespor is for students at *any* college — drop the seeded list, let them type it. So the fix became removing the 65 universities from `seed.ts` entirely and creating rows on demand, case-insensitively matched. The `University` table stayed, because community-library grouping hangs off it and a text column would kill that for nothing. The 65 rows in production were left alone: `onDelete: SetNull` means deleting them silently blanks `universityId` on existing profiles and community files, which is a founder call, not a cleanup.

**Running it is where the real bugs were.** Three obstacles, in order: `.env.local` points at production, so the walkthrough got its own scratch Postgres on :5433 with the migrations applied and grade scales seeded. Clerk's sign-up form is behind Cloudflare Turnstile, which headless Chromium cannot clear — a Testing Token didn't help, so the account was created through the Clerk Backend API and signed in with a one-shot ticket. And `middleware.ts` redirects every signed-in non-admin to `/launching-soon`, so the test address had to go in `ADMIN_EMAILS`.

Two defects fell out that no amount of reading had found:

- **First login 500'd.** The dashboard fires several API calls at once; on a brand-new account they all miss the 5-minute auth cache, all find no user row, and all insert. Prisma's `upsert` is a SELECT then an INSERT, so the losers got `P2002` on `clerk_id`. The comment above it said the upsert "guards against a race".
- **Every subject claimed there was no attendance requirement.** `marginSentence()`'s `none` state carries two different facts — no rule, versus a rule with nothing counted — and the first message won. A student who set 75% in onboarding read "No attendance requirement set" on every row on day one, and the function's own `total === 0` branch was unreachable.

**Proof.** Nine steps, clean run, zero console or API errors: 1 user, 1 typed college ("Sunrise Institute of Technology"), 1 term, 3 subjects with codes and credits, 3 class slots, and **7 attendance sessions materialised from the timetable on the first read**. Lint, `tsc --noEmit` and the production build are all green.

**Then the release review, same day.** Eight PRs were open — one feature, seven from Dependabot — four days before launch. Each dependency PR went into its own git worktree, was installed, and was put through lint, `tsc` and a production build, because a version number is not evidence. That turned up the one that mattered: **#148 bumped `react` to 19 and left `react-dom` at 18**, which is not a bump but a broken runtime split across two packages — 276 type errors across 50 files, and unfixable without dragging Next 14 → 15 and Clerk v6 → v7 along with it. Closed. Four more were closed as deferrals: all green, all invisible to users, none worth spending launch-week risk on. The sharpest of those is #146, which upgrades the action that *runs* the only gate this repo has — with no test suite, a regression there reads as a green check that no longer means anything.

Three merged, each rebuilt **in combination** with what preceded it rather than trusting its own branch's CI, which had run against an older base.

**The cleanup after it found a bug in the AI client.** `lib/ai.ts` fell back to `deepseek-chat`, and the comment directly above that line recorded it as deprecated on **2026-07-24** — four days earlier. `.env.local` sets the override, so local dev was fine and nothing looked wrong; any environment that did *not* set it called a dead model and every AI feature failed silently. (⚠️ This was written up later in the day as a *confirmed live production outage*. **That was wrong and is retracted** — see the continuation entry below.) A default has to be the thing that works when nobody has configured anything. Same pass removed `@anthropic-ai/sdk` (imported nowhere, named after a provider two swaps ago) and replaced three daily-reset workflows that ran on the same cron, raced each other, and overwrote the day's log with empty tables — the same mechanism that nearly ate PR #156's entries that morning.

**And CI caught me.** The cleanup PR failed the schema-drift gate: `sync:schema` had run *before* `prisma format`, so the format re-aligned only the `database/` copy. The local check had passed because its `diff` ran earlier in the same command chain than the `format` that caused the drift — it verified a state that no longer existed by the time the command returned. Correct order is format, then sync, and the honest way to check is to run CI's gate verbatim instead of an approximation of it.

**Left deliberately undone** _(at the time of writing — the deploy was done later the same day, see the next entry)_. `main` was four merges ahead of production and none of it deployed; git auto-deploy does not fire here. The 65 production university rows (needs a call). `weekStartDay` and `country` are still inert even after the wizard grew to nine steps. The sign-up submit path is still unverified by machine. And the launch gate means onboarding is unreachable in production — it has to be lifted on launch day or nobody gets through it.

---

## 2026-07-27 — Ported the `vespor-v1` rethink into the real codebase

**Why.** In July the main build had sprawled to 66 API routes and 59 models across five sprints, and it had got hard to say what Vespor actually *was*. So a second repo, `vespor-v1`, was written from scratch to answer that — a locked 10-feature scope, a properly designed data model, and a working prototype. It was never shippable (Next 16, no Prisma, in-memory fixtures, fake cookie auth, a `schema.sql` never applied), but the thinking in it was worth having. Today it moved across.

**Done, on branch `feat/v1-port`.**

- **Preserved v1 first.** Its entire digest feature was uncommitted — 8 modified files, 7 untracked. Committed and pushed (`ea55cf4..41dc124`) before touching anything, because a clone from GitHub would not have had it.
- **Marks & GPA**, the biggest thing main was missing outright. Seven new models, six new routes, a `/marks` page. Grading is per-user data now, not a hardcoded 10-point assumption — six seeded scales covering India/US/Canada/Germany/UK/percentage, picked by country and switchable, with the scale snapshotted onto each result so switching mid-degree cannot rewrite past terms.
- **Session-backed attendance.** The load-bearing rule: an unmarked class is *unknown*, never an absence. Extended `AttendanceRecord` rather than adding v1's separate `class_sessions` table, so existing data and four existing routes survived; sessions materialise from the timetable lazily on read, idempotent on `(userId, slotId, date)`, which is what let it skip a second cron.
- **Digest v2.** Hourly instead of nightly, matching each user's own clock, keyed on their *local* date so nobody west of the line gets two briefings in a day. Empty briefings suppressed on purpose.
- **⌘K search**, on the Radix `Dialog` already in the bundle — no `cmdk`.

**Found along the way.** Three separate implementations of "what is my attendance" that disagreed with each other: `/api/attendance/summary` counted only `PRESENT` (silently dropping `LATE`), returned **100%** for a subject with no records at all, and used a `canBunk` formula unrelated to the one in `calculateBunk`; both bots counted unmarked rows in the denominator. All three now go through one `countSessions()`. Also `taskDigestEmail` interpolated user-authored task titles into HTML unescaped — fixed, and the new renderer escapes everything, since it carries subject names too.

**Also found: `CLAUDE.md` was wrong in eleven places.** The build path it declared "critical" does not exist on this machine. The AI provider has been DeepSeek since DEC-016 and it still said Groq in four places. The fonts have been Bricolage Grotesque / Hanken Grotesk since DEC-026 and it said Manrope/Inter. Route and model counts read 39/45 against an actual 66/59. All corrected.

**Deliberately not done.** v1's palette, fonts and UI — the founder asked for the substance, not the look. And v1's `SCOPE.md` demotions (notes/files/focus → v1.1, AI/community/flashcards → v2+) were **recorded rather than executed**: hiding seven shipped surfaces is the opposite of "leave the UI how it is." Logged as DEC-029 so it stays reversible.

**Gates.** `prisma validate` clean · migrations replay clean on the shadow DB with `migrate diff --exit-code` reporting no difference · `npm run lint` clean · `npm run build` clean.

**After the port merged (2026-07-27, same session).**

PR #152 (the port) merged at 2026-07-27T06:10:24Z by devcnisham, merge commit `15eb836`, **before the code review and security review finished** — a process gap worth recording as a risk: the repo has no branch protection (already noted in RISK-10 at this plan tier), so an unreviewed merge is possible and happened.

**Migrations applied.** `npm run db:deploy` applied `20260727090000_v1_port_marks_sessions_digest` + `20260727090100_rls_refresh`; `npm run db:seed` ran the 6 system grade scales. Verified directly against prod via psql: 59 tables, RLS on 59/59, 1 policy, `AttendanceStatus` = PRESENT/ABSENT/LATE/EXCUSED, `attendance_records.status` nullable, all 7 new tables RLS-enabled, 6 system grade scales with 8/11/11/11/0/5 entries, `german` scale `inverted=true`. `db:diff` reports "No difference detected". Existing data intact: 9 users, 9 subjects, 65 universities, 156 attendance rows (124 PRESENT / 18 ABSENT / 14 LATE), all back-filled to `session_status=HELD`.

**Code review found 4 defects, all fixed in PR #154** (`fix/v1-port-review-findings`, head `4a3b52b`, OPEN, not yet merged). `main` currently carries all four:
- 🔴 `POST /api/attendance` used an unordered `findFirst` on (userId, subjectId, date) while session generation writes one row per slot. A subject with a lecture AND a lab on the same day got two rows, so Postgres chose which one got marked and pressing again re-marked the same one — the second class was unmarkable, stayed in catch-up forever, never entered the percentage. Fixed: optional `slotId` (verified against user AND subject) names the class exactly; without it, earliest-still-unmarked first with a deterministic fallback. Verified against a real scratch database: two presses answered 09:00 then 14:00, third press deterministic, explicit slotId targeted its exact class. BUG-027.
- 🟠 `PATCH /api/assessments/[id]` compared only the incoming `marksObtained`, so lowering `maxMarks` alone skipped the ceiling check — 45/50 edited to max 20 became 45/20, percentages above 100. Fixed: checks the resulting pair. BUG-028.
- 🟠 Digest cron took a flat `take: 200` with no ordering and filtered by hour in JS after, so the same 200 rows were examined every run and user 201 would never get a briefing. Fixed: cursor-paginates all enabled users in userId order; budget moved onto digests BUILT (MAX_DIGESTS) not rows scanned; response gained `exhausted`. BUG-029.
- 🟠 CSV import commit looped individual create/upsert with no transaction — a failure at row 900 of 1000 left 899 written and returned 500, the exact preview/commit drift the server-side re-parse exists to prevent. Fixed: one `$transaction` (30s timeout, `createMany` for assessments), capped at `MAX_IMPORT_ROWS=1000`, with the PREVIEW reporting the cap and disabling the button rather than refusing after approval. BUG-030.

**Security review: no HIGH or MEDIUM findings.** All 17 new/changed routes authenticate and scope every query by userId — verified individually. Cron auth fails closed (NODE_ENV is "production" on Vercel, so a missing CRON_SECRET yields 401). Email escaping complete in the digest path. No $queryRaw, no new dangerouslySetInnerHTML, no user-controlled outbound URL, no new NEXT_PUBLIC_ secret. Three sub-threshold notes, all pre-existing (verified not introduced by the port):
- `attendanceSetting` looked up unscoped in `GET /api/attendance` — leaks one float (`minThreshold`), returns the same `?? 75` default for "not yours" and "doesn't exist" so it isn't an existence oracle.
- `/marks`, `/digest` and every other `(dashboard)` path sit outside the middleware matcher (only `/dashboard(.*)` and `/onboarding(.*)` are listed). No exposure — they're client shells fed by auth-guarded routes — but `(dashboard)/layout.tsx` claims "Route protection is handled by middleware.ts", which is FALSE and will mislead whoever first adds a server-rendered page there.
- `taskDigestEmail` is now dead code (its only caller was deleted); `welcomeEmail`/`upgradeEmail` still interpolate `name` unescaped but it's self-targeted.

**Three lower-severity code-review items deliberately NOT fixed** (deferred, noted in PR #154): `buildDigest` treats the user's local date as UTC midnight (breaks when `scheduledAt` carries a time of day); `countSessions` doesn't clamp so `manualAttendedAdjust > manualTotalAdjust` gives >100%; `/marks` renders every result against one scale so a student with results on two scales sees wrong letters. BUG-031/032/033.

**Next.** Merge PR #154 (blocking — `main` has the attendance bug). Manual walkthrough never done. Verify cron via `curl -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/cron/digest?dry=1`. Fix the false comment in `(dashboard)/layout.tsx`.

## 2026-07-21 (final+) — Service-keys readiness audit: verified the "code-complete" claim instead of trusting it

**Done.** Asked to do the other service keys (Stripe, Razorpay, WhatsApp, Resend, Sentry, PostHog). Same credential wall as Clerk — all six need accounts and approvals no agent can obtain. So the work was to **verify the integrations will actually function when keys land**, which is the failure that usually bites: you paste keys, nothing happens, and the integration turns out to have been half-finished.

**The claim checked out.** `CLAUDE.md` says the code is "built and guarded/no-op until keys land." Verified against the code rather than assumed:
- **All four webhook routes verify signatures unconditionally and fail closed** — Telegram, WhatsApp, Stripe, Razorpay each reject 401/403 when the secret is missing or wrong, all constant-time. No `if (configured && !verified)` bypass anywhere. This is the repo's stated quality-gate focus area, and it is clean.
- **Both checkout routes handle half-configuration** — set `STRIPE_SECRET_KEY` but forget `STRIPE_PRICE_MONTHLY` and you get `503 {"error":"No price configured for monthly"}`, not a crash. I expected to find a bug here and did not.

**What was actually wrong: `.env.example` had drifted from the code.**
- Three vars the code reads were undocumented: `AI_TOKEN_BUDGET`, `DEEPSEEK_MODEL`, `NEXT_PUBLIC_VERCEL_ENV`. All three are set in Vercel, so prod works — but a fresh clone would not know they exist.
- Two vars were **vestigial**: `STRIPE_PUBLISHABLE_KEY` and `NEXT_PUBLIC_RAZORPAY_KEY_ID`, read by **nothing**. Payments are redirect-based hosted checkout — both routes return `{ url }` and the client does `window.location.href`, so there is no client-side payment SDK and no publishable key has anywhere to go. Whoever set up billing would have hunted for where to paste a key that has no home. Removed, with a comment explaining why they are absent.
- `.env.example` is now exactly in sync with what the code reads (verified programmatically both directions; the remaining declared-but-unused entries are legitimate — Prisma's `DIRECT_URL`, the Clerk URL vars the SDK reads internally, and build-time `SENTRY_AUTH_TOKEN`).

**Shipped:** `docs/SERVICE_KEYS_RUNBOOK.md` — the six services ordered by **approval lead time, not importance** (WhatsApp and Razorpay first: Meta business verification and Indian-entity KYC take days; Sentry and PostHog are ten-minute jobs). Per service: exact env vars, webhook URL, and the specific trap. Notes that `plan-actions.tsx` tries Razorpay then Stripe then falls back, so **either processor alone is a working configuration** — Razorpay's slow KYC does not block launching with Stripe.

**Two traps documented:** env changes need a redeploy (Vercel does not retro-apply them to a running build — the source of most "I set the key and nothing happened"), and webhook secrets are per-endpoint, so recreating an endpoint silently breaks the old secret. Same failure mode as the Clerk webhook secret.

---

## 2026-07-21 (final) — Measured the Clerk blocker instead of repeating it

**Done.** Asked to "fix" the prod-Clerk blocker. Could not — it needs Clerk Dashboard and DNS credentials no agent holds — so the useful work was to **replace three sessions of contradictory notes with one measurement**, and rewrite the runbook so the next attempt doesn't re-derive it.

**What prod actually does** (measured 2026-07-21, not remembered): `vespor.app` serves `pk_test_…` (dev instance `sincere-lab-40`). A **browser** navigation to `/dashboard` returns **307 to `sincere-lab-40.clerk.accounts.dev/v1/client/handshake?…&__clerk_hs_reason=dev-browser-missing`**. Every authenticated navigation leaves the domain for a dev-browser handshake on Clerk's infrastructure.

**Two testing traps, both of which had already produced wrong conclusions:**
1. **A bare `fetch()` 404s on `/dashboard`; a browser gets a 307.** Clerk's `auth.protect()` 404s *non-document* requests. A stored note claimed "/dashboard 404s for everyone" — that was an artifact of probing with a plain `fetch()` and no `Accept: text/html`. Corrected. **Probe auth with browser headers or you will misdiagnose it.**
2. The July blank sign-in card was a **broken CSP**, fixed Jul 14 — not the dev instance. The old runbook led with that wrong premise and then contradicted itself in a correction block at the top.

So the honest statement is narrower than the old one: the dev instance **does** work — it renders and signs users in. It is unacceptable for launch because production auth must not depend on a development-mode handshake through a third-party domain, plus the ~100-user cap and the badge.

**Shipped:** `docs/CLERK_PRODUCTION_SETUP.md` fully rewritten as a runbook — measured current state, an explicit who-can-do-what table (Claude cannot; founder must), the DNS records, the **`CLERK_WEBHOOK_SECRET` rotation that is easy to miss** (production issues a new signing secret; miss it and new sign-ups silently never get a `User` row), the separate dev/prod user pools, verification commands, and a rollback. Also flagged a real decision hiding in the migration: **the dev instance enforces MFA**, which is why past sessions needed a Backend-API sign-in token to get a session — production should probably not enforce it for students.

**Not done, and cannot be by an agent:** creating the production instance and adding DNS. Everything downstream of those two steps is scripted and ready.

---

## 2026-07-21 (end of day) — Adopted Prisma Migrate, and found a security control that had stopped working

**Done.** The project had **no migration history**. Every schema change since day one went out via `prisma db push` against live Supabase. Baselined production onto a real migration history without touching a single row, and fixed a checked-in security control that had silently stopped reproducing production. `57717d1`, plan + outcome in `docs/MIGRATION_ADOPTION_PLAN.md`.

**Why now, not after Aug 1.** The window was perishable. Schema and database agreed *exactly* — 52 models, 52 tables, `migrate diff` clean — which is the only cheap moment to baseline, and it closes the instant a collaborator lands a model. Four collaborators were invited Jul 14; `db push` has no ordering, no review surface, and no record of who changed what.

**The baseline touched no data.** `migrate diff --from-empty` generated `0_init` (52 tables, 15 enums, the vector extension, **0 DROP statements**), then `migrate resolve --applied` recorded it. The SQL was never executed against production. Before recording it, the baseline was applied to a scratch database and diffed against prod: the *only* difference was four Supabase-managed extensions (`pg_stat_statements`, `pgcrypto`, `supabase_vault`, `uuid-ossp`) that Prisma doesn't manage. Zero table/column/index/constraint drift.

**The finding (BUG-026).** `rls.sql` enabled RLS by looping a **hardcoded array of 46 table names** against a 52-model schema. Missing: `telegram_accounts`, `study_sessions`, `modules`, `lessons`, `formulas`, `class_slots`. Production was fine — RLS was on all 52, switched on out-of-band at some point — but **the checked-in file no longer reproduced production**. This was proven rather than argued: a database built from the repo had **0 of 52 tables with RLS**. On a rebuilt environment those 6 tables would have been readable by the anon key that ships in the browser bundle; `telegram_accounts` holds chat IDs and verify codes.

The fix is at the mechanism, not the symptom: `rls.sql` now enumerates `pg_tables` with an explicit opt-out array, and ends with a guard that `raise exception`s if any public table escaped RLS. Adding a model needs no RLS bookkeeping ever again. Applied as migration `0_init_rls` (with the storage bucket insert guarded so it no-ops on non-Supabase Postgres).

**Guardrails, because a migration history that can be bypassed is theatre:**
- **CI drift gate** fails any PR whose `schema.prisma` isn't covered by a migration. Verified *both* directions — exit 0 on clean, **exit 2** after adding a throwaway model. Needs `pgvector/pgvector:pg17`; stock postgres can't apply a schema declaring `extensions = [vector]`.
- CI asserts the `database/` and `frontend/` schema copies match.
- **`db:push` → `danger:db:push`, `db:reset` → `danger:db:reset`.** Both point at `.env.local` — which is **production**. `db push` desyncs the history; `migrate reset` drops every table and all user data. That second one was a live landmine sitting behind a five-character tab-completion, independent of this work.
- `.backups/` + `*.dump` gitignored — the Phase 0 dumps hold real user data and were **not** ignored when created.

**Two deviations from the plan as written:**
1. **Docker isn't on this machine** — CLI only, no daemon, Desktop uninstalled. Used Homebrew **Postgres 17.10 on port 5433** instead (PG15 left running on 5432, untouched) and **built pgvector 0.8.0 from source** against it, to match prod's 17.6 / 0.8.0 exactly.
2. **`migration_lock.toml` was missing.** Prisma generates it normally; hand-built migration directories don't have it, and the drift gate failed with "Could not determine the connector from the migrations directory" until it was added.

**Proof of done, and it's the whole point:** a database built from the repo alone now has **52 tables, RLS 52/52, 1 policy**, structurally identical to production. That capability did not exist yesterday — and its absence is exactly what let BUG-026 hide.

**Gates:** lint · tsc · build (72 pages) · prisma validate — all clean. No application code changed, so nothing to deploy for behaviour; prod schema is unchanged.

---

## 2026-07-21 (latest) — Merge, deploy, and a lesson about two sessions sharing one working tree

**Done.** Closed out the day: verified and shipped the parallel session's branch, then corrected the record on a commit of mine that had swept up work that wasn't mine.

**Shipped to prod.** `feat/web-v2-palette` merged (`71acc5a`), gates re-run on the merged tree (lint · tsc · build 72 pages, all clean), deployed `dpl_4FmCYXUqhxmvGXFADsh3omk2VcEr`. Verified live rather than assumed: `/`, `/pricing`, `/waitlist`, `/features` all 200; the bridge still 401s with `no-store, private`; and the DEC-027 palette is genuinely in the served CSS — `--primary: 20 72% 45%` with white ink in light, `20 78% 59%` with near-black ink `30 40% 8%` in dark. That last check is the one that matters, because it confirms the contrast fix survived the build rather than just existing in source.

**Both items the AM session listed as open were already fixed** by the parallel session before this one reached them: `loadSalesStats()` scoped to PRO, and iOS's white-on-orange (`1f3e9a9`).

**The mistake, recorded because it will happen again.** The AM session staged with `git add -A` while the other terminal had uncommitted edits in the shared working tree. `frontend/src/lib/admin-stats.ts` (the `loadSalesStats()` revenue fix) and `CLAUDE.md` (palette conventions) were swept into `c84e71a`, whose message says only "docs: correct the CHANGELOG". Both changes were correct, verified, and are live — this is a provenance problem, not a functional one. History was **not** rewritten: the commit was pushed and four commits sat on top of it, so a force-push under an active parallel session was the worse option. A **`git notes` entry is attached to `c84e71a`** spelling out exactly what it really contains and why it wasn't rewritten (`git log --notes` to see it).

**Standing rule from this:** on this repo, **stage explicit paths — never `git add -A`.** Parallel terminals share one working tree, and `-A` will commit the other session's in-flight work under your message.

**Migrations: nothing to run, deliberately.** Checked before touching anything — `database/prisma/migrations/` **does not exist**; this project has always used `prisma db push`, not a migration history. A read-only `prisma migrate diff` against the live database returned **"No difference detected"** — prod schema matches `schema.prisma` exactly, and the canonical schema matches the `frontend/` copy. `npm run db:migrate` was therefore **not** run: with no migration history, `migrate dev` would try to baseline a live 46-table production database, which is exactly the kind of irreversible operation that needs an explicit decision first, not a session-ending sweep.

---

## 2026-07-21 (later) — First CodeQL scan, and three bottom bars that disagreed

**Done.** Two threads, neither shipped — the code sits on `feat/web-v2-palette` (`7bba874`), unmerged and unpushed pending founder review.

**CodeQL, first ever run on this repo.** JS/TS database over `frontend/` + `backend/` + `database/`, important-only mode (89 high-precision security queries). **One finding, a false positive**: `js/insufficient-password-hash` at `bridge-auth.ts:34` — that SHA-256 is length-normalization before `timingSafeEqual`, not password storage; the query wants bcrypt/argon2, wrong for a high-entropy key that is never stored. No change made.

Verified the clean result is real rather than a broken database: 38,793 LoC baseline, 381 files, **0 extractor errors**, all **54/54** `route.ts` extracted, 87 rules run, and a diagnostic query confirming CodeQL natively models `req.json()`/`text()`/`headers`/`url` as Next.js App Router taint sources. It also matches the code — no `$queryRaw*`, no `child_process`, all outbound `fetch` URLs constant.

**Most useful output is a negative result:** CodeQL structurally *cannot* find our #1 risk. IDOR (a route missing `where: { userId }`) is a missing predicate, not a taint flow, and `DIRECT_URL` bypasses RLS so the DB won't catch it either. Written up in `static_analysis_codeql_1/extensions/README.md`. **"CodeQL is clean" ≠ "authorization is verified."**

**Bottom bars.** Asked to bring "the bottom bar" onto one theme; there are three, and the one that looked suspect was fine. Web `bottom-nav.tsx` — **no change needed**, already fully token-driven. iOS `MainTabView` — the actual defect, *no* bar theming at all (root `.tint()` colors only the selected item; background + unselected items were UIKit system chrome, gray-black against the warm canvas); fixed with a `UITabBarAppearance`. Android — Material3's default `tonalElevation = 3.dp` blended a surface-tint scrim over `containerColor`, so the bar was never the `#1A1713` the code claimed; pinned to `0.dp`.

**Palette.** Founder chose "adopt v2 hues, keep light mode." v2's `#E87A45` can't be used as-is in light: white on it is 2.88:1 and orange-on-cream is 2.68:1, both failing WCAG AA, and `bottom-nav` uses `text-primary` for 10px labels. So — hue 14 → 20 everywhere, exact v2 value in dark (matching both native bars), darker 45% step in light, and dark `--primary-foreground` white → near-black (2.88:1 → ~6.6:1). See DEC-027.

**Found.** `CLAUDE.md`'s palette section is stale/wrong (`#3525cd` indigo; actual is burnt orange) — not yet fixed. `brew install codeql` is broken on this Mac (`java.lang.VerifyError`, macOS 26 aarch64) — use `~/codeql-bundle/codeql/codeql`. Android APK packaging fails: only JDK 25 installed, Gradle 8.11.1 supports ≤23, and even on JDK 21 `assembleDebug` dies in the `androidJdkImage` transform (pre-existing).

**Gates.** `next lint` + `next build` exit 0 · `xcodebuild` BUILD SUCCEEDED · gradle `compileDebugKotlin` BUILD SUCCESSFUL.

**Not verified.** The iOS app was booted (iPhone 17 Pro, dark) and launched — `SignedOutView` renders correctly — but **the tab bar was never seen**: it's behind Clerk sign-in, which needs a manual tap. Both bottom-bar edits are compile-verified only. Running it was still worth it — it surfaced that iOS uses white ink on the orange CTA (`RootView.swift:86-87`, the same failing 2.88:1) while web dark now uses near-black. **Resolve that before merging.**

**Next.** Review + merge `feat/web-v2-palette`; decide the iOS-white-vs-web-black ink question; fix `CLAUDE.md`'s palette; install a real JDK 17/21. Prod Clerk remains the #1 blocker.

---

## 2026-07-21 — Adversarial review of the metrics bridge (and one finding that reached all 39 routes)

**Done.** Two `/code-review` passes over `d5f3c72` (the bridge: `GET /api/bridge/metrics` + the `bridge-mcp` server), then fixed everything the passes found. Shipped as `9d576b4`.

**The finding that mattered most wasn't in the bridge.** The route's rate limit carried a comment saying it ran before auth "so a wrong-key attacker can't hammer the comparison" — but it keyed on `getClientIp()`, which returned the **first** entry of `x-forwarded-for`. That header is client-settable, and anything the caller sends is preserved ahead of what an intermediary appends. Rotate it per request and every request lands in a fresh bucket. The limiter bounded nothing — and `getClientIp()` is shared by **all 39 API routes**, so this was never a bridge bug. Fixed by inverting the trust order: `x-vercel-forwarded-for` / `x-real-ip` (written by the platform edge, which overwrites what the client sent) first, `x-forwarded-for` demoted to a fallback for non-Vercel hosting. BUG-020.

**The second-order lesson:** even with a correct IP, a per-IP limit *cannot* cap guessing against a shared static secret — the attacker changes source. The bridge's only gate is that key. Added `RATE_LIMITS.authFailure`: failed bridge auths burn a **global, IP-independent** 20/min budget. A correct caller never reaches the line, so it costs legitimate traffic nothing. BUG-021.

**Rest of the security batch** (all `9d576b4`): `BRIDGE_API_KEY` now requires ≥32 chars and fails closed with 503 below that (it previously accepted any non-empty string — a 4-char key would have served the revenue feed); `safeEqual()` stopped early-returning on length mismatch, which leaked the real key's exact length, by SHA-256-ing both sides before `timingSafeEqual`; Authorization parsing stopped accepting `Bearer <key> junk`; the MCP client refuses a plain-`http` base URL (it would have put the bearer key on the wire in clear text), sets `redirect: "error"` so no 3xx can replay the header at another host, and got a 30s `AbortSignal` (Node's `fetch` has no default timeout, so a hung deployment hung the tool call forever). All bridge responses — and every 429 repo-wide — are now `no-store, private`. BUG-022…024.

**Correctness found in the same pass** (BUG-025): the bridge reported revenue that cannot exist — `trialing`/`pastDue`/`churned` filtered on status alone while `activePro` also required `plan === "PRO"`, so a FREE-plan subscription row counted as pipeline revenue on the external dashboard. ⚠️ **The same inconsistency still exists in `loadSalesStats()`** (`lib/admin-stats.ts`), which the admin panel reads — not fixed here. Also: the route gated on `serviceConfigured()` (Clerk + Supabase URL, neither of which it uses), so a healthy deployment without Clerk would 503 while the README told the operator to go rotate the bridge key; `catch {}` discarded the error, making every 502 undebuggable; and the eleven aggregates ran against Prisma's 5s default, so slow-but-healthy counts surfaced as a fake outage.

**Gotcha worth remembering:** the array form of `prisma.$transaction` takes **no options** in this Prisma version — `{ timeout }` only typechecks on the interactive callback form. First attempt failed `tsc` with a two-overload error that reads like a type bug and isn't.

**Also:** `static_analysis_codeql_1/` was sitting untracked but **un-ignored** — a CodeQL database is a full source snapshot plus a build log that routinely captures env values, one `git add .` from being committed. Now gitignored. And `android-native/Untitled`, a stray 24-byte file containing one person's email address, was deleted (verified against `git log --all` first: never committed, so no history rewrite needed).

**Gates:** lint · `tsc --noEmit` · `next build` (72 pages) · prettier — all clean. **Not deployed** — needs `vercel deploy --prod`.

---

## 2026-07-17 — Ember signed-in pass (first founder visual pass on the authenticated app)

**Done.** The pass every prior handoff deferred: the signed-in surfaces, reviewed against a **real signed-in browser** rather than by reading code. Obtained a session the repeatable way — dev Clerk enforces MFA, so password login dead-ends at `/sign-in/factor-two`; the path that works is a **Clerk Backend API sign-in token** → `/sign-in?__clerk_ticket=…` → `storageState` for Playwright. Captured all 15 authed pages at 1440px + 375px, plus a mechanical audit (`X // Y` eyebrows, stray caps, `.ember-glow` spread, overflow, console errors).

**The finding that justified the pass** — landing had `appearance-none` on **4/4** range inputs; the signed-in app on **0/2**. The public site got the Ember treatment; its signed-in twin didn't. Mechanical, not taste.

**Shipped** (`6b11011`, 9 files): slider tracks → landing treatment (were Chromium's near-white default in a warm-dark theme); `TabsTrigger` `gap-1.5` (icons touched labels — 0px measured on all 4 settings triggers, predates upstream shadcn); Control-Room caps sentence-cased (`STUDENT PRO`/`FREE PLAN`/`· YEAR 3`; admit card `SERIAL // {serial}` + `RETURNING`/`NEW ENROLMENT`); `admit-card.tsx` docblock corrected (claimed "Control Room access terminal", called dead no-op utilities live styling); dashboard Subjects rings labelled (ring = mastery, right % = attendance — two unlabelled metrics side by side); dev-only CSP `'unsafe-eval'` (**ClerkJS never mounted ⇒ sign-in impossible on localhost**). Gates: lint · tsc · build exit 0 (72 pages) · prisma validate. BUG-014…017. Deployed `dpl_4ZpckrQkTg8yPuNuhavt3nsXPPVC`, verified live.

**Clean:** 0px horizontal overflow at 375px across all 15 authed pages; `.ember-glow` not spread; no `X // Y` on any *authed* page.

**Found — traps, all documented in `HANDOFF.md` + `summarizechat.md`:**
- The **`gaphatch` dev server steals `:3000`** and silently served *its own 404s* into a capture run — nearly reported as Vespor findings. Caught by opening the PNG. Pin to `-p 3100` + assert the app is Vespor.
- **Dev loads fool naive Playwright waits (twice)** — a skeleton/placeholder predicate passes instantly against the SSR shell; `innerText.length` is constant while skeletons show so settle-detection locks onto the loading state. Cost 3 discarded runs and one **false "verified" pass** (read "Free plan" on a PRO account). Use a wait floor + settle + assert real data.
- A stray island graphic on every page was the **React Query Devtools** button — dev-only. Traced, not reported.
- **`.vercel/project.json` is stale** (`scholr` / an org this login can't see); real prod project is `vespor` under `nishams-projects-12e66ec9`. An empty `Aliases` in `vercel inspect` is **not** a failed deploy.
- **Auto-deploy confirmed still broken** — the push triggered no deployment; only the manual CLI one exists.
- **`db:seed:demo` was stale** — predated the iOS-parity models, so heatmap/`/timetable`/subject-detail rendered empty on a "seeded" account. **Fixed same session** (`9502340`): now seeds `StudentProfile`, `StudySession` (105 days = the API's `HEATMAP_DAYS`), `user.streak`, `Module`/`Lesson`, `Formula`, `ClassSlot`, Flashcard SRS state; wipe list extended (`StudySession.subjectId` is SetNull, so it survives the subject delete and must be cleared by `userId`). Verified signed-in + idempotent across two runs. Gotcha: `/api/flashcards/review` counts `dueDate: null` as **due** — unseeded cards were a flat pile of new cards, not an empty queue.

**Cleanup:** throwaway Clerk user deleted, `ADMIN_EMAILS` reverted, orphaned Supabase rows removed.

**Deferred (founder call):** subject ring colours run purple/blue/teal against Ember's "orange-led" palette — a palette decision, not a bug.

**Next:** prod Clerk migration (still #1); founder eyes on the now-fixed signed-in surfaces; fix `db:seed:demo` for the new models.

---

## 2026-07-17 — Session-end polish batch (mobile fix, Join CTA, hero rework)

**Scope:** Three final commits completed and deployed late 2026-07-16 night; appended to documentation 2026-07-17 to finalize session-end sync.

**Mobile countdown fix (commit `e43a183`):**
Launch-countdown digit tiles had 21px horizontal overflow on 375px mobile viewports. Resized grid + font-sizing to fit; verified via Playwright automated mobile screenshots (iPhone 12 mini). Deployed.

**Join CTA component + hideable sidebar (commit `3b6ea18`):**
- New `components/landing/join-cta.tsx` — floating "Join / 9,269 / others on the waitlist" counter card. Counts + refreshes every 30s; comma-formatted queue display.
- Sidebar hideable: new `PanelLeft` toggle in topbar; user preference persisted via Zustand `skipHydration` (avoids hydration mismatch). New shared `components/layout/app-shell.tsx` client for state + layout delegation.

**Landing hero rework (commit `f38afc9`):**
Simplified: Join stack moved directly under CTA buttons. Removed "Launching soon · Early access · N already in line" microcopy. Final CTA is now just headline + Join button. Deployed `dpl_4uTfhD4BNHUU9YsSd2W7P8aqheeN`; verified prod (0px mobile overflow, full-bleed layout, live Verify all routes 200).

**Quality gates:**
✅ Mobile overflow verified via Playwright screenshots; Join counter live (30s polling, counts up); sidebar toggle persists. All surfaces (hero counter, eyebrow, success card) now use unified `WAITLIST_BASE=9268` offset.

**Compact LaunchCountdown variant + live-pulse counter (commit `9b71d84`):**
- New compact `LaunchCountdown` component variant placed under the landing hero Join stack AND under the waitlist join card.
- `JoinCta` counter number now pulses with opacity+scale loop animation (reduced-motion gated).
- Polling interval improved: 30s → **10s** for a more live feel on the queue counter.
- Deployed `dpl_6fc17FzM5PJVErCpumKwfipFBJ5E`; verified all routes 200.

**Landing hero countdown centered (commit `c3019f2`):**
- Countdown tiles shifted from left-aligned to **center-aligned** under the Join stack for visual balance.
- Mobile + desktop verified via Playwright screenshots: landing + waitlist both **0px horizontal overflow**, layouts clean across 375px (iPhone 12 mini) and 1440px (desktop) viewports.
- Deployed `dpl_6fc17FzM5PJVErCpumKwfipFBJ5E` (same deploy continues); HEAD now `c3019f2`.

**Quality gates (final):**
✅ Full mobile (375px) + desktop (1440px) verification via Playwright screenshots; no horizontal overflow; countdown tiles centered; Join counter pulses on landing + waitlist; all 39 API routes responding 200; lint + tsc + build green; no security review needed (visual polish only).

---

## 2026-07-16 — "Ember" design system + site follow-ups + mobile tuning (deployed)

**Scope:** Founder-directed polish pass (three parallel design iterations, final one committed + shipped). Updated waitlist queue-number base; mobile countdown overflow fix; floating header pattern on landing.

**Design settlement — "Ember" (commit `fdd348e`, live on prod):**
Founder rejected prior same-day passes ("Warm Paper" cream+serif, "Control Room" teal+neon) as "AI-generated defaults," then a fourth pass (Linear-register flat). Final pass recovers the **original dark-orange identity** — warm near-black `#121009` + burnt-orange primary `hsl(14 68% 46%)` from `a3bb7ad` (token-for-token recovery) + warm amber + warm off-white, restyled into a **kinso.ai-register** (uppercase micro-eyebrows on landing, live bunk-widget dark app-window, integrations strip, FAQ). **Signature: `.ember-glow`** — one warm radial bloom in exactly three places (landing hero, landing final CTA, dashboard verdict). Type: **Space Grotesk** (display, tight tracking) + **DM Sans** (body). Status-color palette (amber/muted-green) + subject palette retained. Sweep fixed 3 teal fallbacks + 1 contrast bug in LegalLayout. Landing/waitlist/header/footer verified 1:1 against pre-redesign live site (nothing lost). Gates: lint + tsc + build exit 0. Deployed `dpl_7K5vWiqMd6p8SbBKAQtrP3NNdbo1` (READY, aliased). Verified all routes 200, theme-color served, ember glow + connect line present.

**Site follow-ups (commit `39c1e6c`, live on prod):**
- **Waitlist live-count endpoint**: public `GET /api/waitlist` → returns current queue size; no auth needed.
- **Shared `WaitlistCount` component**: 30s polling on landing hero + waitlist eyebrow; displays live queue number.
- **Waitlist page rebuild**: Typeform-style single question (stream grid + college picker fields REMOVED — both remain optional in the API for future use). Floating glass island header (kinso-style). No Typeform embed; native form.
- **`/landing` extracted + shared**: `components/landing/marketing-page.tsx` now shared by both `/` and `/landing` — `/landing` no longer redirects.
- **Page transitions**: made enter-only (150ms), removed mode="wait" (clicks felt slow).
- **FAQ link**: wired into header/footer.
- **Sidebar "Vespor" double**: fixed.
- **Deferred decision**: Google/Apple one-tap OAuth join blocked on prod Clerk (allowlist locked to 2 emails, Apple OAuth unconfigured); requested but can't ship until prod Clerk.

**In working tree, shipping now:**
- **Launch-countdown mobile fix**: digit tiles resized for 375px viewport (had 21px horizontal overflow); verified via Playwright mobile screenshots.
- **Waitlist counter base**: `WAITLIST_BASE=9268` in `frontend/src/app/api/waitlist/route.ts`; applied to GET count + POST queue-position so all surfaces (hero, eyebrow, success card) agree on the starting offset.

**Quality gates (pre-commit for working tree):**
✅ lint + tsc + build green. No adversarial security/code review (visual-only polish pass).

---

## 2026-07-15 — iOS-parity feature integration + "Warm Paper" redesign foundation (WIP in working tree)

**Scope:** Founder-directed workstream BEYOND the Beta V1 PRD (Aug 1 launch blockers — prod Clerk, payments, legal — all independent and unaffected). Executes `docs/IOS_PARITY_REDESIGN_PLAN.md` Phases 1–2. Currently in working tree (not yet committed/deployed); trackers updated to reflect in-progress status.

**Design foundation ("Warm Paper" — unify web + iOS):**
- **New `globals.css` tokens:** cream surface #FAF9F5, warm-charcoal text #1F1E1D, coral primary #C96442, 6-color subject palette (coral, amber, green, pink, blue, purple). Both light + dark themed via CSS vars.
- **Display font swapped:** Manrope (headings) → **Fraunces** serif via `next/font` (matches iOS app's serif numerals).
- **New utility classes:** `.warm-shadow` (soft shadow), `.pressable` (pressed-down translate), `.tilt-hover` (3D perspective tilt on pointer).
- **Signature moves deleted:** the half-finished "Register" ledger direction (deleted `components/register/ledger-row.tsx` + `verdict.tsx`) and the "calm elevation" glass direction (both are replaced by one system).

**Redesigned shell + new pages (Phase 1 + Phase 2 start):**
- Floating **capsule mobile bottom-nav** with center AI sparkle button (mirroring iOS pattern); desktop sidebar retained.
- Framer-motion **page transitions** (AnimatePresence + shared-layout for card→detail expansion).
- New nav structure in `lib/nav.ts`: added **Timetable** (Study group) + new **Practice group** (Focus, Review, Planner, Toolbox).
- **All 14 authenticated pages restyled** to the new Warm Paper system (9 of them already have unified `PageHeader`; 5 more in progress).

**Schema additions (Phase 2 committed, APIs in working tree):**
- 5 new models: `StudySession` (userId, minutes, date), `Module` (course structure), `Lesson` (under Module), `Formula` (LaTeX cheat-sheet), `ClassSlot` (personal per-Subject timetable, distinct from Course `TimetableSlot`).
- **SRS flashcard fields**: `Flashcard` extended with `dueDate`, `intervalDays`, `ease`, `reps` to enable SM-2 grading.
- **Synced to Supabase** via `db:push` (verified "in sync," all tables created).

**13 new API routes (working tree, all follow the mandated recipe: userId-scoped, strict Zod, guarded, security-clean):**
- `study-sessions` (POST create, GET user's sessions)
- `flashcards/review` (POST increment counter), `flashcards/[id]/review` (SM-2 grading via new `lib/srs.ts`)
- `class-slots` (CRUD personal timetable), `class-slots/[id]`
- `modules` (CRUD), `modules/[id]`
- `lessons` (CRUD), `lessons/[id]`
- `formulas` (CRUD LaTeX), `formulas/[id]`
- `ai/chat/action` (POST non-streaming intent detection for entity creation — JSON-mode on DeepSeek, decision DEC-018)

**New pages + features (working tree):**
- **`/focus`** — Pomodoro timer, logs `StudySession` minutes, confetti burst on completion.
- **`/review`** — cross-deck SRS flashcard review with 3D flip card (`rotateY`), daily due-date filtering.
- **`/timetable`** — weekly grid CRUD for personal `ClassSlot` per subject.
- **`/toolbox`** — reference quick-tools (ASCII chart, Big-O notation, resistor color code, SI prefixes, unit converter); pure frontend, zero schema.
- **`/planner`** — client-derived daily plan (tasks + SRS-due + attendance) + weakness radar chart (recharts, per `dataviz` skill).
- **Dashboard heatmap** — 15-week study-session dataviz with coral ramp (derived from `StudySession` minutes/day).
- **Dashboard + subject-cards mastery rings** — per-subject mastery score visualization.
- **Subject detail** — modules/lessons sections + cheat-sheet subsection (KaTeX formula rendering via new `katex` dep).
- **Note editor** — enabled TipTap **TaskList extension** (note checklists) via new `@tiptap/extension-task-list` + `@tiptap/extension-task-item` deps.
- **AI chat** — entity-creation actions (subject/task/note) via `/api/ai/chat/action`, confirm-to-create UI in `components/ai/action-confirm.tsx`.

**New components (working tree):**
- `components/layout/bottom-nav.tsx` (floating capsule with AI button)
- `components/layout/page-transition.tsx` (framer-motion AnimatePresence wrapper)
- `components/shared/mastery-ring.tsx`, `verdict-badge.tsx`, `list-row.tsx` (reusable shared UI)
- `components/dashboard/study-heatmap.tsx` (dataviz)
- `components/subjects/modules-section.tsx`, `cheat-sheet-section.tsx`, `timetable/*` (per page)
- `components/planner/*` (daily plan + radar logic)
- `components/toolbox/*` (reference tool groups)
- `components/ai/action-confirm.tsx` (entity-creation confirmation)

**New dependencies (in `frontend/package.json`):**
- `framer-motion` (page transitions + micro-interactions)
- `katex` (LaTeX formula rendering)
- `canvas-confetti` (celebration moments)
- `@tiptap/extension-task-list`, `@tiptap/extension-task-item` (note checklists)

**New libraries (shared):**
- `lib/srs.ts` (SM-2 spaced-repetition grading algorithm, interval + ease + reps clamped)

**New hooks:**
- `use-study-sessions.ts`, `use-flashcards.ts`, `use-review.ts`, `use-class-slots.ts`, `use-modules.ts`, `use-formulas.ts` (TanStack Query wrappers)

**Decisions made (logged in DECISIONS.md):**
- **DEC-020:** "Warm Paper" is the single cross-platform design language (unifies web + iOS + Android); replaces Register/glass fragmentation.
- **DEC-019:** Personal `ClassSlot` model (per-Subject) is distinct from Course `TimetableSlot` (institutional layer).
- **DEC-018:** AI chat entity-creation uses JSON-mode, not tool-calling (more reliable on smaller models).

**Quality gates (pending, will run before commit):**
- ⏳ `npm run lint` (full working tree)
- ⏳ `tsc --noEmit` (full working tree)
- ⏳ `npm run build` (route manifest, full compilation)
- ⏳ `/code-review high` (13 new routes + design-system touch-ups)
- ⏳ `/security-review` (13 routes = 13 new IDOR surface points to verify)

**Deferred intentionally (logged in IOS_PARITY_REDESIGN_PLAN.md §6 DOD):**
- **PDF editor** (heavy, deferred — annotation is a separate product problem)
- **Whiteboard/drawing canvas** (deferred to Phase 3 or later)

**Next steps before commit:**
1. Run quality gates (lint, tsc, build green).
2. Run `/code-review high` + `/security-review` pre-deployment gate.
3. Verify app works end-to-end via `npm run dev` (founder sign-in, navigate all new pages, test Focus/Review/SRS).
4. Commit the working tree (one large commit, or split by concern — founder's call).
5. Deploy via `vercel deploy --prod` (auto-deploy still broken post-org migration).
6. Update `docs/IOS_PARITY_REDESIGN_PLAN.md` §6 DOD to mark items 1–11 shipped.

---

## 2026-07-14 (cont'd, VI) — Full dashboard redesign + admin panel unification

**Complete visual overhaul of all 16 authenticated app pages + admin dashboard — applied design-system foundation across the entire app surface:**
- **Design-system components applied**: `NotchCard` (card wrapper with signature corner-notch), `StatCard` (stat tile with ring/flat variants), `EmptyState` (dashed border + centered icon/message), `ConfirmDialog` + `useConfirm()` hook (replaced all `window.confirm` calls), `StatProgress` (storage/usage meters)
- **Pages updated (6 parallel subagents, 2–3 pages each)**:
  - Dashboard + Subjects list/detail: `StatRing` → `StatCard variant="ring"`, card → `NotchCard`, empty states → `EmptyState`, confirms → `useConfirm()`
  - Notes (list+editor) + Files: note cards wrapped in `NotchCard`, storage meters → `StatProgress`, empty states → `EmptyState`, confirms → `useConfirm()`
  - Tasks + Attendance: view-switcher retoken, task dialog → `NotchCard`, `AttendanceRing` (a 3rd duplicate ring) retired in favor of `StatCard` (file deleted)
  - AI Chat/Flashcards/Quiz: chat composer → shadcn `Textarea`, flip-card → `NotchCard`, quiz question → `NotchCard`; already polished, least change needed
  - AI Tools + Settings: Tools split 4-mode form into 4 distinct entry-point `NotchCard`s; Settings converted 7 stacked cards → 4-tab shadcn `Tabs` (Profile, Plan & Storage, Preferences, Integrations)
  - Community + Admin: `<select>`s → shadcn `Select`, admin got new `AdminTopBar` (theme toggle + account menu) + `AdminSidebar` from `admin-nav.ts` + shadcn `Table` primitives (replaced hand-rolled), `StatTile` → `StatCard variant="flat"`
- **Bug fix found during build**: `.vespor-notch` CSS utility (mask-based corner-notch, signature to NotchCard) had never been added to `globals.css` — cards rendered without it. Added with size (`sm`/`md`/`lg`) and corner (`top-right`/`top-left`) variants.
- **Cleanup**: Deleted `frontend/src/components/dashboard/stat-ring.tsx` and `frontend/src/components/attendance/attendance-ring.tsx` (verified zero remaining callers via grep)
- **Pre-deploy review gate (mandatory)**: `security-reviewer` → zero findings (admin auth allowlist untouched, no XSS surface introduced, `window.confirm`→`useConfirm()` migrations preserved fail-closed guards on all 4 call sites, no data-fetching/mutation/auth logic changed). `code-reviewer` → 2 low findings (Prettier line-wrap in settings/page.tsx, missing `ConfirmDialogHost` in admin layout), both fixed immediately.
- **Verification**: `npm run lint` clean, `tsc --noEmit` clean, `npm run build` succeeds (~70 routes prerender without errors)
- **Commit**: `8835a4a` (27 files changed, 991 insertions, 843 deletions; 2 files deleted). Pushed cleanly, no divergence from `origin/main`.
- **Deployed**: `vercel deploy --prod` → deployment `dpl_CBHhp1fm3yA7eRjcMsrseNhPH1QP`, status `READY`, aliased to https://vespor.app. Verified live: `/` and `/sign-in` both return `200`.
- **Scope**: Explicitly excluded `(auth)` sign-in/sign-up, `/waitlist`, root/landing marketing pages (those redesigned in earlier sessions); focused on daily-use app + admin panel, applying same brand tokens/motifs but toned down for information-dense screens per explicit user decision ("shared brand, toned down" + "unify light/dark" + "include admin" + "foundation first, then all pages").

---

## 2026-07-14 (cont'd, V) — Primary color orange + timer SSR fix + sign-out fix

- **Primary color changed to warm coral**: light mode `--primary` from blue (#3525cd) to coral (#C97254), matching dark mode
- **Theme**: `forcedTheme="dark"` bypasses localStorage/OS preference; `enableSystem` removed
- **Timer SSR fix**: countdown initializes null, renders `--` placeholders, then hydrates smoothly — no flicker
- **Sign-out**: changed to `signOut({ redirectUrl: "/" })` for reliable Clerk-managed redirect
- **Deployed**: `dpl_EZDVcQcEfBfhCfod1zjENz3RiLKU` → https://vespor.app
- **HEAD**: `3239df5`

## 2026-07-14 (cont'd, IV) — Security audit + launch-gating + session ending

**Comprehensive 4-dimension security audit:**
- IDOR/auth gaps: 2 findings (attendance GET threshold leak, 4 routes subjectId unchecked) — fixed
- Secret leaks: 3 findings (missing CSP, TOCTOU PATCH/DELETE, TOCTOU AI limit) — all fixed
- Webhooks/CSRF: 4 findings (notes rate-limit key collision, AI chat Zod, WhatsApp timingSafeEqual, per-instance rate limiter) — 3 fixed, 1 documented
- AI rate limits: 4 findings (TOCTOU daily limit, in-memory burst limiter, chat 25/day discrepancy, Pro no cost cap) — 1 fixed, 1 documented, 2 deferred
- **HIGH: TanStack Query cross-user cache leak** — all 9 hooks now include Clerk user.id in query keys

**Launch-gating implemented:**
- New `/launching-soon` page with live split-flap countdown to Aug 1, 2026
- Middleware redirects all non-admin users → `/launching-soon`
- Only `devc.nisham@gmail.com` can access dashboard for testing
- `NEXT_PUBLIC_ADMIN_EMAILS` env var for client-side admin check

**Deployed:** `dpl_7zwQaWn883sUbSUpEC7KAnzrUK7C` → https://vespor.app
**HEAD:** `ab2334b`

## 2026-07-14 (cont'd, III) — App icon/favicon swapped to new terracotta V logo

**Replaced the app icon and favicon with a new logo mark supplied by the user:**
- User reported the browser tab icon looked like the Vercel logo. It was actually the old indigo `#3525cd` "V" mark rendering dark and indistinct at 16px — easy to mistake for Vercel's triangle at that size.
- Reference asset was a screenshot at only 122×126px — too low-res to use directly for crisp favicon/PWA icons. Sampled its exact fill color (`#C97254`, terracotta) and proportions, then rebuilt the mark as a vector using the same rounded-square + top notch mask technique already in place, with a bold symmetric white "V" stroke.
- Updated `frontend/src/app/icon.svg` and `frontend/public/icons/icon.svg` (tab icon, apple touch icon, PWA manifest icon) and regenerated `frontend/src/app/favicon.ico` (16×16 + 32×32) from the new mark.
- Left the in-app primary theme color (`#3525cd`, used across buttons/UI per the MD3 design tokens) untouched — scoped strictly to the standalone logo mark, not a UI rebrand.
- Commit: `2256255`. Deployed via manual `vercel deploy --prod` (see CRITICAL: Vercel auto-deploy gap in `HANDOFF.md` — GitHub App integration is still disconnected post org-migration).

---

## 2026-07-14 (cont'd, II) — Waitlist animation layer + nationwide college registry

**Waitlist redesign completed with full animation orchestration and nationwide college picker:**
- **Universities registry expanded from 20 → 65.** Added deeper Karnataka coverage (13 major colleges: RVCE, PES, BMSCE, MSRIT, NITK Surathkal, IIIT Bangalore, VTU, Bangalore University, Christ, Jain, Mangalore University, Yenepoya, MITE) plus filled in states with zero entries (Kerala, Gujarat, Punjab, Odisha, Assam, Jharkhand, Uttarakhand, Andhra Pradesh, Goa, Chhattisgarh, J&K) and missing IITs/NITs (Kharagpur, Roorkee, Guwahati, BHU Varanasi, Hyderabad, Patna, Warangal, Rourkela, Calicut, MNIT Jaipur, MANIT Bhopal). Seeded via `npm run db:seed` — confirmed all 65 universities resolve correctly through `/api/universities`.
- **Searchable college dropdown.** Replaced free-text "College" field with a `ComboBox` picker backed by `/api/universities` (same pattern already proven in onboarding). Shows top matches on focus, filters dynamically as you type, and gracefully falls back to free text if a college isn't in the registry yet or the API is offline.
- **Full animation orchestration.** Builds on the queue-token concept (previous commit) with:
  - Staggered page-load sequence — elements fade in with cascading delays.
  - Split-flap departure-board digit reveal (bus-stand/hospital counter style) replacing the single slot-machine roll — each digit flips independently.
  - Tear/drop transition at the issue-token moment with punched-chad scatter effect — holistic visual metaphor.
  - Micro-interactions on stream picker + input fields — hover effects, focus states, subtle field validations.
  - Own ambient texture layer (scrolling counter-notice ticker + window glow) kept distinct from auth pages' ink-particle motif.
  - Accessibility: **all animation gated by `prefers-reduced-motion`** in both CSS and JS-timed sequences.
  - Token number integrity: still the real `waitlistEntry` count, never fabricated.
- **Verification:** `eslint` + `tsc --noEmit` clean on all changed files; tested animation respect for reduced-motion flag across all interactive states.
- **Commits:** `0b0da9c` (DB), `4734916` (college picker), `0477000` (animation layer).

---

## 2026-07-14 (cont'd) — Waitlist redesign: queue-token counter ticket

**Waitlist page completely redesigned:**
- Replaced the enrollment-form treatment with a queue-token counter ticket aesthetic.
- Signature element: a punched ticket-booklet spine (`PunchHoles` component) along the left edge of the form card.
- On successful submission, the modal now displays a real token number (the actual `prisma.waitlistEntry.count()` at signup time, genuine data not fabricated).
- Token reveal uses a brief digit-roll animation that respects `prefers-reduced-motion`.
- API response shape expanded: POST `/api/waitlist` now returns the real `token` count alongside existing fields.
- Verification: `eslint` + `tsc --noEmit` clean on both changed files; full end-to-end submit flow tested via curl against the real Supabase-backed database (token count verified round-trip, test row deleted after verification).
- Deployed to production via manual `vercel deploy --prod` workaround (GitHub auto-deploy still broken post-org-migration). Deployment: `dpl_28PeoJJKdycNTfJdr8zkra18EAbw`, confirmed READY and live at https://vespor.app/waitlist.

---

## 2026-07-14 — GitHub org migration, landing/waitlist redesigns, Vercel auto-deploy broken, auth overlap fixed + interactive background + favicon regenerated

**GitHub organization migration to `gaphatch-com`:**

**GitHub organization migration to `gaphatch-com`:**
- Created new GitHub org `gaphatch-com` with profile (Gaphatch, Tuenx Technologies, nisham@gaphatch.com, India).
- Invited 4 collaborators (ayhammsthfa, Lxzeroo, nishhaamm-sketch, sumayyahilal20-oss) — all invites **pending** as of EOD.
- Transferred repo from `devcnisham/vespor` → `gaphatch-com/vespor.app`.
- Updated local git remote to `https://github.com/gaphatch-com/vespor.app.git`.
- Added `.github/CODEOWNERS` (folder-to-owner mappings: frontend → Affan + Nisham, backend → Ayham + Nisham, ai/database/mobile → Nisham, * → Nisham). Informational only (can't be enforced without branch protection, which requires GitHub Pro).
- Added `.github/workflows/auto-assign.yml` (auto-assigns new issues to their author).
- Created 6 long-lived branches for team workflow: `frontend`, `backend`, `ai`, `database`, `mobile-native`, `android-native`.
- Created 3 GitHub Projects (linked to repo): "Vespor Bug Tracker", "Vespor Feature Tracker", "Vespor Sprint Roadmap".
- Migrated all issues: 19 bugs (issues #47-65, renumbered after transfer), 39 features, 38 sprint tasks from `docs/project-space/` into GitHub Issues/Projects.
- Known gap: branch protection needs GitHub Pro (not available on Free plan). 3 org member-privilege toggles silently refused to change via API.

**Vercel GitHub integration broke** (critical — needs manual reconnection):
- Vercel's GitHub App was tied to personal account; lost connection during org transfer.
- Confirmed via Vercel API: no auto-deployments triggered since `810cf02` (Jul 11). Commits `27840ac`, `42d5787` are on `main` but not deployed to prod.
- **Workaround (used this session):** manual deploy via `vercel deploy --prod` from repo root. Deployed both landing and waitlist redesigns this way.
- **Permanent fix needed:** user must reconnect GitHub App in Vercel settings (https://vercel.com/integrations/github or project Settings → Git).

**Product work (all committed & deployed):**
- **Logo & LogoMark component** (`9232281`): new ticket-stub tile design with punch-notch + hand-drawn pen-stroke V replaces placeholder rotated-square "V" across ~11 files (dashboard, sidebar, navbar, topbar, email headers, etc.). Fixed stale pre-rebrand "S" icon in `icon.svg` and `admin-sidebar.tsx`. Regenerated multi-resolution favicon (previously non-existent). Commit `9232281`.
- **Clerk auth pages redesign** (`f99d646`): themed sign-in/sign-up via new CSS-variable-backed `frontend/src/lib/clerk-appearance.ts` (auto-adapts light/dark) + matching admit-card-style page wrappers for both. Commit `f99d646`.
- **Landing page redesign** (`27840ac`): complete visual overhaul grounded in Indian student academic ephemera. Hero: indigo "notebook cover" with torn-paper edge + rust-colored margin rule with serif annotations. Features: subject-code timetable tiles (SUB101, ATN204, AI310, etc.) instead of generic icons. Pricing: student-ID-card style panels. Testimonials: margin-note style. **Signature element:** real interactive Bunk Calculator widget in hero using actual `calculateBunk()` math from `lib/bunk-calculator.ts`, not a mockup. Added CSS utilities to `globals.css` (torn-edge, ruled-lines, perforation). Commit `27840ac`.
- **Waitlist page redesign** (`42d5787`): styled as enrollment form with checkbox-stream-picker, perforated dividers, and Student ID card as success state (not generic checkmark). Commit `42d5787`.
- **Auth overlap fix** (`e07ff19`): Clerk `<SignIn>` card overflowed `max-w-sm` (384px) by 49px because Clerk renders at 400px default via CSS-in-JS. Fixed by widening to `max-w-md` (448px) + converting `card` appearance to CSS object (higher specificity beats Clerk's injected styles for `box-shadow`/`width`) + `overflow-hidden` on wrapper. Also removed `bg-surface` from auth layout to reveal animated AuroraBackground. Commit `e07ff19`.
- **Interactive auth background** (`35838d3`): new `FloatingParticles` component (12 ink/paper specks drifting upward with `@keyframes vespor-particle`), card hover glow (primary→secondary→tertiary gradient on `group-hover/card`), reduced-motion support. Deployed `dpl_65zPU4NWVikQkoW2j9mSFoQtUGhK` to prod, verified sign-in, sign-up, waitlist, and landing pages all render correctly.

**Docs/trackers:**
- HANDOFF.md updated with latest HEAD, deploy ID, and all work items.
- CHANGELOG.md, TASKS.md, WORKLOG.md, master-overview.md, workupdate.md synced.

**Status at EOD:**
- Local `HEAD`: `ec09b33` (docs synced).
- Production serving latest build (`dpl_2zM4Jb2a7aiNrRojKhfkDVLi1wWH`, READY, aliased to `vespor.app`).
- Favicon verified: `/favicon.ico` (200) and `/icon.svg` (200) both serving correctly on prod.
- Waiting for: Vercel GitHub App reconnection (auto-deploy still broken), 4 collaborator invite acceptances (still pending).

---

## 2026-07-11 — Full docs sync: HEAD 43b49a0, build paths updated, all trackers caught up

- **Three more commits landed after the last tracker sync** (after `02675fb`): `d6510ec` (full docs sync — last scholr→vespor references swept, 21 files), `10b199f` (build-location paths in CLAUDE.md/AGENTS.md/CONTRIBUTING.md), `43b49a0` (HANDOFF.md HEAD ref bumped to 43b49a0, paths updated to vespor).
- **Trackers brought current:** `CHANGELOG.md` — 3 new entries added. `WORKLOG.md` — this entry. `ROADMAP.md` — now mentions vespor.app + rebrand complete. `LAUNCH_CHECKLIST.md` — live URL updated to vespor.app. `WIREFRAMES.md` — old vespor-phi-opal URL → vespor.app. `README.md` (project-space) — live URL updated. `FEEDBACK.md`/`GLOSSARY.md`/`areas/ai.md` — "Last updated" dates bumped from Jul 4 to Jul 11. `workupdate.md` — Project Status Snapshot, Vercel Deployment History, Appendix, and 2026-07-11 Work Log all updated. `todayworkupdate.md` — replaced Jul 10 content with Jul 11 sync entry. `HANDOFF.md` — ensured HEAD ref is `43b49a0`.
- **Standing rule observed:** self-referential commit detection — no gap found after this sync; the Appendix now covers all 148 commits from `4b6ab14` through `43b49a0`.

## 2026-07-10 (cont'd, 6) — Vespor rebrand complete (all 7 phases) + vespor.app domain live

- **Vespor rebrand Phase 6/7** — mobile bundle ID rename (iOS + Android). iOS: `Scholr/`→`Vespor/`, `ScholrApp.swift`→`VesporApp.swift`, Xcode project regenerated via XcodeGen, bundle `com.scholr.native`→`com.vespor.native`. Verified: `xcodebuild` → `BUILD SUCCEEDED`, zero warnings. Android: package `com/scholr/android/`→`com/vespor/android/`, `applicationId`/`namespace` renamed, design-system symbols renamed. Verified: `./gradlew clean :app:assembleDebug --rerun-tasks` → `BUILD SUCCESSFUL`. Commits: `da01ffe`.
- **Vespor rebrand Phase 7/7 — final sweep.** Repo-wide case-insensitive grep found ~50 missed `Scholr` references across 56 files — fixed AI system prompt, LICENSE, CONTRIBUTING, SECURITY, START_HERE, 5 package READMEs, SQL comment headers, ~44 docs content pass, stale `Scholr_`→`Vespor_` cross-references. Security-reviewer on legal docs: clean (Tuenx + Gaphatch preserved). Lint, build (50 routes), prisma validate all green. **All 7 rebrand phases complete.** Commit: `f9068b6`.
- **Trackers finalized** and HANDOFF.md rewritten for the completed state (0325e67).
- **vespor.app domain live.** Added to Vercel project, DNS A/CNAME records configured at Namecheap, SSL issued, site serving at https://vespor.app. `NEXT_PUBLIC_APP_URL` updated in Vercel env vars to https://vespor.app. Primary URL updated across CLAUDE.md, README.md, docs/BUILD_PLAN.md, docs/EXECUTION_PLAN.md. Commit `aaf5098` (URL update across docs) + `d001a71` (domain verified as fully done).
- **Track B remaining** (external dashboards, manual — user-driven): Clerk rename (fold into prod-Clerk migration), Supabase display name change, Resend `mail.vespor.app` setup (priority — `EMAIL_FROM` already points at `hello@vespor.app`), Stripe/Razorpay product naming when connected, WhatsApp Business profile naming, optional GitHub repo rename.
- **Deferred in-repo items** (decided: leave for later): `scholr-files` storage bucket (needs actual migration), `"service":"scholr-backend"` health-check, npm self-comments, waitlist CSV export filename.

## 2026-07-10 (cont'd, 7) — Post-rebrand tracker sync + Stop hook

- **Commit `8c332a5`** — docs(trackers): log vespor.app domain + DNS setup across trackers. Updated workupdate.md and CHANGELOG.md to reflect the domain being live.
- **Commit `41057d3`** — docs(project-space): full tracker sync — rebrand complete, vespor.app live. Verified all project-space trackers current.
- **Commit `02675fb`** — chore(hooks): add Stop hook — install `hooks/post-command` in `.claude/hooks/` that reminds Claude to update `docs/project-space/` and `HANDOFF.md` before ending a session. The fix for the self-referential loop problem from earlier in this project's history.

## 2026-07-10 (cont'd, 5) — BUG-018 replay guard fixed for real (fail-closed event-id dedup), and the earlier "Fixed" docs corrected

- **BUG-018 (Razorpay replay protection) is now actually fixed — it took three attempts, logged here honestly rather than sanitized.** The history:
  - **Attempt 1 (`1c2035e`, period-end guard):** committed and auto-logged as "✅ Fixed" (commit `4b4d272`) while the orchestrating session was still mid-review on the same diff. `code-reviewer` + `security-reviewer` then found it did **not** close the exploit — a legitimate cancel/downgrade carries the same-or-earlier `current_end` as the captured `active` payload it was meant to block, so the guard either let the replay through or could drop a real downgrade.
  - **Attempt 2 (`4f907d7`, transaction dedup):** replaced the guard with transaction-wrapped dedup on Razorpay's per-delivery `x-razorpay-event-id` (persisted `ProcessedWebhookEvent`, unique `(provider, event_id)`; added the model to `rls.sql` default-deny). But the marker insert was gated on `if (eventId)`, so it failed **open** when the header was absent — a residual bypass, since the HMAC signs the request body only and an attacker can strip the header from a replayed body+signature.
  - **Attempt 3 (`a9b9593`, final):** read `x-razorpay-event-id` and **fail closed** (400) when missing, then insert the marker as the first statement of the `$transaction` (marker → subscription upsert → user update). A replay hits the unique constraint (`P2002`), aborts before any mutation, and returns `{ received: true }` as a no-op; a genuine downgrade has a distinct event id and is never blocked. `security-reviewer` gave a clean "fixed" verdict on this version. lint + `tsc --noEmit` clean.
- **Corrected the BUG-018 doc entries in place** across all 5 trackers (`BUGS.md`, `workupdate.md`, `todayworkupdate.md`, `CHANGELOG.md`, this file) — they had described the broken period-end guard and cited `1c2035e`; they now describe the fail-closed event-id design, cite `a9b9593`, and record the two superseded attempts instead of leaving a sanitized "one clean fix" story.
- **No amend, no force-push** — the broken commits stay in history; the fix is forward-only. BUG-019 / WhatsApp untouched (correctly fixed in `1c2035e`).

## 2026-07-10 (cont'd, 4) — HANDOFF update + BUG-018/BUG-019 webhook fixes committed

- **Updated `HANDOFF.md`** for mid-session state. The file had been written around 10:00 and 14 more commits had landed since — subagent definitions, team restructure, security reviews, RISK-11, and BUG-018/BUG-019 had all happened after the last rewrite. Updated GOAL, CURRENT STATE (noting the 3 unstaged webhook fix files), FILES, CHANGED (restructured into 6 subsections), and NEXT STEP. Commit `735bdd9`.
- **Committed the BUG-018/BUG-019 webhook replay-protection fixes** that had been sitting unstaged:
  - **BUG-018 (Razorpay, 🟠 Major):** added a period-end regression guard in the Razorpay handler — rejects events whose `current_end` predates the stored `currentPeriodEnd`. Also added a `ProcessedWebhookEvent` model (`provider` + `event_id` unique) to `database/prisma/schema.prisma` for persistent cross-instance dedup when billing goes live (in-memory alone isn't enough for payment webhooks — money-bearing, must dedup across serverless instances). **⚠️ Superseded:** two later review passes found this period-end guard did **not** close the replay exploit (a legitimate cancel/downgrade carries the same-or-earlier period end as the captured `active` payload it was meant to block). BUG-018 was **not** actually fixed by this commit despite being logged "✅ Fixed" below — see the (cont'd, 5) entry at the top for the working fix (`a9b9593`).
  - **BUG-019 (WhatsApp, 🟡 Minor):** added `isDuplicateMessage()` to `frontend/src/lib/whatsapp.ts` — an in-memory Map+TTL cache (10-min window, covers Meta's webhook retry interval), called before any side effects in the WhatsApp webhook handler. In-memory is proportionate here (not money-bearing; worst case is a double-sent reply).
  - Both fixes landed in a single commit (`1c2035e`, 5 files, +88/-2). Tree is now clean.
- **Docs trackers synced:** `todayworkupdate.md`, `workupdate.md` (entries 117–118), `BUGS.md` (BUG-018/BUG-019 moved to ✅ Fixed), `CHANGELOG.md`, and this entry.

## 2026-07-10 (cont'd, 3) — Landing route + merged the GitHub Actions Dependabot PRs

- **Landing page request.** Asked to put "the landing page file" in a `landing` folder. Tried a root-level `landing/` folder first with a copy of `frontend/src/app/page.tsx`, then was told to move it inside `frontend/src/app` instead — removed the root folder, added `frontend/src/app/landing/page.tsx`. Flagged clearly that this isn't a passive file: Next.js App Router serves it live at `/landing` (duplicate content of the homepage). Confirmed as wanted.
- **Asked to merge the `github_actions`-labeled PRs** (#1 `setup-node` 4→6, #2 `codeql-action` 3→4, #3 `gitleaks-action` 2→3, #4 `checkout` 4→7). All 4 showed a failing CodeQL check, and #2/#3 also failed gitleaks (403) and `npm audit` (exit 1). Checked before merging rather than assuming: pulled the actual failure logs.
  - **gitleaks 403** and **audit exit-1** were already fixed on `main` (`bbbd730` grants `pull-requests: read`; `0a9397d` adds `continue-on-error: true` to the audit step) — the PR branches were just stale (opened before those fixes landed, and Dependabot PRs run CI against their own branch's workflow files, not `main`'s). Updated all 4 branches via the GitHub API (`pulls/{n}/update-branch`); both went green.
  - **CodeQL's failure is not fixable in code.** The actual error: `Code scanning is not enabled for this repository`. Confirmed via `gh api repos/.../code-scanning/default-setup` → 403, and confirmed the repo is private with no branch protection either (`gh api repos/.../branches/main/protection` → 403, "Upgrade to GitHub Pro or make this repository public"). Both are the same root cause: GitHub Advanced Security (needed for private-repo code scanning) isn't on the current plan. Logged as **BUG-017** (won't-fix without a plan change) and **RISK-10**. Importantly, no branch protection also means none of these checks — including the permanently-red CodeQL one — actually block a merge.
  - Merged #1, #2, #3 cleanly. #4 (`checkout` bump) then hit a **real** merge conflict in `ci.yml`, because it touches the same `actions/checkout`/`actions/setup-node` lines the other three PRs had just changed on `main`. Resolved locally (kept `checkout@v7` + the already-merged `setup-node@v6`), pushed straight to the PR branch, waited for CI, merged.
  - Net result: `main` is on the latest versions of all 4 GitHub Actions across `ci.yml`/`codeql.yml`/`secret-scan.yml`. The one remaining `github_actions`-adjacent open PR is **#45** (Dependabot's minor-and-patch group, 14 updates) — not requested this round, left open.

## 2026-07-10 (cont'd, 2) — Checked the mobile apps too

- **Asked to check the mobile apps.** Both toolchains were available locally
  (Xcode 26.6 + XcodeGen, Android SDK + JDK), so did real builds rather than
  just a code read: `xcodegen generate` + `xcodebuild` for iOS (Simulator
  destination), `./gradlew clean :app:assembleDebug --rerun-tasks` for
  Android — the `clean`/`--rerun-tasks` mattered, since an earlier plain
  `assembleDebug` came back `UP-TO-DATE` and would have silently skipped
  recompiling anything that changed.
- **The specific risk worth checking**: today's backend hardening added
  `.strict()` Zod schemas to every route, which reject any JSON field not
  explicitly listed. If either mobile app sent a field the schema didn't
  know about, that endpoint would start silently 400ing. Cross-checked every
  mutating request body both apps send (`CreateSubjectBody`, `CreateTaskBody`
  /`ToggleTaskBody`, `CreateNoteBody`, `MarkAttendanceBody` — Swift structs
  and Kotlin data classes) against the new schemas field-by-field, including
  enum casing (`LOW`/`MEDIUM`/`HIGH`, `PRESENT`/`ABSENT`/`LATE`) and null
  handling (`explicitNulls = false` on Android; standard `Encodable` on iOS —
  both omit null keys rather than sending `null`, which the schemas'
  `.nullable().optional()` fields accept regardless). Exact match on both
  platforms — no breakage.
- **iOS: clean, zero real warnings** (`** BUILD SUCCEEDED **`; the only build
  log "warning" was a benign AppIntents-metadata skip note).
- **Android: found one real (harmless) issue the clean rebuild surfaced** —
  a Kotlin compiler warning at `core/ApiClient.kt:86`,
  `resp.body?.string().orEmpty()`, flagged as an unnecessary safe-call since
  OkHttp's `Response.body` is non-null for any response from `Call.execute()`.
  This had been silently hidden in every earlier "the Android app builds"
  check in this project's history, because Gradle kept returning cached
  `UP-TO-DATE` results instead of actually recompiling — the same class of
  false-confidence mistake as trusting `npm run build`'s exit code without
  reading the output, earlier this session. Fixed to `resp.body.string()`;
  rebuilt clean, zero warnings.
- **Light security spot-check** (matching the day's theme): no ATS exceptions
  in iOS `Info.plist` (HTTPS enforced by default); no cleartext-traffic
  allowance or custom network security config on Android (secure by default
  at `targetSdk` 35). Re-confirmed two previously-documented, still-true,
  intentionally-untouched items: the `counfsAsAttended` typo in
  `mobile-native/Support/Models.swift` (cosmetic, harmless, flagged to rename
  only if the file is touched for other reasons) and `DataStore.swift` still
  being unwired dead code.
- **Docs**: `areas/mobile.md`, `CHANGELOG.md`, this entry.

## 2026-07-10 (cont'd) — Production had been down 2+ days + full security hardening

- **Asked to "check for bugs right now," ran the build cold, and found it still
  failing** — with the exact same error the "clean" report from earlier this
  session had missed (see below). This time I checked the Vercel API directly:
  **every deployment since `6d8ef9a` (the Jul 9 perf commit) had `state: ERROR`**
  — `vespor-in.vercel.app` had been silently serving the Jul 8 build (`12c10a4`)
  for 2+ days, through the entire rest of today's earlier doc-sweep session and
  every commit/push made during it. Correction owed: the "build is clean" claim
  reported earlier today was wrong — the exit-code notification was trusted
  without reading the actual output.
- **Root-caused and fixed it (BUG-015).** `api-auth.ts`'s in-memory auth cache
  (added by the perf commit) was typed `{ id: string; plan: string }`; every
  real caller expects the strict `Plan` enum, and `billing/stripe/checkout`
  also reads `email`/`name` off the same object. This broke 11 type errors
  across 8 files (`tsc --noEmit` — Next's build only ever showed the first one).
  Fixed at the root: widened the cache to `{ id, plan: Plan, email, name }`,
  updated both `cacheSet` call sites (data was already available, no new
  query). This also closes a real runtime bug the type error was hiding: on a
  cache hit, Stripe checkout would have created a customer with `email:
  undefined`. Verified `tsc --noEmit` (0 errors, was 11), lint, and a full
  `npm run build` (real route manifest, not just exit code this time).
  Committed (`0e06aea`) and pushed immediately, ahead of everything else,
  since production was actively broken.
- **Then did the requested security hardening pass** — rate limiting on all
  public endpoints, schema-based input validation, and an API-key audit,
  OWASP-aligned, following the user's plan-first/incremental process:
  presented a plan, got clarifying answers (Zod approved as a new dependency;
  rate-limit state in-memory matching the existing auth-cache pattern), then
  worked in checkpointed stages.
  - **Stage 1:** new `frontend/src/lib/rate-limit.ts` — in-memory fixed-window
    limiter (same Map+TTL shape as the auth cache), 9 named default tiers
    (`read`/`write`/`autosave`/`upload`/`ai`/`publicForm`/`publicRead`/
    `webhook`/`cron`). Added `zod` as a dependency.
  - **Stage 2:** the 8 public/unauthenticated routes (waitlist, universities,
    the 4 webhooks, cron) — IP-based limiting, ahead of any signature/secret
    verification (defense-in-depth; the limiter never reads the body, so it
    can't interfere with webhook signature checks that need the raw body).
    `waitlist`'s manual validation became a `.strict()` Zod schema.
  - **Stage 3:** the remaining 31 authenticated routes, worked through in
    groups (core CRUD → uploads → AI → billing/misc), checkpointing
    `tsc`+lint after each group. User-id-keyed rate limiting throughout;
    every JSON-body route got a `.strict()` Zod schema (rejects unknown
    fields, explicit length/range caps). Upload routes (`files`, `community`)
    kept manual FormData parsing (Zod doesn't fit multipart) but gained
    explicit field-length caps and a hard per-upload byte ceiling independent
    of the plan-based storage quota. `ai/chat`'s existing manual
    message-array sanitization was left alone — already met the bar.
    Discovered mid-stream that notes' 700ms-debounced autosave would choke on
    the default 20/min write limit — added a dedicated `autosave` tier (60/min)
    rather than loosening `write` globally.
  - **Key-handling audit:** grepped all source (frontend/backend/database/ai/
    android-native/mobile-native) for hardcoded secret patterns — none found.
    The only hardcoded values are Clerk `pk_test_*` publishable keys in the
    native app configs, which are safe-by-design to embed client-side. Found
    and fixed one stale leftover: `frontend/.env.example` still listed
    `ADMIN_SECRET` (the shared-password scheme removed back in `151650b`)
    instead of `ADMIN_EMAILS`.
  - **Verified completeness**, not just spot-checked: `grep -L` over all 39
    `app/api/**/route.ts` files confirmed zero routes without a rate-limit
    import. Final `tsc --noEmit` + lint + full `npm run build` all clean.
    Committed (`26645b0`) and pushed.
- **Docs**: this entry, plus `BUGS.md` (BUG-015, BUG-016), `CHANGELOG.md`, and
  `areas/backend.md` updated in the same pass, per the standing "always update
  the docs" rule.
- **Asked "is anything missing — complete it," so verified live rather than
  leaving the manual-test list as suggestions.** Started `npm run dev`, hit the
  real dev DB: confirmed `/api/universities` (publicRead, 30/min) returns 200
  for the first ~28 requests then a clean 429 with `Retry-After` +
  `X-RateLimit-Limit/Remaining` headers; confirmed `/api/waitlist` rejects an
  unexpected field (`.strict()` → 400 "Invalid request") and a malformed email
  (→ 400 "Please enter a valid email address," the original friendly message
  preserved) while accepting a valid signup (200); confirmed an unauthenticated
  request to a protected route (`/api/subjects`) still 401s — the rate-limit
  addition didn't change auth ordering. Cleaned up the one real waitlist row
  the test created. Stopped the dev server.
- **Key rotation** — the one item from the original ask I can't perform myself
  (needs each provider's dashboard). Asked the user; no leak was found in the
  audit, so decided: no action needed now, revisit as routine hygiene later.

## 2026-07-10 — Doc sweep + two real bug fixes

- **Ran the build/lint gates cold** (hadn't been run since the Jul 9 native-app +
  perf commits) to see what, if anything, had drifted. `npm run lint` failed:
  `frontend/src/app/api/attendance/summary/route.ts` (new in the Jul 9 perf
  commit `6d8ef9a`) had an unused `settings` binding. Looking closer, it wasn't
  just an unused variable — the `Promise.all` it sat in was supposed to be "3
  queries in parallel" per its own comment, but one of the three
  (`attendanceSetting.findMany({ subjectId: { in: [] } })`) always returns
  nothing, and the *actual* settings query ran a second time, sequentially,
  right after. Reworked it to fetch `subjects` first (needed for the settings
  query's ids), then `records` + the real settings query together in parallel.
  Lint and `npm run build` both clean afterward.
- **Reverted a stray uncommitted edit** found sitting in the working tree:
  `mobile-native/Vespor/Features/Settings/SettingsView.swift` had its version-
  string fallback changed from `"0.1.0"` to `"V0.1.0"`, which doesn't match
  `project.yml`'s `MARKETING_VERSION` or the `v0.1.0` release-tag convention
  used everywhere else. Reverted.
- **Full doc sweep**, prompted by the discovery that the Jul 9 work (native
  Android app, the perf pass, the Capacitor removal, `ABOUT.md`/`DESIGN_BRIEF.md`)
  hadn't fully propagated into every tracker: root `HANDOFF.md` was still saying
  `mobile-native/` was uncommitted (false since `a8b066e`, Jul 8) and didn't
  mention `android-native/` at all — rewrote it. `mobile-native/HANDOFF.md`'s
  status table and next-steps list had the same "still uncommitted" framing —
  fixed, and added a note that `Support/DataStore.swift` (added Jul 9, `66f30a2`)
  is still unwired into any view. `docs/project-space/TASKS.md` (stale since Jul
  6), `FEATURES.md` (header said Jul 4 while the body already had Jul 9 content —
  self-inconsistent), and `areas/frontend.md`/`areas/backend.md`/`areas/database.md`
  (all stale since Jul 4, none mentioning the perf work that touches exactly
  those three areas) were all brought current. `docs/README.md`'s index and
  `master-overview.md` §11's catalog had never listed `ABOUT.md` or
  `DESIGN_BRIEF.md` since they didn't exist when those catalogs were last
  touched — added. `docs/EXECUTION_PLAN.md` ended on a leftover line ("The one
  thing blocking the most: Clerk keys") that flatly contradicted the rest of
  the same document — removed. Root `CLAUDE.md`/`AGENTS.md`/`README.md` status
  and structure sections updated for `android-native/`, the Capacitor removal,
  and the perf pass.
- **New file: `workupdate.md`** (repo root) — a complete, unabridged ledger of
  every commit in the project's history (77 commits, `4b6ab14` → `8e983e7`)
  plus this session, each with date/day/time/author/what/where/why — requested
  explicitly as a single comprehensive record, distinct from the shorter
  curated views in this file and `CHANGELOG.md`.
- **Left uncommitted, pending review:** the two code fixes above, plus every
  doc file touched this session.

## 2026-07-09 — Native Android app built + verified

- **Built `android-native/` — a ground-up native Kotlin + Jetpack Compose (Material 3) Android app**, the Android counterpart to the SwiftUI `mobile-native/` iOS app. Independent workspace; web, Capacitor, and iOS untouched. Ported the iOS app's exact spec: models/DTOs, `ApiClient` (OkHttp + Clerk Bearer token + kotlinx.serialization), MD3 design tokens (light+dark), the bunk-calculator math, and the full core surface — Dashboard, Subjects (+detail), Attendance + **bunk calculator** ⭐, Tasks, Notes, Settings. ~30 Kotlin files.
- **Auth via the official Clerk Android SDK** (`com.clerk:clerk-android-ui:1.0.32`) — researched the API from the SDK source (`Clerk.initialize`, `Clerk.userFlow`/`isInitialized`, `session.fetchToken().jwt`, `Clerk.auth.signOut()`, prebuilt `AuthView`, `UserButton`). Session JWT → `Authorization: Bearer` on every request, so the same Next.js middleware + Supabase RLS apply with **no backend change**. Dev publishable key ships in `gradle.properties` (safe to embed; blank ⇒ setup screen — mirrors the web/iOS "guard until keys exist" convention).
- **Compiled + verified on-device.** Set up the toolchain from scratch (installed SDK platforms 35/36 + build-tools, generated the Gradle wrapper, pinned Gradle to the JBR 21 JDK). Iterated the build to green through three forced upgrades — all driven by the Clerk SDK: **compileSdk 35 → 36** (AGP error: deps require ≥ 36), **AGP 8.7.3 → 8.10.1** (8.7 caps compileSdk at 35), **Kotlin 2.0.21 → 2.4.0** (Clerk artifacts carry Kotlin-2.4 metadata an older compiler can't read) + the `kotlinOptions → compilerOptions` DSL migration and a packaging-exclude for a duplicate `MANIFEST.MF`. Final: `assembleDebug` → **BUILD SUCCESSFUL** (`app-debug.apk`, 27 MB). Installed + launched on an API-35 emulator → renders the branded signed-out screen; tapping *Sign in* presents Clerk's prebuilt `AuthView` against the **dev** instance ("Development mode", email + Google). Same verification bar as iOS — a real sign-in still needs a manual email code / Google tap.
- **Docs:** `android-native/HANDOFF.md` (build/run, the locked version matrix + why each is load-bearing, architecture, next steps) + `README.md`. Synced the trackers (`areas/mobile.md`, CHANGELOG, this file).
- **Next:** complete a manual sign-in + smoke-test the signed-in tabs on prod; then feature parity (AI/community/billing/WhatsApp) as new `feature/` packages; real fonts + launcher icon; release signing.
- **Perf pass** (`6d8ef9a`, later the same day): `Cache-Control` headers on every GET API route; a 5-min in-memory auth cache (clerkId→userId) skipping the DB lookup on ~95% of calls; a new batch endpoint `GET /api/attendance/summary` replacing the N+1 per-subject-call pattern both native apps used; 4 composite DB indexes on hot query paths (`AttendanceRecord`, `Task`, `Subject`, `Note`); iOS got a 10MB `URLCache` + in-memory response cache and switched its attendance overview to the new batch endpoint; frontend got a matching `useAttendanceSummary()` hook.
- **Docs additions** (`66f30a2`): wrote `docs/ABOUT.md` (public "About" page source content) and `docs/DESIGN_BRIEF.md` (a paste-into-Claude/design-tool prompt with exact brand tokens + a full screen checklist across marketing/web/iOS/Android). Also started `mobile-native/Vespor/Support/DataStore.swift`, a centralized SWR-style data store for the iOS app — written but deliberately not wired into any view yet (a scaffold for a future pass).
- **Removed the Capacitor `mobile/` app** (`8e983e7`): with both native apps built and verified, deleted the original Capacitor iOS+Android WebView wrapper entirely, dropped it from root `package.json`'s workspaces, and swept every Capacitor reference out of `CLAUDE.md`, `README.md`, `BUILD_PLAN.md`, `PLATFORMS.md`, `EXECUTION_PLAN.md`, and most of `project-space/`.

## 2026-07-08 — Doc sync + live/mobile re-verification

- **Full doc sweep.** Scanned the repo against the last 3 unlogged commits (mobile `server.url` repoint, Clerk/OAuth WebView allowlist fixing BUG-014, the BUG-014 log entry) and found several trackers still describing pre-Jul-3 state: `CLAUDE.md`, `BUILD_PLAN.md`, and `EXECUTION_PLAN.md` all still framed **Clerk keys as "the one blocker"** and Supabase as "not yet connected" — stale since Jul 3. `PLATFORMS.md` still called `mobile/` unscaffolded "Phase 2" work despite it being built and Simulator-verified. `CHANGELOG.md`/this file were missing the 3 commits above. Several "Last updated" headers said 2026-07-04 while already containing 07-06 content. Root `README.md` still said "July 31, 2026" (missed the earlier Aug 3→Aug 1 sweep). `master-overview.md` still listed "delete the deprecated Vercel project" as remaining even though it's done. Fixed all of it — 15 files, commit `664c10e`.
- **Verified the live deploy.** Confirmed via the Vercel API that the deployment for `664c10e` is `READY`/`production`; `vespor-in.vercel.app` and `vespor-phi-opal.vercel.app` both return 200, spot-checked `/`, `/sign-in`, `/waitlist`, `/pricing`. Expected — the commit was docs-only, touched no app code.
- **Re-verified the mobile app.** Ran `npx cap sync ios` (config synced cleanly, including the BUG-014 `allowNavigation` fix and the `vespor-in.vercel.app` URL) then `npx cap run ios` against a booted iPhone 16 Simulator — build + deploy succeeded, screenshot confirmed the landing page renders in-app (not the BUG-014 blank-screen failure mode), and a log-stream check turned up no WebKit navigation errors.

## 2026-07-06 — MVP verification + URL + Clerk decision + mobile fix

- **Full E2E on production → 10/10.** Auth, onboarding (5-step), subjects/notes/tasks (all persisted), attendance+bunk, AI (Groq, explainer 200 in 5.4s with real content), community, settings + stream change. The MVP app is verified launch-ready. Test user cleaned up.
- **Production Clerk setup started, then scoped down.** Established that production Clerk needs a domain with controllable DNS — a `.vercel.app` can't do it. Added `vespor.ed.co` to Vercel (needs `A vespor → 76.76.21.21` + Clerk prod instance + `pk_live`/`sk_live` + webhook). **Decision: MVP ships on the dev Clerk instance; production Clerk → Beta.**
- **Cleaner MVP URL.** `vespor.vercel.app` / `vespor-app` taken → claimed **`vespor-in.vercel.app`** (fits India-first). Verified it serves + Clerk auth works on it; set `NEXT_PUBLIC_APP_URL` to it + redeployed.
- **Mobile: repointed + fixed.** Repointed Capacitor `server.url` at the new canonical `vespor-in.vercel.app` (`66b41d2`) and rebuilt for the Simulator — found the iOS app rendering **blank** (**BUG-014**): the WebView only allows in-app navigation to the server host, so it cancelled the Clerk dev-browser handshake's cross-domain redirect (`*.clerk.accounts.dev`) and kicked it to Safari. Fixed with `server.allowNavigation` for Clerk/Turnstile/OAuth domains (`1b2c5d8`); verified rebuilt + relaunched with cleared cookies — renders in-app, Safari no longer launches. See `areas/mobile.md`.
- Updated all trackers (master-overview, ROADMAP, TASKS, LAUNCH_CHECKLIST, DECISIONS, RISKS, BUGS, CHANGELOG, areas/mobile) + team TASKS to reflect the above.
- **Open before a full launch:** demo video + one-pager; waitlist-vs-open decision. Neither blocks the app.

## 2026-07-04 — Streams stack, admin auth, reviews, AI provider migration

**Shipped the full student-streams feature (4 PRs, merged + live):**
- #34 schema (`StudentStream` enum + `StudentProfile.stream` + `CommunityFile.stream` + `getCurrentStream`), #38 onboarding stream step + settings selector, #36 community stamping/filter/badge, #37 stream-aware AI personas across all 5 AI routes.
- Each verified end-to-end against the running app (real Clerk sign-ins via sign-in tokens, real uploads, AI echoing the persona back). Merged the stack in order; handled a GitHub quirk where a squash-merge closed a downstream PR (recreated it as #38).

**Admin auth → Clerk email allowlist (#39):** dropped the shared `ADMIN_SECRET` password (weak, no rate limit) for `ADMIN_EMAILS`; deleted the password login/logout routes. Verified signed-out / non-admin / allowlisted paths on prod; confirmed the founder can log in with `devc.nisham@gmail.com`.

**Reviews:** `/security-review` on the streams diff → **clean**. `/code-review high` → **1 finding** (community COMMERCE `<select>` edge, BUG-002) → fixed in **#40**, verified.

**Docs + infra housekeeping:** swept stale **Aug 3 → Aug 1** Beta date and old Vercel URL → canonical across 32 files; **deleted the deprecated `frontend` Vercel project** (old URL now 404s); fixed the mobile Capacitor `server.url` (BUG-006). Built `master-overview.md` (single-file map) + full doc catalog; later moved it into this `project-space/`.

**Production E2E pass:** drove a fresh user through every flow on prod. **10/11 working** (auth, onboarding, subjects, notes, tasks, attendance, community, settings, stream change — all persisted). **1 blocker found:** AI down (BUG-004).

**AI outage → fixed (NVIDIA → Groq):** diagnosed via added upstream logging (#41) — NVIDIA returned `401` (bad key). Refreshed key → NVIDIA then *hung* on completions (5-min → 504). Added a 45s timeout guard (#42). Swapped provider to **Groq** (#43, drop-in). Verified generating on prod: explainer 200 in ~10s with real content, flashcards created a 3-card deck.

**Dependabot triage:** closed 4 majors incompatible with the pinned stack (Next 16, React 19, Tailwind-merge 3, TS 6); held the minor group + GH-Actions bumps for post-MVP.

**Set up this project-space** tracking hub.

**Next:** production Clerk instance + `CLERK_WEBHOOK_SECRET`; full E2E re-run with AI live; demo video/one-pager; start Razorpay + WhatsApp applications (slow approvals).

## 2026-07-03 — Streams kickoff + founder decisions

- Founder meeting: **India-only** launch; student "modes" = **Engineering (MVP)** + **Medical (Beta)**, Commerce deferred. Positioning: "academic second brain for Indian engineering students."
- Shipped waitlist page (#30), founder dashboard (#32), canonical Vercel URL (#33).
- Started the streams stack (#34 schema landed).
- Confirmed Clerk dev keys + Supabase DB are live in `.env.local`.

---

_Older day-by-day history lives in `../EXECUTION_PLAN.md` and `git log`._
