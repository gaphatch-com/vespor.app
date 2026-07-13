# Task Tracker

What's done, what's in progress, what's left — grouped by milestone. Detailed feature history is in [`FEATURES.md`](./FEATURES.md); this is the actionable board.

**Status:** ⬜ To do · 🔄 Doing · 👀 Review · ✅ Done · ⛔ Blocked
_Last updated: 2026-07-10._

---

## ✅ Done

- ✅ Monorepo scaffold (Next.js 14, TS, Tailwind, shadcn, CI) — Sprint 1
- ✅ Supabase connected: 44 tables + pgvector + RLS + storage + 20 universities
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
- ✅ **Favicon regenerated** (Jul 14, `c0e504d`) — old/corrupted `favicon.ico` replaced with fresh render from `icon.svg` via sharp + `icon.svg` added to `src/app/` for modern-browser SVG favicons + explicit `icons` metadata in layout (deployed).
- ✅ **Landing page redesigned** (Jul 14, `27840ac`) — notebook-cover hero, margin rule, subject-code feature tiles, student-ID pricing, margin-note testimonials, real interactive bunk-calculator widget (deployed).
- ✅ **Waitlist page redesigned** (Jul 14, `42d5787`) — enrollment-form aesthetic, stream picker, perforated dividers, Student ID card success state (deployed).
- ✅ **GitHub org migration** (Jul 14) — `devcnisham` → `gaphatch-com/vespor.app`, 4 collaborators invited, `.github/CODEOWNERS` + `.github/workflows/auto-assign.yml`, 6 long-lived branches, 3 GitHub Projects, all issues/features/tasks migrated.

## 🔴 To do — before MVP (2026-07-06)

- ⛔ **AI: [DONE] Groq live** — was the blocker; now working. _(Monitor free-tier reliability.)_
- ✅ **Full authenticated E2E re-run** — 10/10 on prod (Jul 6), AI live
- ✅ Live on **vespor-in.vercel.app** (dev Clerk — fine for MVP)
- ⬜ **Demo video + one-pager**
- ⬜ **Decide waitlist vs open sign-up** for launch day (`NEXT_PUBLIC_WAITLIST_MODE`)
- ↪ Production Clerk + `CLERK_WEBHOOK_SECRET` → **moved to Beta** (needs custom domain)

## 🟡 To do — before Beta (2026-08-01)

- ⬜ **Production Clerk instance + custom domain `vespor.ed.co`** — DNS `A vespor → 76.76.21.21`, Clerk prod instance, `pk_live`/`sk_live`, `CLERK_WEBHOOK_SECRET`
- ⬜ **Razorpay** — start account/KYC application (slow approval) → keys + webhook
- ⬜ **WhatsApp Cloud API** — start Meta Business verification (slow) → keys; confirm DB `verifyCode` fields
- ⬜ **Resend** — key + verified domain + `CRON_SECRET` + `vercel.json` cron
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
- ⬜ Telegram bot · gamification
- ⬜ Housekeeping: rebase + merge Dependabot #45 (minor-and-patch group, 14 updates) — GH-Actions bumps (#1–#4) already merged
- ⬜ Wire `mobile-native/Vespor/Support/DataStore.swift` into views, or delete it (currently unused)
- ⬜ Native mobile feature parity: AI tools, community, billing, WhatsApp on both `mobile-native/` + `android-native/`
- ⬜ Native mobile store submission (App Store / Play Store) — signing, listings, review

---

_Source: `master-overview.md` §8–§9 + `../EXECUTION_PLAN.md`. When a task moves, update it here **and** the relevant `areas/` file._
