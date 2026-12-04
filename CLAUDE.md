# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## ⚠️ Critical: build location

This project builds at **`/Users/nishhaamm/Desktop/projects/vespor`** (local SSD) — the only live checkout. It is **not** built from the SMB share `/Volumes/os-projects/open-project/vespor`: npm/Next.js time out and corrupt `node_modules` over that network mount, and that copy is an abandoned backup. (An earlier revision of this file named `/Users/nishhaamm/projects/vespor`; that path does not exist — corrected 2026-07-27.)

## What Vespor is

An "academic second brain" web app for college students (India-first): subjects, notes, tasks, a timetable and attendance + **bunk calculator**; the codebase also holds files, AI study tools, a community library and bots. **Web app beta: 1 January 2027 · mobile app: 31 January 2027** (set 2026-12-04; the date is fixed, scope is cut first). The web beta has no file upload, AI study tools, payments, community/study groups, bots, marks/GPA import, voice, OCR, PYQ, daily digest or native apps; cut features are hidden, not deleted. The public site shows no launch date (`LAUNCH_DATE` in `frontend/src/features/marketing/marketing.ts` is `null`).

- **Source of truth for scope:** `docs/Vespor_PRD_WebBeta.md` + `docs/Vespor_TRD_WebBeta.md` for the current release; they narrow `docs/Vespor_PRD_BetaV1.md` and the sprint PRDs. If it's not in scope there, it's not in the web beta.
- **How we build it (roadmap, agents, skills, service setup, risks, live task checklist):** `docs/BUILD_PLAN.md`. Keep this updated as days complete.
- **Lifecycle docs (problem → build → launch → after):** `docs/lifecycle/` (index at `docs/lifecycle/README.md`) — narrative "why/what/how/after" layer across 5 phases. Scope authority remains the PRD; keep the as-built/status docs in sync as work lands.

## Tech stack (locked)

Next.js 15 (App Router, TS, React 19, `src-dir`, `@/*`) · Supabase (Postgres + pgvector + Storage) · Prisma · **Clerk v6** · DeepSeek (AI, OpenAI-compatible chat API) · Stripe + Razorpay · Resend · WhatsApp Cloud API · Vercel · PostHog · Sentry · shadcn/ui (new-york) + Tailwind 4 · Zustand · TanStack Query · TipTap · Zod · sonner (toasts).

## Repo structure (npm workspaces monorepo)

```
frontend/         Next.js app — the actual product. src/app (19 pages + 124 API route files as of 2026-12-04),
                  src/features/* (feature folders: components/ + hooks/ per domain),
                  src/components, src/hooks, src/lib, src/store, src/types, src/middleware.ts
backend/          Express scaffold — routes are meant to migrate here from frontend/src/app/api
                  incrementally; currently almost empty, everything still runs on Next.js API routes
database/         Prisma — prisma/schema.prisma (82 models, 29 enums), migrations/, seed,
                  rls.sql, storage.sql.
                  Exported as @vespor/database so frontend/ and backend/ share one client
ai/               Placeholder for AI logic shared across services — currently thin;
                  the actual AI client lives in frontend/src/lib/ai/client.ts
mobile-native/    Legacy SwiftUI iOS app (core parity, superseded) — kept side-by-side,
                  untouched
ios-native/       THE iOS app — SwiftUI + XcodeGen rebuild (2026-08-17), all features,
                  talks to the frontend/ API with the native Clerk iOS SDK
android-native/   THE Android app — Kotlin/Compose, rebuilt in place 2026-08-17
                  mirroring the iOS spec, native Clerk Android SDK. Build with
                  JDK 21 (Android Studio JBR) — system JDK 25 breaks Gradle 8.11:
                  JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home" ./gradlew assembleDebug
docs/             PRDs, sprint specs, BUILD_PLAN.md, project-space/ (live trackers)
```

`frontend/src/features/*` is the feature-folder layout: each feature owns its `components/` and `hooks/` (per-folder map: `CODEBASE_MAP.md`).

