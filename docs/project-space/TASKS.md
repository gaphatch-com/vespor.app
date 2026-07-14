# Task Tracker

What's done, what's in progress, what's left — grouped by milestone. Detailed feature history is in [`FEATURES.md`](./FEATURES.md); this is the actionable board.

**Status:** ⬜ To do · 🔄 Doing · 👀 Review · ✅ Done · ⛔ Blocked
_Last updated: 2026-07-14._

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
- ⬜ **WhatsApp Cloud API** — start Meta Business verification (slow) → keys; confirm DB `verifyCode` fields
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
- ⬜ Housekeeping: rebase + merge Dependabot #45 (minor-and-patch group, 14 updates) — GH-Actions bumps (#1–#4) already merged
- ✅ **Wired `DataStore.swift` into the iOS app** (Jul 14) — replaced the 5 per-view ViewModels + `SessionStore` with the shared `DataStore` (owned by `MainTabView`, injected via `.environment`, `prefetchAll()` on sign-in for instant tab-switches + optimistic mutations + SWR caching). Added `LoadState` projections so views were near drop-in. Attendance tab now derives each bunk verdict locally from prefetched data (dropped the per-tab `/api/attendance/summary` call). Deleted `SubjectsViewModel.swift`, `TasksViewModel.swift`, `AttendanceViewModel.swift`; regenerated the Xcode project; **`xcodebuild` BUILD SUCCEEDED** on the iOS 26 Simulator SDK.
- ⬜ Native mobile feature parity: AI tools, community, billing, WhatsApp on both `mobile-native/` + `android-native/`
- ⬜ Native mobile store submission (App Store / Play Store) — signing, listings, review

---

_Source: `master-overview.md` §8–§9 + `../EXECUTION_PLAN.md`. When a task moves, update it here **and** the relevant `areas/` file._
