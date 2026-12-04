# Vespor — Handoff

**Update 2026-12-04 (LATEST).** Live deployment checked: `dpl_AZKsyCh8euTb5SwmZCUUgnb6itfR`, built from `2af0a0b` (#245), `READY`. `main` is ahead: #246 (docs) and #247 (homepage polish, DOMPurify update) are merged and **not in that deployment**. Main checkout is still on `codex/stabilize-live-site`, behind `main`, with uncommitted edits; `frontend/.env.local` and `.vercel/project.json` are missing. The block below is the 2026-12-03 record.

---

**Session end 2026-12-03 (LATEST). Earlier in the session `main` = `c0dd33d` and the live deployment was dpl_D1nkiMAej2WjkbszLEuz1k4HXnj2 https://vespor-iohdu5204-nishams-projects-12e66ec9.vercel.app (`/` 200); the one inspected earlier today was built from `89d7f8c`, which contains PR #239.**

- ✅ PR #239 merged and deployed: friend request and note share by email answer uniformly; study group join no longer swallows errors.
- ⚠️ **454 tracked files vanished from the main checkout** around 12:30-12:37 IST (`frontend/`, `database/`, `design/`, `mobile-native/`). Cause unknown. Restored from `HEAD`, `codeql_db/frontend/src.zip` (Dec 2) and `59b4078`; merged via PR #237. Course view styles were not recoverable and were rewritten (#241). `frontend/.env.local` and the root `.vercel/` were still missing.
- ✅ **Later the same day:** #242, #241 and #243 merged and deployed from `origin/main` (`a44b77d`). Live after that deploy: `dpl_2FzaZNJTpYJFDavM8ixjdhSzja54  ● Ready`.
- ✅ **PR #245 merged and deployed** (`dpl_9rLM1FMGf2eXFuHc1mRExR2QeFRS`, latest): smaller phone screenshots on the home page, 1,045 to 982 KiB. Lighthouse performance 75 / 83 / 82 over three runs, LCP 4.1-4.5 s. Phone course view checked in local preview down to the subject list.
- 🟡 **Not fixed:** friends list and note share list still reveal whether an email has an account (needs migration). Lighthouse home page 75 / 100 / 79 / 100, one run; biggest cost is the dev Clerk handshake redirect.
- 🤝 A parallel (Codex) session was committing, merging and deploying the same day, with uncommitted edits in the main checkout. Keep one session per working tree.
- ▶️ **Next:** read `summarizechat.md`, check `git status`, then restore `frontend/.env.local` and run `vercel link`.

---

**Session end 2026-08-18 — codebase reorganization shipped. `main` = `1f9b60b` == production (`vespor-8j0orhxwe`, the restructured build; verified `/` 200). The whole frontend now lives in `features/*` folders; `CODEBASE_MAP.md` is the entry point — read it before touching code. iPad + real-device iOS testing wired.**

- ✅ **PR #190 (`2cf1bbe`) — features/ layering (DEC-053).** 25 feature folders own their components/hooks/lib; `lib/` = 8 domain subfolders + 9 cross-cutting files; `components/`/`hooks/` = shared-only; `app/` untouched. Zero logic changes — 1,729-line pairwise diff proof, task reviewers per phase, final whole-branch review READY TO MERGE. Docs: `docs/README.md` index, `CODEBASE_MAP.md`, 6 archived. **Deployed `vespor-8j0orhxwe`.**
- 📱 **iOS on iPad + device prep:** `54b3470` adds iPad (family `1,2`); `1f9b60b` switches to automatic signing (personal team `W5Y853TQYX`). App verified installed + launched on iPhone 16 Pro and iPad Pro 11-inch simulators. **Real-device install blocked on ONE manual step:** Xcode → Settings → Accounts → sign in `nishhaamm@icloud.com`, then one ⌘R run from Xcode with the iPhone 15 Pro Max selected (first run fetches profiles). After that, CLI builds + `devicectl` installs work for every change.
- 🟡 **Standing blockers unchanged:** prod Clerk is still the dev instance; sign-up never machine-verified (Turnstile); no payment keys; `GROQ_API_KEY` missing on Vercel (transcribe/OCR 503-guarded); Sentry/PostHog unconnected. Full runbook: `docs/LAUNCH_READINESS.md`.
- ▶️ **Next session kickoff:** read `summarizechat.md` (2026-08-18 writeup at top), then `CODEBASE_MAP.md`, then the founder's feature list — new features each land as one `features/*` folder + one map row.

---

**Session end (2026-08-17, evening — native rebuild session). Mobile-first pivot landed: iOS rebuilt from scratch (`ios-native/`, PR #187, six phases), review-passed (18 findings fixed), Android rebuilt in place (`android-native/`, mirrors the iOS spec), both compiled + the Android emulator walked E2E against prod with a real account (marking → bunk verdict update, task CRUD persistence, all tabs). `main` = `52580bf` == production (`vespor-koi9armr7`). Remaining: human iOS-sim sign-in walkthrough; `GROQ_API_KEY` on Vercel (transcribe/OCR 503-guarded until then); Android PYQ practice-set UI is in, uploads work. Build note: Android needs JDK 21 (Android Studio JBR) — system JDK 25 breaks Gradle 8.11. Parallel session owns `chore/org-restructure` (frontend lib reorganization — `@/lib/auth/*`, `@/lib/ai/*`, `@/lib/integrations/*`); it also carries copies of the native commits — cherry-picks to main are already done, leave that branch alone.**

**Same-day addendum 3 (2026-08-17, Android rebuild).** `android-native/` rebuilt in place (founder decision: replace, not side-by-side) mirroring the iOS spec — commits **`e87c08f`** + **`5bc97f8`** on `main`. Ember v2 light+dark tokens, 6 bundled TTFs, account-scoped ApiClient (PUT for tasks/notes — the routes 405 on PATCH; multipart sanitization; cache reset on identity change), full Models set (TipTap-doc note decoding, digest object shapes, bare-array grade-scales/universities), **correct bunk-calculator port** (the old one only counted PRESENT/LATE — CANCELLED + unmarked now count toward neither, summarize + marginSentence included), MarksCalculator port, all screens: 9-step onboarding, Today, Subjects, Notes, Files, Tasks, Attendance+bunk, Marks/GPA, AI hub, Library, Digest, Voice (MediaRecorder), PYQ (upload + practice-set generate), OCR, Profile. **Build note:** system JDK 25 breaks Gradle 8.11 — build with `JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" ./gradlew assembleDebug`. Verified: compile + assemble green, APK installed on `Scholr_Pixel` emulator, signed-out screen renders with correct Ember theme. Parallel session owns `fix/community-null-stream-files` — the Android commits were cherry-picked to main from there; leave that branch alone.

**Same-day addendum 2 (2026-08-17, iOS review pass).** Two review agents (security + code) ran on the ios-native rebuild: **no Highs in security, 12 code findings** — 3 HIGH all fixed: onboarding gate read `onboardingCompleted` (field doesn't exist in the API → wizard forced every launch; now a persisted per-user flag + subjects-count fallback), `APIClient.patch` used against PUT-only `tasks/[id]`/`notes/[id]` (405s on task toggle + note save; switched to `put`), `Note.content` is TipTap JSON on web notes (NoteContent decodes string or doc, editor warns before overwriting). Plus: digest shapes (`undoneHabits` objects, nullable subject), bare-array decodes for `/api/universities` + `/api/grade-scales`, typed-college fallback, creditHours int-rounding (Zod `.int()`), slot HH:MM validation, explainer levels cut to advanced/beginner, patch cache invalidation, OCR→note writes the minimal TipTap doc, multipart sanitization, per-account cache keys + `resetCaches()` on sign-in/out, `recordAiTokens` now increments, AiUsageLog reserved after form validation, PDF text-layer cap. Commits **`f977630`** (security pass) + **`7dfed11`** (code pass) on `main`, redeployed → **`vespor-koi9armr7`**, vespor.app 200. iOS walkthrough on simulator still needs a human sign-in (Clerk Turnstile). GROQ_API_KEY still not on Vercel — transcribe/OCR 503-guarded until it lands.

**Session end 2026-08-17 (final). Everything merged to `main` (`3c2d4b0`), deployed (`vespor-ofcpm5ezw`), tree clean. The #185 null-switch fix was re-verified live after deploy: one wave of 10 data queries on sign-in landing, zero duplicates — the walkthrough's only finding is closed.**

**Same-day addendum (PM, 2026-08-17). Life hub AI chat shipped; native iOS rebuild landed on a branch; deploy pipeline hardened. Current branch `feat/ios-native-rebuild` (1 commit ahead of `main`: the ios-native rebuild `8b8818b` — everything else below is merged).**

- ✅ **PR #186 merged + deployed** (`5d6385e` → `vespor-9xizirz4n`): `/life` loses the Attendance card, gains **Ask Vespor** chat (`ChatPanel` extracted verbatim from `/ai/chat`, `compact` variant). Attendance stays in subject tabs + `/attendance`.
- ✅ **PR #185 merged + deployed** (`09b01c5`): the null → user cache-clear fix from the morning walkthrough (see block below).
- ✅ **Deploy pipeline fixed, three failures explained:** (1) `missing_archive` — tree bloat (native apps + DerivedData + worktrees) exceeded Vercel's 15000-file cap → new root `.vercelignore`; (2) Vercel build failed while local passed — fresh install resolves newer TypeScript than local node_modules; `groq.ts` `segments?: unknown` cast rejected (the file was untracked, so CI never saw it but the CLI uploaded it — deploys upload the working tree, not HEAD). Both fixed in `bcad4c9`. **Deploys today: `vespor-azj08u1vz` → `vespor-bjv3aodsv` → `vespor-9xizirz4n`, all Ready on vespor.app.**
- 📱 **Native iOS rebuild committed** (`8b8818b`, branch `feat/ios-native-rebuild`): nine-step onboarding, AI hub (flashcards/quiz/explainer), chat, RootView Clerk gate, APIClient (Clerk bearer against the same Next.js API routes). Build fixes: xcodegen regen (AI files missing from the Xcode project), QuizView "New quiz" let-shadowing, and **onboarding Finish was a no-op** (inline flow, `dismiss()` does nothing) — now an `onFinished` closure flips RootView's flag into MainTabView. `4a5432e` fixes DashboardView ForEach identity (mobile-native).
- ✅ **PR #187 merged + deployed** (`fb4a958` → `vespor-ofcpm5ezw`): the ios-native rebuild and all fixes are on `main` and live. iOS app itself ships via Xcode/TestFlight, not Vercel.

---

**Session end 2026-08-17. Wrap-up session: React Query identity refactor verified, committed, pushed on `chore/remove-duplicate-codeql` (1 commit ahead of `main` — the CodeQL-removal commit `3a02a9e`). Full paper trail synced.**

## START HERE — 2026-08-17

- ✅ **React Query identity-free keys + centralized cache reset (DEC-051).** All 34 data hooks under `frontend/src/hooks/` drop `user?.id` from query keys. Why: Clerk hydrates asynchronously, so user-id keys made the first render key off `undefined`, the fetch fire, then the key change on hydration — every query fetched twice per cold load. Keys are now identity-free (each load fires once); isolation moved to `frontend/src/components/layout/query-identity-reset.tsx`, mounted under ClerkProvider in `providers.tsx`, which calls `queryClient.clear()` only when the signed-in identity *changes* (first-known-id is never cleared — initial sign-in is not a switch).
- ✅ **New `GET /api/attendance/day?date=yyyy-mm-dd`** — one day's session rows across all subjects in one round-trip. The Today screen used to call `/api/attendance?subjectId=…` once per timetable subject, each returning that subject's *entire* history just to find today's row. `use-attendance.ts` + `today-classes.tsx` now consume the day endpoint. Standard route recipe (serviceConfigured → getCurrentUserId → rate limit → strict validation → userId-scoped query); read-only on purpose, session rows still materialize lazily via `lib/sessions.ts`.
- ✅ **Gates:** `npm run lint` + `npm run build` clean before commit. No browser walkthrough of the refactor — worth doing: the query-key change touches every authenticated screen's fetch behaviour.
- 📋 **`VERSION_CHECKLIST.md` cleaned:** target date corrected to **10 August 2026** (DEC-050 — launch moved from Aug 1 on the 2026-08-01 founder call), the stale July deploy-SHA warning replaced with a pointer here, "Sign up with email" row added. §1–§7 remain untickable until the launch gate lifts (#158).
- ✅ **DEPLOYED 2026-08-17 (second deploy).** `vercel deploy --prod` → `https://vespor-bjv3aodsv-nishams-projects-12e66ec9.vercel.app` (Ready, Production), aliased vespor.app — carries the #185 null-switch fix, the groq.ts segments type fix, and the new `.vercelignore` (without it the tree's native-app sources + worktrees exceeded Vercel's 15000-file upload limit: `missing_archive`). Two deploy attempts in between failed on `npm run build` — Vercel's fresh install compiles with a newer TypeScript than local `node_modules` and rejected `segments?: unknown` in `src/lib/groq.ts`. Verified live: `/` 200. Every ship is a manual `vercel deploy --prod` — git auto-deploy still does not fire.
- 🔴 **Standing blockers, unchanged:** production Clerk is still the dev instance (`pk_test`) — the #1 launch blocker, needs DNS + a user-migration plan (`User` rows key on `clerkId`, a production instance starts with zero users); sign-UP still unverified by machine (Turnstile can't be cleared headlessly); no Stripe/Razorpay keys so `/pricing` sells an unpurchasable tier; Sentry + PostHog not connected. Full runbook: `docs/LAUNCH_READINESS.md`.
- ▶️ **Next session kickoff:** read `summarizechat.md` (2026-08-17 writeup at top), merge/push `chore/remove-duplicate-codeql` toward `main` via PR (repo convention is squash-merge PRs — zero open PRs as of 2026-07-28), then `vercel deploy --prod` and walk the refactor signed-in: cold-load fetch counts in devtools (each query should fire exactly once), the Today screen's attendance tick strip, then account-switch/sign-out to see the cache clear.
- ⚠️ **Standing rule, again:** never `git add -A` here — parallel sessions share this working tree.

---

**Session end 2026-08-02. Everything merged to `main` and deployed. Tree clean apart from a parallel session's in-flight work.**

## START HERE — 2026-08-02

- 🔴 **The find of the session: production was missing 15 tables** (BUG-073). `/api/expenses` returned 500 — `public.expenses does not exist` — 164 times in one short run. The v2 feature batch added models to `schema.prisma` and never generated a migration, so **`prisma migrate status` reported "Database schema is up to date!" throughout, truthfully**: history and database agreed with each other while both sat behind the schema. Only `migrate diff` can see that gap. Migrations `20260801120000_v2_feature_batch` + `20260801120100_rls_refresh_v2` applied to prod; `db:diff` now reports "No difference detected". **Run `db:diff`, not `db:status`, before believing the database is current.**
- ✅ **Plans 11–15 complete — the nine unowned surfaces are owned.** Degraded envelope across 11 hooks / 18 query functions, then the Study, Life, Campus and Career clusters. They shared one defect: every one rendered its *empty* state when a fetch failed, so an outage told a student they had no expenses, no friends, no applications. RISK-21 is closed.
- ✅ **Whole-project design elevation** (`ebe3a6c`, 51 files): six parallel agents over Today, Subjects/records, Study, Life·Career·Campus, Onboarding·Settings·Admin and Marketing. Tokens frozen — `globals.css`, `tailwind.config.ts`, `PageHeader`, `components/ui/**` untouched — so the native apps' hardcoded hex and DEC-027 still hold.
- ✅ **Pre-launch security review across all 66 API routes; seven findings fixed** (BUG-074…080, commits `a4b7875` + `d4c7066`). The real one: study-group joins are self-service and shared-note access resolved membership *at read time*, so joining any group by id retroactively unlocked every note ever shared into it. Fixed with a membership-time gate (`NoteShare.createdAt >= GroupMember.joinedAt`) — no migration needed. Also: middleware protected `/dashboard(.*)` only, while `(dashboard)` is a route *group* whose children serve at `/subjects`, `/marks`, `/settings` and 20+ more — now deny-by-default. Clean categories, verified: webhook signatures (all five), `NEXT_PUBLIC_` secrets, AI rate-limit bypass, routine `[id]` IDOR, Zod `.strict()` coverage, XSS. No raw SQL anywhere.
- ✅ **The digest had never once sent** (BUG-081). `CRON_SECRET` was never set in production and the guard fails *closed* there, so Vercel's scheduler got a 401 every morning — silently, since from the app's side nothing happened. Secret set and verified: 401 unauthenticated, 200 with the bearer token.
- 🟢 **Launch date moved to 2026-08-10** (DEC-050, was 08-01). `LAUNCH_DATE` + `LAUNCH_LABEL`/`LAUNCH_LABEL_SHORT` in **`frontend/src/lib/marketing.ts`** are the single source; nine literal prose dates now read from it.
- 🟢 **Email is deliberately OFF** (DEC-049). Resend is connected but its free plan allows one domain and `gaphatch.com` holds it, so `vespor.app` cannot be verified. A key was created and then **removed** from Vercel: with a key set and the domain unverified every send 403s, whereas with no key `sendEmail()` no-ops cleanly. **Cost: no waitlist invite mail — "waitlist members get in first" currently has no delivery mechanism.**
- ⚠️ **Verified this session, contrary to the previous handoff's caveat:** all 26 dashboard routes were driven **signed in** (Clerk backend sign-in ticket + Playwright) with no error cards, no failing API calls and no JS errors. Production probes confirm public 200 / protected 307→sign-in / API 401, and the admin allowlist is absent from the `/launching-soon` HTML.
- 🔴 **Still unverified: sign-UP.** Clerk's Turnstile cannot be cleared headlessly, so every automated walkthrough entered via a backend *sign-in* ticket — bypassing exactly the path a real student takes. Steps 3–5 of `docs/LAUNCH_READINESS.md` §6 are where a first-login failure would hide (`getOrCreateCurrentUser()` had a P2002 race in July that has never met a genuinely new account).
- 🔴 **Production Clerk is the #1 launch blocker.** Prod runs `pk_test`, a **development** instance. Needs DNS, so it has the longest lead time — start it first. A production instance begins with **zero users**, and `User` rows key on `clerkId`, so every dev-instance account (including admin) becomes unreachable. Plan the migration before flipping.
- 🟡 **Also open:** Sentry + PostHog (nothing watches production), and the payments decision — no Stripe/Razorpay keys, so `/pricing` currently sells a tier that cannot be bought. Full runbook: `docs/LAUNCH_READINESS.md`.
- 🟡 **Older decisions still standing:** the Telegram→WhatsApp rename stays held until WhatsApp keys land (both are built and guarded; neither is connected), and the digest cron runs daily rather than hourly because Vercel Hobby refuses sub-daily schedules (DEC-035).

---

## Previous session — 2026-07-31

**Session end 2026-07-31. Branch `feat/frontend-rebuild` (HEAD `829e260`), 28 commits, all pushed and deployed to production. Tree clean. NOT merged to `main` — it is a branch deploy.**

### START HERE — 2026-07-31

- ✅ **Five of six remaining frontend-rebuild plans are complete.** Plans **03** (Today), **04** (Subjects & Life), **06** (Onboarding), **09** (Subjects list/card/dialog), **10** (Settings & Library). **Plan 07 (Marketing) is PARTIAL** — tasks 1, 5, 7 and the factual half of task 4 are done; **tasks 2, 3, 6 are not**. Every cross-plan obligation in `docs/project-space/rebuild-cross-plan-notes.md` is now closed — that file is the authoritative deviation record (21 deviations), read it before touching any rebuilt surface.
- ✅ **Deployed.** `vercel deploy --prod` ran twice (`vespor-jy1bacgrs`, then `vespor-b8se2kvu8` after the marketing fixes). vespor.app verified 200 on `/`, `/pricing`, `/privacy`, `/features`, `/news`, `/waitlist` — **probe with a cookie jar**; a bare `curl` 307s through the Clerk dev-instance handshake and loops, which is expected, not a fault. Privacy policy verified serving "DeepSeek" live. Git auto-deploy still does not fire.
- ⚠️ **THE BIGGEST OPEN RISK: nothing from this session has been run in a browser.** 28 commits across six surfaces passed lint + `tsc` + build. That proves it compiles; it does not prove it works. Clerk's Turnstile cannot be cleared headlessly. **One signed-in walkthrough is worth more than finishing Plan 07** — precedent: the 2026-07-28 session found two defects that way (a `P2002` race in `getOrCreateCurrentUser()`, and `marginSentence()` lying to every student) that reading never would have. Unverified: inline attendance marking, the six-tab subject hub, the onboarding draft/restore cycle, the timetable paint grid, and every new error state.
- ✅ **Deployed ≠ exposed.** `middleware.ts` still redirects signed-in non-`ADMIN_EMAILS` users to `/launching-soon`, so the rebuilt app is live in production but only the founder can reach it. That is the right posture while it is unverified.
- 🔴 **15 live production bugs fixed** (BUG-058…072). Nearly all share one root cause: **a swallowed 401/404/503 rendered as a fact about the student's account.** The three that matter most:
  1. **The privacy policy named the wrong AI subprocessor** — §4 listed **Groq**; AI has run on DeepSeek since DEC-016. A factual error in a legal document about who processes student data.
  2. **`/community` inferred entitlement from failure** — `canUpload = data?.canUpload ?? false` turned any 503 into "Uploading is Pro" **for a paying Pro user**. `/settings` did the same with storage, telling a Pro user their ceiling was the Free 1 GB cap.
  3. **Onboarding claimed "Saved — will sync"** on a 503, then navigated to `/dashboard`. Nothing had been written and all nine steps of answers were gone. It also discarded every 400's `error` string, lost everything on refresh, and set IST students' term start to *yesterday* (UTC `toISOString()`).
- 🟡 **Three decisions need a founder call** (all in `rebuild-cross-plan-notes.md`, DEC-044…048):
  1. **The Telegram → WhatsApp marketing rename is HELD.** Plan 07 Task 4 instructs it; I did not do it. Telegram is **built and shipped** (free on every plan); WhatsApp Cloud API is **not connected** and is Pro-gated. The rename would point public copy at a non-functioning feature — the same mistake BUG-043/DEC-041 corrected in July. Do it when WhatsApp keys land, or name both.
  2. **The digest cron mismatch persists.** `vercel.json` schedules `30 1 * * *` (daily, 07:00 IST), not the hourly run DEC-035 specifies — Hobby refuses sub-daily crons. The settings hour-picker now says so honestly instead of promising delivery it cannot make. Fix = Vercel Pro + restore `0 * * * *`, or an external hourly scheduler.
  3. **The mastery meter was dropped, not rebuilt** (Plan 09 asked for a rebuild). `masteryScore` is `Float @default(0)` with zero write paths, so every card would show an identical 0% bar reading as failure. If mastery ever gets a write path, the subject card is where the meter belongs.
- 🟠 **Still unowned: the nine post-corpus surfaces** — `/expenses`, `/forum`, `/friends`, `/library`, `/placements`, `/resume`, `/schedule`, `/shared-notes`, `/skills`. No plan covers them. Their **13 hooks still hand-roll the status swallow**, so they carry the *same class of bug* fixed everywhere else this session. This is the largest remaining correctness gap in the app (RISK-21).
- 📋 **Plan 07 leftovers, concretely:** `MarketingPage` is **still the live homepage** (`app/page.tsx` and `app/landing/page.tsx` both render it) — Task 3 was to delete it and rebuild on the shared `SiteHeader`/`SiteFooter`. Consequence today: **the homepage has no mobile menu.** 8 files still carry the `v2-landing` wrapper. Task 2 (`BunkCalculatorWide` port) and Task 6 (`/launching-soon` shell) untouched.

---

## Previous session — 2026-07-28 (context below is still accurate unless contradicted above)

**Session end 2026-07-28, final. Everything shipped: `main` == production == `526ccd4`. Zero open PRs, tree clean.**

- ✅ **START HERE: production is fully current.** Five deploys today, in order: `c4f4c14` (onboarding provisioning + deps + cleanup), `bb7ecc8` (**PR #164, habit tracker**), `380f4df` (**PR #165, premium redesign** — collapsible sidebar rail, unified PageHeader on 14/18 pages, dashboard/marks/review/toolbox fixes), then the marketing-copy fix (`2431b8c`), and finally **`526ccd4` — PR #166, design-audit round 2** (`vespor-wexc9bpmd-nishams-projects-12e66ec9.vercel.app`, aliased vespor.app, verified live: `/` 200, `/pricing` 200, `/api/habits` 401). Everything listed anywhere in this file as "not yet deployed" is now live — `526ccd4` is an ancestor-inclusive deploy, it carries every commit before it. Git auto-deploy still does not fire — every ship is `vercel deploy --prod`.
- ✅ **The full 12-area design audit is complete** (ran across 3 `Workflow` invocations after the first two died on subagent session limits). Ledger: `docs/DESIGN_AUDIT_2026-07-28.md` — every finding fixed/open per area, plus a **Round 3** list of 9 deliberately-deferred structural items, none started: shared `<QueryState>` wrapper (list pages render fetch errors as confident empty states), `Button` `loading` prop, input-styling consolidation (~7 files, incl. an iOS zoom-on-focus bug at 375px), Card/`.panel` unification + a `--scrim` token, a single `<ArcRing>` primitive to replace 3 duplicate arc implementations (Gauge/MasteryRing/StatCard), full ⌘K combobox ARIA (only scroll-follow shipped), a ~55-input label-association sweep across dialogs + onboarding, admin-panel portal-theming leak (Sheet/DropdownMenu escape the `.v2-landing` dark-lock), and the AI chat page's height-calc + task-board's missing keyboard-drag alternative. **This is the natural next pickup** — plus whatever's still open on `VERSION_CHECKLIST.md`/`LAUNCH_CHECKLIST.md` for Aug 1.
- 📋 **The launch instrument is `VERSION_CHECKLIST.md`** (repo root). ~74 deliberately-unticked boxes across §1–§10, organised by what a _student_ does on production — "built and deployed" and "works for a student on vespor.app" are different claims and only the second matters on 1 Aug. **§11** is the scope call: 22 top-level feature areas, **19 in v1**, three out — billing, the chat bots, the mobile apps, none of which any amount of coding makes shippable that day. **§12** says the same in the student's own words. §1–§7 are untickable until the launch gate lifts (#158). `docs/project-space/LAUNCH_CHECKLIST.md` remains the go/no-go _gates_; use both.
- ✅ **DEPLOYED 2026-07-28.** `c4f4c14` is live on https://vespor.app (`dpl_4CGWAeb9rsvCtkRXGdcjoLWdnbwN`), shipping all four merges (`8ecb48e` onboarding, `c48f6df` + `1309477` deps, `c06644f` cleanup). Verified post-deploy: public pages 200, every authenticated API route 401 unauthenticated, `/api/cron/digest` 401, protected routes 307 to the Clerk dev-instance handshake (**not** a 404 — a bare `fetch` shows 404 there; probe with browser headers). Git auto-deploy still does not fire: future ships need `vercel deploy --prod`.

  | commit    | PR   | what                                                       |
  | --------- | ---- | ---------------------------------------------------------- |
  | `8ecb48e` | #156 | onboarding provisioning + v1 parity gaps                   |
  | `c48f6df` | #153 | 26 minor/patch dependency updates                          |
  | `1309477` | #149 | eslint-config-prettier 10 (dev-only)                       |
  | `c06644f` | #163 | dead AI model default, workflow race, dead dep, stale docs |

- ⚠️ **A retracted claim, and the lesson from it.** Earlier this session I reported that `DEEPSEEK_MODEL` was empty in Vercel and that **AI had been broken in production for four days**. It was wrong, and it reached BUGS.md, CHANGELOG.md, LAUNCH_CHECKLIST.md, HANDOFF.md and a commit message before it was questioned. The variable was Vercel type **`sensitive`**, and sensitive vars are unreadable — they pull as `""` whether or not they hold a value. `DEEPSEEK_API_KEY` reads identically and is certainly set, which was the available tell. The outage was never demonstrated and now **cannot** be: the original value was deleted while investigating. **`vercel env pull` showing an empty value is not evidence of an empty value.** Retraction is written into all four files — do not re-assert the original claim.
  - ✅ Resolved regardless: `DEEPSEEK_MODEL` is `deepseek-v4-flash` on production + preview, recreated as type **`encrypted`** so its value can be read back and audited (verified by `vercel env pull`). The in-code default is the same string, so behaviour was correct either way — which is exactly why the error was invisible. **New rule: config values that are operational facts (model names, flags, URLs, IDs) go in as `encrypted`, never `sensitive` — a value you cannot read back is a value you cannot audit.** BUG-041, DEC-042.
- ✅ **The site stopped selling features that return 503** (`2431b8c`, **live** — shipped as part of the `526ccd4` deploy). `/`, `/pricing`, `/features`, `/waitlist` and the footer advertised a **WhatsApp bot** and a **Telegram bot**; both 503 and both need external approval that cannot land by 1 Aug. This was not just descriptive copy — on `/pricing` the **Telegram bot was a Free-tier perk** and both were **Pro perks**, so the ₹99/mo upgrade was being sold partly on a feature that does not exist. The bot showcase card is now a **Marks & CGPA** card, the Free perk is "Marks, grades & CGPA", Pro keeps the bots as "coming next" (listed last), and `/features` keeps the WhatsApp card behind a **"Coming next"** badge. `/about`'s "notes lost in WhatsApp **groups**" line was kept on purpose — that is the problem statement. **The bots are v1.1, not v1** (BUG-043, DEC-041). The general failure mode — a marketing site running ahead of six keyless integrations, with nothing checking it — is **RISK-20**; the recurring control is `VERSION_CHECKLIST.md` §8 walked against the live site.
- 🌿 **The six per-area branches are fresh again — and will go stale again.** `ai`, `backend`, `database`, `frontend`, `mobile-native`, `android-native` were **182 commits behind, 0 ahead**, frozen since 2026-07-13; fast-forwarded to `3f2ee38`. Nisham keeps them deliberately, to work areas separately. They drift the moment `main` moves (they already lag `2431b8c`). Refresh with `git merge --ff-only origin/main` — a plain merge would create merge commits on branches that are supposed to be pure views of `main`. Also deleted two fully-merged stale branches (`chore/post-review-cleanup`, `feat/onboarding-setup-and-v1-parity`); **squash merges make `git branch --merged` report merged branches as unmerged**, so verify by tree comparison (`git merge-tree` showing a no-op), not by the flag.
- ✅ **The parallel session's habits work is merged, not pending.** `Habit`/`HabitLog`/`HabitFrequencyType` landed as **PR #164 → `bb7ecc8`**: the tasks page's 4th "Habits" view, `undoneHabits` wired into the digest (all three renders + the `/digest` screen), and two migrations (`20260728120000_habit_tracker`, `20260728120100_rls_refresh_habits`) applied to production via `npm run db:deploy` — verified 61 tables, RLS 61/61, existing data intact. Nothing about this is in-flight anymore. **Standing rule stays regardless: never `git add -A` here** — the working tree has held more than one session's uncommitted work before.
- **A full pre-launch review of all 8 open PRs was done; there are now ZERO open PRs.** Merged #156, #153, #149, #163 — each rebuilt _in combination_ with what preceded it, not just on its own branch. **Closed #148** (react 18→19: it moved `react` without `react-dom` — 276 type errors across 50 files, and unfixable without a Next 15 + React 19 + Clerk v7 migration). **Closed #150, #151, #146, #145** as deliberate post-launch deferrals — all verified green, none worth launch-week risk (DEC-040). Dependabot will recreate the deferred ones.
- ⚠️ **CI's schema-drift gate earned its keep.** #163 failed it: `sync:schema` had been run _before_ `prisma format`, so the format re-aligned only the `database/` copy and the two schemas diverged by whitespace. The local check had passed because the `diff` ran earlier in the same command chain than the `format` that caused the drift. **Correct order is format, then sync** — and verify by running CI's gate verbatim, not an approximation of it.
- **What #156 changes, in one list.** Onboarding wizard **5 → 9 steps** (adds grading scale + attendance rule, term, subjects, timetable) and `/api/onboarding/complete` now creates `Semester` + `Subject` + `ClassSlot` rows in one `$transaction`, skipped entirely if the user already has ≥1 subject (DEC-038). Colleges are **typed, not picked** — the 65 seeded universities are gone from `seed.ts`, rows are created on first use and matched case-insensitively (DEC-037); this also fixes `universityName` having been accepted by the route's Zod body and silently never read. Manual attendance carry-over is **writable at last** via `POST /api/attendance/settings` (rejects attended > held) plus a new `CarriedAttendance` control. Planner and dashboard show today's classes again. Two fixes only a running app could find: `getOrCreateCurrentUser()` now catches `P2002` and re-reads (Prisma's `upsert` is SELECT-then-INSERT, so concurrent first-login calls raced and 500'd), and `marginSentence()` no longer tells a student who set a requirement that they have none. BUG-034…040.
- ✅ **The wizard was walked in a real browser — the first time anything in this repo has been.** Playwright + Chromium against a **scratch Postgres on :5433** (migrations applied, grade scales seeded), so **production was never touched**. Clean run: 9 steps, 0 console/API errors, producing 1 user, 1 typed college, 1 term, 3 subjects, 3 class slots and 7 auto-materialised attendance sessions. Gates green: lint, `tsc --noEmit`, build (83 pages).
- ⚠️ **Three obstacles a repeat run will hit again** (all worked around, none fixed): `frontend/.env.local` points at **production**, so a walkthrough needs its own database; Clerk's sign-up form sits behind **Cloudflare Turnstile** and cannot be cleared headlessly (entry was via a Backend-API sign-in ticket, which is **single-use**); and `middleware.ts` bounces any signed-in user not in `ADMIN_EMAILS` to `/launching-soon`.
- **Milestones now exist and are populated** (there were none this morning): `Beta V1 — Launch (Aug 1, 2026)` (#158, #159, plus the launch-critical roadmap issues #101/#102/#103), `Post-Beta — Hardening` (#157, #160, #47, #48, #49, #94), `Services & Keys` (the six guarded integrations #113/#114/#117/#118/#119/#120, plus #98), and a **new `v1.1 — Post-Launch Features`** (#132, #136–#142). All three GitHub Projects got accurate READMEs — notably **Vespor Sprint Roadmap is flagged historical**: its "S1 D7 / S2 D14" framing was overtaken weeks ago, and the Beta V1 milestone is the real blocker list.
- **Also closed:** **#48** — BUG-009 was about _Groq's_ free tier, and the provider became DeepSeek on 2026-07-14; `BUGS.md` had said Fixed for a while. **#115** — FEAT-012, both native apps are built and committed; they are not store-submitted, which is not a Beta blocker.
- **Two issues filed and already closed:** **#161** (`@anthropic-ai/sdk` imported nowhere — removed, and `lib/anthropic.ts` renamed to `lib/ai.ts`, 9 importers updated) and **#162** (the three daily-reset workflows ran on the _same cron_, raced each other, and overwrote the logs with empty tables — a PR conflicting on those files could be "resolved" into silently deleting a day of work, which nearly happened to #156; replaced by one `rotate-workupdates.yml` that archives before it clears). BUG-041, BUG-042.
- **Four issues filed, still open, none started:**
  - **#157 — delete the 65 seeded universities from production.** Needs a founder call, not a command: the FK is `onDelete: SetNull`, so deleting them blanks `universityId` on existing profiles **and** community files. Leaving them is defensible (they read as legitimate suggestions).
  - **#158 — the launch gate makes onboarding unreachable in production.** The 9-step wizard cannot be exercised by a real student until `ADMIN_EMAILS` is lifted or widened. This is a **second switch**, separate from `NEXT_PUBLIC_WAITLIST_MODE` — both must be flipped on launch day, and flipping only one leaves sign-up open into a dead end.
  - **#159 — the sign-up submit path is still unverified by machine.** The form renders correctly; nothing has confirmed it submits.
  - **#160 — `StudentProfile.weekStartDay` and `.country` are read by nothing**, still not asked even after the wizard grew to nine steps. Both are now **explicitly marked inert in `schema.prisma`** so the columns no longer imply they work; the issue stays open for the actual wiring, which was deliberately not done four days before launch.
  - Context comments were also added to **#94** (E2E recipe) and **#104** (FEAT-001 wizard expansion).
- **The roster is two full-stack developers — Nisham and Affan — with no swim lanes** (DEC-039). It was stated three ways in one session before settling there; `master-overview.md`, `README.md` and `workupdate.md`'s header are correct. `.github/CODEOWNERS` collapsed to a single `* @devcnisham @Lxzeroo` rule, which also removed `@ayhammsthfa` (off the project since July) from still being requested for review on `/backend/`. **Sumayya is historical and was not reinstated.**
- ⚠️ **Known-stale, now bannered rather than rewritten:** `TEAM.md`, `TEAM_KICKOFF.md` and `WORK_PLAN.md` each carry a stale-roster warning at the top pointing at `master-overview.md`; their bodies still describe four people with swim lanes, as do `docs/team/{sumayya,dev}/`. The product and process content in them is still good — only the roster is wrong (RISK-19).
- **Still unwalked** (the 07-27 list, minus onboarding): `/marks` and the two-phase CSV import, the digest cron, ⌘K search, and the `/digest` screen + settings panel. See the walkthrough script in the 2026-07-27 block below.
- **Everything in the 2026-07-27 block below still holds** — the daily-not-hourly cron, the applied-and-seeded migrations, the `vespor` Vercel project rename, RISK-17.

---

**Session end 2026-07-27 (v1-rethink ported, reviewed, fixed, merged and LIVE in production).**

- **Shipped and live.** PR #154 merged (`302c4a5`), PR #155 merged (`e94101b`), deployed to production 2026-07-27. `/marks`, `/digest` and ⌘K are live on https://vespor.app — all four review defects (BUG-027…030) are fixed and deployed. Nothing is blocking.
- **Schema is live on production.** `npm run db:deploy` + `npm run db:seed` already applied. Verified: 59/59 RLS, 6 grade scales seeded, existing data intact, `db:diff` clean. **Do NOT re-run these commands.**
- ⚠️ **The digest cron runs DAILY, not hourly.** `30 1 * * *` (01:30 UTC = 07:00 IST) in `frontend/vercel.json`. Vercel's Hobby plan refuses any cron running more than once a day, and the refusal **fails the entire deploy**, not just the cron — this cost two failed deploys before it was understood. DEC-035's hourly design is intact in the handler; only the schedule is degraded, so non-IST users only get a briefing if their chosen hour coincides with that one run. Restore `0 * * * *` on a Vercel plan that permits it, or drive `/api/cron/digest` from an external hourly scheduler (a GitHub Actions `schedule` can curl it with `CRON_SECRET` for free) and drop the `crons` block. **Academic until `RESEND_API_KEY` / `FCM_SERVER_KEY` exist** — the digest cannot send anything today.
- **Vercel project is `vespor`, not `scholr`.** Same projectId; the project was renamed and `.vercel/project.json` kept the stale name. Relinked 2026-07-27. **Git auto-deploy does not fire** — ship with `vercel deploy --prod`.
- ⚠️ **Nothing has been exercised against a running app.** There is no test suite, and the manual walkthrough below has still never been run. The features are live and unverified in the browser; treat the first real session as testing.
- **Manual walkthrough never done.** Mark attendance (Present/Absent/Excused/cancel), verify unmarked doesn't count. Add internal + external assessments, verify total stays blank until both graded. Edit subject credits, verify CGPA doesn't move. Import a CSV, break a subject name, verify row is skipped with a reason. Exercise ⌘K search and `/digest` + settings panel.
- **Cron needs verification:** `curl -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/cron/digest?dry=1` — confirm 401 without header, `wrong-hour` for off-hour user, `already-sent` on same-day re-run, empty digests suppressed.
- **Fix false comment in `(dashboard)/layout.tsx`** — it claims "Route protection is handled by middleware.ts" but `/marks`, `/digest`, other dashboard pages sit _outside_ the middleware matcher. Update to correctly describe the actual auth model.
- **No migrations outstanding.** Schema is current; `db:diff` reports no difference.
- **Process gap recorded as RISK-17.** PR #152 merged before reviews finished; no branch protection at this plan tier. Catch-up: enforce the review gate out-of-band (require second pair of eyes before merge).

---

**Session end 2026-07-21 (FINAL+ — service-keys readiness audited; all six still blocked on accounts/approvals).**

- **The integrations are genuinely ready.** Verified, not assumed: all four webhook routes (Telegram/WhatsApp/Stripe/Razorpay) verify signatures **unconditionally and fail closed**, constant-time, no bypass; and both checkout routes return a clean 503 when a price/plan ID is missing rather than crashing. Pasting keys in will work.
- **`.env.example` had drifted and is now exact.** Added three vars the code reads but nobody documented (`AI_TOKEN_BUDGET`, `DEEPSEEK_MODEL`, `NEXT_PUBLIC_VERCEL_ENV`) and removed two **vestigial** ones (`STRIPE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`) that no code reads — payments are redirect-based hosted checkout, so there is no client-side SDK and no publishable key has anywhere to go.
- 🔴 **Start WhatsApp and Razorpay first** — Meta business verification and Indian-entity KYC take **days**. Sentry and PostHog are ten-minute jobs; doing them first feels productive and buys nothing.
- **Either payment processor alone is a working configuration** — `plan-actions.tsx` tries Razorpay, then Stripe, then falls back to pricing. Razorpay's slow KYC does **not** block launching with Stripe.
- **Runbook:** `docs/SERVICE_KEYS_RUNBOOK.md` — per-service env vars, webhook URLs, verification commands, traps.
- ⚠️ **Env changes need `vercel deploy --prod`** — Vercel does not apply them to an existing build. This is the cause of most "I set the key and nothing happened."
- ⚠️ **Webhook secrets are per-endpoint.** Recreating an endpoint issues a new secret and silently breaks the old one — Stripe, Razorpay, and Clerk alike.

**Next session kickoff:** if any keys now exist, `vercel env add` them + redeploy + verify per the runbook. Otherwise the blockers are all external: Clerk production instance (§3.1–3.2 of `CLERK_PRODUCTION_SETUP.md`), Meta, Razorpay KYC.

---

**Session end 2026-07-21 (FINAL — Clerk blocker measured + runbook rewritten; still blocked on founder credentials).**

- 🔴 **Prod Clerk is still the #1 launch blocker — but it is now precisely characterised, not folklore.** Measured: `vespor.app` serves `pk_test_…` (dev instance `sincere-lab-40`), and a **browser** navigation to `/dashboard` 307s to `sincere-lab-40.clerk.accounts.dev/v1/client/handshake` (`__clerk_hs_reason=dev-browser-missing`). Auth _works_; it just routes every authenticated navigation through a dev-mode handshake on a third-party domain.
- ⚠️ **Testing trap, now burned twice:** a bare `fetch()` returns **404** on `/dashboard` (Clerk 404s non-document requests) while a browser gets a **307**. A previous handoff recorded "404 for everyone" and it was wrong. **Probe auth with `Accept: text/html` + `Sec-Fetch-Dest: document`.**
- **`docs/CLERK_PRODUCTION_SETUP.md` is rewritten and trustworthy** (the old one led with a premise it then contradicted). It has the DNS records, the Vercel `env rm`/`env add` commands, verification curls, and rollback.
- 🔴 **Do not miss `CLERK_WEBHOOK_SECRET` when swapping keys.** The production instance issues a _new_ signing secret; miss it and the Clerk webhook silently stops firing, so new sign-ups never get a `User` row.
- **Decision waiting for you:** the dev instance **enforces MFA** (why password login dead-ends at `/sign-in/factor-two`). Recommendation: do **not** enforce MFA on production for a student product.
- **Dev and prod Clerk have separate user pools** — every existing account (~9, all test) must re-register, and `User.clerkId` rows won't match. Decide whether to wipe `users`.
- **What Claude cannot do:** create the Clerk production instance (Dashboard login) and add DNS records (registrar). Everything after those two steps is scripted in the runbook.

**Next session kickoff:** if the founder has done the Clerk Dashboard + DNS steps, run §3.3–3.4 of the runbook (key swap, webhook secret, redeploy, verify). Otherwise the queue is the other service keys: Stripe, Razorpay, Telegram + WhatsApp, Resend, Sentry, PostHog.

---

**Session end 2026-07-21 (LATEST — Prisma Migrate adopted; the repo can rebuild the database now).**

- **The database has a migration history for the first time** (`57717d1`, DEC-028). `0_init` + `0_init_rls`, baselined onto production with **zero data touched** — generated with `migrate diff --from-empty`, recorded with `migrate resolve --applied`, never executed against prod. `npm run db:status` → "up to date".
- 🔴 **`db push` is retired. Schema changes go: edit `schema.prisma` → `npm run db:migrate` → `npm run sync:schema` → commit the generated migration.** CI fails any PR whose schema isn't covered by a migration.
- 🔴 **`db:push` and `db:reset` are now `danger:db:push` / `danger:db:reset`.** Both point at `.env.local`, which is **production**. `db push` desyncs the migration history; **`migrate reset` drops every table and all user data.** They were one tab-completion away from each other before.
- **BUG-026 (found + fixed):** `rls.sql` looped a hardcoded 46-table array against a 52-model schema — `telegram_accounts`, `study_sessions`, `modules`, `lessons`, `formulas`, `class_slots` were missing. Prod was unaffected (RLS was on all 52 out-of-band), but a database rebuilt from the repo came up with **0 of 52 protected**. It now enumerates `pg_tables` and raises if any table escapes RLS. **Adding a model needs no RLS bookkeeping.**
- **Shadow DB (needed by `migrate dev`, local only):** Homebrew **Postgres 17.10 on port 5433**, database `vespor_shadow`, with **pgvector 0.8.0 built from source** — matches prod's 17.6 / 0.8.0. Docker was NOT used: Docker Desktop isn't installed on this machine (CLI only, no daemon). PG15 still runs on 5432, untouched. `SHADOW_DATABASE_URL` is in `database/.env.local`; **never set it in Vercel or CI-prod** — `migrate deploy` doesn't use it.
- **Backups** from the pre-migration checkpoint are in `.backups/` (schema-only + full custom-format dump, 2026-07-21 12:14). They contain **real user data** and are gitignored — do not move them into the repo or share them.
- **Prod:** unchanged by this work (no application code touched). Live deploy remains `dpl_GQRFprcXVByttLRARMWkcQZ6cDjV`.
- 🔴 **Prod Clerk blocker UNCHANGED** — still the #1 launch action.

**Next session kickoff:** nothing in flight, tree clean, no unmerged branches. Queue is the service keys (Stripe/Razorpay/Telegram+WhatsApp/Resend/Sentry/PostHog) and production Clerk for Beta on Aug 1.

---

**Session end 2026-07-21 (LATEST — v2 palette merged + DEPLOYED. Prod is current with `main`.)**

- **Live:** `dpl_4FmCYXUqhxmvGXFADsh3omk2VcEr`, HEAD `71acc5a`+. Verified on prod: `/`, `/pricing`, `/waitlist`, `/features` → 200; bridge → 401 + `no-store, private`; served CSS carries the DEC-027 palette (`--primary: 20 72% 45%` + white ink light · `20 78% 59%` + near-black ink `30 40% 8%` dark).
- **Merged:** `feat/web-v2-palette` → `main` (`71acc5a`), including the iOS near-black-ink fix (`1f3e9a9`) that resolved the white-on-orange 2.88:1 AA failure. No unmerged branches remain.
- **`loadSalesStats()` is fixed and live** — the last open BUG-025 carry-over is closed.
- ⚠️ **`c84e71a` has a `git notes` provenance correction attached.** Its message says "docs: correct the CHANGELOG" but it also contains the `loadSalesStats()` fix and the `CLAUDE.md` palette corrections — swept in from a parallel session by a `git add -A`. Read with `git log --notes`. Not rewritten (already pushed, four commits on top).
- 🔴 **STANDING RULE — never `git add -A` on this repo.** Parallel terminals share one working tree; `-A` commits the other session's in-flight work under your message. Stage explicit paths.
- **Migrations: nothing pending, and `db:migrate` must not be run casually.** `database/prisma/migrations/` doesn't exist — this project uses `prisma db push`. A read-only `migrate diff` says **"No difference detected"** (prod == `schema.prisma`; canonical == `frontend/` copy). Running `migrate dev` with no history would try to baseline a live 46-table production DB. Decide that deliberately, never as cleanup.
- 🔴 **Prod Clerk blocker UNCHANGED** — still the #1 launch action.

**Next session kickoff:** prod is current and clean, no WIP, no unmerged branches. The queue is the service keys (Stripe/Razorpay/Telegram+WhatsApp/Resend/Sentry/PostHog) and production Clerk for Beta on Aug 1.

---

**Session end 2026-07-21 AM (metrics bridge security-hardened). NOT deployed — committed to `main` as `9d576b4`.** A `/code-review` pass over the Jul 20 bridge turned into a security fix that reached the whole API. ⚠️ **A second block for the same day follows immediately below** (CodeQL + bottom bars, later session, still on an unmerged branch) — read both.

- **The headline finding was not in the bridge.** `getClientIp()` (`lib/rate-limit.ts`) returned the **first** entry of `x-forwarded-for` — a header any client can set, whose caller-supplied value is preserved ahead of whatever an intermediary appends. Rotate it per request and every request gets a fresh bucket: the per-IP rate limit on **all 39 API routes** bounded nothing. Fixed by trusting `x-vercel-forwarded-for`/`x-real-ip` first (the edge overwrites what the client sent) and demoting `x-forwarded-for` to a non-Vercel fallback. BUG-020.
- **Also fixed** (all `9d576b4`): a global IP-independent failed-auth cap for the bridge, since a per-IP limit can't bound guessing at a shared secret (BUG-021); `BRIDGE_API_KEY` ≥32 chars, fail-closed (it accepted _any_ non-empty string) + no key-length timing leak (BUG-022); the MCP client no longer sends the key over plain http, won't follow redirects, and has a 30s timeout (BUG-023); `no-store, private` on every bridge response and every 429 repo-wide, CodeQL output gitignored (BUG-024); bridge revenue counters scoped to PRO, right env gate, logged 502s, 20s transaction budget (BUG-025).
- 🔴 **Carried forward — `loadSalesStats()` (`lib/admin-stats.ts`) still has the BUG-025 counter bug.** `trialing`/`pastDue`/`churned` filter on status alone while `activePro` requires `plan === "PRO"`, so a FREE-plan subscription row shows as pipeline revenue **in the admin panel**. Fixed in the bridge only. Small fix, do it next session.
- **Gotcha:** the array form of `prisma.$transaction` accepts **no options** in this Prisma version — `{ timeout }` typechecks only on the interactive callback form.
- **Housekeeping:** deleted `android-native/Untitled` (a stray 24-byte file holding one person's email address; verified via `git log --all` that it was never committed, so no history rewrite was needed).
- Gates: lint · `tsc --noEmit` · `next build` (72 pages) · prettier — all clean. Local HEAD `9d576b4`.
- ⚠️ **Not deployed.** Run `vercel deploy --prod` (auto-deploy still broken).
- 🔴 **Prod Clerk blocker UNCHANGED** — still the #1 launch action.

**Next session kickoff:** fix `loadSalesStats()`, then `vercel deploy --prod` and verify the bridge on prod with a real `BRIDGE_API_KEY` (it must now be ≥32 chars — a shorter existing key will start returning 503).

---

**Session end 2026-07-21 PM (LATEST — first CodeQL scan + bottom-bar/palette alignment). ⚠️ NOT on prod — work sits on an unmerged branch.**

Two unrelated threads. Read the branch warning first.

### 🔶 Open branch — `feat/web-v2-palette` (`7bba874`), NOT merged, NOT pushed

Cut from `main` at `d5f3c72`; `main` has since fast-forwarded to `693a415` (daily-reset bot commits only — no file overlap, so it will merge clean). The founder asked to review before merge; that review has **not happened**. Nothing here is on prod.

- **iOS `MainTabView.swift`** — the tab bar had **no theming at all**. Root `.tint(.vesporPrimary)` colors only the _selected_ item; the bar background and unselected items still came from UIKit system chrome, rendering neutral gray-black against the warm `#12100D` canvas. Added a `UITabBarAppearance`: opaque `vesporCard` fill (opaque not blur — blur samples scrolling content and shifts hue), `vesporBorder` shadow, warm muted/primary items, applied to `standardAppearance` **and** `scrollEdgeAppearance` (without the latter the bar goes transparent at rest) plus the inline/compact layouts (or rotation reverts it).
- **Android `MainScaffold.kt`** — tokens were mapped correctly, but Material3's `NavigationBar` defaults to `tonalElevation = 3.dp`, blending a surface-tint scrim over `containerColor`. The bar was never actually `#1A1713`, but a tinted lift of it. Pinned to `0.dp`.
- **Web `bottom-nav.tsx`** — **no change needed**, already fully token-driven (`glass`, `border-border`, `bg-primary`, `text-muted-foreground`).
- **`globals.css` moved onto the v2 hue (20)**, keeping light mode (founder chose "adopt v2 hues, keep light mode" over dark-locking):
  - light `--primary` `14 68% 46%` → `20 72% 45%`; `--ring` + `--chart-1` follow.
  - dark `--primary` → `20 78% 59%` = **exactly** `.v2-landing`'s `#E87A45`, matching both native bars.
  - dark `--primary-foreground` white → `30 40% 8%` near-black. **Why:** white on `#E87A45` is **2.88:1** (fails WCAG AA); near-black is ~6.6:1. Light mode is deliberately held at 45% lightness, not v2's 59%, because on the cream canvas that lighter orange is 2.68:1 as text — and `bottom-nav` uses `text-primary` for 10px labels.
- **Verified:** `next lint` + `next build` exit 0 · `xcodebuild` `** BUILD SUCCEEDED **` · gradle `compileDebugKotlin` BUILD SUCCESSFUL. No component hardcodes `text-white` on `bg-primary`, so the foreground flip propagates cleanly.
- **NOT verified:** nothing was seen rendered. The iOS app was booted (iPhone 17 Pro, dark) and launched successfully, but **the tab bar sits behind Clerk sign-in** (HANDOFF §7: needs a manual tap) — so both bottom-bar edits are compile-verified only.

⚠️ **Known inconsistency this introduced — decide before merging.** Web dark now uses near-black ink on the orange; **iOS still uses white** (`RootView.swift:86-87`, `.buttonStyle(.borderedProminent).tint(.vesporPrimary)` — UIKit auto-picks a white label, the same failing 2.88:1). Same orange, different label color. Either match iOS to web (fixes a real AA failure, restores parity — recommended) or revert web dark to white ink (parity, knowingly keeps the failing ratio).

### CodeQL — first-ever scan of this repo, clean

- **Result: 1 finding, a false positive.** `js/insufficient-password-hash` at `frontend/src/lib/bridge-auth.ts:34` — the SHA-256 there is length-normalization before `timingSafeEqual`, not password storage. The query wants bcrypt/argon2, wrong for a high-entropy server-to-server key that is never stored. **No change warranted.**
- **DB quality (the clean result is trustworthy):** 38,793 LoC baseline, 381 files, **0 extractor errors**, all **54/54** `route.ts` extracted, 87 rules ran. Confirmed CodeQL natively models `req.json()`/`text()`/`headers`/`url` as `Next.js App Router request` taint sources.
- Clean output matches the code: **no** `$queryRaw*`/`$executeRaw*` anywhere, no `child_process`, and every outbound `fetch` (`anthropic.ts`, `whatsapp.ts`, `telegram.ts`) uses a constant URL. The injection classes CodeQL is strongest at have no surface here.
- 🔴 **Structural blind spot — CodeQL cannot find our #1 risk.** IDOR (a route forgetting `where: { userId }`) is a _missing_ predicate, not a taint flow. `DIRECT_URL` bypasses RLS so the DB won't catch it either. Written up in `static_analysis_codeql_1/extensions/README.md`. Cover it with `security-reviewer` or a custom QL query asserting every `prisma.*` mutation under `app/api/**` filters on `userId`.

### Toolchain landmines (both cost real time — worth knowing)

- **`brew install codeql` is broken on this Mac.** `java.lang.VerifyError: Could not link verifier` (JDK 21.0.11 bundled in the cask, macOS 26 aarch64) kills both `pack download` and `database create`. Working binary is **`~/codeql-bundle/codeql/codeql`** — use that path, not `codeql`.
- **Android APK packaging fails.** The only JVM installed is **JDK 25**; Gradle 8.11.1 supports ≤23. Even on JDK 21, `assembleDebug` dies in the `androidJdkImage` transform (pre-existing, unrelated to this session's edits). `compileDebugKotlin` does pass. **Install a real JDK 17/21** to unblock APK builds.

### Docs correction

`CLAUDE.md` still documents the palette as `#3525cd` indigo / `#9d4300` / `#005338`. That is **wrong and stale** — actual `globals.css` is burnt orange on a warm palette. Not yet fixed; it will mislead the next session.

🔴 **Prod Clerk blocker UNCHANGED** — still the #1 launch action.

**Next-session kickoff:** review + merge `feat/web-v2-palette` (decide the iOS-white-vs-web-black ink question first), then either sign into the Simulator to finally eyeball the tab bar, or move on to prod Clerk.

---

**Session end 2026-07-20 (prior — "Vespor Landing v2" integrated + app-wide font rebrand). LIVE on prod.** The founder built a design in their Claude Design project ("Vespor site design colors") and had it integrated exactly. It's Ember-evolved.

- **Imported via the DesignSync MCP** (`method: get_file` on the project) + matched against an uploaded `Vespor_Landing.html`. The design is a full landing.
- **Font rebrand — APP-WIDE** (founder chose whole-app): Space Grotesk → **Bricolage Grotesque** (display), DM Sans → **Hanken Grotesk** (body), IBM Plex Mono → **JetBrains Mono**, plus new **Instrument Serif** (`--font-serif`, `font-serif` in Tailwind) for the italic accent word in each heading. Wired in `layout.tsx`. Every page (incl. the authed app) now uses these fonts.
- **Landing rebuilt** (`marketing-page.tsx`) to the design, scoped via a `.v2-landing` wrapper (dark-locked; warm-black `#12100d` + orange `#e87a45` + gold `#e8c945`): editorial hero with Instrument Serif italic accents, floating stat cards + concentric rings, mono eyebrow + countdown, marquee, **wide live bunk calculator** (`BunkCalculatorWide`), 01/02/03 steps, bento features, testimonials, +/- FAQ, orange final-CTA panel, footer with the giant VESPOR watermark. Own v2 header/footer inline (anchor nav).
- **Pricing = 3 tiers** (Free / Student Pro / **Squad ₹69**) to match the file. ⚠️ **Squad is marketing display only** — no Stripe/plan-gate wiring. Fine pre-launch (landing is waitlist-gated); wire it if Squad becomes a real product.
- **Whole public site unified to v2**: `/pricing`, `/features`, `/about`, `/news`, `/contact`, `/waitlist` and the legal pages are wrapped in `.v2-landing`, so the shared `SiteHeader`/`SiteFooter` (token-driven) adopt the v2 palette. Removed the now-dead `ThemeToggle` from `SiteHeader` (public pages are v2 dark-locked).
- **Preserved:** the live waitlist counter (DEC-022) as a compact mono line in the hero (the v2 hero drops the old big "Join N" block). New `CountdownMono` + `WaitlistCount` client components are mount-safe (fixed a hydration mismatch).
- **Authed app** keeps the Ember palette — only the fonts change there. New fonts on dashboard/etc are unverified signed-in (low risk, token-mapped).
- Design source files saved in the founder's Claude Design project `6d7b1901-e738-47c7-9eb8-c054282cbee5` (Vespor Landing.dc.html, v2, Canvas, support.js). See DEC-026.
- Gates: lint + tsc + build exit 0 (72 pages); 0px overflow at 375/1440; no console errors.
- 🔴 **Prod Clerk blocker UNCHANGED** — still the #1 launch action.

---

**Session end 2026-07-19 (prior — reverted to EMBER; the black-and-white detour was undone). LIVE on prod.** The identity is the Ember dark-orange theme again (warm near-black `#131110` canvas, burnt-orange `#C54B26`). Verified live on vespor.app: `main` bg `rgb(19,17,16)`, CTA + waitlist count `rgb(197,75,38)`.

- **What happened this day, in order:** shipped a monochrome (black & white) repaint → gave the landing a kinso-style light + peach→blue pastel wash + peach count → **founder said "let it be the old ember"** → reverted everything by restoring all touched files to the `theme-ember-v1` snapshot. Ember is current. See DEC-025 (revert), DEC-024 (the reverted B&W/kinso work), DEC-021 (Ember, restored).
- **Preserved through the revert:** the mobile hero-button one-row fix (`marketing-page.tsx`) — it predates the tag, so restoring to the tag kept it. Removed `theme-ember.backup.css` (redundant now Ember is live).
- **`theme-ember-v1` git tag still exists** as the canonical Ember snapshot — the clean restore point if the theme is ever changed again.
- Gates: lint + build exit 0 (72 pages). Demo re-seeded with Ember (orange) subject colours.
- 🔴 **Prod Clerk blocker UNCHANGED** — still the #1 launch action.

---

**Session note (2026-07-19, superseded — MONOCHROME / black & white). REVERTED same day (see top).** SHIPPED — committed, pushed, LIVE on prod (0 chromatic elements on vespor.app).** Founder direction: switch the identity from "Ember" (dark-orange) to pure black & white.

- **The theme is now grayscale** — no hue anywhere (saturation 0 on every `globals.css` token). Light = white paper / near-black ink / **black** as the one action colour; dark = near-black / off-white / **white** as the action colour. Same token architecture, so it propagated app-wide.
- **Ember is preserved and restorable** (asked for explicitly before the change):
  - git tag **`theme-ember-v1`** (full snapshot at `6a6be72`) — restore: `git checkout theme-ember-v1 -- frontend/src/app/globals.css`
  - **`frontend/src/app/theme-ember.backup.css`** — copy-paste restore, no git needed (holds the exact old token blocks + the effect-literal values).
- **What the token swap couldn't reach (handled separately, worth knowing for future theme edits):** the study-heatmap intensity ramp used **hardcoded arbitrary Tailwind values** (`bg-[hsl(20,55%,90%)]` …) — grayscaled by hand; the subject-colour picker (`subject-dialog.tsx`) + `demo-seed.ts` subject colours → mid-grey ramp; the chromatic effect literals in `globals.css` (ember-glow, spotlight, grid, mesh, panel/warm shadows) → `hsl(0 0% L)`; `theme-color` meta (`layout.tsx` + `theme-color-meta.tsx`), `manifest.ts`, and the focus-page confetti.
- **Kept coloured on purpose:** the toolbox **resistor colour-code calculator** — the band colours are domain-accurate (a red band _is_ red; grayscaling breaks the tool). Flag if the founder wants even that mono.
- **Status colours are now greys** (safe/at-risk/warning separated by lightness, not hue) — the signal moved to text/number ("attend 2 more"), which is fine but is a deliberate consequence, not a bug.
- Logo self-repaints (reads `--primary`). Codebase had **zero** hardcoded Tailwind colour utilities (`text-orange-500` etc) — it's disciplined and token-driven, which is why the swap was clean.
- Verified signed-in + signed-out, light + dark; gates: lint + tsc (frontend + database) + build exit 0 (72 pages). Prod scan: **0 chromatic elements** on vespor.app.
- 🔴 **Prod Clerk blocker UNCHANGED** — still the #1 launch action.

Also this session: hero "Join the waitlist" + "I already have an account" now share one row on mobile (were stacked) — `marketing-page.tsx`, `6a6be72`, live-verified 375/320px.

---

**Session end 2026-07-17 (prior — first founder visual pass over the SIGNED-IN app). SHIPPED — committed, pushed, LIVE on prod.** Every prior Ember note said the authenticated surfaces had never been visually verified. They have now been, against a real signed-in browser. HEAD `6b11011`, deploy `dpl_4ZpckrQkTg8yPuNuhavt3nsXPPVC` (Production, Ready), live on vespor.app.

- **The finding that justifies the whole pass:** landing had `appearance-none` on **4/4** range inputs; the signed-in app on **0/2**. The public site got the Ember treatment, its signed-in twin didn't — mechanically provable, not a matter of taste.
- **Fixed (all verified in a real signed-in browser, then verified live on prod):**
  - **Slider tracks** (`components/attendance/bunk-calculator.tsx`, `app/(dashboard)/ai/page.tsx`) — were `w-full accent-primary`, so Chromium painted its **near-white default track** in the warm-dark theme. Now match the landing treatment: `h-1.5 appearance-none rounded-full bg-border`. Track paints `rgb(47,43,39)`.
  - **Tab icons touched labels** — `TabsTrigger` in `components/ui/tabs.tsx` had no `gap-*` (measured **0px** on all 4 settings triggers; this copy predates upstream shadcn's `gap-1.5`). Added `gap-1.5` → 6px. Central fix: settings + toolbox.
  - **Control-Room caps that survived the craft + Ember sweeps** — settings `STUDENT PRO`/`FREE PLAN`/`· YEAR 3` (while line 193 of the _same file_ already said "Student Pro"); admit card `SERIAL // {serial}` (the retired `X // Y` eyebrow) + `RETURNING`/`NEW ENROLMENT`. All sentence-cased.
  - **`admit-card.tsx` docblock** claimed it was a "Control Room **access terminal**" and described `glow-primary`/`tick-corners`/`text-glow` as live styling — they are **dead CSS no-ops**. Corrected, so the next person doesn't re-costume the auth page.
  - **Dashboard Subjects list** showed two _unlabelled_ metrics: ring = mastery (avg = the "Avg. mastery" card), right-hand % = attendance (avg = the gauge). Added a quiet sentence-case legend + `title` labels.
  - **Dev CSP `'unsafe-eval'`** — `next dev` served a CSP without it, so **ClerkJS never mounted and sign-in was impossible on localhost** (`EvalError`, zero inputs). Added **development-only**; prod CSP header verified to still exclude it. (BUG-014.)
- **Gates:** lint clean · tsc clean · `next build` exit 0 (72 pages) · `prisma validate` ok. Bugs logged BUG-014…017.
- **What the pass found CLEAN:** zero horizontal overflow at 375px on all 15 authed pages; `.ember-glow` not spread (reserved rule holds); no `X // Y` eyebrow on any _authed_ page (only the auth pages had one).
- 🔴 **Prod Clerk blocker UNCHANGED** — still the #1 launch action.

**Traps this session hit — read before touching local tooling:**

- **Another dev server on this machine steals port 3000.** The `gaphatch` project (also in this Vercel account) rebinds `:3000` when it frees up, and it **silently served its own 404 pages into a screenshot run** — nearly reported as Vespor findings. **Pin Vespor to another port** (`npx next dev -p 3100`) and assert the page is actually Vespor before trusting any localhost capture.
- **This app's dev loads are slow enough to fool naive Playwright waits.** A `waitForFunction` on skeletons/placeholders passes _instantly_ against the SSR shell; `innerText.length` is _constant_ while skeletons show, so settle-detection locks onto the loading state. Both produce confident, wrong screenshots + one false "verified" pass (read "Free plan" on a PRO account). Use a **wait floor (~9s) + settle**, and assert real data (e.g. the user's name) before judging anything.
- **`.vercel/project.json` is STALE** — it says `projectName: "scholr"` / `orgId: team_k0yFg9SJ02utvopCFTwy4uaQ`, an org the current CLI login (`devcnisham`) cannot even see. The real prod project is **`vespor` under `nishams-projects-12e66ec9`** (`vercel projects ls` → `vespor` → Latest Production URL `https://vespor.app`). Deploying still works; the file just lies.
- **Auto-deploy is still broken** (confirmed, not assumed): the push to `main` triggered **no** deployment — `vercel ls vespor` showed only the manual CLI deploy. Keep using `vercel deploy --prod`.
- ~~**`db:seed:demo` is STALE**~~ — **FIXED** (`9502340`). It predated the iOS-parity models, so a "seeded" account still left the heatmap, `/timetable` and subject-detail modules + cheat sheet **empty**. Now seeds `StudentProfile`, `StudySession` (105 days, matching the API's `HEATMAP_DAYS`), `user.streak` (a plain column the dashboard reads directly — showed 0 next to a full heatmap until set), `Module`/`Lesson`, `Formula`, `ClassSlot`, and Flashcard SRS state. Verified signed-in: heatmap fills, streak 12, timetable 10 slots, modules 3/3, KaTeX renders. **Note:** `/api/flashcards/review` counts `dueDate: null` as **due**, so unseeded cards were never an empty queue — just one flat pile of new cards.

**Open / deferred from this session:**

- **Subject ring colours run purple/blue/teal** against Ember's "orange-led subject/chart palette" — left alone deliberately; it's a palette decision for the founder, not a bug.
- Prod Clerk, payments/Resend/Sentry/PostHog keys, Telegram token, DeepSeek key rotation — all unchanged.

---

**Session end 2026-07-16 (prior — "Ember": dark-orange premium, kinso.ai-class. THE SETTLED DIRECTION).** Founder-driven fifth pass, properly planned (plan mode + AskUserQuestion decisions) and approved. Restores the original **dark-orange identity** (recovered token-for-token from git `a3bb7ad`: warm near-black + burnt orange `hsl(14 68% 46%)` + warm amber + warm off-white) and rebuilds the public site in **kinso.ai's register**, driven by the `ui-ux-pro-max` skill's "Modern Dark" profile with founder-pinned colors. **SHIPPED — committed, pushed, LIVE on prod.**

**Follow-ups (2026-07-16 → 2026-07-17):**

- **Site follow-ups** (`39c1e6c`): live waitlist counter (public `GET /api/waitlist`); Typeform-style single-question waitlist rebuild (kinso floating header, stream+college fields dropped from UI, still optional in API); `/landing` extracted to shared `marketing-page.tsx` (live, no longer redirects); page transitions entry-only 150ms (was mode="wait", felt slow); FAQ link wired; sidebar double-"Vespor" fixed.
- **Mobile fix + counter base** (`e43a183`): countdown digit tiles resized for 375px (21px overflow removed, Playwright-verified); `WAITLIST_BASE=9268` in `/api/waitlist` applied to GET count + POST queue position (all surfaces agree; live shows 9,269).
- **Join CTA + hideable sidebar** (`3b6ea18`): `components/landing/join-cta.tsx` = "Join / 9,269 / others on the waitlist." (comma count-up, 10s poll, live pulse). Desktop sidebar hideable via topbar PanelLeft toggle, preference persisted (zustand persist + skipHydration, new client `components/layout/app-shell.tsx`).
- **Hero rework + countdowns** (`f38afc9`, `9b71d84`, `c3019f2`): Join stack moved under hero CTA buttons; "Launching soon · N already in line" microcopy removed; compact `LaunchCountdown` centered under both join surfaces ("until launch — August 1, 2026"); `JoinCta` number pulses (reduced-motion gated) + polls 10s; final CTA back to simple headline + Join now.
- **Verified prod** (Playwright, `dpl_6fc17FzM5PJVErCpumKwfipFBJ5E`, HEAD `c3019f2`): landing + waitlist at 375px AND 1440px both 0px horizontal overflow, layouts clean.
- **Deferred decision (DEC-023)**: Google/Apple one-tap OAuth join blocked on prod Clerk (allowlist locked to 2, Apple unconfigured); ship at Beta with prod Clerk.
- **Standing rule saved (memory)**: session-end docs protocol — auto-run full docs+HANDOFF+`summarizechat.md` sync at ~95% context / wrap-up, commit+push. Full session narrative: `summarizechat.md`.

- **Live on prod:** `https://vespor.app` — HEAD `fdd348e` (design + launch), deploy `dpl_7K5vWiqMd6p8SbBKAQtrP3NNdbo1` (READY, aliased); HEAD `39c1e6c` (site follow-ups), same deploy. Verified: all routes 200, `theme-color #121009` served, ember glow + `hello@vespor.app` connect line present on landing.
- **The system ("Ember"):** DARK IS DEFAULT — `#121009` warm near-black canvas (never pure black), burnt-orange primary `hsl(14 68% 46%)` (white fg, ≥4.5:1), warm amber `--warning`, muted-green `--tertiary`, orange-led subject/chart palette; warm light variant behind the toggle. Soft warm-black elevation (`.panel`/`.warm-shadow*` restored — flat is retired). Type: **Space Grotesk** (display, tight tracking) + **DM Sans** (body) + Plex Mono for code/tabular.
- **The signature:** `.ember-glow` — ONE warm radial bloom, in exactly three places: landing hero, landing final CTA, dashboard verdict panel (whose Gauge regains a soft orange arc-glow). Ambient backdrop = one static ember at viewport top. Nothing else glows — founder chose "premium restrained" over "full cinematic" explicitly.
- **Landing (kinso skeleton):** uppercase micro-eyebrows (`text-[11px] uppercase tracking-[0.16em]` — allowed on landing sections only), one-line hero, the live bunk calculator framed as a **dark app-window** (traffic-light chrome, real `calculateBunk()`), integrations strip, features, how-it-works, pricing, testimonials, **new FAQ**, connect line under the final CTA. **Waitlist rebuilt kinso-style** (one headline, single `.panel` form card, live queue number as quiet CountUp) — form/token/CollegePicker logic byte-identical. Header/footer verified 1:1 against the pre-redesign live site (nothing lost).
- **Sweep results:** 4 parallel dark-verification batches — AI/admin and practice batches needed ZERO changes (token architecture propagated everything); study-core fixed 3 stale teal fallbacks + 1 caps regression; public batch fixed a real `text-secondary`-as-text contrast bug in `LegalLayout`.
- **Standing rules for future edits:** sentence-case copy everywhere (uppercase micro-eyebrows only on landing-class pages); decoration utilities (`tick-corners`/`scanlines`/`grid-field`/`cr-lamp` etc.) remain CSS no-ops; `.ember-glow` is reserved — do not spread it; `--secondary` is a quiet action background, never a text accent.
- Gates: lint + tsc clean, build exit 0. Prod-Clerk blocker unchanged (#1 launch action). Signed-in visual pass still pending a founder session.

---

**Session end 2026-07-16 (prior — quiet craft redesign, third pass; visual system SUPERSEDED by Ember above, but its copy discipline and token architecture carry forward).** The founder rejected both prior looks as "AI-generated" — "Warm Paper" (cream + serif + terracotta, AI-default cluster #1) and "Control Room" (dark + neon + scanline cosplay, AI-default cluster #2). This pass replaces theme costume with **product craft in the Linear/Stripe register**. (A fourth pass — education-teal flat via ui-ux-pro-max, commit `b9e9cbb` — briefly shipped between craft and Ember.)

- **Live on prod:** `https://vespor.app` — HEAD `fed558d`, deploy `dpl_7Zs5SPzb1sbwAGE5bPeAGdAfs8CF` (READY, aliased). Verified `/`, `/pricing`, `/waitlist` → 200; `/landing` (stale duplicate) now 307-redirects home; zero costume markers in served HTML.
- **The system:** light-first — white cards on a barely-cool `#F7F9FB` canvas, near-black ink, ONE ultramarine accent `#3D5CE0`; success/warning/danger are functional status colors only; `secondary` is a quiet gray action (NOT a brand color — old `text-secondary` accent usages were swept). Type: **Instrument Sans** (display, tight tracking) + Inter; mono reserved for code. Sentence case everywhere. Crafted dark variant (`#11141A`, borders do the separating).
- **Decoration retired at the CSS level** (important for future edits): `tick-corners`/`glow-primary`/`text-glow`/`scanlines`/`grid-field`/`cr-lamp`/`cr-scan`/`cr-flicker` are now **no-ops** in `globals.css` — stale class references render clean, and re-adding decoration requires deliberately reversing that. `label-mono` is a quiet sans caption. One subtle 350ms entrance (`cr-boot`) is the only ambient motion. `AuroraBackground` is a flat surface + whisper top tint.
- **Primitives** (`components/control/*`): `Panel` (hairline card, quiet sentence-case header), `Gauge` (hairline track + spring arc + big tabular number — the ONE signature, used on dashboard + attendance), `StatusLamp` (static dot + label, real status only), `CountUp`; `TiltCard` retired to a passthrough; `NotchCard` de-notched to a plain panel.
- **Sweep coverage:** every authed page, admin, public site, waitlist, legal, auth — all "X // Y" eyebrows, ALL-CAPS labels, TERMINAL/CONSOLE/SYS vocab, channel numbers, glow bars killed; heatmap on an ultramarine sequential ramp; priority chips as tinted pills (High/Medium/Low).
- **Gates:** lint + tsc + `next build` green. All data/logic/API untouched. (Note: the machine had two runaway IDE processes pinning CPU during this session — builds can be slow; a stale `next-server` on :3000 was killed.)
- **Process note:** the sweep agents kept dying to API connection drops; the final ~15-file de-costume was finished by hand. If any straggler page still shows a themed remnant, the fix pattern is: sentence-case the copy, swap `label-mono` accents to `text-xs font-medium text-muted-foreground`, and let the neutralized utilities do the rest.
- The prod-Clerk blocker (`/dashboard` + `/onboarding` 404 until `pk_live`) is UNCHANGED — still the #1 launch action. **Not visually verified signed-in** (needs a session): dashboard gauge, attendance, focus/review/timetable/planner flows.

---

**Session end 2026-07-15 (prior — "Control Room" redesign, SUPERSEDED by the craft pass above).** The whole product was re-skinned from "Warm Paper" into a distinctive dark **mission-control / instrument** design language — with real **layout** changes on every page, not just recoloring. (The iOS-parity _features_ below still stand.)

- **Live on prod:** `https://vespor.app` — HEAD `dc74de9`, deploy `dpl_4CdYGHpsj9NLzjg1qPmWf7UvczV8` (READY, aliased). Verified `/`, `/pricing`, `/features` → 200 serving the new build. Deployed via `vercel deploy --prod` from repo root (auto-deploy still broken).
- **Why:** the prior "Warm Paper" look (warm cream + Fraunces serif + coral) is one of the three calibrated AI-default clusters — founder flagged it as "looks AI-generated." Control Room is deliberately the opposite: dark blue-graphite housing (#0B0E14), a **phosphor-teal** live-readout accent (#35E0C1), electric-blue secondary, amber/red **status lamps**, **Space Grotesk** + **IBM Plex Mono** + Inter, and an instrument vocabulary (panels with registration ticks, scanlines, gauges, mono readouts, boot/lamp motion). App now defaults to the **dark** theme.
- **New primitives:** `frontend/src/components/control/*` — `Panel`, the signature 270° spring-filled `Gauge` (the bunk-verdict hero on `/dashboard` + `/attendance`), `StatusLamp`, `CountUp`, 3D `TiltCard`. Tokens/utilities in `globals.css`; shell (sidebar channel-list console + instrument topbar + glowing AI button) rebuilt. Landing has a live interactive bunk-instrument hero.
- **Scope:** every authed page + full public site + legal + waitlist + auth "access terminals" + admin console re-laid-out; all data/logic/API untouched. Gates: lint + tsc + `next build` green (72 pages). Built flagship-first (landing + dashboard), then propagated via 5 parallel agents.
- **Minor cosmetic follow-ups (non-blocking):** Features embeds the landing demo widgets inside panels (slight frame-in-frame); the `SiteFooter` Legal column no longer links `/refund`; waitlist keeps a small confetti flourish. No adversarial security/code review was re-run on this visual-only pass (no new API/data surface).
- **Direction choices (founder-approved):** "Control Room" over Paper Arcade / Kinetic Editorial; heavy motion + CSS/SVG 3D (no WebGL, to protect low-end Android perf).
- The prod-Clerk blocker and the `/dashboard`+`/onboarding` 404-until-`pk_live` behavior below are UNCHANGED — still the #1 launch action.

---

**Session end 2026-07-15 (prior — iOS parity).** iOS-parity feature integration + "Warm Paper" redesign **SHIPPED — committed, pushed, and LIVE on prod.** Executes `docs/IOS_PARITY_REDESIGN_PLAN.md` Phases 1–4 in full. (Visual "Warm Paper" layer superseded by Control Room above; the features remain.)

**CURRENT STATE (2026-07-15):**

- **Live on prod:** `https://vespor.app` — HEAD `96c286f`, deploy `dpl_B3RsyCmBxEweugFWojQq44Y2Q8z4` (READY, aliased). Verified `/`, `/toolbox`, `/features` → 200. Deployed via `vercel deploy --prod` from repo root (auto-deploy still broken post-org-migration).
- **Shipped this session (all on `main`):** Warm Paper design system (new tokens, **Fraunces** display serif, coral `#C96442`, 6-color subject palette, capsule mobile bottom-nav w/ center AI button, framer-motion page transitions; retired Register/glass, all 16 authed pages restyled). 5 new schema models (StudySession, Module, Lesson, Formula, personal ClassSlot) + Flashcard SRS fields (`db:push` applied to Supabase). 13 new userId-scoped API routes (incl. SM-2 `lib/srs.ts`). 5 new pages (Focus, Review, Timetable, Toolbox, Planner) + dashboard study heatmap + mastery rings + subject-detail modules/cheat-sheet (KaTeX) + note checklists + AI chat entity-creation (confirm-to-create). 4 new deps (framer-motion, katex, canvas-confetti, @tiptap task-list/task-item).
- **Quality gates:** ✅ lint + tsc + `next build` green (72 pages). **Adversarial review done:** security-review **clean** (no High/Medium — all routes IDOR-safe, incl. flashcard-via-deck + lesson-via-module joins); code-review findings **all fixed** (UTC→local heatmap bucketing, planner calendar-day compare, wall-clock focus timer, chat intent-detection race, modules `progress` contract, "Again" cards relearn in-session, SM-2 ease/interval clamp).
- **Auth:** Dev Clerk instance, access locked to 2 people. Production Clerk deferred to Beta — **still the #1 launch action** (see the 2026-07-14 note below: `/dashboard` + `/onboarding` 404 for everyone until `pk_live` lands; the other authed pages are not in the protected matcher and serve fine).
- **AI:** DeepSeek (`deepseek-v4-flash`), global token budget capped, thinking mode disabled.
- **Not verified (needs a signed-in session):** the interactive authed behavior — focus timer, SRS flip/grade, heatmap/rings with real data, AI confirm-to-create writing an entity. Sign in at `vespor.app/sign-in` (blocked until prod Clerk) or `localhost:3000/sign-in` to click through.

**Scope note:** iOS-parity redesign is founder-directed work BEYOND the Beta V1 PRD. Aug 1 launch blockers (prod Clerk P1, payments, legal) remain independent and unaffected. It shipped behind the current allowlist (only 2 admins can sign up), so it's live-but-gated — iterate freely.

---

**Session end 2026-07-14 (evening, prior session).** Everything committed + pushed to `main` (HEAD `e39c4a5`) and deployed to prod through `0c5a977` (live on https://vespor.app). Commits `8edab7f` (CSP prep) + docs are on `main` but **not yet deployed** — the CSP rides along with the Clerk key-swap deploy, which needs one anyway.

> 🔴 **#1 ACTION — prod Clerk migration (dashboard 404s for EVERYONE).** Root cause found this session: prod runs a Clerk **dev** instance (`pk_test`) — client-side sign-in works, but middleware `auth()` sees signed-out on vespor.app (`x-clerk-auth-reason: protect-rewrite, dev-browser-missing`) → `auth.protect()` rewrites `/dashboard`/`/onboarding` to **404 for all users, founders included**. This is NOT the allowlist (that would 307 to /launching-soon). ⚠️ The correction note atop `docs/CLERK_PRODUCTION_SETUP.md` ("dev instance works fine on vespor.app") is itself wrong — true only for widget _rendering_ (CSP fix), not server-side protected routes; rewrite it when prod Clerk lands. **Founder steps (dashboard-only, can't be done by agent):** create Production instance (domain vespor.app) → add CNAMEs at the third-party DNS host (NOT Vercel-managed) → enable Google with _custom_ Google Cloud OAuth creds + email/password → hand over `pk_live`/`sk_live`. **Then agent:** swap the 2 Vercel env vars, re-apply allowlist restriction on the prod instance, `vercel deploy --prod`, verify /dashboard 200. CSP already pre-fixed (`8edab7f`: clerk.vespor.app + challenges.cloudflare.com + worker-src blob:). Prod instance starts with an empty user table (everyone re-signs-up; email-based allowlist carries over).

**This session (2026-07-14 evening):**

- ✅ **AI FIXED + LIVE** (prior #1 action). `DEEPSEEK_API_KEY` set (local + Vercel prod), `DEEPSEEK_MODEL=deepseek-v4-flash`. **Critical bug found+fixed:** V4 models default to _thinking mode_ (stream `reasoning_content` with `content:null` → chat rendered blank, tokens ballooned); fixed with `thinking:{type:"disabled"}` in both request paths (`0c5a977`). Note: `deepseek-chat` alias retires **2026-07-24** — we're already on v4-flash.
- ✅ **Global AI token budget**: `AI_TOKEN_BUDGET=100000000` (~$1–2 at observed DeepSeek blended rates; founder's real usage: $2.24 / 203M tokens). `checkGlobalAiBudget()` in `lib/ai-rate-limit.ts`, enforced in all 5 AI routes → 503 when hit. Also fixed latent bug: routes logged `tokens:0` and never backfilled — now `recordAiTokens()` writes real `total_tokens` (chat captures it from the SSE `include_usage` final chunk) (`f880a96`).
- ✅ **Access locked to 2 people**: Clerk **allowlist restriction ON** (dev instance) — only `devc.nisham@gmail.com` + `affaanahmed004@gmail.com` can sign up; `ADMIN_EMAILS`/`NEXT_PUBLIC_ADMIN_EMAILS` = same two (Vercel prod + local). 5 pre-existing other accounts left (launch gate neutralizes them — founder's call). **Re-apply the allowlist on the prod Clerk instance after migration.**
- ✅ **Roadmaps**: `docs/PRODUCTION_ROADMAP.md` (P1 Clerk → P6 GA cutover, with statuses) + `docs/LAUNCH_ROADMAP.md` (L0–L4, B2C college model) (`c143fc6`).
- ✅ **Next-session plan**: `docs/IOS_PARITY_REDESIGN_PLAN.md` (`e39c4a5`) — port iOS-app features (focus timer, SRS review, heatmap, timetable UI, modules, mastery, planner, LaTeX cheat sheet, toolbox, AI chat actions) + full "Warm Paper" redesign w/ motion. iOS app inventory: `~/Desktop/Scholr/futurelist.md`. **Kick off a fresh session with: "Execute docs/IOS_PARITY_REDESIGN_PLAN.md — start with §5 open decisions, then Phase 1."**
- ⚠️ **Rotate later:** the DeepSeek API key was pasted in chat (transcript exposure) — rotate in DeepSeek dashboard post-testing; dev `sk_test` rotation from prior session still pending too.

**This session** (on top of the reconciled "Register" redesign — see below): swapped AI Groq→DeepSeek; added Telegram bot (free+Pro) + WhatsApp (Pro-only) and ran `db:push` (`telegram_accounts` created); made the Telegram Bot API base configurable; added `scripts/setup-telegram-webhook.sh` (one-command webhook registration for when the bot token lands); pointed iOS+Android API base at `vespor.app`; hardened `database/tsconfig.json`; **fully synced the docs tree** (legal, lifecycle 02/03, BUILD_PLAN, project-space trackers/areas, DECISIONS DEC-016/017) to DeepSeek + Telegram/WhatsApp-Pro + the new legal/about pages. **Reconciliation note:** the push found `main` 23 commits ahead (a parallel redesign from another session); resolved via rebase (kept its CSP fixes + glass shell + `PageHeader` + `/features`·`/news`, layered on the verdict-hero dashboard + grouped sidebar + backend). **Env/tooling (global, NOT in repo):** a large Claude Code skills/plugins library was installed at user level (~20 plugins + ~300 `~/.claude/skills`, marketplaces, and `gws`/`pscale`/`firecrawl`/`caveman` CLIs) — interactive logins still pending for firecrawl/pscale/gws. Skill-installer artifacts (`.agents/`, `.aider-desk/`, etc.) are gitignored. **Still open:** `DEEPSEEK_API_KEY` (above), production Clerk, Stripe/Razorpay/Resend/Sentry/PostHog keys, Telegram bot token (+ run the webhook script), Vercel GitHub-App reconnect, lawyer review of legal pages.

**Last updated: 2026-07-14 — session `clerk-auth-ui-redesign` (blank sign-in fix + public-site redesign + START of the app/dashboard redesign). All merged to `main` (HEAD `92015f6`, incl. deps bump #143) and live — `main` == prod. Full writeup: `summarizechat.md`. The app redesign is IN PROGRESS — resume per `summarizechat.md` → "App (dashboard) redesign" + the approved plan `docs/APP_REDESIGN_PLAN.md`.**
**Last updated: 2026-07-14 (latest session — big multi-part change, committed together).**

**This session (on top of `8835a4a`):** (1) **"The Register" full app redesign** — all 16 authenticated pages + sidebar/topbar shell reframed as an academic register; dashboard now opens with the **bunk-verdict hero**; shared `components/register/*` + `globals.css` ledger motifs. (2) **Public legal/about pages** — `/privacy` `/terms` `/refund` `/about` (shared `LegalLayout`), wired into footers + middleware whitelist (⚠️ legal pages need lawyer review before public launch). (3) **AI Groq → DeepSeek** (`deepseek-chat`; resolves BUG-009). (4) **Messaging** — added **Telegram bot** (universal, all plans); **WhatsApp** is now **Pro-only** (link route + settings gated on plan). Schema gained `TelegramAccount`; ✅ `db:push` applied — `telegram_accounts` table created on Supabase (Jul 14). Bot API base is configurable (`TELEGRAM_API_BASE_URL`) for self-hosting `tdlib/telegram-bot-api`. (5) **Native iOS `DataStore` wired in** (xcodebuild passed). (6) Blocked-integration prep: `vercel.json` cron, `.env.example` (DeepSeek + Telegram + WhatsApp). All gates green: `prisma validate` / `tsc` / `next lint` / `npm run build`. Vercel auto-deploy still broken — deployed via `vercel deploy --prod`.

**Prior baseline: HEAD `8835a4a` — full dashboard redesign + admin panel unified on design-system foundation (superseded by "The Register" above); deployed `dpl_CBHhp1fm3yA7eRjcMsrseNhPH1QP`.**
GitHub organization migrated to `gaphatch-com`, repo transferred and renamed to `gaphatch-com/vespor.app`.
Vercel GitHub App integration broke during the migration — auto-deploy stopped working. Workaround: `vercel deploy --prod` (every deploy is manual).

**Latest session (Jul 14, PM) — blank sign-in root-caused + public redesign:**

- **Blank sign-in was a broken CSP, NOT the dev Clerk instance.** `next.config.mjs`
  had `script-src ... 'strict-dynamic' 'nonce-'` (empty static nonce) which blocks
  ALL client JS (ClerkJS + hydration) in real browsers. Removed it → `script-src
'self' 'unsafe-inline'` + host allowlist. Added `img.clerk.com` to `img-src`
  (provider logos). **The dev Clerk instance is fine on vespor.app** — so
  `docs/CLERK_PRODUCTION_SETUP.md` is now OUTDATED (wrong premise).
- **Auth redesign**: admit-card sign-in/up + Clerk-load fallback; flattened Clerk
  `cardBox`/`card`; hid the "last used" chip.
- **Theme**: removed `forcedTheme="dark"` (toggle now works, in header), deepened
  `--primary` to `14 68% 46%`, `ThemeColorMeta` syncs the iOS status-bar color.
- **New pages**: `/features` (live attendance + flashcard demos), `/news`,
  `/privacy`, `/terms`. Shared `SiteHeader` (iOS glass + mobile menu) + `SiteFooter`.
- **Mobile**: `overflow-x: clip` (no sideways scroll), safe-area helpers.
- **CI unbroke** (was red on every main commit): `(dashboard)/layout.tsx` set to
  `force-dynamic` (fixes `next build` without Clerk env); secret-scan switched to
  the free gitleaks CLI + `.gitleaks.toml` (allowlists public `pk_*` keys).
- **App/dashboard redesign STARTED** (calm elevation, student pages only): shared
  `.glass` shell (sidebar/topbar) + new `PageHeader` adopted on 9 of 14 pages with
  mono "register" eyebrows + `tabular-nums` meta. NOT done: `subjects/[id]`,
  `notes/[id]`, `ai/chat`, `ai/flashcards/[id]`, `ai/quiz/[id]`, card reference
  tags, and any visual verification (user not signed in yet). Resume per
  `summarizechat.md` + plan `docs/APP_REDESIGN_PLAN.md`.
- **TODO**: finish the app redesign; rotate the dev `sk_test` (pasted in chat,
  deferred by user); rewrite the stale `docs/CLERK_PRODUCTION_SETUP.md` body.
  (PR #144 merge — DONE.)

**Prior session (Jul 14, AM) — HEAD `8835a4a`:** full dashboard redesign + admin
panel unified on the design system; security audit (13 findings fixed);
launch-gating + `/launching-soon`; CSP header added (the one that later broke
sign-in); forced-dark theme + coral primary.

---

## GOAL

**Project.** Vespor (renamed from "Scholr") — an "academic second brain" web +
native mobile app for Indian college students. MVP shipped Jul 6, 2026 (as
"Scholr"). Beta V1 targets Aug 1, 2026.

**What happened.** All 7 phases of the Vespor rebrand are complete and landed
on `main`. `vespor.app` is the live primary domain (with `scholr-in.vercel.app`
as fallback). This file now reflects a post-rebrand, steady-state project.

The prior session also built `workupdate.md`/`todayworkupdate.md`, created
19 subagents, fixed BUG-018/019 (webhook replay protection), found and logged
RISK-11 — all committed.

Subsequent commits (`8c332a5`, `41057d3`, `10b199f`) synced the doc trackers
and added a Stop hook.

---

## CURRENT STATE — READ THIS FIRST

**Full dashboard redesign complete (NotchCard/StatCard/EmptyState/StatProgress foundation applied across all 16 app pages + admin panel). Vercel git auto-deploy still broken (manually deployed via CLI as a workaround — that deploy succeeded and is live). Waitlist page redesigned with queue-token counter ticket aesthetic + full animation orchestration + searchable college picker. Universities registry expanded from 20 to 65 nationwide coverage. App icon/favicon swapped to the new terracotta V logo.**

- **Git:** remote `HEAD` is `8835a4a` (full dashboard redesign + admin panel unified on design-system foundation, 27 files changed, 2 deleted, pre-deploy review clean), committed + pushed. All landing/waitlist/logo/auth redesigns + dashboard redesign + animation/college-picker/icon enhancements are on `main`.
- **Deploy status:** Live on https://vespor.app, serving the full dashboard redesign + admin panel unification (NotchCard/StatCard/EmptyState foundation applied across all 16 pages, 2 files deleted, pre-deploy review clean). Deployed manually via `vercel deploy --prod` from the repo root (bypassing the broken GitHub integration; see **CRITICAL: Vercel auto-deploy gap** below). Final deployment `dpl_CBHhp1fm3yA7eRjcMsrseNhPH1QP` is `READY` and aliased to `vespor.app`. The _auto-deploy-on-push_ mechanism itself is still broken — any future `git push` will **not** trigger a new deployment until the GitHub App is reconnected; each session needs its own manual `vercel deploy --prod`.
- **Repo transfer:** `devcnisham/vespor` → `gaphatch-com/vespor.app` (completed Jul 14). Local git remote updated to `https://github.com/gaphatch-com/vespor.app.git`.
- **Org setup:** New GitHub org `gaphatch-com` created; 4 collaborators invited (ayhammsthfa, Lxzeroo, nishhaamm-sketch, sumayyahilal20-oss) — all invites still **pending**. "Vespor" team created in org with `push` access to the repo.
- **Branch protection:** Not possible on GitHub Free plan (needs Pro/Team). No branch protection on `main`.
- **Code owners:** Added `.github/CODEOWNERS` (informational only, can't be enforced without branch protection).
- **Workflows:** Added `.github/workflows/auto-assign.yml` (auto-assigns new issues to author). Created 6 long-lived branches (`frontend`, `backend`, `ai`, `database`, `mobile-native`, `android-native`) for the intended workflow.
- **GitHub Projects:** Created 3 boards — "Vespor Bug Tracker", "Vespor Feature Tracker", "Vespor Sprint Roadmap" — and migrated all issues/features/tasks from `docs/project-space/` into them.
- **Live:** https://vespor.app (primary; scholr-in.vercel.app as fallback) — serving the `431a99b` build (`dpl_HBMHMn6nSpaGGMfHcFPG1gLX5JfW`) as of this session's manual deploy.

**Resume commands:**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
git status                                # confirm tree is clean
npm run dev
npm run build
```

---

## CRITICAL: Vercel auto-deploy gap — MUST FIX BEFORE NEXT SESSION

**The problem:** Vercel's GitHub App integration was tied to the personal account `devcnisham`. When the repo was transferred to the org `gaphatch-com`, Vercel lost the connection. No new deployments were auto-triggered by pushes at `27840ac`, `42d5787`, or the earlier `45369c2`/`810cf02` commits.

**Confirmed via Vercel API:** deployments created by GitHub auto-deploy stopped after `810cf02`. **Workaround applied this session:** ran `vercel deploy --prod` directly from the repo root (the project has `rootDirectory: frontend` configured server-side, so it must be run from the repo root without `--cwd`, not from inside `frontend/`) — this succeeded and `vespor.app` now serves the `42d5787` build. This is a one-off manual fix, not a permanent solution — **the GitHub App still needs reconnecting** for auto-deploy-on-push to resume; otherwise every future session will need to repeat this manual `vercel deploy --prod` step.

**Workaround (used this session):** manual deploy via CLI.

```bash
cd /Users/nishhaamm/Desktop/projects/vespor
vercel deploy --prod
# Note: must run from repo root (has rootDirectory: frontend configured server-side)
# Do NOT use --cwd frontend/, and do NOT run from inside frontend/
```

**Permanent fix:** user must reconnect Vercel's GitHub App to the `gaphatch-com` org.

1. Go to https://vercel.com/integrations/github (or the `vespor` project Settings → Git).
2. Re-authorize the Vercel GitHub App for the `gaphatch-com` org.
3. Confirm the app has push access to `gaphatch-com/vespor.app`.
4. After reconnection, the next push to `main` will trigger a deployment.

**Flag in next session:** check Vercel's deployment history to confirm auto-deploy has resumed.

---

## NEXT STEP — GitHub workflow + product work

### Immediate (before next push to main)

1. **Reconnect Vercel GitHub App** — see **CRITICAL: Vercel auto-deploy gap** section above. Without this, every push will require manual `vercel deploy --prod` to reach production.
2. **Review landing/waitlist/logo/auth designs on prod** — commits `27840ac` (landing), `42d5787` (waitlist), `9232281` (logo/icon fixes), `f99d646` (auth theming) are all live at https://vespor.app. Verify they render correctly on desktop and mobile.

### Track B (external dashboards, manual, user-driven)

The GitHub org migration is complete. The in-repo work remaining is product-focused. External dashboard work (still deferred):

- **Clerk:** rename the dev app + fold into the already-planned prod-Clerk + custom-domain migration.
- **Supabase:** rename display name `scholr-beta`→`vespor-beta` (cosmetic).
- **Resend:** set up `mail.vespor.app` fresh (**priority** — `EMAIL_FROM` in `email.ts` already points at `hello@vespor.app`, so transactional email will silently fail until verified).
- **Stripe/Razorpay:** name the product "Vespor Student Pro" when connecting.
- **WhatsApp Cloud API:** set Business profile display name to "Vespor" (not connected yet).

### Deferred in-repo items (decided: leave for later; items are unchanged from the rebrand session)

- `scholr-files` Supabase storage bucket — needs actual bucket migration, not a text edit. No user impact. Leave for later.
- `"service":"scholr-backend"` in backend health-check — cosmetic, harmless. Leave.
- `// @scholr/database` / `// @scholr/ai` self-comments in `database/index.ts` + `ai/src/index.ts` — harmless, left.
- Waitlist CSV export filename (`scholr-waitlist-*.csv`) — trivial, leave.
- GitHub repo `devcnisham/scholr` — optional rename, Track B.

### Intentionally preserved in the grep (not bugs)

Live infra identifiers not yet migrated: `scholr-in.vercel.app`,
`scholr-phi-opal.vercel.app`, `scholr.ed.co`, `scholr-files` (bucket),
`scholr-beta` / `scholr-beta-v1` (Supabase project), `"service":"scholr-backend"`,
`devcnisham/scholr` (GitHub). These are the only "Scholr" strings left in the
repo outside of historical narrative in `workupdate.md`/`todayworkupdate.md`
and this file. Everything else has been renamed.

Full plan detail: `/Users/nishhaamm/.claude/plans/squishy-cuddling-yeti.md`.

---

## FILES — This session (2026-07-14)

**App icon/favicon swap:**

- `2256255` (frontend) — replaced `icon.svg` (src/app + public/icons) and regenerated `favicon.ico` with the new terracotta (`#C97254`) V logo mark

**Waitlist redesign final phase — animation + college picker + universities expansion:**

- `0b0da9c` (database) — universities registry expanded from 20 to 65 with nationwide coverage (deep Karnataka, underrepresented states, major IITs/NITs)
- `4734916` (frontend) — searchable college dropdown picker (`ComboBox` backed by `/api/universities`, matches onboarding pattern, falls back to free text if offline)
- `0477000` (frontend) — full animation orchestration (staggered page load, split-flap departure-board digit reveal, tear/drop transition, micro-interactions, ambient counter-notice texture, all gated by `prefers-reduced-motion`)
- `cb39b39` (waitlist page redesign — base) — queue-token counter ticket aesthetic, punched-spine card, real token number from DB with digit-roll animation, API returns true count

**Earlier in this session (org migration & setup):**

- `27840ac` (landing page redesign) — notebook-cover hero, margin rules, timetable-style feature cards, interactive bunk-calculator widget, perforation CSS utilities
- `42d5787` (waitlist page redesign — original) — enrollment-form aesthetic, stream picker, perforated dividers, Student ID card success state
- Added `.github/CODEOWNERS` (folder → owner mappings, informational)
- Added `.github/workflows/auto-assign.yml` (auto-assigns new issues to author)
- Created 6 long-lived branches: `frontend`, `backend`, `ai`, `database`, `mobile-native`, `android-native`
- Created 3 GitHub Projects: Bug Tracker, Feature Tracker, Sprint Roadmap
- Migrated 19 bugs, 39 features, 38 sprint tasks from `docs/project-space/` into GitHub Issues/Projects
- Logo work delegated to subagent (in progress, not yet committed)

**Prior session (rebrand):** `548fe0f`–`f9068b6` (all 7 phases) + tracker syncs through `43b49a0`.

---

## CHANGED — This session (2026-07-14)

**App icon/favicon swap** (new):

- **App icon/favicon** (`2256255`): user flagged the browser tab icon looked like the Vercel logo — actually the old indigo (`#3525cd`) mark rendering dark/indistinct at 16px. Reference logo was a 122×126px screenshot, too low-res to use directly, so rebuilt as a vector: sampled color (`#C97254`, terracotta) and shape, reused the existing rounded-square + top-notch mask technique, bold symmetric white "V" stroke. Updated `frontend/src/app/icon.svg` + `frontend/public/icons/icon.svg`, regenerated `frontend/src/app/favicon.ico` (16×16 + 32×32). In-app primary theme color (`#3525cd`) untouched — scoped to the standalone logo mark only.

**Waitlist redesign final phase — animation orchestration + searchable college picker + universities expansion** (new):

- **Universities registry** (`0b0da9c`): expanded from 20 to 65. Deep Karnataka coverage (13 colleges: RVCE, PES, BMSCE, MSRIT, NITK Surathkal, IIIT Bangalore, VTU, Bangalore University, Christ, Jain, Mangalore University, Yenepoya, MITE) + nationwide spread (filled all zero-coverage states: Kerala, Gujarat, Punjab, Odisha, Assam, Jharkhand, Uttarakhand, Andhra Pradesh, Goa, Chhattisgarh, J&K) + missing IITs/NITs (Kharagpur, Roorkee, Guwahati, BHU Varanasi, Hyderabad, Patna, Warangal, Rourkela, Calicut, MNIT Jaipur, MANIT Bhopal). Seeded via `npm run db:seed`, verified all 65 resolving through `/api/universities`.

- **Searchable college dropdown** (`4734916`): replaced free-text college field with `ComboBox` picker over `/api/universities`. Shows top matches on focus, filters as you type, falls back to free text if registry offline. Same pattern as onboarding wizard. Verified: `eslint` + `tsc --noEmit` clean; tested against expanded 65-university registry.

- **Waitlist animation orchestration** (`0477000`): full animation layer built on the queue-token aesthetic (previous commit). Staggered page-load sequence, split-flap departure-board digit reveal (bus-stand counter style) replacing the single slot-machine roll, tear/drop transition at issue moment with punched-chad scatter, micro-interactions on stream picker + input fields. Own ambient texture (scrolling counter-notice ticker + window glow) distinct from auth pages' ink-particle motif. All animations gated by `prefers-reduced-motion` in CSS and JS-timed sequences. Token number remains real `waitlistEntry` count. Verified: `eslint` + `tsc --noEmit` clean; tested animation respect for reduced-motion flag.

**Base waitlist redesign** (from earlier this session):

- Waitlist page (`cb39b39`): completely redesigned from the enrollment-form treatment into a queue-token counter ticket. Signature element: a punched ticket-booklet spine along the left edge of the form card. On successful submission, the modal shows a real token number (the actual `prisma.waitlistEntry.count()` at signup time) with a brief digit-roll reveal animation that respects `prefers-reduced-motion`. API response now includes the genuine token count. Verified: `eslint` and `tsc --noEmit` clean; full curl test against real Supabase DB. Deployed via manual `vercel deploy --prod` → `dpl_28PeoJJKdycNTfJdr8zkra18EAbw`, confirmed live at https://vespor.app/waitlist.

**Earlier in this session (GitHub org migration, other redesigns, auth fixes)**:

**GitHub organization migration** (`devcnisham` → `gaphatch-com/`):

- Created new org `gaphatch-com` with profile (Gaphatch, Tuenx, nisham@gaphatch.com, India).
- Invited 4 collaborators (all invites **pending** acceptance as of EOD).
- Transferred repo `devcnisham/vespor` → `gaphatch-com/vespor.app`.
- Local git remote updated to `https://github.com/gaphatch-com/vespor.app.git`.
- Added `.github/CODEOWNERS`, `.github/workflows/auto-assign.yml`, and 6 long-lived branches for team workflow.
- Created 3 GitHub Projects and migrated all bugs/features/tasks from `docs/project-space/` into them.

**Vercel integration broken** (not fixed, flagged for user):

- GitHub App lost connection during org transfer. Auto-deploy stopped at commit `810cf02` (Jul 11).
- Workaround deployed commits `27840ac` + `42d5787` + `cb39b39` via `vercel deploy --prod`.
- User must reconnect GitHub App in Vercel settings.

**Product work**:

- Landing page (`27840ac`): redesigned with Indian-academic aesthetic — notebook-cover hero, rust-colored margin rule, subject-code feature tiles, Student ID pricing cards, margin-note testimonials, interactive bunk-calculator widget in hero. Deployed.
- Waitlist page redesign superseded (`42d5787` → `cb39b39`): original was enrollment form with stream picker + perforated dividers + Student ID success state; new version is queue-token counter ticket with punched spine + real token number + digit-roll animation.
- Logo/LogoMark components (`9232281`): new ticket-stub tile design with punch-notch + hand-drawn pen-stroke V; replaces placeholder "V" square across ~11 files (dashboard, sidebar, navbar, email headers, etc.). Also fixed stale pre-rebrand "S" icon in `icon.svg` and `admin-sidebar.tsx`, regenerated multi-res favicon. Deployed.
- Auth pages redesign (`f99d646`): themed Clerk sign-in/sign-up via CSS-variable-backed `clerk-appearance.ts` (auto-adapts light/dark) + admit-card-style page wrappers for both pages. Deployed.

**Known gaps**:

- Branch protection on `main` — not possible on GitHub Free plan (needs Pro).
- 3 org member-privilege toggles silently refuse to change via API (members can delete repos, change visibility, invite outside collaborators) — stayed on Free plan.

See `workupdate.md` for full dated log and commit-by-commit appendix.

---

## FAILED ATTEMPTS / THINGS TO KNOW

**This session:**

- Logo subagent work is still in progress — do not assume it's committed/done until reviewed.
- Vercel GitHub App reconnection is critical. Do not push to `main` expecting auto-deploy until this is fixed; use the manual `vercel deploy --prod` workaround instead.

**Historical notes from the rebrand session:**

- BUG-018 fix took 3 attempts; see `workupdate.md` for details.
- Two Phase 6 subagents initially returned "waiting on a background build" instead of actual build output — when delegating build verification, insist on the real pass/fail result.
- The Phase 5 docs sweep missed updating `mobile-native/.gitignore` for the renamed Xcode project — manually caught before commit.