One `npm install` at the repo root installs all four npm workspaces. **DB schema is canonical in `database/prisma/schema.prisma`** — after editing it, run `npm run sync:schema` to copy it into `frontend/prisma/` (the frontend build needs its own local copy to run `prisma generate`). CI fails if the two copies differ.

**Schema changes go through Prisma Migrate — `db push` is retired.** The project was baselined onto a migration history on 2026-07-21 (`0_init` + `0_init_rls`); see `docs/MIGRATION_ADOPTION_PLAN.md`. Edit `schema.prisma` → `npm run db:migrate` (needs a local shadow DB, §4.2 of that doc: PG17 + pgvector on port 5433) → `npm run sync:schema` → commit the generated migration. CI runs a drift gate that fails any PR whose schema isn't covered by a migration. The old `db:push`/`db:reset` scripts are renamed `danger:db:push`/`danger:db:reset` because both point at `.env.local`, which is **production** — `db push` desyncs the migration history and `migrate reset` drops every table and all user data.

**RLS is applied by migration, and enumerates rather than lists.** `database/prisma/rls.sql` used to carry a hardcoded table array that fell 6 tables behind the schema; it now loops over `pg_tables` and ends with a guard that raises if any public table escaped RLS. Adding a model therefore needs no RLS bookkeeping.

## Commands

Run from the repo root — root scripts delegate into the `frontend` workspace:

```bash
npm run dev          # frontend dev server (localhost:3000)
npm run build        # frontend production build (prisma generate && next build; also type-checks)
npm run lint         # eslint (next/core-web-vitals + next/typescript + prettier)
npm run format       # prettier --write .
npm run sync:schema  # copy database/prisma/schema.prisma → frontend/prisma/schema.prisma
npm run db:studio    # Prisma Studio (needs Supabase env vars)
npm run db:migrate   # prisma migrate dev — the ONLY way to change the schema
npm run db:status    # is the DB up to date with prisma/migrations?
npm run db:diff      # drift check: does the live DB match schema.prisma?
npm run db:deploy    # prisma migrate deploy — applies migrations to prod
npm run db:seed      # seed the 6 system grade scales; db:seed:demo seeds a demo account
                     # (universities are NO LONGER seeded — students type their college,
                     #  and rows are created on first use. See DEC-037)
```

The frontend has a **Vitest unit test suite** (`npm run test -w frontend`) — CI (`.github/workflows/ci.yml`) instead runs `npm run lint`, `tsc --noEmit` for `frontend/` and `backend/`, `prisma validate`, `npm run build`, and a report-only `npm audit`. Treat those as the correctness bar for a change: lint + build + `prisma validate` clean.

Key files: `frontend/src/lib/utils.ts` (`cn()`), `frontend/src/lib/integrations/supabase.ts` (browser client), `frontend/src/lib/integrations/supabase-server.ts` (admin factory, service-role key — never import client-side), `frontend/src/lib/auth/api-auth.ts` (auth + user cache, see below), `frontend/src/lib/auth/rate-limit.ts`, `frontend/src/middleware.ts`, `frontend/src/store/app-store.ts`, `frontend/src/components/layout/providers.tsx` (Clerk guarded + Query + Theme + Toaster), `frontend/src/types/index.ts`.

## Architecture — things that span multiple files

**Every API route follows the same recipe** (see any file under `frontend/src/app/api/*/route.ts` for the pattern): guard on `serviceConfigured()` → resolve the user via `getCurrentUserId()`/`getOrCreateCurrentUser()` from `lib/auth/api-auth.ts` → `checkRateLimit()` from `lib/auth/rate-limit.ts` against a named tier in `RATE_LIMITS` → validate the body with a `.strict()` Zod schema (rejects unknown fields) → Prisma query **scoped to that `userId`**. New routes should match this shape rather than inventing a new one.

**Authorization is enforced in route handlers, not the database.** Auth is Clerk (authentication only). Prisma connects over `DIRECT_URL` (the `postgres` role), which **bypasses Postgres RLS** — `database/prisma/rls.sql` is defense-in-depth for the Supabase anon/public key, not the actual authorization boundary. This means every route handler must filter by the current user's id itself; forgetting to do so is a real IDOR, not something the DB will catch. This is the first thing to check when reviewing a new route or reasoning about a data-exposure bug.

**Clerk auth is cached in-process.** `lib/auth/api-auth.ts` maintains a 5-minute in-memory `Map` (`clerkId → {id, plan, email, name}`) so most requests skip the DB user lookup entirely (see the comment block in that file). `lib/auth/rate-limit.ts` uses the same Map+TTL bucket pattern for a fixed-window limiter. Both are per-serverless-instance, not distributed — fine at current scale, but not a cross-instance guarantee; note this if debugging rate-limit or stale-auth-state issues under multiple concurrent instances.

**Every optional service is "guarded"** — written to build and run before its keys exist, and to no-op or return 503 once called without them. The convention is an `xConfigured()` check (`serviceConfigured()`, `aiConfigured()`, `adminConfigured()`, etc.) at the top of anything that uses Clerk, Supabase, DeepSeek, Stripe, Razorpay, WhatsApp, Resend, Sentry, or PostHog. New integrations should follow the same pattern rather than throwing at import time.

**AI is one swappable client, not a provider-specific SDK.** `frontend/src/lib/ai/client.ts` (name is historical) calls **DeepSeek** (DEC-016 — it was Groq before that) via a plain `fetch`. **The live model is `deepseek-v4-flash`, not `deepseek-chat`**: `MODEL` is `process.env.DEEPSEEK_MODEL || "deepseek-chat"`, and `.env.local` sets `DEEPSEEK_MODEL=deepseek-v4-flash`, so the hardcoded name is only the fallback. Docs quoting `deepseek-chat` as the running model are describing the default, not production. in the OpenAI chat-completions format, with a 45s `AbortSignal` timeout so a hung upstream fails fast instead of riding the ~300s serverless limit. Swapping providers is changing `ENDPOINT` + `MODEL` + the auth env var in that one file — the request/response shape doesn't need to change for any OpenAI-compatible provider.

**Two separate limiting systems — don't conflate them:** `lib/auth/plan-gate.ts` holds structural Free-vs-Pro entitlements (max subjects, storage bytes, community upload, WhatsApp access). `lib/ai/ai-rate-limit.ts` holds the AI-specific daily generation cap. `lib/auth/rate-limit.ts` is the general per-route request-burst limiter (`RATE_LIMITS.read/write/ai/upload/...`). A single AI route uses all three: rate limit (burst), AI daily cap (plan-based quota), and Zod validation.

**Student "stream" (persona) drives three things from one enum.** `StudentStream` (`ENGINEERING`/`MEDICAL`/`COMMERCE`/`OTHER`, Prisma enum) selects: (1) an AI system-prompt persona line (`lib/ai/stream-persona.ts`), (2) the community-library filter/badge, (3) onboarding's stream-selection step. `null` (a profile predating the streams feature) is always treated as `OTHER` — generic behavior, no persona line. `COMMERCE` exists in the schema but is reserved/deferred — don't build Commerce-specific features against it without checking the PRD.

**Attendance counting has exactly one implementation — `lib/attendance/bunk-calculator.ts`.** `countSessions()` holds the rules and everything reporting attendance must go through it: `PRESENT`/`LATE`/`EXCUSED` count toward attended _and_ total; `ABSENT` counts toward total only; `sessionStatus: CANCELLED` counts toward neither; **`status: null` (unmarked) counts toward neither** — unmarked is _unknown_, never an absence. `summarize()` adds the status bands (`critical` below the requirement, `caution` within +5, else `safe`) and `marginSentence()` states it in words, because colour alone is invisible to a screen reader. `percentage` is `null`, not `0`, before any class has been held. Rows are materialised from `ClassSlot` lazily on read by `lib/attendance/sessions.ts` (idempotent via `@@unique([userId, slotId, date])`), so there is no session cron. See DEC-030/031.

**GPA reads published results only.** `SubjectResult` is the sole input to CGPA — never derived from `Assessment` rows, because moderation and curves mean the published grade routinely differs from the arithmetic. `creditsSnapshot` is frozen at grade entry, so editing a subject's credits cannot rewrite a past GPA. Marks pool-then-scale within a category (`features/marks/marks.ts`), and a subject's total stays `null` until _both_ internal and external are graded. See DEC-032/033.

**The digest cron is hourly, not nightly.** `/api/cron/digest` runs `0 * * * *` and asks each user whether _their_ local clock reads their `digestTime` hour — one schedule, every timezone. Idempotency is the user's **local** date in `NotificationPref.lastSentOn`. Empty briefings are suppressed on purpose. One payload from `lib/notifications/digest.ts`, three renders in `lib/notifications/digest-render.ts` (email/text/push) plus the `/digest` screen, so all four agree. **User-authored text in email must go through `escapeHtml()` from `lib/notifications/email.ts`.** See DEC-035.

**Admin auth is a Clerk email allowlist, not a separate password system.** `lib/auth/admin-auth.ts` checks the signed-in Clerk user's _verified_ email against `ADMIN_EMAILS` (comma-separated env var) — no admin password, no separate session.

**Pre-launch gating:** middleware applies the launch gate (`LAUNCH_GATE`, on unless `off`; only `ADMIN_EMAILS` and `BETA_EMAILS` pass), and `next.config.mjs` redirects `/sign-up` to `/waitlist` and `/onboarding` to `/launching-soon` outside development. `lib/beta-scope.ts` returns 403 `not_in_beta` for AI and upload routes unless `NEXT_PUBLIC_FILES_AND_AI=true`.

**App Router layout:** `(auth)` (sign-in/up), `(marketing)` (public pages), `admin/(panel)` (allowlist-gated), `onboarding` and `workspace` (signed-in web app).

## Conventions

- **Prettier:** no semicolons, double quotes, 2-space, `trailingComma: es5`. Match this in all code.
- **Design tokens:** use semantic Tailwind classes mapped to CSS vars — `bg-primary`, `bg-secondary`, `bg-tertiary`, `bg-surface`, `text-muted-foreground`, `border-border`. **Don't hardcode hex, and don't trust hex values quoted in docs** — `frontend/src/app/globals.css` is the only source of truth. The palette is a warm burnt-orange identity ("Ember", evolved into "v2"), _not_ the indigo this file used to claim.
- **Two palettes exist, deliberately.** `:root`/`.dark` in `globals.css` = the authenticated app (light + dark, theme toggle works). `.v2-landing` = a scoped, **dark-locked** block used by the marketing/public pages and mirrored by both native apps (`mobile-native/…/Theme.swift`, `android-native/…/core/Theme.kt`). Changing brand color means changing all four places, and the natives hardcode hex because they can't read CSS vars.
- **Contrast constraint on the v2 orange:** `#E87A45` has luminance ~0.315, so white text on it is 2.88:1 — it fails WCAG AA and must be paired with near-black ink (`--primary-foreground`), which is why the dark and light modes use different lightness values. See DEC-027 before retuning `--primary`.
- **Fonts:** `font-display` = Bricolage Grotesque (headings/numbers), `font-sans` = Hanken Grotesk (body), plus Instrument Serif for italic accent words — all via `next/font`. (DEC-026 rebrand; this file used to claim Manrope/Inter.)
- **shadcn components:** add with `npx shadcn@2 add <name>`. Components live in `frontend/src/components/ui` and are themed via the CSS vars — don't edit them to restyle; change the tokens.
- **Env:** secrets in `frontend/.env.local` (gitignored); template in `frontend/.env.example`. Providers/clients are written to no-op or guard until keys exist (see Architecture above), so the app builds before services are connected.

## Services / keys

**Connected:** Supabase, Clerk (dev instance), DeepSeek (AI). **Not yet connected:** Stripe, Razorpay, WhatsApp Cloud API, Resend, Sentry, PostHog — code for all of these is built and guarded/no-op until keys land. Setup walkthroughs are in `docs/BUILD_PLAN.md §5`, ordered by the day each is needed. WhatsApp + Razorpay have slow approval — start those early.

## Quality gates

Per `docs/BUILD_PLAN.md`, run an **Adversarial Review** (`/code-review` high|ultra + `/security-review`) at the end of every sprint and before the production deploy. Focus areas: auth gaps, RLS/IDOR (one user reading another's data — see the authorization note above), webhook signature verification, `NEXT_PUBLIC_` secret leaks, AI rate-limit bypass.

## Status

> **Note (2026-12-04):** the old `(dashboard)` web app was retired (`d999e15`, 2026-10-01); the signed-in web surface is now `app/workspace` + `features/workspace`. Web onboarding (#252) and hiding file upload and AI (#250) are merged; current state is in `docs/PROJECT_STATUS.md`. Older sections below are history. Study group joining returns 403 until invites exist (#242). Browser smoke tests: `npm run test:e2e -w frontend`.

> **Session note (2026-07-28):** diffed this codebase against `vespor-v1` and closed the gaps the port had left, on branch **`feat/onboarding-setup-and-v1-parity`**. **Onboarding now provisions the account** — 5 → 9 steps (grading scale + attendance rule, term, subjects, timetable), with `/api/onboarding/complete` creating the Semester + Subjects + ClassSlots in one transaction, guarded so a re-run can't duplicate. **Colleges are typed, not picked**: the 65 seeded universities are gone from `seed.ts`, rows are created on first use (case-insensitive match), and `universityName` — previously accepted and silently discarded — is finally read. Also: manual attendance carry-over is writable at last, and classes + assessments are back on the planner and dashboard. **Walked it in a real browser** (Playwright + Chromium, scratch Postgres on :5433): 9 steps, 0 errors, 7 attendance sessions auto-materialised. That run found two defects reading never would have: `getOrCreateCurrentUser()` 500'd on first login (Prisma `upsert` is SELECT-then-INSERT, so concurrent first-hits raced to P2002), and `marginSentence()` told every student they had no attendance requirement. ⚠️ **Deliberately not done:** the 65 university rows are still in **production** (deleting them blanks `universityId` on existing profiles + community files — founder call). ⚠️ **`middleware.ts` redirects every signed-in non-`ADMIN_EMAILS` user to `/launching-soon`**, so onboarding is unreachable in prod until launch day. ⚠️ Sign-up itself is still unverified by machine — Clerk's Turnstile can't be cleared headlessly, so the walkthrough entered via a Backend-API sign-in ticket. Decisions DEC-037/038; bugs BUG-034…040.

> **Session note (2026-07-27):** ported the **`vespor-v1` rethink** into this codebase, merged (**#152** `15eb836`), reviewed, fixed (**#154** `302c4a5` — four defects, incl. a silent attendance-counting bug), and **deployed to production**. Landed live: **marks & GPA** (`/marks`, 7 models, multi-country grade scales, two-phase CSV import), **session-backed attendance** (unmarked ≠ absent, tick strip, catch-up), **digest v2** (`/digest`, prefs in settings), **⌘K search**. Migrations `20260727090000_*` + `20260727090100_rls_refresh` are **applied and seeded on prod** (verified: 59 tables, RLS 59/59, 6 grade scales, `db:diff` clean, 156 existing attendance rows intact) — **do not re-run them**. ⚠️ **The digest cron is scheduled DAILY (`30 1 * * *` = 07:00 IST), not hourly as DEC-035 specifies** — Vercel's Hobby plan refuses sub-daily crons and the refusal fails the whole deploy (#155); restore `0 * * * *` on Pro, or drive the endpoint from an external hourly scheduler. Academic until Resend/FCM keys exist. ⚠️ **Nothing has been exercised against a running app** — no test suite, walkthrough still undone. Provenance: `docs/v1-rethink/README.md`; decisions DEC-029…036; bugs BUG-027…033.

> **Session note (2026-07-14 PM):** the "blank sign-in on vespor.app" was a **broken CSP** in `next.config.mjs` (`script-src ... 'strict-dynamic' 'nonce-'` with an empty static nonce blocked ClerkJS + all hydration), NOT the dev Clerk instance — the dev instance works fine on the custom domain. Fixed + added `img.clerk.com` to `img-src`. Also: public-site redesign (admit-card auth, `/features` with live demos, `/news`, `/privacy`, `/terms`, shared glass `SiteHeader`/`SiteFooter`, working theme toggle, darker `--primary 14 68% 46%`, mobile overflow fix). All **merged to `main`** (HEAD `92015f6`, incl. deps bump #143) and live — `main` == prod. Then **started the authenticated app/dashboard redesign** (calm elevation, student pages only): shared `.glass` shell + a new `PageHeader` on 9 of 14 pages — IN PROGRESS (detail/editor pages + card reference tags + visual verification remain; user not signed in yet). `docs/CLERK_PRODUCTION_SETUP.md` is stale (wrong premise). Full writeup: `summarizechat.md`; app-redesign plan: `docs/APP_REDESIGN_PLAN.md`. Vercel auto-deploy still broken → `vercel deploy --prod`.

**Live:** https://vespor.app (primary; `scholr-in.vercel.app` and `scholr-phi-opal.vercel.app` also serve as Vercel-generated aliases. Vercel project **`vespor`** (renamed from `scholr`; same projectId — `.vercel/project.json` carried the stale name until 2026-07-27). **Git auto-deploy does not fire** — deploy with `vercel deploy --prod`). `vespor.app` is the only domain in use — the `scholr.ed.co` custom domain plan was dropped (2026-07-14, `vespor.app` is enough). Auth is the **dev Clerk instance** for the MVP (works fine on the prod domain; production Clerk deferred to Beta). AI runs on **DeepSeek**. Full state: `docs/project-space/`.

- ✅ Monorepo (npm workspaces): `frontend/` (Next.js) · `backend/` (Express scaffold) · `database/` (Prisma) · `ai/`.
- ✅ **Supabase connected** (project `jhzlyipurjooqclnlijk`): 82 models in the schema + pgvector + RLS on all + storage + 6 system grade scales. (Prod also still holds the 65 universities seeded before DEC-037; the seed no longer creates them and new rows come from what students type.)
- ✅ Auth (Clerk, dev instance) wired end-to-end and verified in prod; onboarding + app shell, dashboard, subjects/notes/files/tasks, attendance + bunk calculator, AI suite, community, admin dashboard, student streams — all built & deployed.
- ✅ **Mobile is native-only.** The Capacitor WebView app (`mobile/`) was removed Jul 9 — **native SwiftUI iOS** (`mobile-native/`) and **native Kotlin/Compose Android** (`android-native/`) are the mobile path, both built and committed, core-surface parity (Dashboard, Subjects, Attendance+bunk, Tasks, Notes, Settings).
- ✅ **Security hardening:** rate limiting (every API route file except `admin/me`, checked 2026-12-03) + Zod `.strict()` validation; CI runs lint, `tsc --noEmit`, `prisma validate`, build, and a report-only `npm audit` on every push/PR. CodeQL is wired but can't run on this private repo without a GitHub Advanced Security plan upgrade (not a merge blocker — there's also no branch protection on `main` at this plan tier).
- ✅ All 4 `github_actions` Dependabot PRs merged — workflows are on current `actions/checkout`, `actions/setup-node`, `codeql-action`, `gitleaks-action`.
- ⏳ **Next: Stripe/Razorpay/WhatsApp/Resend/Sentry/PostHog keys** (all guarded, code-complete), then production Clerk + custom domain for Beta.
- Live tracking: `docs/project-space/` (see `master-overview.md`); day-by-day history: `docs/EXECUTION_PLAN.md`; complete commit-by-commit ledger: `workupdate.md` (repo root); daily-scoped: `updates/todayworkupdate.md`, `updates/yesterdayworkupdate.md`, `updates/tomorrowworkupdate.md` (auto-reset daily at 00:00 IST via GitHub Actions).
