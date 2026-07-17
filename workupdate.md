<style>
  @media print {
    @page { size: A4 landscape; margin: 12mm; }
    body { font-size: 9.5pt; }
    h1 { font-size: 16pt; }
    h2, h3 { font-size: 12pt; page-break-before: auto; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; page-break-inside: auto; }
    tr { page-break-inside: avoid; page-break-after: auto; }
    th, td { border: 1px solid #999; padding: 4px 6px; text-align: left; vertical-align: top; font-size: 8.5pt; word-wrap: break-word; overflow-wrap: break-word; white-space: normal; }
    blockquote { font-size: 8.5pt; }
  }
</style>

# Vespor — Work Update Log (for the Ops Google Sheet)

**Every unit of work done on this project, organized by date first** — the
main structure Sumayya asked for, so entries can be worked through
chronologically instead of jumping between topic tabs. Covers the full
history: 2026-06-28 (`4b6ab14`, the very first commit) through 2026-07-14
(today, in progress).

> **📄 PDF note:** print/export in landscape — an embedded print stylesheet
> above requests it automatically in renderers that honor it (browser
> print-to-PDF, VS Code preview, Typora); set it manually otherwise.

> **🗺️ File map**: Project Status Snapshot (where things stand right now) → Open Issues (what's not done yet) → Bug Registry (all 19) → Feature Registry → Decision Log → Risk Register → Roadmap → Launch Checklist (go/no-go gates) → Testing & Review Checklists (QA script + PR review bar) → Feedback Log → Glossary → Team → Repo Structure (what's where, and when it was created) → **Work Log — by Date** (the history, main section) → Vercel Deployment History → Appendix (commit-by-commit detail).

> **📋 For Sumayya — how to use this file**
> 1. **Each date below is one block.** Copy a whole day's table straight into your Google Sheet — either as its own tab per day, or (recommended) all appended into **one continuous sheet** with the date typed once per row so you can sort/filter across the whole history. The date is the section heading, not a table column, so add it back in when you paste if you go the one-sheet route.
> 2. **Column meaning:**
>    - **Time** — when that day it happened (24h, local) — or "(this session)" for same-day work logged without a precise clock time.
>    - **Category** — short tag (Foundation/Setup, Web Feature, AI, Billing, Community, WhatsApp, Email/Monitoring, Admin, Streams, Database, Performance, Mobile (Capacitor/iOS/Android), Bug Fix, CI/DevOps, Docs/Decisions, Security). This is the column to sort/filter by if you want a topic view instead of a date view — Sheets does this better than pre-splitting the file into 17 tabs would.
>    - **What (Added/Changed/Fixed/Removed)** — the one-line summary; the bold tag says which of the four it was.
>    - **Where** — which part of the product/repo.
>    - **Why** — the reason it happened.
>    - **Ref** — the git commit hash (and PR number if one exists) — look up exact detail (push time, review status, full file list) in the **Appendix** at the bottom by matching this hash.
> 3. **Who did it?** Not a column, to save width — **virtually every row is Mohammad Nisham (founder) pair-programmed with Claude** (AI pair-programmer; model version varied by session — Opus 4.8, Fable 5, Sonnet 5). Assume that unless a row says otherwise.
> 4. **Bug rows** carry their severity/status inline in the **What** cell (🔴 Blocker · 🟠 Major · 🟡 Minor / 🆕 Open · 🔧 In progress · ✅ Fixed · ↩️ Reopened) — same legend as `docs/team/sumayya/BUG_LOG.md` and `docs/project-space/BUGS.md`.
> 5. **This file must always match reality.** Every time anything is **added, changed, updated, or deleted** — a new row goes under today's date, the same day, before the session ends.
> 6. **Was it actually deployed, and did the deploy succeed?** Not tracked per-row above — see the **Vercel Deployment History** section (split into healthy / outage / recovery) right before the Appendix.

---

## Project Status Snapshot (as of 2026-07-17)

**A quick-orientation view** — everything below this point is history (what's been done); this section is "where things stand right now," so anyone opening the file cold doesn't have to read the whole ledger first. Update this section's numbers whenever they change, not just add rows below it.

| | |
|---|---|
| **Live URL** | https://vespor.app (primary; `vespor-in.vercel.app` is fallback). Latest deploy: `dpl_4uTfhD4BNHUU9YsSd2W7P8aqheeN` (2026-07-17, all routes 200) |
| **MVP** | ✅ Shipped 2026-07-06, verified 10/10 E2E on prod |
| **Beta V1** | 🎯 Target 2026-08-01 — blocked on the service keys below, not on code (everything's built + guarded) |
| **Current commit (local HEAD)** | `f38afc9` (redesign(landing): hero simplified — Join stack under buttons). In working tree (uncommitted): iOS-parity redesign Phase 1–2 (Warm Paper design system, 5 new schema models, 13 new API routes, 5 new pages, redesigned shell, new deps). Quality gates pending before commit. |
| **In working tree (WIP)** | Warm Paper design foundation (new tokens, Fraunces serif, capsule nav, page transitions), 5 new schema models (`StudySession`, `Module`, `Lesson`, `Formula`, `ClassSlot`), SRS flashcard fields, 13 new API routes (all userId-scoped + strict Zod), 5 new pages (Focus, Review, Timetable, Toolbox, Planner), dashboard heatmap + mastery rings, note checklists, AI chat entity-creation, 5 new deps. Schema already committed + db:push done; rest in working tree. Executes `docs/IOS_PARITY_REDESIGN_PLAN.md` Phases 1–2. **Not yet deployed.** Quality gates (lint/tsc/build/review) pending before commit. |
| **GitHub org** | `gaphatch-com/vespor.app` (transferred from `devcnisham/vespor` Jul 14) |
| **Auth** | Dev Clerk instance (`sincere-lab-40`, access locked to 2 people); production Clerk deferred to Beta |
| **AI provider** | DeepSeek (`deepseek-v4-flash`), `DEEPSEEK_API_KEY` set, global token budget capped, thinking mode disabled |
| **Scope note** | iOS-parity redesign is founder-directed work BEYOND the Beta V1 PRD. Aug 1 launch blockers (prod Clerk P1, payments, legal) remain independent + unaffected. Land this redesign behind current allowlist, iterate freely, launch with whatever tier is stable. |

### Services & keys — connected vs. pending

| Service | Status | What's needed |
|---|---|---|
| Supabase (DB + storage) | ✅ Connected | — |
| Clerk (auth, dev instance) | ✅ Connected | Prod instance + `vespor.app` DNS + `pk_live`/`sk_live` + `CLERK_WEBHOOK_SECRET`, for Beta |
| Vercel (hosting) | ✅ Connected | — |
| Groq (AI) | ✅ Connected | — |
| Admin dashboard | ✅ Working | — |
| Stripe (global billing) | ⬜ Code built + guarded | Live keys + price IDs + webhook registration |
| Razorpay (India/UPI billing) | ⬜ Code built + guarded | Account approval (slow — start early) + keys + webhook |
| WhatsApp Cloud API | ⬜ Code built + guarded | Meta Business approval (slow) + keys |
| Resend (email) | ⬜ Code built + guarded | Key + verified domain + `CRON_SECRET` |
| Sentry + PostHog | ⬜ Wired + guarded | DSNs/keys |

Full detail: `docs/project-space/master-overview.md` §7, `docs/KEYS_NEEDED.md`.

---

## Open Issues — Not Yet Done

**The counterpart to everything above** — this file is mostly a "here's what happened" ledger; this section is "here's what hasn't happened yet." Move a row out of here (into the dated log above, as a Bug Fix / Docs row) the day it's resolved.

### Open bugs (from `docs/project-space/BUGS.md`)

| ID | Severity | Bug | Status |
|---|---|---|---|
| BUG-007 | 🟡 Minor | `npm run build` corrupts a running dev server's `.next` cache | Tooling issue, not a product bug. Workaround: kill dev server, `rm -rf frontend/.next`, restart |
| BUG-009 | 🟡 Minor | AI (Groq free tier) may be slow/queued under load | Guarded by a 45s timeout + graceful 502. Monitoring; swap tier/provider if it recurs |
| BUG-017 | 🟡 Minor | CodeQL "Analyze" check fails red on every PR/push | Not a code bug — private-repo plan lacks GitHub Advanced Security (confirmed via API); no branch protection either, so it doesn't block merges. Won't-fix without a plan upgrade or a public repo |
| BUG-019 | 🟡 Minor | WhatsApp webhook had no replay protection + non-idempotent side effects — no dedup on `messages[].id`; a replayed payload would re-insert `botMessage` rows and re-fire the bot command | ✅ Fixed — `isDuplicateMessage()` with in-memory Map+TTL cache, called before side effects in webhook handler (`1c2035e`) |

### Remaining before Beta V1 (2026-08-01)

| What | Category |
|---|---|
| **URGENT: Reconnect Vercel GitHub App** to `gaphatch-com` org (auto-deploy broken since Jul 14) | CI/DevOps |
| Logo design + implementation (subagent in progress) | Web Feature |
| Production Clerk instance + custom domain `vespor.ed.co` (DNS, `pk_live`/`sk_live`, webhook secret) | Auth |
| Razorpay account/KYC approval → keys + webhook | Billing |
| WhatsApp Cloud API Meta Business verification → keys | WhatsApp |
| Resend key + verified domain + `CRON_SECRET` + `vercel.json` cron entry | Email |
| Sentry + PostHog DSNs/keys | Monitoring |
| Lighthouse ≥ 85 perf pass + cross-browser QA | Web Feature |
| Medical-mode content polish; pick beachhead college/city (founder decision) | Docs/Decisions |
| Wire `mobile-native/Vespor/Support/DataStore.swift` into views, or delete it | Mobile (iOS) |
| Native mobile feature parity — AI/community/billing/WhatsApp on both apps | Mobile (iOS), Mobile (Android) |
| On-device test (physical iOS + Android) + App Store/Play Store submission | Mobile (iOS), Mobile (Android) — Phase 2 |
| Bump the Android Gradle wrapper (KGP 2.4 flags 8.11.1 as deprecated) | Mobile (Android) |
| Rename `counfsAsAttended` typo in `mobile-native/Support/Models.swift` if that file is touched again | Mobile (iOS) — cosmetic, non-urgent |
| **Track B — external Vespor rebrand dashboards** (Clerk, Supabase, Resend, Stripe/Razorpay, WhatsApp) | Docs/Decisions |

Full detail + backlog: `docs/project-space/TASKS.md`.

---

## Bug Registry (all 19, open + fixed)

**Full mirror of `docs/project-space/BUGS.md`** — every bug ever logged on this project, not just the 5 still open (those also appear in Open Issues above). Same severity/status legend: 🔴 Blocker · 🟠 Major · 🟡 Minor severity; 🆕 Open · ✅ Fixed status.

| ID | Sev | Status | Found | Bug | Fix |
|---|---|---|---|---|---|
| BUG-001 | 🟡 | ✅ Fixed | 2026-07-03 | Phantom TS "cannot find module" errors on 3 files | Not a code bug — stale VS Code tab on a deleted/restructured file; `tsc` was already clean |
| BUG-002 | 🟡 | ✅ Fixed | 2026-07-04 | Community stream `<select>` renders blank + silently filters to COMMERCE for a COMMERCE profile | Default now only picks a *selectable* stream; else "All" — PR #40 |
| BUG-003 | 🟠 | ✅ Fixed | 2026-07-04 | Admin dashboard weak auth — short shared password, no lockout/rate limit | Swapped to Clerk email allowlist (`ADMIN_EMAILS`) — PR #39 |
| BUG-004 | 🔴 | ✅ Fixed | 2026-07-04 | **AI down in production** — upstream NVIDIA `401 Unauthorized` | Refreshed key, then NVIDIA hung → swapped provider to Groq — PR #43 |
| BUG-005 | 🟠 | ✅ Fixed | 2026-07-04 | AI routes hung to Vercel's ~300s function limit — no upstream timeout | Added `AbortSignal.timeout(45s)` — PR #42 |
| BUG-006 | 🟠 | ✅ Fixed | 2026-07-04 | Mobile Capacitor `server.url` pointed at a dead deployment | Repointed to canonical URL — `aede80e` |
| BUG-007 | 🟡 | 🆕 **Open** | 2026-07-04 | `npm run build` corrupts a running dev server's `.next` cache | Tooling, not product. Workaround: kill dev, `rm -rf frontend/.next`, restart |
| BUG-008 | 🟡 | ✅ Fixed | 2026-07-04 | Docs cited stale Beta date + deprecated Vercel URL across 32 files | Swept Aug 3 → Aug 1 + canonical URL — `f2678e1`, `aede80e` |
| BUG-009 | 🟡 | 🆕 **Open** | 2026-07-04 | AI (Groq free tier) may be slow/queued under load | Guarded by 45s timeout + graceful 502. Monitoring; swap tier/provider if it recurs |
| BUG-010 | 🟠 | ✅ Fixed | 2026-06-30 | File could be attached to a subject the uploader didn't own (IDOR) | Ownership check on file upload — PR #25 |
| BUG-011 | 🟡 | ✅ Fixed | 2026-07-02 | gitleaks CI check failed 403 (missing token permission) | Granted `pull-requests: read` — PR #26 |
| BUG-012 | 🟡 | ✅ Fixed | 2026-07-02 | `SignOutButton` on `/settings` crashed prerender before Clerk keys existed | Guarded on `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` — PR #29 |
| BUG-013 | 🟠 | ✅ Fixed | 2026-07-02 | WhatsApp OTP used a weak (non-CSPRNG) random code | Switched to CSPRNG — PR #24 |
| BUG-014 | 🟠 | ✅ Fixed | 2026-07-06 | iOS app rendered blank — Capacitor WebView cancelled the Clerk cross-domain handshake redirect | Added `server.allowNavigation` for Clerk/OAuth domains — `1b2c5d8` |
| BUG-015 | 🔴 | ✅ Fixed | 2026-07-10 | **Production build broken for 2+ days, unnoticed** — auth-cache type mismatch | Widened the cache to `{ id, plan: Plan, email, name }` — `0e06aea` |
| BUG-016 | 🟡 | ✅ Fixed | 2026-07-10 | Dead query inside a "3 parallel queries" `Promise.all` in the batch attendance endpoint | Reworked to fetch settings correctly in parallel — `785359e` |
| BUG-017 | 🟡 | 🆕 **Open** | 2026-07-10 | CodeQL "Analyze" check fails red on every PR/push — "Code scanning is not enabled for this repository" | Not a code bug — private-repo plan lacks GitHub Advanced Security (403 confirmed via API); no branch protection either. Won't-fix without a plan upgrade or a public repo |
| BUG-018 | 🟠 | ✅ Fixed | 2026-07-10 | Razorpay webhook had no replay protection — no timestamp/nonce, no dedup on `x-razorpay-event-id`; a captured "subscription active" payload+signature could be replayed after a cancel to flip `plan` back to PRO | Persisted event-id idempotency: fail-closed (400) on a missing `x-razorpay-event-id` header (HMAC signs body only, so the header can't be stripped), marker insert into `ProcessedWebhookEvent` (unique `(provider, event_id)`) as the first statement of the same `$transaction` as the subscription upsert + user update — a replay hits `P2002`, aborts before any mutation, returns a no-op; a genuine downgrade has a distinct event id and is never blocked. Final commit `a9b9593`. Two earlier attempts superseded after review: period-end guard (`1c2035e`) didn't close the exploit, first transaction-dedup pass (`4f907d7`) failed *open* on a missing header |
| BUG-019 | 🟡 | ✅ **Fixed** | 2026-07-10 | WhatsApp webhook had no replay protection and its side effects weren't idempotent — no dedup on `messages[].id`, so a replayed valid payload would re-insert `botMessage` rows and re-fire `sendWhatsAppMessage`/`handleIncoming`. | Added `isDuplicateMessage()` with an in-memory Map+TTL cache (10-min window, covers Meta's webhook retry interval), called before any side effects in the webhook handler. Commit `1c2035e`. |

## Feature Registry

**Condensed mirror of `docs/project-space/FEATURES.md`** — every feature's journey from requested to shipped. Full detail (including the Beta-feature and Phase-2-backlog sections) lives in that file; this is the shipped/built summary.

| ID | Feature | Status | Ref |
|---|---|---|---|
| FEAT-001 | Auth + onboarding wizard | 🚀 Shipped | streams added a 5th step (#38) |
| FEAT-002 | App shell (Sidebar/TopBar/dashboard layout) | 🚀 Shipped | |
| FEAT-003 | Dashboard (stats, streak, mastery, weekly chart, task widget) | 🚀 Shipped | |
| FEAT-004 | Subjects — CRUD + free-tier 5-subject gate + detail page | 🚀 Shipped | |
| FEAT-005 | Notes (TipTap rich editor) | 🚀 Shipped | |
| FEAT-006 | Files (Supabase Storage upload) | 🚀 Shipped | ownership check #25 |
| FEAT-007 | Tasks tracker | 🚀 Shipped | |
| FEAT-008 | ⭐ Attendance + bunk calculator | 🚀 Shipped | |
| FEAT-009 | ⭐ AI study tools — flashcards, quiz, explainer, mindmap, chat | 🚀 Shipped | provider now Groq (#43) |
| FEAT-010 | Stripe billing (checkout, portal, webhook, plan-gate) | ✅ Done (guarded) | needs live keys |
| FEAT-011 | Landing + pricing + contact + settings pages | 🚀 Shipped | |
| FEAT-012 | Native mobile apps (SwiftUI iOS + Kotlin/Compose Android) | ✅ Done | Capacitor removed Jul 9 |
| FEAT-013 | Community library (browse, search, university filter, Pro upload) | 🚀 Shipped | streams filter added #36 |
| FEAT-014 | Razorpay (India/UPI) billing | ✅ Done (guarded) | ⛔ awaiting account approval + keys |
| FEAT-015 | ⭐ WhatsApp bot (link/help/save/ask/bunk) | ✅ Done (guarded) | ⛔ awaiting Meta approval + keys |
| FEAT-016 | Resend emails (welcome/upgrade/digest + cron) | ✅ Done (guarded) | needs key + domain + CRON_SECRET |
| FEAT-017 | Monitoring — Sentry + PostHog | ✅ Done (guarded) | needs DSNs/keys |
| FEAT-018 | Pre-launch waitlist page + landing CTA swap | 🚀 Shipped | #30 |
| FEAT-019 | Founder/admin dashboard (waitlist, usage, sales pipeline) | 🚀 Shipped | #32 |
| FEAT-020 | ⭐ Student streams — Engineering/Medical modes (4-PR stack) | 🚀 Shipped | #34 · #38 · #36 · #37 |
| FEAT-021 | Admin → Clerk email allowlist (dropped shared password) | 🚀 Shipped | #39 |
| FEAT-022 | AI provider swap NVIDIA → Groq (+ timeout guard, logging) | 🚀 Shipped | #43 · #42 · #41 |
| FEAT-023 | Native Android app (Kotlin/Compose, core-surface parity with iOS) | 🚀 Shipped | `ef55ea0` |
| FEAT-024 | Perf pass: cache headers, auth cache, batch endpoint, DB indexes | 🚀 Shipped | `6d8ef9a` |
| FEAT-025 | Public About page content + cross-platform design brief | ✅ Done | `66f30a2` |
| FEAT-026 | Capacitor `mobile/` app removed (superseded by native iOS + Android) | 🚀 Shipped | `8e983e7` |
| FEAT-027 | **Vespor rebrand — all 7 phases** (web UI, email/WhatsApp, npm packages, docs sweep, mobile rename, final sweep) | 🚀 Shipped | `548fe0f`–`f9068b6` |
| FEAT-028 | **vespor.app domain live** — DNS, SSL, primary URL migrated | 🚀 Shipped | `d001a71` |
| FEAT-100–106 | Backlog (Phase 2+): lecture/Whisper, PYQ intelligence, screenshot OCR, AI tutor/RAG, Commerce mode, Teacher/Institution mode, Telegram + gamification | ⬜ To do | schema already supports these |

## Decision Log

**Full mirror of `docs/project-space/DECISIONS.md`** — key product/technical decisions and the reasoning behind them, ADR-style. Newest first. Status: ✅ Active · ♻️ Superseded · ⏸ Revisit.

| ID | Date | Decision | Why | Status |
|---|---|---|---|---|
| DEC-014 | 2026-07-14 | **GitHub org `gaphatch-com`** — repo transferred from `devcnisham/vespor` to `gaphatch-com/vespor.app`; org-based collaboration model with team branches + CODEOWNERS. | Studio branding (Gaphatch); supports team workflow (Affan on frontend, Ayham on backend, Nisham overall lead); GitHub Projects for bug/feature/sprint tracking; long-lived branches (`frontend`, `backend`, ai/database/mobile) for scoped PRs. Planned for Beta to enable multi-contributor PRs without requiring main-branch write access. | ✅ Active |
| DEC-013 | 2026-07-10 | **Primary URL = https://vespor.app** (custom domain live, DNS configured, SSL issued) | vespor.app domain bought and configured; clean branded URL instead of .vercel.app subdomain | ✅ Active |
| DEC-012 | 2026-07-06 | MVP URL = `scholr-in.vercel.app` (dev Clerk) | `scholr.vercel.app` was taken; clean shareable URL without waiting on DNS | ✅ Active |
| DEC-011 | 2026-07-06 | MVP ships on the dev Clerk instance; production Clerk → Beta | Prod Clerk needs controllable DNS a `.vercel.app` can't provide; dev instance verified 10/10 E2E | ✅ Active |
| DEC-010 | 2026-07-04 | AI provider = Groq (`llama-3.3-70b-versatile`) | NVIDIA hung on completions; Groq is a genuine OpenAI-compatible drop-in | ✅ Active (supersedes DEC-004) |
| DEC-009 | 2026-07-04 | AI client gets a 45s upstream timeout + error logging | A hanging provider ran to Vercel's ~300s limit | ✅ Active |
| DEC-008 | 2026-07-04 | `/admin` gated by Clerk email allowlist, not a shared password | Shared password with no rate limit was weak | ✅ Active (supersedes DEC-007) |
| DEC-007 | 2026-07-03 | Admin behind a single `ADMIN_SECRET` password (interim) | Ship the founder dashboard before Clerk keys were fully trusted for admin | ♻️ Superseded by DEC-008 |
| DEC-006 | 2026-07-03 | Streams = "minimal persona," not separate apps | Deliver Engineering+Medical differentiation cheaply without forking the product | ✅ Active |
| DEC-005 | 2026-07-03 | Modes: Engineering (MVP) + Medical (Beta); Commerce deferred; India-only launch | Focus + founder-market fit; medical carries the bunk calculator (NMC 75% rule) | ✅ Active |
| DEC-004 | ~Sprint 3 | AI on NVIDIA NIM free tier (Llama 3.3 70B) | Free, OpenAI-compatible, avoids per-call cost | ♻️ Superseded by DEC-010 |
| DEC-003 | pre-launch | Waitlist gate pre-launch (`NEXT_PUBLIC_WAITLIST_MODE`) | Capture demand + seed campuses before opening sign-up | ✅ Active |
| DEC-002 | Sprint 1 | Clerk v6 pinned (not v7) | v7 needs Next 15; app is on Next 14 | ⏸ Revisit (post-Beta) |
| DEC-001 | Sprint 1 | Stack: Next.js 14 · Supabase+Prisma · Tailwind 3.4+shadcn v2 · Vercel · npm-workspaces monorepo | Fast, typed, one codebase → web + native mobile; managed DB/auth for a small team | ✅ Active |

## Risk Register

**Full mirror of `docs/project-space/RISKS.md`** — what could hurt the launch, how likely, how bad, and the mitigation. Likelihood/Impact: 🟢 Low · 🟡 Med · 🔴 High. Status: 🔵 Watching · 🟠 Mitigating · ✅ Closed.

| ID | Risk | Like. | Impact | Mitigation | Status |
|---|---|---|---|---|---|
| RISK-01 | Slow approvals block Beta — Razorpay KYC + WhatsApp (Meta) verification take weeks | 🔴 | 🔴 | Start applications now; code already built + guarded | 🟠 Mitigating |
| RISK-02 | AI provider reliability — free-tier Groq may throttle/queue under load | 🟡 | 🔴 | 45s timeout + graceful 502 + logging (DEC-009); provider-swappable client (BUG-009) | 🔵 Watching |
| RISK-03 | Clerk prod migration — MVP ships on dev `pk_test` (~100-user cap) | 🟡 | 🟡 | Deferred to Beta (DEC-011); dev instance verified working | 🔵 Watching |
| RISK-04 | Timeline compression — launch-prep tasks remain close to deadlines | 🟡 | 🟡 | Protect scope (PRD is truth); cut polish before features | 🔵 Watching |
| RISK-05 | Bus factor — founder is also lead dev; small team | 🟡 | 🟡 | In-repo `project-space/` tracking so state isn't in one head | 🔵 Watching |
| RISK-06 | Free-tier limits/costs at scale — "unlimited AI" at ₹99 is the margin risk | 🟡 | 🟡 | Per-tier rate limits (3/day free); watch AI cost/user | 🔵 Watching |
| RISK-07 | Data safety / RLS — one user reading another's data (IDOR) | 🟢 | 🔴 | RLS on all 44 tables; every route scopes to `user.id`; reviews clean | ✅ Closed (re-check per feature) |
| RISK-08 | Legal not final — Privacy Policy + ToS are drafts (DPDP Act 2023) | 🟡 | 🟡 | Lawyer review before public launch | 🔵 Watching |
| RISK-09 | Two live deployments confusion — resolved | 🟢 | 🟢 | Deprecated `frontend` Vercel project deleted; one canonical URL | ✅ Closed |
| RISK-10 | No CodeQL scanning / no branch protection — private repo plan lacks GitHub Advanced Security + branch protection (confirmed via API) | 🟡 | 🟡 | gitleaks + `npm audit` still run every PR; CodeQL needs a plan upgrade or a public repo | 🔵 Watching |
| RISK-11 | In-memory cache staleness across Vercel instances — `api-auth.ts` auth cache + `rate-limit.ts` burst limiter are both per-instance `Map`+TTL, not distributed; after a plan-change webhook a different warm instance serves a stale `plan` for up to the 5-min TTL (just-upgraded user briefly gated as Free), burst limiter loosens to ~N× under N instances. Self-only, time-bounded, self-healing — not IDOR (other cached fields immutable); DB-backed AI/plan-gate caps not bypassed | 🟢 | 🟡 | Latent (billing not wired); trigger = billing live → evict auth cache on the plan-change webhook, same PR; distributed cache (Redis/Upstash) deferred until real multi-instance load. Surfaced by a `principal-engineer` investigation | 🔵 Watching |

---

## Roadmap

**Full mirror of `docs/project-space/ROADMAP.md`** — the timeline at a glance.

| Milestone | Date | What it means |
|---|---|---|
| 🏁 MVP | **2026-07-06** | Investor-ready core, Engineering mode. Live URL, real auth/DB/AI, core flows working. **Shipped.** |
| 🚀 Beta V1 | **2026-08-01** | Full product — Engineering + Medical modes, community, payments, WhatsApp bot, monitoring. |
| 🌱 Phase 2+ | post-Beta | Growth features, driven by real metrics + feedback. |

**Strategy anchors** (founder decisions, 2026-07-03): India-only at launch (₹ pricing, Razorpay/UPI, WhatsApp, bunk calculator); modes = Engineering (MVP) + Medical (Beta), Commerce deferred; GTM = bottom-up, campus-clustered (win a few colleges completely, then repeat); positioning = "academic second brain for Indian engineering students."

## Launch Checklist (Go / No-Go)

**Full mirror of `docs/project-space/LAUNCH_CHECKLIST.md`** — the specific gates that must be green to ship, distinct from the general task board above. 🚫 = blocking gate.

### MVP — 2026-07-06 ✅ **Shipped**

| Gate | Status |
|---|---|
| Core flows work on prod (auth → onboarding → subjects → notes → files → tasks → attendance) | ✅ Done |
| AI study tools generate on prod (Groq) | ✅ Done |
| Mobile-responsive (web/PWA) | ✅ Done |
| Full authenticated E2E re-run | ✅ 10/10 on prod (Jul 6), AI live |
| Live on `vespor.app` (dev Clerk — fine for MVP) | ✅ Done |
| Supabase live (44 tables + RLS + storage) | ✅ Done |
| Admin dashboard secured (Clerk allowlist) | ✅ Done |
| Security + code review clean | ✅ Done |
| No open 🔴 Blocker bugs | ✅ Done (see Bug Registry above) |
| Demo video + one-pager | ⬜ Open (doesn't block the app) |
| Decide waitlist vs. open sign-up | ⬜ Open (doesn't block the app) |
| Landing + pricing pages live | ✅ Done |

**MVP verdict:** technically ready and already shipped — only the two go-to-market items remain, neither blocks the app itself.

### Beta V1 — 2026-08-01 (everything in MVP, plus:)

| Gate | Status |
|---|---|
| 🚫 Production Clerk instance + custom domain `vespor.app` | ⬜ Open — needed for scale |
| 🚫 Razorpay live (approval + keys + webhook) | ⬜ Open — needed for paid |
| 🚫 WhatsApp bot live (Meta approval + keys) | ⬜ Open — needed for the ⭐ feature |
| Resend emails (key + domain + `CRON_SECRET`) | ⬜ Open |
| Sentry + PostHog (DSNs/keys) | ⬜ Open |
| Medical-mode content polish | ⬜ Open |
| Perf: Lighthouse ≥ 85 · cross-browser QA | ⬜ Open |
| Custom domain | ⬜ Open |
| Legal: Privacy Policy + ToS lawyer-reviewed | ⬜ Open |
| Beachhead college/city chosen | ⬜ Open (founder decision) |

**A fourth checklist doc, `docs/lifecycle/03-before-launch/LAUNCH_READINESS_CHECKLIST.md`, exists but is a stale/blank gate template** — every box unticked, and it still says "Clerk API keys — currently the blocking M0 step," which was true pre-MVP but is no longer accurate (Clerk's dev instance has been connected and verified since). Don't use it as a status source; the Beta V1 table above is the current one.

## Testing & Review Checklists

**Two more checklists that aren't status trackers — they're step-by-step scripts people run.** Full mirrors below so Sumayya's QA steps and the dev review bar are both in this one file.

### QA Test Checklist (`docs/team/sumayya/TEST_CHECKLIST.md`) — Sumayya's own manual test script

Test on **desktop AND phone** (Chrome); try the "wrong" things too (empty inputs, double-clicks, back button). Log anything broken to `BUG_LOG.md` (mirrored into the Bug Registry above once it's got an ID).

| # | Section | Key checks |
|---|---|---|
| 1 | Sign-up & sign-in | Email + Google sign-up, sign-out/in, wrong-password error doesn't crash |
| 2 | Onboarding | Mode → university → branch → year; can't skip required fields; lands on dashboard |
| 3 | Dashboard | Streak/mastery/chart/tasks all show real numbers (not blank/"undefined"); fits on phone |
| 4 | Subjects | Create/edit/delete with confirm; Notes/Files/Attendance/Tasks tabs all open |
| 5 | Notes | Auto-save, edit/pin/tag, search finds it, persists on reopen |
| 6 | Files | Upload PDF/image, storage meter updates, download works, oversized file shows a clear limit message |
| 7 | Tasks | Due date + priority, mark complete, overdue highlighted, shows on dashboard |
| 8 | Attendance + Bunk ⭐ | Mark Present/Absent/Late saves; % is correct (check by hand); can't double-mark a date; ring color matches %; **bunk-calculator math verified with pen & paper**; "bunk N more" projection is right |
| 9 | AI flashcards ⭐ | Generate from a note, flip/prev/next works, 4th free-tier use/day is blocked with an upgrade prompt, AI failure shows a friendly retry (no crash) |
| 10 | AI quiz | Generate, answer through, score + review (correct vs. yours) shown |
| 11 | Upgrade/billing | Pricing shows Free vs Pro, checkout opens, test payment flips account to Pro, Pro features unlock |
| 12 | Community *(Beta)* | Browse/filter by university, download works, Pro upload shows verified badge |
| 13 | Profile & settings | Edit profile fields, plan + storage show correctly, theme toggle sticks after refresh |
| 14 | WhatsApp bot *(Beta)* | Link via OTP; "save note:", "ask:", "bunk" commands all work |
| 15 | Mobile pass | Every page fits (nothing cut off), buttons are tappable, bottom nav works |

**Pre-release full pass** (required before both MVP Jul 6 and Beta Aug 1): every section above on desktop *and* phone, all 🔴/🟠 bugs fixed and re-tested, demo account works end-to-end.

### Code Review Checklist (`docs/team/dev/CODE_REVIEW_CHECKLIST.md`) — what a reviewer checks before approving a PR

- **Correctness** — matches the task/PRD, "how to test" steps followed, edge cases (empty input, errors, double-clicks) handled.
- **Security & data** — every query scoped to the current user (no RLS/IDOR leak), no secrets in code, webhooks verify signatures, nothing sensitive in `NEXT_PUBLIC_` vars.
- **Quality** — build + lint green, design tokens not hardcoded hex, Prettier style, no dead code, loading/empty/error states present, AI routes enforce the free-tier rate limit.
- **Size & clarity** — small focused PRs, clear description + screenshots.
- **Self-review before requesting review** — read your own diff, remove debug logs, `lint` + `build` both pass, PR template filled in.
- **Before any production deploy** — full Adversarial Review: `/code-review high` + `/security-review` (auth gaps, RLS/IDOR, webhook signatures, secret leaks, AI rate-limit bypass). This is the same gate named in this project's `CLAUDE.md` and is what's been run each sprint-end in this file's own history (see the Jul 10 Security rows above).

## Feedback Log

**Full mirror of `docs/project-space/FEEDBACK.md`.** Type: 🐞 Bug · 💡 Feature idea · 😍 Praise · 😟 Complaint · ❓ Question. Status: 🆕 New · 🔁 Actioned · ✅ Closed.

**External feedback:** none captured yet — sign-up is behind the waitlist; real users arrive after launch. First source will be the waitlist + campus seeding.

**Internal / dogfooding observations** (founder-side testing + the Jul 4 production E2E pass):

| Date | Source | Observation | Type | Action | Status |
|---|---|---|---|---|---|
| 2026-07-04 | Prod E2E | AI tools failed on production (provider outage) | 🐞 Bug | Logged as BUG-004; swapped to Groq (#43) | ✅ Closed |
| 2026-07-04 | Prod E2E | AI request hung minutes before failing | 🐞 Bug | Logged as BUG-005; 45s timeout guard (#42) | ✅ Closed |
| 2026-07-04 | Code review | Community filter breaks for COMMERCE profile | 🐞 Bug | Logged as BUG-002; fixed (#40) | ✅ Closed |
| 2026-07-04 | Security review | Admin password too weak for a founder dashboard | 😟 Complaint | Logged as BUG-003; Clerk allowlist (#39) | ✅ Closed |

**Theme to watch:** AI reliability — free-tier provider stability (Groq now; keep monitoring, see BUG-009).

## Glossary

**Full mirror of `docs/project-space/GLOSSARY.md`** — shared vocabulary, so every row above means the same thing to everyone reading it.

| Term | Meaning |
|---|---|
| **Academic second brain** | Vespor's positioning — one app for a student's whole academic life, made useful by AI. |
| **Stream** | A student's course family: `ENGINEERING · MEDICAL · COMMERCE (reserved) · OTHER`. Drives branch suggestions, community filter, AI persona. |
| **Mode** | Product persona variant — Engineering (MVP) + Medical (Beta); Commerce deferred. "Minimal persona" (DEC-006), not separate apps. |
| **Bunk calculator ⭐** | Attendance feature: "can I safely skip this class and stay above the 75% rule?" The signature differentiator. |
| **Student Pro** | Paid tier — ₹99/mo. Unlimited AI, 10 GB storage, community upload. |
| **Community library** | Peer-shared notes/papers, filtered by university + stream; upload is Pro-gated. |
| **Waitlist mode** | Pre-launch state (`NEXT_PUBLIC_WAITLIST_MODE=true`) — landing CTAs point to `/waitlist` instead of sign-up. |
| **Guarded** | A service integration written to no-op / return 503 until its keys exist. |
| **Provider-swappable (AI)** | `lib/anthropic.ts` uses the OpenAI chat format — switching AI vendor is just ENDPOINT + MODEL + auth env var. |
| **Sync schema** | `npm run sync:schema` — copies the canonical Prisma schema into `frontend/prisma/` for deploys. |
| **db:push** | Apply schema changes to the live Supabase DB. Not routine — only when the schema changes. |
| **Gaphatch / Tuenx** | Gaphatch = the venture studio operating Vespor; Tuenx Technologies Pvt. Ltd. = the holding company. |
| **SCHOLV1** | The Jira project/board for Vespor delivery. |

---

## Team

**Who's behind this project** — the git author on every commit in the ledger above is the founder (working with an AI pair-programmer), but the wider team exists and does non-code work this file doesn't capture (QA, content, business). Named here so "Nisham + Claude" in every row makes sense in context.

| Person | Role |
|---|---|
| **Mohammad Nisham** | Founder, CEO & lead full-stack developer — vision, strategy, product, fundraising, backend, database, AI, cloud/infrastructure, all commits in this ledger |
| **Affan** | Frontend & backend |
| **Sumayya Hilal** | Operations & Quality Lead (full-time) — QA, tracking, docs, community, support — **this file exists for her to transcribe into the ops Google Sheet** |
| **Claude Code** | AI pair-programmer — feature builds, verification, reviews, ops (every row in this file was pair-programmed with one of its model versions: Opus 4.8, Fable 5, or Sonnet 5) |

Full bios: `docs/TEAM.md`, `docs/TEAM_OVERVIEW.md`, `docs/Gaphatch.md`.

---

## Repo Structure — What's Where, and When It Was Created

**Plain-English tour of the repo** — one entry per top-level folder/file: what it's for, in a sentence, what's actually inside it, and when it first appeared (pulled from `git log`, first commit to touch that path). For "why it was added," see the matching row in the Work Log above (search this file for the commit hash).

### Folders

| Folder | Created | What it is (one sentence) | What's inside |
|---|---|---|---|
| `docs/` | 2026-06-28 (day one) | Every planning, business, and reference document for the project — not code. | The PRD (scope source of truth) + 5 sprint specs, the `project-space/` live tracker hub, team playbooks, business/investor docs, and legal drafts. |
| `.github/` | 2026-06-28 | GitHub's automation config — what runs on every push/PR. | CI workflows (lint, typecheck, build, CodeQL, gitleaks secret-scan), issue templates, PR template, Dependabot config. |
| `frontend/` | 2026-06-29 (monorepo restructure) | **The actual product** — the Next.js web app everyone uses. | Every page (dashboard, subjects, notes, attendance+bunk-calculator, AI tools, community, billing, settings), all 39 API routes (`src/app/api/`), UI components, hooks, and shared libs (`src/lib/`). |
| `backend/` | 2026-06-29 | An Express.js server, scaffolded to eventually take over API routes from `frontend/`. | Almost nothing yet — the app runs entirely on Next.js API routes; this exists for a future migration that hasn't started. |
| `database/` | 2026-06-29 | The single source of truth for the database schema. | The Prisma schema (44 tables), seed scripts (20 Indian universities + a demo account), and the Row-Level-Security/storage SQL policies. Exported as the `@vespor/database` package so both `frontend/` and `backend/` import the same client. |
| `ai/` | 2026-06-29 | Meant to hold AI logic shared across services. | Currently thin — most AI code (the Groq client, prompt templates) still lives directly in `frontend/src/lib/anthropic.ts`; this package is a placeholder for when that needs to be shared elsewhere. |
| `cloud/` | 2026-06-29 | Infra notes only, not code. | How Supabase/Vercel/environments are set up — reference material for whoever manages deployment. |
| `mobile-native/` | 2026-07-08 | The native iOS app. | A SwiftUI app (Xcode/XcodeGen project) that talks directly to the same backend API using the native Clerk iOS SDK — no WebView. |
| `android-native/` | 2026-07-09 | The native Android app — the counterpart to `mobile-native/`. | A Kotlin + Jetpack Compose (Material 3) app, same idea: native UI, same backend API, Clerk's Android SDK for auth. |
| ~~`mobile/`~~ | 2026-07-02 → **removed 2026-07-09** | The *original* mobile approach — no longer exists. | Was a Capacitor WebView wrapper around the web app for iOS + Android; replaced once both native apps above were built and verified, then deleted entirely. |

### Root files

| File | Created | What it's for |
|---|---|---|
| `README.md` | 2026-06-28 (day one) | The public-facing repo overview — what Vespor is, tech stack, how to run it locally. |
| `CLAUDE.md` | 2026-06-28 | Working instructions for Claude Code sessions in this repo — build location, stack, conventions, commands, current status. |
| `AGENTS.md` | 2026-06-29 | The same kind of instructions as `CLAUDE.md`, written for AI coding agents generally (not Claude-specific). |
| `package.json` | 2026-06-28 | Root npm-workspaces config — one `npm install` here sets up `frontend/`, `backend/`, `database/`, and `ai/` together. |
| `.env.example` | 2026-06-28 | Template listing every environment variable the app needs, with no real values filled in — copy to `.env.local` and fill in real keys. |
| `LICENSE` | 2026-06-28 | Proprietary license — all rights reserved. |
| `SECURITY.md` | 2026-06-28 | How to report a security vulnerability responsibly. |
| `CONTRIBUTING.md` | 2026-06-28 | Contribution workflow guide. |
| `START_HERE.md` | 2026-06-29 | The very first thing a new person joining should read — points to `docs/ONBOARDING.md` next. |
| `HANDOFF.md` | 2026-07-08 | A forward-looking "pick it up from here" note for whoever opens the repo next — current state, what's in flight, gotchas. Not history (that's this file). |
| `workupdate.md` | 2026-07-10 (today) | **This file** — the complete, date-ordered work ledger, built for Sumayya's Google Sheet data entry. |

---

## Work Log — by Date

One section per calendar day, newest first — the main organizing structure. Each day is a single table with a **Category** column; copy each day's table as one block into your Google Sheet (or paste everything into one continuous sheet with a Date column) and use Sheets' own sort/filter to slice by Category — easier to keep in sync than juggling separate category tabs.

### 2026-07-17 — Thursday (session-end polish batch deployed)

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| (this session) | Web Feature (Mobile) | **Launch-countdown digit tiles resized for 375px viewport** — had 21px horizontal overflow on iPhone-width screens. Resized grid + typography to fit without overflow; verified via Playwright automated mobile screenshots. | frontend/src/components/landing/launch-countdown.tsx | Mobile UX regression found via Playwright; critical for launch landing-page experience on small phones. | `e43a183` |
| (this session) | Web Feature | **Kinso-style Join CTA component** — new floating counter card `components/landing/join-cta.tsx`. Displays "Join / 9,269 / others on the waitlist" (comma-formatted count, live-updated every 30s via `GET /api/waitlist` endpoint). Placed on landing hero to show live momentum. | frontend/src/components/landing/join-cta.tsx | Strengthen landing psychology: real live queue number to show pre-launch traction + encourage sign-ups. Counts up smoothly, refreshes every 30s. | `3b6ea18` |
| (this session) | Web Feature | **Hideable sidebar (desktop)** — new PanelLeft toggle button in topbar (desktop only); sidebar collapses/expands on click. User preference persisted via Zustand store with `skipHydration` flag to avoid hydration mismatch on initial page load (sidebar state can't come from server-side props). New shared `components/layout/app-shell.tsx` client component for dashboard sidebar + layout state delegation (replaces prior layout prop threading). | frontend/src/components/layout/app-shell.tsx, frontend/src/components/layout/topbar.tsx, frontend/src/app/(dashboard)/layout.tsx, frontend/src/store/app-store.ts | User control — let desktop users maximize content space when sidebar isn't needed. Sidebar toggle is a common UI pattern; persist the choice so users don't have to re-toggle every session. | `3b6ea18` |
| (this session) | Web Feature | **Landing hero CTA simplified** — moved the "Join the waitlist" card stack directly under the two main buttons (instead of nested inside hero-section margins). Removed "Launching soon · Early access · N already in line" microcopy (felt redundant with live Join counter). Final CTA is now just the headline + Join-CTA card. Layout is cleaner, faster to scan. | frontend/src/app/page.tsx, frontend/src/components/landing/join-cta.tsx | Cleaner hierarchy: buttons → Join card (concrete action). Removed the preview text that was duplicating the live counter's purpose. Visual simplification supports the kinso.ai aesthetic. | `f38afc9` |
| (this session) | Infra | **Deployed live** — `vercel deploy --prod` from repo root. Deployment `dpl_4uTfhD4BNHUU9YsSd2W7P8aqheeN` → READY, aliased to vespor.app. All routes verified 200. Mobile screenshot verification: 0px overflow on launch-countdown, Join counter live + counts up, sidebar toggle works. | https://vespor.app | Ship the final polish batch. All surfaces coherent (hero counter, eyebrow, success card using same `WAITLIST_BASE=9268` offset). Ready for next phase. | `f38afc9` (deployed) |
| (this session) | Docs/Decisions | **Updated** `CHANGELOG.md`: added 3 commits (2026-07-17 section, newest first). **Updated** `WORKLOG.md`: added 2026-07-17 narrative entry. **Updated** `FEATURES.md`: added FEAT-050 through FEAT-053 (all shipped 2026-07-17). **Updated** `master-overview.md`: status snapshot preamble + date bump. **Updated** `workupdate.md` (this file): Project Status Snapshot with new HEAD `f38afc9`, new deploy `dpl_4uTfhD4BNHUU9YsSd2W7P8aqheeN`, Work Log section 2026-07-17, and Appendix rows below. | docs/project-space/, workupdate.md | Standing rule: keep all documentation in sync same session before ending. Log the three commits at end-of-session so the full history stays coherent and Sumayya's ops sheet can be updated from this single source. | (THIS EDIT) |

### 2026-07-16 — Tuesday (polish + follow-ups)

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| (this session) | Design System | **"Ember" design system settled and deployed** — founder recovered the original dark-orange identity (warm near-black #121009 + burnt-orange hsl(14 68% 46%), token-for-token from `a3bb7ad`) and rebuilt public site in kinso.ai-register style (Space Grotesk + DM Sans, uppercase micro-eyebrows on landing, live bunk-calculator dark app-window, integrations strip, FAQ, pricing testimonials). One signature `.ember-glow` bloom in exactly 3 places: landing hero, landing final CTA, dashboard verdict. Swept 3 teal-fallback orphans + 1 contrast bug (LegalLayout). Verified landing/waitlist/header/footer 1:1 with pre-redesign live site — nothing lost in the sweep. Gates: lint + tsc + build exit 0. Replaced three rejected same-day passes: "Warm Paper" (cream+serif, AI-default cluster #1), "Control Room" (teal+neon, AI-default cluster #2), Linear-register (UI-ux-pro-max pass #3, commit `b9e9cbb`). Founder call: "premium restrained" dark UI over either extreme. | frontend/src/app/globals.css, frontend/tailwind.config.ts, frontend/src/components/landing/*, frontend/src/app/(auth)/*, frontend/src/app/(marketing)/* | End the design iteration; settle on one final system backed by founder recovery of the original brand language instead of chasing AI defaults | `fdd348e` (deployed `dpl_7K5vWiqMd6p8SbBKAQtrP3NNdbo1`) |
| (this session) | Web Feature | **Public live-count endpoint** — new `GET /api/waitlist` endpoint (no auth required) that returns the current queue size (actual `prisma.waitlistEntry.count()` at request time). Shared `WaitlistCount` component polls the endpoint every 30s and renders live counter on landing hero + waitlist eyebrow. | frontend/src/app/api/waitlist/route.ts, frontend/src/components/landing/waitlist-count.tsx | Supports the live-momentum aesthetic (real queue number displayed in two places, refreshed automatically). All surfaces (hero, eyebrow, success card) pull from the same source. | `39c1e6c` |
| (this session) | Web Feature | **Waitlist page rebuilt kinso-style** — single-question form layout (one headline, one `.panel` card, live queue-number CountUp, no stream picker or college picker in UI — both remain optional in the POST API for future use). Floating glass island header (kinso-pattern). Typeform-ish single-focused-input UX instead of the prior grid layout. | frontend/src/app/waitlist/page.tsx | Cleaner, faster sign-up (one decision instead of three). Fields remain in API contract but hidden in UI to avoid breaking mobile if re-enabled later. | `39c1e6c` |
| (this session) | Web Feature | **`/landing` extracted + shared** — `components/landing/marketing-page.tsx` now the single source of truth for the marketing content, imported by both `/` (home) and `/landing` (previously a static duplicate). `/landing` no longer redirects; renders live. Page transition cleanup: entry-only 150ms, removed mode="wait" (clicks felt slow). | frontend/src/components/landing/marketing-page.tsx, frontend/src/app/page.tsx, frontend/src/app/landing/page.tsx | DRY — eliminate the duplicate when content evolves; `/landing` now useful as a direct-share URL. Cleaner perceived responsiveness (no mode="wait" blocking interaction). | `39c1e6c` |
| (this session) | Web Feature | **Floating header pattern on landing** — reusable glass island header (kinso-style) on landing + waitlist pages; eliminates the repeated header-variant bikeshedding. Same pattern across the public site. | frontend/src/components/landing/floating-header.tsx | Visual consistency; supports kinso aesthetic (floating UI element, not docked). | `39c1e6c` |
| (this session) | Web Feature | **FAQ section + link wired** — landing now includes FAQ (Ember-themed accordion); FAQ link in `SiteHeader` + `SiteFooter` jumps to it. | frontend/src/components/landing/faq-section.tsx, frontend/src/components/layout/site-header.tsx, frontend/src/components/layout/site-footer.tsx | Founder request; kinso-site had FAQ visible, feature parity. | `39c1e6c` |
| (this session) | Web Feature | **Sidebar double-"Vespor" fixed** — the text label was rendering twice (logo + text both said "Vespor"); removed the redundant text label, logo alone suffices. | frontend/src/components/layout/sidebar.tsx | Visual bug report caught during the Ember sweep. | `39c1e6c` |
| (this session) | Web Feature (Mobile) | **Launch-countdown digit tiles resized for 375px viewport** — tile width had 21px horizontal overflow on mobile (375px width). Resized grid + font-sizes to fit; verified via Playwright mobile screenshot (iPhone 12 mini). | frontend/src/components/landing/launch-countdown.tsx | Mobile-specific layout regression found via Playwright automated screenshots; critical for launch UX. | (in working tree) |
| (this session) | Web Feature | **Waitlist queue-position base offset applied** — `WAITLIST_BASE=9268` hardcoded in `/api/waitlist/route.ts`, applied to both `GET` (live count) and `POST` (queue position in success card) so all display surfaces agree. Founder branding choice: humanize the starting queue size (start from 9268 instead of 0, suggest pre-launch momentum). | frontend/src/app/api/waitlist/route.ts | Psychological positioning: "you're #9327" (9268 base + 59 real entries) feels more real than "you're #59." All surfaces (landing hero, eyebrow, success card) now coherent. | (in working tree) |
| (this session) | Docs/Decisions | **Updated** `DECISIONS.md`: added DEC-021 ("Ember" design language settled, supersedes DEC-020 "Warm Paper"), DEC-022 (WAITLIST_BASE=9268 offset), DEC-023 (Google/Apple one-tap OAuth deferred until prod Clerk). **Updated** `WORKLOG.md`: added 2026-07-16 entry with full narrative (design settlement, site follow-ups, mobile tuning). **Updated** `CHANGELOG.md`: added entries for `fdd348e` (Ember) + `39c1e6c` (site follow-ups). **Updated** `FEATURES.md`: added FEAT-044 through FEAT-049 (all shipped 2026-07-16). **Updated** `master-overview.md`: status snapshot + product-status preamble. **Updated** `HANDOFF.md`: top "LATEST" block with follow-ups bullet list + mobile verification note. | docs/project-space/*, HANDOFF.md | Standing rule: sync docs same session before ending. Marked the design system as "settled" (end of iteration); logged decisions for future reference; documented mobile verification via Playwright. | (THIS EDIT) |
| (deferred) | Web Feature | **Google/Apple one-tap OAuth join** — requested but blocked: dev Clerk instance allowlist is locked to 2 emails; Apple OAuth is unconfigured. Ship when prod Clerk lands (Beta launch blocker). Cannot implement on dev instance. | frontend/src/app/(auth)/sign-up/page.tsx | Prod Clerk is the gate; dev instance intentionally minimal to match the 2-person early-access model. Log as DEC-023 (deferred decision). | (feature request, not shipped) |

### 2026-07-15 — Monday (in progress)

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| (this session) | Design System | **"Warm Paper" design foundation** — new `globals.css` tokens (cream #FAF9F5 / warm-charcoal #1F1E1D surfaces, coral #C96442 primary, 6-color subject palette: coral/amber/green/pink/blue/purple). Display font swapped Manrope → **Fraunces** serif. New utility classes (`.warm-shadow`, `.pressable`, `.tilt-hover`). Replaces the half-finished "Register" ledger direction + "calm elevation" glass direction (both deleted from working tree). Decisions DEC-020 (single cross-platform language), DEC-019 (ClassSlot vs TimetableSlot), DEC-018 (JSON-mode for AI actions). | frontend/src/app/globals.css, frontend/tailwind.config.ts, frontend/src/app/layout.tsx | Unify web + iOS under one visual identity per founder direction; end the three-vocabulary fragmentation blocking progress (iOS app already nailed the warm-paper direction). This is Phase 1 of `docs/IOS_PARITY_REDESIGN_PLAN.md`. | WIP (working tree) |
| (this session) | Design System | **Redesigned app shell** — floating capsule bottom-nav with center AI sparkle button (mirroring iOS pattern); desktop sidebar retained; framer-motion page transitions (`AnimatePresence` + shared-layout for card→detail expansion); 9 of 14 pages already unified on new `PageHeader` (5 in progress). Updated `lib/nav.ts` with new nav structure: added **Timetable** (Study group), new **Practice group** (Focus, Review, Planner, Toolbox). | frontend/src/components/layout/, frontend/src/lib/nav.ts | Signature visual shift from calm-elevation (too generic) to warm-paper (distinctive, distinctive brand voice). Phase 1 architecture. | WIP: `components/layout/bottom-nav.tsx`, `page-transition.tsx` |
| (this session) | Database | **Schema batch 1 committed** — 5 new models: `StudySession` (userId, minutes, date), `Module`, `Lesson`, `Formula` (LaTeX cheat-sheet), `ClassSlot` (personal per-Subject timetable, distinct from Course `TimetableSlot`). SRS fields on `Flashcard`: `dueDate`, `intervalDays`, `ease`, `reps`. Synced to Supabase via `db:push` (verified "in sync," all tables created). | database/prisma/schema.prisma | Foundation for Phase 2 features (Focus timer, SRS review, modules, timetable, formulas). Shipped to prod in committed state. | Schema committed; db:push ✅ |
| (this session) | Backend API | **13 new API routes** (Phase 2, all follow the route recipe: userId-scoped, strict Zod, security-reviewed clean): `study-sessions`, `flashcards/review`, `flashcards/[id]/review` (SM-2 via new `lib/srs.ts`), `class-slots` + `class-slots/[id]`, `modules` + `modules/[id]`, `lessons` + `lessons/[id]`, `formulas` + `formulas/[id]`, `ai/chat/action` (non-streaming intent detection for entity creation, JSON-mode per DEC-018) | frontend/src/app/api/* | Power the new Phase-2 features. All implement the mandated route recipe (serviceConfigured → auth → rate-limit → strict Zod → userId-scoped Prisma). | WIP (working tree) |
| (this session) | Web Feature (Focus) | **Focus timer page** (`/focus`) — Pomodoro timer with confetti burst on completion; logs `StudySession` model (userId, minutes, date). Uses framer-motion for page transition + confetti animation (gated by `prefers-reduced-motion`). | frontend/src/app/(dashboard)/focus/, frontend/src/components/, frontend/src/hooks/use-study-sessions.ts | Port from iOS app (item #1 in `~/Desktop/Scholr/futurelist.md`). Create study-session log + visual celebration. | WIP |
| (this session) | Web Feature (Study) | **SRS flashcard review** (`/review`) — cross-deck spaced-repetition review with 3D flip card (`rotateY` + `preserve-3d`). Filters by `dueDate` (SM-2 from `lib/srs.ts` computes next interval + ease). Updated `Flashcard` schema (dueDate, intervalDays, ease, reps). `/api/flashcards/[id]/review` POST implements SM-2 grading (grades 0–5 → interval + ease recalc via `lib/srs.ts`, ease + reps clamped to safe bounds). | frontend/src/app/(dashboard)/review/, frontend/src/lib/srs.ts, frontend/src/hooks/use-review.ts | Port from iOS (item #3). True spaced-repetition learning (was only difficulty + lastReviewed before). SM-2 algorithm replaces naive difficulty scoring. | WIP |
| (this session) | Web Feature (Dashboard) | **Study heatmap** — 15-week dataviz on dashboard showing daily study minutes; coral ramp visualization per `dataviz` skill. Derived from `StudySession` model (aggregated minutes per day). Component: `dashboard/study-heatmap.tsx`. | frontend/src/components/dashboard/study-heatmap.tsx | Port from iOS (item #2). Visual identity shifts from stat-rings to heatmap (shows effort over time, not snapshots). | WIP |
| (this session) | Web Feature (Dashboard) | **Mastery rings** — per-subject mastery score + ring visualization on dashboard + subject-detail cards. Component: `shared/mastery-ring.tsx`. Score TBD (could be derived from quiz scores, module progress, or attendance). | frontend/src/components/shared/mastery-ring.tsx | Port from iOS (item #6). Shifts visual focus from generic stats to subject-scoped proficiency. | WIP |
| (this session) | Web Feature (Modules) | **Subject modules + lessons** — course structure CRUD. New pages: `/modules` (list), `/lessons` (per-module detail), wired into `/subjects/[id]` detail page. `/api/modules/`, `/api/lessons/` routes (CRUD). Components: `subjects/modules-section.tsx`, `subjects/lessons-section.tsx`. Also includes cheat-sheet section with KaTeX formula rendering (`components/subjects/cheat-sheet-section.tsx`, `formulas/[id]` routes). | frontend/src/app/(dashboard)/subjects/, frontend/src/components/subjects/, frontend/src/app/api/modules, frontend/src/app/api/lessons, frontend/src/app/api/formulas | Port from iOS (item #5 modules + #8 cheat-sheet). Structure notes hierarchically (course → module → lesson); store formulas per subject. KaTeX rendering via new `katex` dependency. | WIP |
| (this session) | Web Feature (Timetable) | **Weekly timetable UI** (`/timetable`) — grid CRUD for personal `ClassSlot` per subject (distinct from Course-layer `TimetableSlot` per DEC-019). Components: `timetable/week-grid.tsx`, `timetable/slot-dialog.tsx`. Routes: `/api/class-slots/`, `/api/class-slots/[id]`. | frontend/src/app/(dashboard)/timetable/, frontend/src/components/timetable/, frontend/src/app/api/class-slots | Port from iOS (item #4). Personal schedule (when do I attend this class?) vs. course schedule (when does the institution offer it?). Timetable/ClassSlot lives under Subject ownership. | WIP |
| (this session) | Web Feature (Planner) | **Planner + weakness radar** (`/planner`) — derives daily plan from tasks + SRS-due + attendance. Radar chart per `dataviz` skill (recharts library, 6 dimensions per futurelist). Components: `planner/*` (radar logic + KPI derivation). | frontend/src/app/(dashboard)/planner/, frontend/src/components/planner/ | Port from iOS (item #7). Brings intelligence to study schedule (what should I work on *today* based on what's due + what I'm weak in?). | WIP |
| (this session) | Web Feature (Toolbox) | **Reference toolbox** (`/toolbox`) — ASCII chart, Big-O notation, resistor color code, SI prefixes, unit converter. Pure frontend (zero schema). Components: `toolbox/*` (reference tool groups). | frontend/src/app/(dashboard)/toolbox/, frontend/src/components/toolbox/ | Port from iOS (item #9). Engineering-stream-flavored quick reference, low-friction access during study. | WIP |
| (this session) | Web Feature (AI) | **AI chat entity-creation actions** — `/api/ai/chat/action` POST detects intent (create-subject / add-task / save-note) via JSON-mode on DeepSeek (`response_format: { type: "json_object" }`) — more reliable on smaller models than tool-calling per DEC-018. Confirm-before-create UI: `components/ai/action-confirm.tsx`. | frontend/src/app/api/ai/chat/action, frontend/src/components/ai/action-confirm.tsx | Port from iOS (item #10). Chat-driven workflow (ask Vespor to add a task, it confirms params, you approve). JSON-mode is deterministic (tool-calling is fragile on smaller models under ambiguous input). | WIP |
| (this session) | Web Feature (Notes) | **Note checklists** — enabled TipTap `TaskList` extension (note checklist support). New deps: `@tiptap/extension-task-list`, `@tiptap/extension-task-item`. Updated `components/notes/note-editor.tsx`. | frontend/src/components/notes/note-editor.tsx | Port from iOS (item #11). TipTap already had the extension; enabling it is trivial. | WIP |
| (this session) | Dependencies | **Added** 5 new deps for the redesign phase: `framer-motion` (page transitions + micro-interactions), `katex` (LaTeX formula rendering), `canvas-confetti` (celebration moments), `@tiptap/extension-task-list`, `@tiptap/extension-task-item` (note checklists). Updated `frontend/package.json`. | frontend/package.json | Required for Phase 1–2 features. All follow the project's locking pattern (pin to major, let minor/patch flow). | WIP |
| (this session) | Docs/Decisions | **Updated** docs tree: `FEATURES.md` (added FEAT-031 through FEAT-043, all marked 🔄 Doing), `TASKS.md` (added "Doing" section for iOS-parity workstream, noted scope is beyond PRD), `WORKLOG.md` (session entry with full narrative), `DECISIONS.md` (added DEC-018/019/020), `RISKS.md` (added RISK-12 for scope creep mitigation), `master-overview.md` (updated status snapshot), `IOS_PARITY_REDESIGN_PLAN.md` (marked Phases 1–2 status, updated futurelist items 1–11 shipped status), `HANDOFF.md` (added current session note with scope caveat). | docs/project-space/, docs/, HANDOFF.md | Standing rule: sync docs same session. Marked schema committed but APIs/pages/quality-gates not yet committed/deployed. Scope caveat emphasizes this is founder-directed work beyond the Beta V1 PRD — Aug 1 launch blockers unaffected. | THIS EDIT |
| (pending) | Verification | **Quality gates pending** — will run before commit: `npm run lint` (full working tree), `tsc --noEmit` (full working tree), `npm run build` (route manifest + full compilation), `/code-review high` (13 new routes + design-system touch-ups), `/security-review` (route-level IDOR verification, strict Zod, userId-scoping) | — | Quality bar per `docs/project-space/TASKS.md` and CLAUDE.md ("link, tsc, build all green" + adversarial review before merging). Mandatory before commit/deploy. | Pending |
| (pending) | Verification | **Live app verification** — before calling done: run `npm run dev`, test Focus/Review/Timetable/Toolbox/Planner navigation, confirm new pages render, test SRS grading (SM-2 algorithm), test AI chat actions, verify heatmap renders correctly, verify mastery rings on dashboard/subjects | frontend | Mandate: drive the actual app (not just read code or run tests). User not yet signed in to prod — allowlist still active. | Pending |
| (pending) | Commit | **Commit the working tree** — one large commit or split by concern (founder's call). Expected scope: schema (already committed), 13 API routes, 5 pages, 14-page redesign, new components, new deps, new hooks. All in working tree, uncommitted. | — | Ready for commit once quality gates pass. | Pending |
| (pending) | Deploy | **Deploy to prod** via `vercel deploy --prod` (auto-deploy still broken post-org migration; manual workaround). | — | Live at https://vespor.app (same custom domain, just a fresh build). Vercel GitHub App reconnection still open (user action, not agent). | Pending |

### 2026-07-14 — Tuesday (cont'd)

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| 04:23:27 | Design | **Replaced** app icon/favicon with new terracotta V logo — recreated as a vector (source screenshot was only 122×126px, too low-res for crisp icons) matching the reference mark's color (`#C97254`) and shape, reusing the existing rounded-square + notch mask technique. Regenerated `favicon.ico` (16×16 + 32×32) from the new mark. In-app primary theme color (`#3525cd`) left untouched — this only swaps the standalone logo mark, not UI theming. | frontend/src/app/icon.svg, frontend/public/icons/icon.svg, frontend/src/app/favicon.ico | User reported the browser-tab icon looked like the Vercel logo (it was actually the old indigo mark rendering dark at 16px); replaced with the actual new brand mark supplied | `2256255` |
| 03:46:57 | Database | **Expanded** universities registry from 20 to 65 — added deeper Karnataka coverage (RVCE, PES, BMSCE, MSRIT, NITK Surathkal, IIIT Bangalore, VTU, Bangalore University, Christ, Jain, Mangalore University, Yenepoya, MITE) plus broader national spread (filled in states with zero entries: Kerala, Gujarat, Punjab, Odisha, Assam, Jharkhand, Uttarakhand, Andhra Pradesh, Goa, Chhattisgarh, J&K) and missing IITs/NITs (Kharagpur, Roorkee, Guwahati, BHU Varanasi, Hyderabad, Patna, Warangal, Rourkela, Calicut, MNIT Jaipur, MANIT Bhopal). Seeded via `npm run db:seed` and verified 65 universities resolving through `/api/universities`. | database/prisma/seed.ts | Supports the new searchable college picker on the waitlist (the previous commit); users can now select from a nationwide pool instead of free-text entry | `0b0da9c` |
| 03:46:51 | Web Feature | **Added** searchable college dropdown on waitlist page — replaced the free-text "College" field with a `ComboBox` picker backed by `/api/universities` (the same registry and pattern already used in onboarding). Shows top matches on focus, filters as you type, falls back to free text if a college isn't in the list or the registry is offline. Verified `eslint` + `tsc --noEmit` clean; tested picker interaction end-to-end against the expanded 65-university registry. | frontend/src/app/waitlist/page.tsx, frontend/src/app/globals.css | Requested as part of the waitlist redesign — better UX than free-text entry, reuses proven onboarding pattern | `4734916` |
| 03:31:17 | Web Feature | **Orchestrated** waitlist page into a full animation layer — builds on the queue-token concept (cb39b39) with staggered page-load sequence, split-flap departure-board digit reveal (bus-stand/hospital counter style) replacing the single slot-machine roll, tear/drop transition at issue moment with punched-chad scatter effect, and micro-interactions on stream picker + input fields. Own ambient texture (scrolling counter-notice ticker + window glow) kept distinct from auth pages' ink-particle motif. All animation gated by `prefers-reduced-motion` in both CSS and JS-timed sequences. Token number remains the real waitlistEntry count, never fabricated. Verified `eslint` + `tsc --noEmit` clean; tested animation respect for reduced-motion flag. | frontend/src/app/waitlist/page.tsx, frontend/src/app/globals.css (+247 lines net animation layer) | Elevates the waitlist from a functional form into a branded, memorable moment-of-issue experience — signature visual treatment that complements the landing/auth redesigns already deployed | `0477000` |
| (this session) | Web Feature | **Redesigned** waitlist page from enrollment-form to queue-token counter ticket — new punched-ticket-spine design along the form card's left edge; on submit, "prints" a real token number (actual `prisma.waitlistEntry.count()` at signup time, genuine data not fabricated) with a digit-roll animation (respects reduced-motion). API response now includes the real `token` count. Verified `eslint` + `tsc --noEmit` clean; tested full curl POST against real Supabase DB; cleaned up test row. | frontend/src/app/waitlist/page.tsx, frontend/src/app/api/waitlist/route.ts | Redesigned `/waitlist` as the second major visual treatment after the original enrollment-form redesign earlier this session; this supersedes `42d5787` with an evolved signature motif (queue ticket instead of student ID) | `cb39b39` |
| (this session) | Web Feature (Redesign) | **Unified all 16 authenticated app pages + admin panel on shared design system** — applied `NotchCard` / `StatCard` / `EmptyState` / `ConfirmDialog` (`useConfirm()`) / `StatProgress` foundation across Dashboard, Subjects (list+detail), Notes (list+editor), Files, Tasks, Attendance, AI Chat/Flashcards/Quiz/Tools, Settings (split into 4-tab `Tabs` layout), Community, Admin panel (new `AdminTopBar` + `AdminSidebar` from `admin-nav.ts` + shadcn `Table` + `Select`). Deleted `stat-ring.tsx` + `attendance-ring.tsx` (zero callers). Fixed missing `.vespor-notch` CSS utility in `globals.css`. Pre-deploy review: `security-reviewer` zero findings, `code-reviewer` found 2 lows (Prettier wrap + missing ConfirmDialogHost), both fixed. `npm run lint` ✅, `tsc --noEmit` ✅, `npm run build` ✅ (~70 routes). Commit `8835a4a` (27 files changed, 991 insertions, 843 deletions; 2 deleted). Deployed `dpl_CBHhp1fm3yA7eRjcMsrseNhPH1QP` → https://vespor.app (READY, verified live). | frontend/{src/app,src/components,src/lib}, frontend/src/app/admin, and removal of superseded component files | Full app redesign — previous session built the foundation components, this session applied them uniformly across all user-facing surfaces per user request ("shared brand" + "unify light/dark" + "include admin" + "foundation first, then pages") | `8835a4a` |

### 2026-07-10 — Friday

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| (this session) | Bug Fix | **BUG-015 — production build had been failing for 2+ days, unnoticed.** `api-auth.ts`'s new auth cache (from `6d8ef9a`) was typed `{ id, plan: string }`; every caller expects the strict `Plan` enum (Stripe checkout also needs `email`/`name`). Confirmed via the Vercel API that every deploy since `6d8ef9a` had failed — the site was silently serving the Jul 8 build. Widened the cache to `{ id, plan: Plan, email, name }`; also closed a latent runtime bug (Stripe checkout could have sent `email: undefined` on a cache hit) | backend, `frontend/src/lib/api-auth.ts` | Found running `npm run build` cold when asked to check for bugs — this time the output was actually read, unlike an earlier false "clean" report this session | `0e06aea` |
| (this session) | Security | **Rate limiting + Zod schema validation added to all 39 API routes**, plus an API-key audit. New `frontend/src/lib/rate-limit.ts` (in-memory fixed-window limiter, 9 named tiers, same Map+TTL pattern as the auth cache); every route now calls it — IP-keyed for the 8 public/unauthenticated routes, user-id-keyed for the other 31. `zod` added as a new dependency; every JSON-body route validated through a `.strict()` schema (rejects unknown fields, explicit length/range caps); upload routes got field-length caps + a hard per-upload byte ceiling. Key audit found no hardcoded secrets; fixed a stale `ADMIN_SECRET`→`ADMIN_EMAILS` leftover in `frontend/.env.example` | backend, all of `frontend/src/app/api/**` | Explicit request: OWASP-aligned hardening — rate limiting, input validation/sanitization, secure key handling | `26645b0` |
| (this session) | Docs/Decisions | **Updated** `BUGS.md` (BUG-015, BUG-016), `CHANGELOG.md`, `WORKLOG.md`, `areas/backend.md`, `docs/DEVOPS.md`'s security-posture table, and restructured this file from 17 topic sections into this date-first layout | docs | Standing rule: every change gets logged the same session; date-first restructure requested explicitly | `5777d4b` |
| (this session) | Security | **Live-verified** the rate limiting + validation from `26645b0`, not just compile-checked: started `npm run dev`, confirmed `/api/universities` 429s at its configured 30/min with correct `Retry-After`/`X-RateLimit-*` headers, confirmed `/api/waitlist` rejects an unexpected field and a malformed email while accepting a valid one, confirmed an unauthenticated request to `/api/subjects` still 401s (rate limiting didn't change auth ordering). Cleaned up the one real DB row the test created; stopped the dev server | backend | Asked "is anything missing — complete it," so verified live instead of leaving the earlier test list as suggestions | `16cd871` (docs) |
| (this session) | Bug Fix | 🟡 Minor ✅ Fixed Batch attendance-summary endpoint ran a dead query inside a `Promise.all` (always-empty `subjectId: { in: [] }`) while the real query ran again sequentially — defeated the parallelism, tripped a lint error | backend | Found running `npm run lint` cold, day after the perf commit shipped | `785359e` |
| (this session) | Bug Fix | 🟡 Minor ✅ Fixed Stray uncommitted edit changed an iOS version-string fallback to an inconsistent format (`"V0.1.0"`) | mobile-native | Found in `git status` at start of session | `785359e` |
| (this session) | Docs/Decisions | **Changed** rewrote root `HANDOFF.md` (was claiming `mobile-native/` uncommitted — false since Jul 8); **fixed** `mobile-native/HANDOFF.md` status table + next-steps; **updated** `TASKS.md`, `FEATURES.md`, `CHANGELOG.md`, `WORKLOG.md`, `areas/frontend.md`, `areas/backend.md`, `areas/database.md`; **added** `ABOUT.md`/`DESIGN_BRIEF.md` to the doc catalogs in `docs/README.md` + `master-overview.md`; **fixed** a stale contradictory closing line in `EXECUTION_PLAN.md`; **updated** root `CLAUDE.md`, `AGENTS.md`, `README.md`, `docs/CODEBASE_MAP.md` status/structure sections | docs (repo-wide) | The Jul 9 work (Android app, perf pass, Capacitor removal, About/design-brief docs) hadn't fully propagated into every tracker | `785359e` |
| (this session) | Docs/Decisions | **Added** this file (`workupdate.md`) — the complete categorized work ledger | docs | Requested explicitly, for Sumayya's Google Sheet data entry | `785359e` |
| (this session) | Mobile (iOS) | **Verified** clean via a real `xcodegen generate` + `xcodebuild` (not just a code read) — `** BUILD SUCCEEDED **`, zero real warnings. Cross-checked every request body the app sends (subjects/tasks/notes create, attendance mark) against the new `.strict()` Zod schemas — exact field-name + enum-casing match, no risk from today's hardening | mobile-native | Asked to check the mobile apps too, after the backend security pass | (verification only, no code change) |
| (this session) | Mobile (Android) | **Fixed** a Kotlin compiler warning at `core/ApiClient.kt:86` (`resp.body?.string().orEmpty()` → `resp.body.string()`, unnecessary safe-call on OkHttp's non-null `Response.body`) — only surfaced because a *clean* rebuild (`gradlew clean --rerun-tasks`) was used instead of trusting cached `UP-TO-DATE` results, which had hidden it in every prior build check | android-native, `core/ApiClient.kt` | Same request-body cross-check as iOS, plus a real clean rebuild instead of trusting cache | `146232a` |
| (this session) | Security | **Ran a focused security review** (Opus sub-agent, full repo context) on the whole rate-limiting/Zod diff (43 files, `cc5f84e..146232a`) — auth-ordering, injection, authz, and data-exposure categories. **Result: zero HIGH/MEDIUM findings.** Confirmed the auth gate always runs before the new rate-limit/Zod code in all 39 routes, no ownership check was weakened, `.strict()` schemas only tighten (never loosen) validation, and the widened `api-auth.ts` cache can't grant elevated access (admin auth never reads it). Noted two out-of-scope/non-issues: `getClientIp()`'s spoofable `X-Forwarded-For` only weakens the rate limiter itself (explicitly excluded, DoS-adjacent), and independently re-verified the Android `resp.body.string()` fix from the row above is NPE-safe (OkHttp's `Response.body` is non-null by type for any real network response) | backend, all of `frontend/src/app/api/**` | Explicit request, following the security-hardening pass, to get an independent review pass | (review only, no code change) |
| (this session) | Docs/Decisions | **Added** the security-review row above to this file and regenerated the commit-by-commit Appendix to cover all 85 commits to date (was missing the 3 most recent) | docs | Keeping this file's own record of itself current | `91d4318` |
| (this session) | Docs/Decisions | **Added** "Vercel Deployment History" section — pulled live from the Vercel API, split into Healthy (pre-outage) / The Outage / Recovery so the BUG-015 outage's shape is visible at a glance | docs | Requested: "put the deployments data in the workupdate.md file," then "create the different sections for it" | `f2eac4d` |
| (this session) | Docs/Decisions | **Added** "Project Status Snapshot," "Open Issues — Not Yet Done," and "Team" sections — a quick-orientation view and a "what's not done yet" list, plus naming the people behind every "Nisham + Claude" row | docs | Requested: "what other things can we add to the workupdate.md file" | `d1b5dc4` |
| (this session) | Docs/Decisions | **Added** "Repo Structure" section — plain-English tour of every top-level folder/root file, what it's for, and the exact date it first appeared (via `git log`) | docs | Requested: explain what each folder/file is, when it was created, in simple sentences | `43aec30` |
| (this session) | Docs/Decisions | **Fixed** the file's own formatting — removed 3 stale "see Section N" cross-references left over from the 17-section→date-first restructure, 2 genuine duplicate rows (BUG-014 fix, D2 schema commit each logged twice), and a double blank line | docs | Requested: "open the workupdate.md file and check the formatting" | `087cc8d` |
| (this session) | Docs/Decisions | **Added** full Bug Registry (16), Feature Registry, Decision Log (12), and Risk Register (9) sections mirroring `BUGS.md`/`FEATURES.md`/`DECISIONS.md`/`RISKS.md`; then **added** Roadmap, Launch Checklist (Go/No-Go), Feedback Log, and Glossary sections mirroring the remaining `docs/project-space/` trackers — this file is now a complete standalone mirror, not just the dated work log | docs | Requested: "does it have the tasks bugs decisions features worklogs risks," then "all the other data from the docs enter the data in it" | `a5cd799` |
| (this session) | CI/DevOps | **Verified** Vercel deploy status repeatedly through this stretch of work (each `workupdate.md` push triggers a production deploy) — every one of the six deploys above went **READY** with zero build/runtime errors, since none of them touch app code | deploy | Asked to check deploy status after each push | (verification only, no code change) |
| (this session) | Docs/Decisions | **Verified** the live site (`scholr-in.vercel.app`) renders correctly post-deploy — hero copy, pricing, nav, testimonials all present, zero runtime errors in the last hour | frontend (verification) | Asked to "check the live site to make sure it looks right" | (verification only, no code change) |
| 02:52 | Docs/Decisions | **Added** the 6 missing self-referential rows + Appendix entries this file's own build-out commits had never logged, closing the "chasing its own tail" gap found by a fresh audit | docs | Asked "is everything is updated in workupdate.md file" | `9e220cb` |
| 02:54 | Docs/Decisions | **Added** "Testing & Review Checklists" section — condensed mirrors of Sumayya's QA test script and the dev code-review checklist, plus a flag on `LAUNCH_READINESS_CHECKLIST.md` as a stale, unfilled template (not a status source) | docs | Asked "and what about the checklists" | `a146c02` |
| 09:30 | CI/DevOps | **Added** a standalone `/landing` route (`frontend/src/app/landing/page.tsx`, a copy of the homepage) — first tried a root-level `landing/` folder, moved inside `frontend/src/app` on request. Live at `/landing` on prod (Next.js App Router serves any folder under `app/`) | frontend | Requested: "put the landing page file in the main root create the folder named landing" → "lets put it inside the frontend-src-app there" | `169c2c4` |
| 09:35 | CI/DevOps | **Merged all 4 open `github_actions`-label Dependabot PRs** — `actions/setup-node` 4→6 (#1), `github/codeql-action` 3→4 (#2), `gitleaks/gitleaks-action` 2→3 (#3), `actions/checkout` 4→7 (#4). All 4 showed a failing CodeQL check; #2/#3 also failed gitleaks (403) and `npm audit` (exit 1) — both already fixed on `main` (`bbbd730`, `0a9397d`), the PR branches were just stale. Updated all 4 branches via the GitHub API, which turned gitleaks/audit green. CodeQL stayed red on all 4 — confirmed via API as a private-repo plan limitation (`code-scanning/default-setup` → 403, no GitHub Advanced Security on this plan), not a code issue; also confirmed no branch protection on `main` (same plan tier), so red checks never blocked the merges. #4 hit a real merge conflict in `ci.yml` after #1–#3 landed (same lines bumped twice) — resolved locally (`checkout@v7` + already-merged `setup-node@v6`), pushed to the PR branch, merged clean | ci, `.github/workflows/*.yml` | Requested: "merge the github_actions ones" → "fix all the failures and merge it" | `0fe5b56`, `e75d7a9`, `76fc345`, `3e08da9` |
| 09:41 | Docs/Decisions | **Logged** the above two items — `TASKS.md` (GH-Actions bumps done, `#13`→`#45` correction), `BUGS.md` (**BUG-017**, the CodeQL limitation), `RISKS.md` (**RISK-10**), `CHANGELOG.md`, `WORKLOG.md`, and `master-overview.md`'s GitHub repo row | docs | Requested: "update all the docs and also the workupdate.md" | `659482d` |
| 09:52 | Docs/Decisions | **Rewrote** `HANDOFF.md` for an end-of-session handoff — goal, current (clean) state, files touched, what was tried and failed this session (Vercel tool misuse, no screenshot tool, the `ci.yml` merge conflict, the CodeQL/GHAS limitation), and next steps; dropped the old Jul 8→9 commit-by-commit narrative in favor of pointing at `workupdate.md`/`CHANGELOG.md`/`WORKLOG.md` | docs | Requested: "write a handoff.md file that captures [goal/current state/files/failed attempts/next step]" | `a953ecf` |
| 09:56 | Docs/Decisions | **Restructured** `HANDOFF.md` into exactly 6 fixed sections — GOAL, CURRENT STATE, FILES, CHANGED, FAILED ATTEMPTS, NEXT STEP — folding the old gotchas/map/resume-commands content into whichever section it belonged under; NEXT STEP now names one single concrete action (start Razorpay KYC + WhatsApp Meta verification) instead of a priority list | docs | Requested exact section names: "#GOAL #CURRENT STATE #FILES #CHANGED #FAILED ATTEMPTS #NEXT STEP" | `c4e8664` |
| 10:02 | Docs/Decisions | **Logged** the two `HANDOFF.md` commits above (`a953ecf`, `c4e8664`) — Work Log rows, live-commit snapshot, Deployment History, Appendix (now 101 commits). Verified via Vercel API that the corresponding deploy was `READY` | docs | Requested: "check the vercel deploy status and also update everything in the workupdate.md" | `6f82adf` |
| 10:07 | Docs/Decisions | **Ran `/init`** — found `CLAUDE.md`'s Structure/Commands/Key files sections still described the pre-monorepo `src/` layout (stale since the `b3c8dd0` restructure); fixed to the actual `frontend/`/`backend/`/`database/`/`ai/` workspace layout, corrected the model count (44→45), and added a new "Architecture" section covering the API-route recipe, the RLS-is-defense-in-depth fact (Prisma bypasses it via `DIRECT_URL`), the guarded-service convention, the AI provider-swap design, the three separate limiting systems, the `StudentStream` persona system, admin-auth-via-Clerk-allowlist, and the waitlist-mode flag. Noted explicitly that no automated test suite exists | docs, `CLAUDE.md` | Requested: `/init` (analyze codebase, create/improve `CLAUDE.md`) | `1c3953e` |
| 10:09 | Docs/Decisions | **Logged** the `/init` commit above (`1c3953e`) — Work Log row, live-commit snapshot, Deployment History, Appendix (now 103 commits). Verified via Vercel API the deploy went `READY` | docs | Requested: "update the workupdate.md" | `3bfdd6b` |
| 10:15 | CI/DevOps | **Ran `/run`** — no project run-skill existed, so launched the Next.js dev server in the background and drove it past a bare launch: homepage rendered real content, the new `/landing` route returned 200, `/api/universities` (public) returned real seeded Supabase data, `/api/subjects` (authed) correctly 401'd with no session, and `/dashboard` correctly triggered Clerk's dev-browser auth handshake (shows as 404 to `curl`, not an app bug — needs a JS browser to complete). Stopped the server cleanly afterward | frontend (verification) | Requested: `/run` | (verification only, no code change) |
| 10:20 | CI/DevOps | **Ran `/security-review` then `/code-review high`** — both found zero diff to review: working tree clean, `HEAD` matches `origin/main` exactly, no commits ahead of the remote. Reported empty findings for both rather than reviewing unrelated existing code | docs (verification) | Requested: `/security-review`, `/code-review` | (verification only, no code change) |
| 10:17 | Docs/Decisions | **Logged** the `/run`/review-check rows above — Work Log entries, live-commit snapshot, Deployment History, Appendix (now 104 commits) | docs | Requested: "update the workupdate.md" | `5675378` |
| 10:27 | CI/DevOps | **Added 10 project subagents** in `.claude/agents/` mapped to Vespor's actual surface areas rather than generic roles: `frontend-engineer`, `api-engineer`, `database-engineer`, `ios-engineer`, `android-engineer`, `ai-engineer`, `devops-engineer`, `docs-tracker` (full-tool engineers), plus `security-reviewer` and `code-reviewer` (read-only, `opus`, mirroring the existing `/security-review`/`/code-review` workflows). Each agent's instructions cite this repo's real conventions and files rather than boilerplate | repo, `.claude/agents/` | Requested: "create all the required and necessary subagents for this project like the big tech company has the employees to do each work" | `773e3cd` |
| 10:29 | CI/DevOps | **Added 2 more subagents**: `cloud-infrastructure-engineer` (hosted Supabase/Vercel/DNS layer — distinct from `devops-engineer`'s CI/CD pipeline focus, grounded in `cloud/README.md`) and `project-manager` (scope/planning decisions against the PRD and `TASKS.md`/`DECISIONS.md`/`RISKS.md` — distinct from `docs-tracker`'s mechanical post-commit sync). Clarified that "backend developer" and "devops" were already covered (`api-engineer`, `devops-engineer`) — no duplicates created | repo, `.claude/agents/` | Requested: "what about other subagents backend developer cloud infrastructure devops project manager and all" → "create the agent teams" | `35648fd` |
| 10:35 | Docs/Decisions | **Logged** the 2-subagent addition above — Work Log row, live-commit snapshot, Deployment History, Appendix | docs | Requested: "update the workupdate.md" | `38f5e8d` |
| 10:42 | CI/DevOps | **Added 3 more subagents**: `qa-engineer` (verifies features by actually running the app — no automated test suite exists, so this mirrors the real manual QA process from `docs/team/sumayya/TEST_CHECKLIST.md`), `debugger` (root-causes a known symptom before fixing — full edit access, unlike the read-only reviewers), and `billing-engineer` (Stripe + Razorpay checkout/webhooks/subscription lifecycle, split out from `api-engineer` given webhook-signature verification is the repo's highest-stakes correctness bar) | repo, `.claude/agents/` | Requested: "and QA subagent and other that is needed for the project" → "and also the bug finder and debugger" | `cc04225` |
| 10:47 | CI/DevOps | **Differentiated each subagent's model** rather than leaving them uniformly `sonnet`: `docs-tracker` → `haiku` (high-volume template-following log work, no novel reasoning), `billing-engineer` → `opus` (money-critical, matches the reviewers/debugger tier). Everything else stayed `sonnet` — the division of labor is sonnet implements the established recipe, opus reviews/root-causes/handles money | repo, `.claude/agents/` | Requested: "and also give the each agents its own models to work" | `1d67a1a` |
| 10:50 | Docs/Decisions | **Logged** the `qa-engineer`/`debugger`/`billing-engineer` addition (`cc04225`) and the model-differentiation commit (`1d67a1a`), plus the previously-pending self-log (`38f5e8d`) — Work Log rows, live-commit snapshot, Deployment History, Appendix (now 110 commits) | docs | Requested: "update the workupdate.md" | `4c91212` |
| 11:21 | Docs/Decisions | **Removed Sarosh and Ayham from the team everywhere** — deleted their per-person doc folders (`docs/team/{sarosh,ayham}/`, 8 files); removed them from every roster (`TEAM.md`, `TEAM_KICKOFF.md`, `master-overview.md`, this file's Team section, `docs/team/README.md`); reassigned their owned areas (AI, cloud/infra, backend, database) to Nisham across workspace READMEs, `CODEBASE_MAP.md`, `ONBOARDING.md`, `START_HERE.md`, source-file owner comments, and 2 subagent files; fixed dangling `docs/team/{ayham,sarosh}/` links in 5 more files; updated the day-1 planning docs (`WORK_PLAN.md`, `STARTER_TASKS.md`, the affan/nisham/sumayya playbooks) to reassign their planned task ownership. Also added `fullstack-developer` subagent and a "Primary folder" line to every existing subagent | repo, docs (repo-wide, ~55 files), `.claude/agents/` | Requested: "remove the sarosh and ayham from the team" (full removal + reassign to Nisham, confirmed); "create the fullstack developer sub agents and give the each subagents its own main folders" | `29e6bba` |
| 11:25 | CI/DevOps | **Added `todayworkupdate.md`** — a lean, single-table, today-only mirror of this file's Work Log rows, wiped clean automatically at 00:00 IST by a new scheduled GitHub Actions workflow (`.github/workflows/reset-today-workupdate.yml`); this file (`workupdate.md`) is untouched by that reset and keeps growing forever, per explicit instruction. **Added `git-controller` subagent** — holds actual merge/push authority, enforces a mandatory review gate (no app-code PR merges without `code-reviewer` + `security-reviewer` signing off clean first; docs/dependency-bump PRs take a lighter CI-only path) | repo, `.claude/agents/`, `.github/workflows/` | Requested: "create the todayworkupdate.md file... it should reset every day at 12:00 am... let workupdate.md do its own work"; "create the subagent named git controler... it should have the control of the repo... if any pull request is [merged] before accepting it should be reviewed by other subagents" | `9d287bf` |
| 11:33 | CI/DevOps | **Added `principal-engineer` and `principal-security-engineer` subagents** — two escalation-only agents, both on the most capable model (opus) with full tool access. `principal-engineer` is the senior full-stack escalation path (30+ years-caliber judgment) for subtle cross-layer bugs whose root cause isn't obvious, architecture/design calls with real tradeoffs, and multi-system incidents — distinct from `fullstack-developer` (routine cross-layer feature slices) and the single-layer specialists (`frontend-engineer`/`api-engineer`/`database-engineer`/`ai-engineer`/`billing-engineer`), which keep the routine work; it's called only when a problem is genuinely hard, ambiguous, or has already stumped another agent. `principal-security-engineer` is the senior cybersecurity escalation path for deep vulnerability analysis, suspected-incident investigation, threat modeling, and authorized pen-testing/exploit-development — distinct from the read-only, checklist-driven `security-reviewer` (routine pre-deploy/end-of-sprint pass) in that it has full tool access to root-cause and actually fix rather than only report | repo, `.claude/agents/` | Requested: "yes, commit and log it" — add principal-engineer and principal-security-engineer escalation subagents | `39c2972` |
| 11:40 | CI/DevOps | **Test-drove the new `principal-engineer` subagent** with a real investigation of the two in-memory `Map`+TTL caches — `lib/api-auth.ts` (auth cache `{id,email,name,plan}`) and `lib/rate-limit.ts` (burst limiter) — both per-serverless-instance, not distributed. It surfaced a genuine architectural risk: after a Stripe/Razorpay plan-change webhook, a *different* warm Vercel instance can serve the stale `plan` for up to the 5-min TTL (a just-upgraded Free→Pro user briefly hits Pro gates as Free); the burst limiter loosens to ~N× the configured limit under N instances. Self-only, time-bounded, self-healing — **not** IDOR (the other 3 cached fields are immutable), and the DB-backed AI daily cap (`lib/ai-rate-limit.ts`) + plan-gate entitlement caps (`lib/plan-gate.ts`) are **not** bypassed. Verdict: ship as-is (latent — billing not wired yet); the concrete trigger to act is billing going live (add auth-cache eviction on the webhook path in the same PR), with a full distributed cache deferred until real multi-instance load. Logged as **RISK-11** in `RISKS.md` + this file's Risk Register | docs, `docs/project-space/RISKS.md` | Requested: test the `principal-engineer` subagent and log the risk it found | (this commit) |
| 11:48 | Security | **Test-drove the new `principal-security-engineer` subagent** with a deep soundness review (not the routine `security-reviewer` checklist) of all 4 webhook signature verifiers — `api/webhooks/{stripe,clerk,razorpay,whatsapp}`. Stripe + Clerk verification are **fully sound** (constant-time compare, correct verify-before-parse ordering, built-in replay protection via timestamp tolerance). It surfaced two real latent replay-protection gaps: **BUG-018** — the Razorpay webhook has no timestamp/nonce check and no dedup on `x-razorpay-event-id`, so a captured valid "subscription active" payload+signature can be replayed later (e.g. after a user cancels) to flip `plan` back to `PRO` via the `user.update` (~L137) — 🟠 Major, payment/entitlement integrity; **BUG-019** — the WhatsApp webhook has no dedup on `messages[].id` and its side effects aren't idempotent, so a replayed payload re-inserts `botMessage` rows and re-fires `sendWhatsAppMessage`/`handleIncoming`, double-applying the command — 🟡 Minor. Both signature-verification paths themselves are sound; the gaps are missing replay/idempotency, not broken HMAC. Both latent (Razorpay/WhatsApp not connected yet) — fix each in the same PR that wires that integration's keys. Logged as **BUG-018/BUG-019** in `BUGS.md` + this file's Bug Registry | docs, `docs/project-space/BUGS.md` | Requested: test the `principal-security-engineer` subagent and log the bugs it found | (this commit) |
| (this session) | Bug Fix | ✅ **BUG-018 fixed — final, correct version (took three attempts, logged here honestly).** The first attempt (`1c2035e`) added a period-end regression guard; **two review passes (`code-reviewer` + `security-reviewer`) found it did not close the exploit** — a legitimate cancel/downgrade carries the same-or-earlier `current_end` as the captured `active` payload it was meant to block, so the guard either let the replay through or could drop a real downgrade. The second attempt (`4f907d7`) replaced it with transaction-wrapped dedup on `x-razorpay-event-id` (persisted `ProcessedWebhookEvent`, unique `(provider, event_id)`), but gated the marker insert on `if (eventId)` and so failed **open** when the header was absent — a residual bypass, since the HMAC signs the body only and an attacker can strip the header from a replayed body+signature. **This commit is the third pass:** read `x-razorpay-event-id` and **fail closed** (400) when missing, then run the marker insert as the first statement of the `$transaction` (marker → subscription upsert → user update) so a replay hits `P2002`, aborts before any mutation, and returns a no-op; a genuine downgrade has a distinct event id and is never blocked. `security-reviewer` gave a clean "fixed" verdict on this version. lint + `tsc --noEmit` clean | backend, `frontend/src/app/api/webhooks/razorpay/route.ts` | The `1c2035e` fix was committed and logged as "✅ Fixed" while still mid-review; review then found it broken. Corrected forward — no amend, no force-push | `a9b9593` |
| (this session) | Docs/Decisions | **Corrected the BUG-018 doc entries in place** across all 5 trackers (`BUGS.md`, this file's Bug Registry + Open Issues, `todayworkupdate.md`, `CHANGELOG.md`, `WORKLOG.md`) — they had described the broken period-end guard and cited `1c2035e`; now they describe the persisted event-id / fail-closed design and cite `a9b9593`, and record the two superseded attempts rather than sanitizing the history | docs | The `4b4d272` auto-log had marked BUG-018 "✅ Fixed" against the wrong (broken) fix; corrected, not appended-over | (this commit) |
| 13:15 | Docs/Decisions | **Found the root cause of the BUG-018 mid-review race and the HANDOFF/tracker self-log loop (entries 122→129): a second, independent Claude Code terminal session (PID 73913, `ttys010`) has been running in this exact repo directory (`/Users/nishhaamm/Desktop/projects/scholr`) since 4:10 PM, started 2 seconds after this session, on its own auto-update-docs cadence.** It committed the first (broken) BUG-018 fix and marked it "✅ Fixed" while this session's review was still in progress on the same uncommitted diff — the two sessions were racing on one working tree. It also drove the entries-122-through-129 loop: each HANDOFF/tracker refresh committed a "logged the previous commit" follow-up, which itself then needed logging, forever. Confirmed via `ps`/`lsof` (distinct `ppid`, distinct `tty`, same `cwd` inode) — not a git hook, GitHub Action, or cron job; all three checked clean. **This entry deliberately breaks that loop: it is not followed by a matching "logged entry N" row** — catching the ledger up to the current `HEAD` is enough; a docs-only commit does not need a commit to log itself. Also corrected a stale count while here: `HANDOFF.md` said "20 subagents," actual count in `.claude/agents/` is **19** | docs, `HANDOFF.md`, `workupdate.md`, `todayworkupdate.md` | User asked "what's running that auto-updates the docs," then "update the docs and the md file and also update the handoff.md" | `0006fa0` (catch-up through here), then this commit |

| ~15:30 | Feature | **Vespor rebrand Phase 6/7 — mobile bundle ID rename (iOS + Android).** iOS: `Scholr/`→`Vespor/`, `ScholrApp.swift`→`VesporApp.swift`, Xcode project regenerated via XcodeGen as `Vespor.xcodeproj`, bundle ID `com.scholr.native`→`com.vespor.native`, full design-system symbol rename (`ScholrCard`→`VesporCard` etc.). **Verified: real `xcodebuild` → `BUILD SUCCEEDED`, zero warnings.** Android: package `com/scholr/android/`→`com/vespor/android/`, `applicationId`/`namespace` `com.scholr.android`→`com.vespor.android`, `ScholrApp.kt`→`VesporApp.kt`, all `package`/`import` lines updated, design-system symbols renamed. **Verified: `./gradlew clean :app:assembleDebug --rerun-tasks` → `BUILD SUCCEEDED in 15m 48s`, not cached.** Both left the live backend URL `https://scholr-in.vercel.app` untouched — correct, Vercel domain not migrated yet (Track B). Resumed from HANDOFF.md; both builds had been verified in the prior session, this is the commit step | mobile-native, android-native (~59 files) | Same approved 7-phase rebrand plan — Phase 6 resumed from HANDOFF.md, committed after both builds were verified green | `da01ffe` |
| ~16:00 | Feature | **Vespor rebrand Phase 7/7 — final sweep, missed references, docs content pass.** Repo-wide case-insensitive grep found ~50 missed `Scholr` references across 56 files — fixed: AI system prompt (`"You are Vespor"`), LICENSE, CONTRIBUTING, SECURITY, START_HERE, 5 package READMEs (@vespor/* refs), SQL comment headers, backend log + comment, PWA sw.js + icon.svg aria-label, and a bulk content pass on ~44 docs that still used "Scholr" as the current product name (ABOUT.md, PRODUCT_BRIEF.md, DESIGN_BRIEF.md, MARKET_ANALYSIS.md, CODEBASE_MAP.md, DEVOPS.md, team playbooks, and ~30 more). Also fixed stale `Scholr_`→`Vespor_` cross-references in 9 docs (filenames already git mv'd in Phase 5). Security-reviewer on legal docs: clean (Tuenx + Gaphatch preserved). Full build sweep: lint ✅, build ✅ (50 routes), prisma validate ✅. Intentionally preserved: live URLs, `scholr-files` bucket, `scholr-beta` project name, `"service":"scholr-backend"`, GitHub repo URL — all Track B / deferred. HANDOFF.md rewritten for completed state. **All 7 rebrand phases done.** | repo-wide (~56 files across root, docs/, frontend/, backend/, database/) | Same approved rebrand plan — Phase 7 resumed from HANDOFF.md; rebrand now complete, remaining work is Track B (external dashboards) | `f9068b6` |
| ~16:15 | Docs/Decisions | **Finalized** HANDOFF.md and all project-space trackers to reflect completed rebrand state — CHANGELOG.md (Phase 6/7 entries), WORKLOG.md (narrative entry), TASKS.md (rebrand done + Track B), DECISIONS.md (DEC-013 vespor.app), FEATURES.md (FEAT-027 rebrand + FEAT-028 domain), master-overview.md (primary URL vespor.app). **All 7 rebrand phases now fully documented across every tracker** | docs | Rebrand complete — trackers needed to reflect the final state | `0325e67` |
| ~16:30 | Docs (URL update) | **Updated** canonical URL from `vespor-in.vercel.app` to `vespor.app` across CLAUDE.md, README.md, docs/BUILD_PLAN.md, docs/EXECUTION_PLAN.md | docs | vespor.app domain live — needed everywhere: README, CLAUDE.md, BUILD_PLAN, EXECUTION_PLAN | `aaf5098` |
| ~23:30 | Infra | **vespor.app domain live.** Added domain to Vercel `scholr` project, updated `NEXT_PUBLIC_APP_URL` env var to `https://vespor.app` (prod + preview), configured DNS A (`@ → 76.76.21.21`) + CNAME (`www → cname.vercel-dns.com`) records at Namecheap, SSL auto-issued, site confirmed serving at `https://vespor.app` (HTTP/2 200). Updated primary URL across CLAUDE.md, README.md, docs/BUILD_PLAN.md, docs/EXECUTION_PLAN.md, HANDOFF.md. `scholr-in.vercel.app` still works as fallback | Vercel, Namecheap, repo docs (5 files) | Domain bought earlier this session; DNS now configured — vespor.app is the canonical production URL, Track B Vercel item complete | `d001a71` |

### 2026-07-11 — Saturday

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| (this session) | Docs/Decisions | **Full docs sync** across all trackers, HANDOFF.md, and remaining scholr references — all docs/project-space/*.md, HANDOFF.md, workupdate.md brought current to HEAD `02675fb`. Remaining non-intentionally-preserved "scholr" → "vespor" references fixed across ~20 files. BUG-019 discrepancy corrected in workupdate.md. | docs (repo-wide) | Standing rule: every change is logged same session; BUG-019 status was wrong in workupdate.md | `02675fb` |
| (cont'd) | Docs/Decisions | **Exhaustive tracker sync** — updated every file to reflect HEAD `43b49a0`. Updated `ROADMAP.md` (vespor.app URL + rebrand complete), `LAUNCH_CHECKLIST.md` (URL), `WIREFRAMES.md` (URL + date), `project-space/README.md` (URL), `FEEDBACK.md` (date bump), `GLOSSARY.md` (date bump), `areas/ai.md` (date bump). Added 3 entries to CHANGELOG.md for commits `d6510ec`/`10b199f`/`43b49a0`. Added WORKLOG.md narrative entry for 2026-07-11. Updated workupdate.md Project Status Snapshot (commit `d001a71`), Vercel Deployment History (7 new entries), Appendix (entries 146-148), and this 2026-07-11 Work Log row. Updated todayworkupdate.md for Jul 11. Ensured HANDOFF.md HEAD ref is `43b49a0`. | docs (repo-wide) | Requested: complete, exhaustive sync of every doc and tracker | (this commit) |

### 2026-07-09 — Thursday

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| 00:36 | Mobile (iOS) | **Changed** set the Clerk publishable key (was empty); **added** request timeouts, a 45s JWT cache, a 3s splash timeout, instant-tab-switch caching on all 5 view models | mobile-native | Perf/UX pass right after the first build | `11027ea` |
| 02:03 | Mobile (Android) | **Added** ground-up native Kotlin + Jetpack Compose (Material 3) Android app — mirrors the iOS app at core-surface parity; official Clerk Android SDK; verified `assembleDebug` green + installs/launches on an API-35 emulator | android-native | Android counterpart to the iOS native app | `ef55ea0` |
| 02:21 | Performance | **Added** API `Cache-Control` headers on every GET route; a 5-min in-memory auth cache (skips ~95% of DB user lookups); new batch endpoint `GET /api/attendance/summary`; 4 composite DB indexes (`AttendanceRecord`, `Task`, `Subject`, `Note`); iOS `URLCache` (10MB) + in-memory response cache; a matching `useAttendanceSummary()` frontend hook | frontend, backend, database, mobile-native | Both native apps were doing N+1 attendance calls with no caching — this was the fix | `6d8ef9a` |
| 02:21 | Mobile (iOS) | **Added** `URLCache` (10MB, disk-backed) + in-memory response cache; attendance overview switched to the new batch summary endpoint | mobile-native | Part of the cross-platform perf pass — see the Performance row directly above (same commit) | `6d8ef9a` |
| 09:21 | Mobile (iOS) | **Added** `Support/DataStore.swift` — a centralized SwiftUI data store (SWR caching, optimistic mutations, request dedup, prefetch) — **not yet wired into any view** (still true as of Jul 10) | mobile-native | Scaffolded for a future data-layer consolidation pass | `66f30a2` |
| 09:21 | Docs/Decisions | **Added** `docs/ABOUT.md` (public About-page content) + `docs/DESIGN_BRIEF.md` (design-tool prompt, exact brand tokens + screen checklist) | docs | Needed source content for the public site + a design brief for cross-platform consistency | `66f30a2` |
| 10:23 | Mobile (Capacitor, removed) | **Removed** the entire Capacitor `mobile/` app (iOS + Android shells) and its npm workspace entry | mobile | Superseded by the native `mobile-native/` (iOS) and `android-native/` (Android) apps, both built and verified | `8e983e7` |

### 2026-07-08 — Wednesday

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| 14:30 | Docs/Decisions | **Changed** full doc sync — fixed trackers still describing pre-Jul-3 state ("Clerk keys are the blocker"), missing commits, stale dates — 15 files | docs | Docs had drifted again over a multi-day gap | `664c10e` |
| 14:45 | Docs/Decisions | **Added** a log entry confirming the doc-sync deploy + a mobile re-verification | docs | Closing the loop on the previous entry | `12c10a4` |
| 22:07 | Mobile (iOS) | **Added** ground-up native SwiftUI iOS app — Dashboard, Subjects, Attendance+bunk calculator, Tasks, Notes, Settings; native Clerk iOS SDK auth. Along the way, **fixed** an unsigned-build bug where Clerk couldn't write its Keychain token (every sign-in → 401); **removed** a duplicate `onOpenURL` handler | mobile-native | Wanted a fast, native (no-WebView) mobile experience | `a8b066e` |

### 2026-07-06 — Monday

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| 10:55 | Docs/Decisions | **Changed** logged MVP-day state across 10 files: new primary URL, 10/10 E2E, production Clerk formally deferred to Beta | docs | MVP shipped — needed a full status snapshot | `4871f5f` |
| 11:04 | Mobile (Capacitor, removed) | **Changed** repointed the WebView at the new primary MVP URL (`scholr-in.vercel.app`) | mobile | URL changed for the MVP launch | `66b41d2` |
| 11:14 | Bug Fix | 🟠 Major ✅ Fixed Capacitor iOS app rendered **blank** — WebView blocked Clerk's cross-domain auth-handshake redirect and kicked it to Safari → allowed the Clerk/OAuth domains in `server.allowNavigation` | mobile (Capacitor, now removed) | Found rebuilding for the new MVP URL — **BUG-014** | `1b2c5d8` |
| 11:15 | Docs/Decisions | **Added** BUG-014 log entry | docs | Bug tracking | `0900086` |

### 2026-07-04 — Saturday

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| 00:31 | Docs/Decisions | **Added** the first `master-overview.md` — single-file map of status/stack/services/roadmap/team | docs | Needed one place that explains everything | `df12a6b` |
| 00:44 | Admin | **Changed** replaced the shared admin password with a **Clerk email allowlist** (`ADMIN_EMAILS`) | backend, security | Security review flagged the shared password as weak/brute-forceable | `151650b` (#39) |
| 01:05 | Docs/Decisions | **Changed** moved `master-overview.md` into `docs/` | docs | Organization | `c9ea430` |
| 01:08 | Docs/Decisions | **Changed** replaced the terse doc-map with a full categorized catalog of every `docs/` file | docs | Doc folder had grown large enough to need a real index | `473446b` |
| 01:11 | Docs/Decisions | **Changed** swept the Beta date **Aug 3 → Aug 1** and the old Vercel URL → canonical, across 32 files | docs | Founder-decision date change + deploy consolidation, needed everywhere | `f2678e1` |
| 01:14 | Mobile (Capacitor, removed) | **Fixed** the WebView was pointed at a deprecated, stale deployment URL | mobile | Repointed to the canonical URL so mobile wasn't showing old code | `aede80e` |
| 01:21 | Docs/Decisions | **Changed** recorded that the old `frontend` Vercel project was actually deleted | docs, deploy | Consolidating to one deployment | `7f77d92` |
| 01:30 | Bug Fix | 🟡 Minor ✅ Fixed Community stream filter's default value could be an unreachable/disabled option (`COMMERCE`), rendering a blank controlled `<select>` → default now only picks a selectable stream | frontend | `/code-review high` finding on the streams diff — **BUG-002** | `b606ae0` (#40) |
| 01:46 | AI | **Changed** added upstream (NVIDIA) error logging to AI routes | ai, backend | Production 502s weren't diagnosable from logs — pre-MVP E2E pass found the outage | `dc916aa` (#41) |
| 02:23 | AI | **Fixed** AI calls had no timeout and could hang ~300s to a 504 — added a 45s abort guard | ai, backend | Bug found during the production AI outage investigation | `c8dc2d4` (#42) |
| 03:05 | AI | **Changed** swapped AI provider a second time, **NVIDIA → Groq** (Llama 3.3 70B `versatile`) — current provider | ai | NVIDIA authenticated but hung on every completion, even after a key refresh; Groq is a genuine drop-in (OpenAI-compatible) | `d01ed12` (#43) |
| 03:34 | Docs/Decisions | **Added** the `docs/project-space/` tracking hub from scratch (`FEATURES.md`, `TASKS.md`, `BUGS.md`, `CHANGELOG.md`, `WORKLOG.md`, `FEEDBACK.md`, per-area files) | docs | Needed a founder-owned, populated, living tracking system | `6a58889` |
| 10:41 | Docs/Decisions | **Added** `ROADMAP.md`, `WIREFRAMES.md`, `DECISIONS.md`, `RISKS.md`, `LAUNCH_CHECKLIST.md`, `GLOSSARY.md` | docs | Rounding out the tracking hub with standard PM artifacts | `2a0f15a` |
| 11:10 | Docs/Decisions | **Changed** swept 8 docs that still named NVIDIA as the AI provider after the Groq swap | docs | Docs drift after the provider change (#43) | `291d5e7` |
| 11:16 | Docs/Decisions | **Changed** rewrote every team member's `TASKS.md` to reflect actual current state | docs, team | Original sprint plans were all-unchecked even though the work was built | `83fb731` |

### 2026-07-03 — Friday

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| 12:11 | Web Feature | **Added** public waitlist page + landing CTA swap (behind `NEXT_PUBLIC_WAITLIST_MODE`) | frontend, backend | Founder decision (Jul 3): India-only launch, Engineering/Medical modes, Beta moved to Aug 1 — Clerk sign-up wasn't live yet so CTAs point to a waitlist instead | `0794947` (#30) |
| 12:17 | Admin | **Added** founder dashboard `/admin` — waitlist stats, product usage, sales pipeline (initially password-gated) | frontend, backend | Founder needed one screen for launch metrics | `3004889` (#32) |
| 19:37 | Web Feature | **Changed** marked `scholr-phi-opal.vercel.app` (the Git-connected project) canonical; fixed Vercel framework/root-dir config via API | deploy | The manually-deployed `frontend` project was drifting from the real one | `9021b74` (#33) |
| 23:31 | Streams | **Added** `StudentStream` enum + `StudentProfile.stream` + `CommunityFile.stream` columns (PR 1/4 — schema foundation) | database | Founder decision: Engineering (MVP) + Medical (Beta) student modes | `491d04d` (#34) |
| 23:33 | Streams | **Added** onboarding stream-picker step + settings stream selector (PR 2/4) | frontend, backend | Users need to declare/change their stream | `22c23e0` (#38) |
| 23:34 | Streams | **Added** community file stream-stamping + stream filter + badge (PR 3/4) | frontend, backend | Community content should be filterable by stream | `ef4950e` (#36) |
| 23:35 | Streams | **Added** stream-aware AI personas across all 5 AI routes (PR 4/4) | ai | AI tone/examples should match the student's stream (engineering vs. medical) | `994639c` (#37) |

### 2026-07-02 — Thursday

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| 11:29 | Billing | **Added** Stripe billing — checkout, customer portal, signature-verified webhook, plan-gate rules; also enforced the previously-unenforced free-tier 5-subject cap | backend, billing | M6 milestone | `9978d6d` (#11) |
| 11:36 | Mobile (Capacitor, removed) | **Added** Capacitor workspace scaffold (`mobile/`) for iOS + Android WebView wrappers | mobile | Cheapest way to get a mobile shell around the existing web app | `42af3ce` (#12) |
| 11:44 | Mobile (Capacitor, removed) | **Added** generated native iOS (Xcode) + Android (Gradle) Capacitor shells | mobile | Needed real native projects to build/run | `668e6ea` (#14) |
| 12:29 | Billing | **Added** Razorpay (India/UPI) billing alongside Stripe — HMAC-verified webhook | backend, billing | B2 milestone — India-first payment method | `d1ecb25` (#17) |
| 12:29 | Community | **Added** real community library (browse/upload/download, Pro-gated upload, university filter) replacing the "coming soon" placeholder | frontend, backend | B1 milestone | `a9a74f2` (#16) |
| 12:29 | WhatsApp | **Added** WhatsApp Cloud API bot — signature-verified webhook, link/help/save/ask/bunk commands | backend, whatsapp | B3 milestone | `ac16468` (#18) |
| 12:29 | WhatsApp | **Added** WhatsApp link UI + storage-usage bar in Settings | frontend | B4 milestone | `4eb9cf6` (#19) |
| 12:29 | CI/DevOps | **Added** `docs/lifecycle/` — 21 documents across all 5 product-lifecycle phases + master index | docs | Wanted a narrative why/what/how/after layer on top of the PRD | `3f13424` (#10) |
| 12:29 | CI/DevOps | **Changed** synced `BUILD_PLAN.md`/`EXECUTION_PLAN.md` to actual reality (were showing day 2 as "next" while much more was built) | docs | Docs had drifted from the real build state | `f935f2f` (#15) |
| 12:30 | Email/Monitoring | **Added** Resend transactional emails — welcome, upgrade confirmation, task-digest cron | backend, email | B6 milestone | `b0cf1f7` (#20) |
| 12:36 | Email/Monitoring | **Added** Sentry (errors) + PostHog (analytics), both guarded/no-op until keys exist | backend, frontend, monitoring | B7 milestone | `f1fafde` (#21) |
| 12:40 | Web Feature | **Added** subject detail `[id]` page (header, notes, tasks, files, attendance link) | frontend, backend | Closed an M2 scope gap | `a3cb8e3` (#22) |
| 12:42 | Web Feature | **Added** idempotent demo-seed script (Pro demo user: 5 subjects, 15 notes, 10 tasks, ~150 attendance rows, decks, quizzes, community files) + `docs/WALKTHROUGH.md` | database, docs | Needed a realistic demo account for investor/team walkthroughs | `6bcd9ad` (#23) |
| 12:51 | Bug Fix | 🟠 Major ✅ Fixed WhatsApp OTP used `Math.random()` (not cryptographically secure) → switched to `crypto.randomInt` | backend, whatsapp, security | Security review finding | `3dda86a` (#24) |
| 22:29 | Bug Fix | 🟠 Major ✅ Fixed File upload didn't verify the uploader owned the target subject (IDOR) → scoped lookup to current user | backend, security | Security review finding — **BUG-010** | `4d02755` (#25) |
| 22:32 | Bug Fix | 🟡 Minor ✅ Fixed gitleaks CI check failed 403 (missing token permission) → granted `pull-requests: read` | ci | CI red — **BUG-011** | `bbbd730` (#26) |
| 22:39 | CI/DevOps | **Added** `CRON_SECRET` documentation in env templates | docs, ci | Was missing, needed by the digest cron | `390274a` (#27) |
| 22:43 | CI/DevOps | **Added** tracking of outstanding CI/deploy follow-ups | docs | Kept a running list of red CI checks + Vercel fixes | `3f80d6c` (#28) |
| 23:31 | Bug Fix | 🟡 Minor ✅ Fixed `/settings` prerender crashed in CI with no Clerk key (unconditional `SignOutButton`) → guarded it | frontend, ci | CI red — **BUG-012** | `0a9397d` (#29) |

### 2026-07-01 — Wednesday

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| 10:27 | Foundation/Setup | **Changed** logged Supabase connected + first deploy live; Clerk keys flagged as next step | docs | Status tracking | `a8a537d` |
| 10:39 | Web Feature | **Added** auto-provisioning of the DB user row from Clerk on first access (fallback if the webhook hasn't landed yet) | backend, auth | Fixed a 404-right-after-signup race; also — Clerk keys wired in, auth went live for the first time | `3ac2dbd` |
| 11:03 | Web Feature | **Added** task tracker (CRUD, priority, overdue) **and** attendance + **bunk calculator ⭐** (the flagship feature) | frontend, backend | M3/M4 milestones | `8da0620` |
| 11:08 | Web Feature | **Added** investor-quality landing page (hero, features, pricing, testimonials) | frontend | M7 milestone | `d7ef81c` |
| 11:18 | Web Feature | **Added** notes (TipTap rich editor, autosave) and file upload (Supabase Storage, plan-based size limits) | frontend, backend | M3 milestone | `96a29f2` |
| 11:28 | AI | **Added** AI flashcards + quiz generation (first provider: Claude Haiku), rate-limited (3/day free) | ai, backend | M5 milestone | `de9dbe0` |
| 11:43 | AI | **Changed** swapped AI provider from Claude SDK to **NVIDIA NIM** (Llama 3.3 70B, free tier) | ai | Cost — NVIDIA's free tier was viable at the time | `e2d0fca` |
| 15:29 | Web Feature | **Added** Settings, Community placeholder, Pricing, Contact pages (closed two dead nav links); Tasks got List/Board/Calendar views; AI got a concept explainer + mind-map generator | frontend, ai | Found feature gaps benchmarking a competitor | `7d1135c` |
| 15:40 | Web Feature | **Changed** UI "premium makeover" — animated aurora background, dark-by-default theme, circular stat rings, serif accent font | frontend (design) | Visual polish pass | `464c2d1` |
| 15:50 | AI | **Added** streaming AI chat copilot (`/ai/chat`, Claude.ai-style UI); **changed** theme to true-black + warm coral accent | ai, frontend | Rounding out the AI suite with a chat interface | `6c8571b` |

### 2026-06-30 — Tuesday

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| 00:49 | Foundation/Setup | **Changed** made `frontend/` deployable standalone on Vercel (schema copy + sync script) | deploy, frontend | First live deploy needed a self-contained build | `98ea11a` |

### 2026-06-29 — Monday

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| 00:06 | Foundation/Setup | **Added** `INVESTOR_OVERVIEW.md`, `TEAM_OVERVIEW.md`, docs index `README.md` | docs | Needed investor + team-facing orientation docs | `9261695` |
| 16:45 | Foundation/Setup | **Changed** restructured the whole repo into an npm-workspaces monorepo (`frontend/`, `backend/`, `database/`, `ai/`); rewrote CI for the monorepo; added CodeQL/gitleaks/Dependabot/security headers; set up the PWA; wrote every per-person team doc folder + toolkits; added onboarding/codebase-map/investor/product/market/legal docs | whole repo | Needed to separate concerns before the codebase grew further | `b3c8dd0` |
| 16:55 | Web Feature | **Added** dashboard (live stats, weekly chart, mastery widget) + subject library CRUD | frontend, backend | M2 milestone | `5306a40` |

### 2026-06-28 — Sunday

| Time | Category | What (Added/Changed/Fixed/Removed) | Where | Why | Ref |
|---|---|---|---|---|---|
| 16:54 | Foundation/Setup | **Added** Next.js 14 scaffold — App Router, TypeScript, `src/` dir, Tailwind, shadcn/ui (12 components) themed to MD3 tokens, Manrope+Inter fonts, light/dark theme vars | frontend (whole app) | Day 1 of the build — every later feature needs this foundation | `4b6ab14` |
| 17:05 | Foundation/Setup | **Added** `CLAUDE.md` (repo guide for AI coding sessions); ticked Day 1 done in `BUILD_PLAN.md` | docs | So every future session has working conventions from day one | `934ff50` |
| 17:24 | Foundation/Setup | **Added** full `README.md`, proprietary `LICENSE`, GitHub Actions CI (lint/typecheck/build), PR + issue templates, `SECURITY.md`, `CONTRIBUTING.md` | repo root, CI | Professional repo hygiene before real feature work | `ea90e30` |
| 17:37 | Foundation/Setup | **Added** full 44-model `schema.prisma` (5 core + 27 student + 8 teacher/Phase-2 + 4 institution), pgvector support, seed of 20 Indian universities, RLS policy file, storage policy file | database | The DB schema everything else depends on | `9713836` |
| 17:43 | Foundation/Setup | **Added** Clerk auth scaffold — middleware, sign-in/up pages, webhook → DB user sync, `use-user` hook | frontend, auth | Auth is needed before any user-owned feature | `2667413` |
| 17:48 | Foundation/Setup | **Added** `docs/KEYS_NEEDED.md` — prioritized credential checklist | docs | So slow-approval services (WhatsApp, Razorpay) get started early | `4c5c3280` |
| 17:50 | Foundation/Setup | **Changed** reformatted `KEYS_NEEDED.md` with clearer tables | docs | Readability only | `f2aa60f` |
| 19:35 | Foundation/Setup | **Changed** reset project timeline to MVP Jul 6 / Beta Aug 3 (was Jul 31) | docs (planning) | Founder-stated dates that day (business decision) | `dbc4de3` |
| 19:49 | Foundation/Setup | **Added** `docs/EXECUTION_PLAN.md` — phased MVP (M0–M7) + Beta (B1–B8) plan | docs | Needed a single live plan to build against | `e38c4fe` |
| 20:39 | Foundation/Setup | **Added** app shell (Sidebar/TopBar/dashboard layout) + 4-step onboarding wizard, built offline (no service keys yet) | frontend | M1 milestone | `7d6b2d5` |

---

## Vercel Deployment History

**Pulled live from the Vercel API** (project `scholr`, `prj_0WTbRE3pvh0SDejkCvpk45bdySF0`) — one row per commit that triggered a `main`/production deployment. Where a commit was redeployed more than once (e.g. after an env-var change), the **final** state is shown. Split into three sections so the outage stands out instead of getting lost in a flat list. Covers `151650b` (2026-07-04) through `9d287bf` (2026-07-10, today) — the range the Vercel API returned in this session's queries; earlier history can be pulled the same way (`list_deployments`) if needed.

**The headline number: 6 consecutive failed production deployments, 2026-07-09 02:21 → 2026-07-10 01:22.** End users never saw an error page — Vercel keeps serving the last successful deployment when a new one fails, so the site quietly ran the Jul 8 build the whole time. Nobody noticed until this session's bug check found it. Full root-cause writeup: `BUGS.md` → BUG-015.

### Section A — Healthy, pre-outage (2026-07-04 → 2026-07-08)

| Date · Time IST | Commit | State | Notes |
|---|---|---|---|
| 2026-07-04 00:44 | `151650b` — feat(admin): Clerk email allowlist (#39) | ✅ READY | Redeployed once (env var), final state READY |
| 2026-07-04 01:05 | `c9ea430` — docs: move master-overview.md into docs/ | ✅ READY | |
| 2026-07-04 01:08 | `473446b` — docs(master-overview): full doc catalog | ✅ READY | |
| 2026-07-04 01:11 | `f2678e1` — docs: sweep Beta date + canonical URL (32 files) | ✅ READY | |
| 2026-07-04 01:14 | `aede80e` — fix(mobile): canonical Capacitor server.url | ✅ READY | |
| 2026-07-04 01:21 | `7f77d92` — docs: mark old frontend Vercel project deleted | ✅ READY | |
| 2026-07-04 01:30 | `b606ae0` — fix(community): stream filter fallback (#40, BUG-002) | ✅ READY | |
| 2026-07-04 01:46 | `dc916aa` — chore(ai): log upstream provider errors (#41) | ✅ READY | Redeployed once, final state READY |
| 2026-07-04 02:23 | `c8dc2d4` — fix(ai): 45s AI timeout guard (#42) | ✅ READY | |
| 2026-07-04 03:05 | `d01ed12` — feat(ai): switch provider to Groq (#43) | ✅ READY | |
| 2026-07-04 03:34 | `6a58889` — docs: project-space tracking hub | ✅ READY | |
| 2026-07-04 10:41 | `2a0f15a` — docs(project-space): roadmap/wireframes/decisions/risks | ✅ READY | |
| 2026-07-04 11:10 | `291d5e7` — docs: sweep NVIDIA→Groq across planning docs | ✅ READY | |
| 2026-07-04 11:16 | `83fb731` — docs(team): update every member's TASKS | ✅ READY | Redeployed once, final state READY |
| 2026-07-06 10:55 | `4871f5f` — docs: MVP status, scholr-in.vercel.app primary | ✅ READY | |
| 2026-07-06 11:04 | `66b41d2` — chore(mobile): Capacitor server.url → scholr-in | ✅ READY | |
| 2026-07-06 11:14 | `1b2c5d8` — fix(mobile): allow Clerk/OAuth domains (BUG-014) | ✅ READY | |
| 2026-07-06 11:15 | `0900086` — docs(bugs): log BUG-014 fixed | ✅ READY | |
| 2026-07-08 14:30 | `664c10e` — docs: full doc sync | ✅ READY | |
| 2026-07-08 14:45 | `12c10a4` — docs(project-space): doc-sync + re-verification | ✅ READY | **Last good deploy before the outage** |

### Section B — 🔴 The outage (2026-07-09 02:21 → 2026-07-10 01:22)

| Date · Time IST | Commit | State | Notes |
|---|---|---|---|
| 2026-07-09 02:21 | `6d8ef9a` — perf: cache headers + auth cache + DB indexes | 🔴 ERROR | **Outage begins** — auth-cache type mismatch broke `next build`'s type-check (BUG-015) |
| 2026-07-09 09:21 | `66f30a2` — docs: About page + design brief; wip DataStore | 🔴 ERROR | Docs-only commit, but the pre-existing build break carries through |
| 2026-07-09 10:23 | `8e983e7` — chore: remove Capacitor, native mobile only | 🔴 ERROR | |
| 2026-07-10 00:39 | `785359e` — fix(attendance): dead-query bug + doc sweep | 🔴 ERROR | Fixed a real bug, but not yet the root-cause build break |
| 2026-07-10 00:43 | `043c17c` — docs(workupdate): commit-by-commit appendix | 🔴 ERROR | |
| 2026-07-10 00:50 | `cc5f84e` — docs(workupdate): PDF-friendly formatting | 🔴 ERROR | Site silently still serving the Jul 8 build (`12c10a4`) this whole time |

### Section C — Recovery + post-fix (2026-07-10, from the auth-cache fix onward)

| Date · Time IST | Commit | State | Notes |
|---|---|---|---|
| 2026-07-10 01:22 | `0e06aea` — fix(auth): widen auth-cache type (BUG-015 fix) | ✅ READY | **Outage ends** — 6 failed deploys, found + fixed same session |
| 2026-07-10 01:42 | `26645b0` — security: rate limiting + Zod on all 39 routes | ✅ READY | |
| 2026-07-10 01:52 | `5777d4b` — docs: BUG-015/016 + workupdate.md restructure | ✅ READY | |
| 2026-07-10 01:59 | `16cd871` — docs: log live-verification session | ✅ READY | |
| 2026-07-10 02:06 | `146232a` — fix(android-native): Kotlin warning + mobile check | ✅ READY | |
| 2026-07-10 02:52 | `9e220cb` — docs(workupdate): log self-referential commits | ✅ READY | |
| 2026-07-10 02:54 | `a146c02` — docs(workupdate): Testing & Review Checklists | ✅ READY | |
| 2026-07-10 09:30 | `0fe5b56` — chore(deps): bump actions/setup-node 4→6 (#1) | ✅ READY | |
| 2026-07-10 09:30 | `e75d7a9` — build(deps): bump github/codeql-action 3→4 (#2) | ✅ READY | |
| 2026-07-10 09:30 | `76fc345` — build(deps): bump gitleaks/gitleaks-action 2→3 (#3) | ✅ READY | |
| 2026-07-10 09:35 | `3e08da9` — chore(deps): bump actions/checkout 4→7 (#4) | ✅ READY | Needed a real merge-conflict fix in `ci.yml` first |
| 2026-07-10 09:41 | `169c2c4` — chore(frontend): add /landing route | ✅ READY | |
| 2026-07-10 09:42 | `659482d` — docs: log GH-Actions merges, CodeQL/GHAS limitation | ✅ READY | |
| 2026-07-10 09:52 | `a953ecf` — docs(handoff): rewrite for end-of-session handoff | ✅ READY | |
| 2026-07-10 09:56 | `c4e8664` — docs(handoff): restructure into 6 fixed sections | ✅ READY | |
| 2026-07-10 10:02 | `6f82adf` — docs(workupdate): log the HANDOFF.md rewrite + restructure commits | ✅ READY | |
| 2026-07-10 10:07 | `1c3953e` — docs(claude): fix stale monorepo structure, add architecture notes | ✅ READY | |
| 2026-07-10 10:09 | `3bfdd6b` — docs(workupdate): log the /init CLAUDE.md rewrite + self-catch-up | ✅ READY | |
| 2026-07-10 10:17 | `5675378` — docs(workupdate): log self-catch-up, /run verification, empty-diff reviews | ✅ READY | |
| 2026-07-10 10:27 | `773e3cd` — chore(agents): add 10 project subagents | ✅ READY | |
| 2026-07-10 10:29 | `35648fd` — chore(agents): add cloud-infrastructure-engineer and project-manager | ✅ READY | |
| 2026-07-10 10:32 | `38f5e8d` — docs(workupdate): log all 12 subagents + fix appendix count drift | ✅ READY | |
| 2026-07-10 10:38 | `cc04225` — chore(agents): add qa-engineer, debugger, and billing-engineer | ✅ READY | |
| 2026-07-10 10:47 | `1d67a1a` — chore(agents): differentiate model assignment per agent | ✅ READY | |
| 2026-07-10 10:50 | `4c91212` — docs(workupdate): log qa-engineer/debugger/billing-engineer + model differentiation | ✅ READY | |
| 2026-07-10 11:21 | `29e6bba` — chore(team): remove Sarosh and Ayham, Nisham absorbs their ownership areas | ✅ READY | |
| 2026-07-10 11:25 | `9d287bf` — feat(docs): add todayworkupdate.md (daily reset) + git-controller subagent | ✅ READY | |
| 2026-07-10 11:33 | `39c2972` — chore(agents): add principal-engineer and principal-security-engineer | ✅ READY | |
| 2026-07-10 ~15:30 | `da01ffe` — feat(rebrand): Phase 6/7 mobile bundle ID rename (iOS + Android) | ✅ READY | |
| 2026-07-10 ~16:00 | `f9068b6` — feat(rebrand): Phase 7/7 final sweep — all 7 rebrand phases complete | ✅ READY | |
| 2026-07-10 ~16:15 | `0325e67` — docs(rebrand): finalize HANDOFF.md + trackers | ✅ READY | |
| 2026-07-10 ~16:30 | `aaf5098` — chore(repo): update canonical URL to vespor.app | ✅ READY | |
| 2026-07-10 ~23:30 | `d001a71` — docs(handoff): mark vespor.app domain fully done | ✅ READY | |
| 2026-07-10 ~23:50 | `8c332a5` — docs(trackers): log vespor.app domain + DNS setup across trackers | ✅ READY | Docs-only |
| 2026-07-10 ~23:55 | `41057d3` — docs(project-space): full tracker sync — rebrand complete, vespor.app live | ✅ READY | Docs-only |
| 2026-07-10 ~23:57 | `02675fb` — chore(hooks): add Stop hook | ✅ READY | Config-only |
| 2026-07-11 00:05 | `d6510ec` — docs: full sync — trackers, HANDOFF, final scholr→vespor sweep (21 files) | ✅ READY | Docs-only |
| 2026-07-11 00:07 | `10b199f` — chore(docs): update build-location paths (CLAUDE.md/AGENTS.md/CONTRIBUTING.md) | ✅ READY | Docs-only |
| 2026-07-11 00:08 | `43b49a0` — docs(handoff): bump HEAD ref + update paths to vespor | ✅ READY | Docs-only |
| 2026-07-14 (this session) | `cb39b39` — redesign(waitlist): rebuild as queue-token counter ticket | ✅ READY | Manual `vercel deploy --prod` workaround (GitHub auto-deploy still broken); deployment `dpl_28PeoJJKdycNTfJdr8zkra18EAbw` |
| 2026-07-14 (this session) | `8835a4a` — redesign(dashboard): unify all 16 app + admin pages on design system | ✅ READY | Full app redesign (NotchCard/StatCard/EmptyState foundation applied across Dashboard/Subjects/Notes/Files/Tasks/Attendance/AI/Community/Settings + Admin panel), 27 files changed, 2 deleted, pre-deploy review clean (security-reviewer + code-reviewer), verified `npm run build` succeeds; deployment `dpl_CBHhp1fm3yA7eRjcMsrseNhPH1QP` |
| — | **Currently live** — https://vespor.app (primary; `scholr-in.vercel.app` fallback) | | Latest deploy `dpl_CBHhp1fm3yA7eRjcMsrseNhPH1QP` serves |

---

## Appendix — Commit-by-Commit Detail (Committed / Pushed / Reviewed / Files & Folders)

**Master lookup table** — every commit that has ever landed on `main` (158 as of this writing), one row each. Cross-reference any date-table row above via its **Ref** column (commit hash).

- **"Pushed / Merged to `main`"**: from `2026-07-02` onward the team used GitHub Pull Requests for feature work — that column shows the exact PR number and merge timestamp (via `gh pr list`, UTC converted to IST). Everything else (including most docs-only commits and this whole session) went straight to `main` — shown as "Direct push to `main` (no PR)." The push happens the same session as the commit in both cases (solo-founder + AI pair-programming workflow) — there's no meaningful gap to report beyond the Date/Day/Time already shown.
- **"Reviewed?"**: `gh pr list` shows **zero** GitHub PR-review threads across all pull requests ever opened on this repo — this project has never used GitHub's review feature. Rows marked "✅ Yes" went through an **ad-hoc review inside a Claude Code session** instead (`/code-review` and/or `/security-review`, run directly against the diff). Everything else is "— none."
  - `*` **Streams-diff review** — 2026-07-04: one `/security-review` + `/code-review high` pass ran once across all four streams PRs together.
  - † **Sprint-4 security review** — an ad-hoc pass covering the whole Sprint-4 diff; found only the WhatsApp OTP issue.
  - ‡ **Opus security review** — 2026-07-10: a dedicated Opus sub-agent reviewed the full rate-limiting/Zod diff (43 files) for auth-bypass, injection, and data-exposure issues. Zero HIGH/MEDIUM findings; see the Jul 10 Security row above for detail.
- **"Files & Folders Touched"**: condensed to a readable depth; the exact full file list for any commit is always `git show --stat <hash>`.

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
| 38 | 2026-07-02 · Thursday · 12:51 | PR #24 merged 2026-07-02 12:51 IST | Yes — Sprint-4 security review† | docs/BUILD_PLAN.md; docs/EXECUTION_PLAN.md; frontend/src/app/api/… (3 files) | `3dda86a` — fix(security): CSPRNG for WhatsApp OTP + re-sync plan docs (#24) |
| 39 | 2026-07-02 · Thursday · 22:29 | PR #25 merged 2026-07-02 22:29 IST | — none | frontend/src/app/api/… (1 files) | `4d02755` — fix(security): verify subject ownership on file upload (#25) |
| 40 | 2026-07-02 · Thursday · 22:32 | PR #26 merged 2026-07-02 22:32 IST | — none | .github/workflows/secret-scan.yml (1 files) | `bbbd730` — ci: grant gitleaks pull-requests read permission (#26) |
| 41 | 2026-07-02 · Thursday · 22:39 | PR #27 merged 2026-07-02 22:39 IST | — none | .env.example; database/.env.example; frontend/.env.example (3 files) | `390274a` — chore: document CRON_SECRET in env templates (#27) |
| 42 | 2026-07-02 · Thursday · 22:43 | PR #28 merged 2026-07-02 22:43 IST | — none | docs/REMAINING_SETUP.md (1 files) | `3f80d6c` — docs: track remaining CI/deploy setup follow-ups (#28) |
| 43 | 2026-07-02 · Thursday · 23:31 | PR #29 merged 2026-07-02 23:31 IST | — none | .github/workflows/ci.yml; frontend/src/app/(dashboard)/… (2 files) | `0a9397d` — fix(ci): guard SignOutButton on /settings + make audit check report-only (#29) |
| 44 | 2026-07-03 · Friday · 12:11 | PR #30 merged 2026-07-03 12:11 IST | — none | .env.example; CLAUDE.md; database/prisma/rls.sql; database/prisma/schema.prisma; docs/EXECUTION_PLAN.md; frontend/.env.example; frontend/prisma/schema.prisma; frontend/src/app/api/…; frontend/src/app/page.tsx; frontend/src/app/waitlist/… … (+1 more) (11 files) | `0794947` — feat(waitlist): pre-launch waitlist page + landing CTA swap (#30) |
| 45 | 2026-07-03 · Friday · 12:17 | PR #32 merged 2026-07-03 12:17 IST | — none | .env.example; docs/REMAINING_SETUP.md; frontend/.env.example; frontend/src/app/admin/…; frontend/src/app/api/…; frontend/src/components/admin/…; frontend/src/lib/admin-auth.ts; frontend/src/lib/admin-stats.ts (15 files) | `3004889` — feat(admin): founder dashboard — waitlist, usage, sales pipeline (#32) |
| 46 | 2026-07-03 · Friday · 19:37 | PR #33 merged 2026-07-03 19:37 IST | — none | CLAUDE.md; docs/REMAINING_SETUP.md (2 files) | `9021b74` — docs: scholr-phi-opal.vercel.app is canonical; Vercel fixes applied via API (#33) |
| 47 | 2026-07-03 · Friday · 23:31 | PR #34 merged 2026-07-03 23:31 IST | Yes — streams-diff review* | database/prisma/schema.prisma; frontend/prisma/schema.prisma; frontend/src/app/api/…; frontend/src/hooks/use-user.ts; frontend/src/lib/api-auth.ts (5 files) | `491d04d` — feat(streams): StudentStream enum + profile/community columns + plumbing (PR 1/4) (#34) |
| 48 | 2026-07-03 · Friday · 23:33 | PR #38 merged 2026-07-03 23:33 IST | Yes — streams-diff review* | frontend/src/app/(dashboard)/…; frontend/src/app/api/…; frontend/src/components/onboarding/…; frontend/src/components/shared/… (4 files) | `22c23e0` — feat(streams): onboarding stream step + settings selector (PR 2/4) (#38) |
| 49 | 2026-07-03 · Friday · 23:34 | PR #36 merged 2026-07-03 23:34 IST | Yes — streams-diff review* | frontend/src/app/(dashboard)/…; frontend/src/app/api/…; frontend/src/hooks/use-community.ts (3 files) | `ef4950e` — feat(streams): community stream stamping + filter (PR 3/4) (#36) |
| 50 | 2026-07-03 · Friday · 23:35 | PR #37 merged 2026-07-03 23:35 IST | Yes — streams-diff review* | frontend/src/app/api/…; frontend/src/lib/stream-persona.ts (6 files) | `994639c` — feat(streams): stream-aware AI personas (PR 4/4) (#37) |
| 51 | 2026-07-04 · Saturday · 00:31 | Direct push to `main` (no PR) | — none | master-overview.md (1 files) | `df12a6b` — docs: master-overview.md — single-file project map (status, stack, services, roadmap) |
| 52 | 2026-07-04 · Saturday · 00:44 | PR #39 merged 2026-07-04 00:44 IST | — none | .env.example; frontend/src/app/admin/…; frontend/src/app/api/…; frontend/src/components/admin/…; frontend/src/lib/admin-auth.ts; master-overview.md (9 files) | `151650b` — feat(admin): gate /admin with a Clerk email allowlist, drop the shared password (#39) |
| 53 | 2026-07-04 · Saturday · 01:05 | Direct push to `main` (no PR) | — none | docs/master-overview.md (1 files) | `c9ea430` — docs: move master-overview.md into docs/ |
| 54 | 2026-07-04 · Saturday · 01:08 | Direct push to `main` (no PR) | — none | docs/master-overview.md (1 files) | `473446b` — docs(master-overview): full categorized catalog of every docs/ .md file |
| 55 | 2026-07-04 · Saturday · 01:11 | Direct push to `main` (no PR) | — none | docs/BUILD_PLAN.md; docs/EXECUTION_PLAN.md; docs/INVESTOR_OVERVIEW.md; docs/README.md; docs/STARTER_TASKS.md; docs/Scholr_PRD_BetaV1.md; docs/Scholr_Sprint5_PRD.md; docs/TEAM.md; docs/TEAM_KICKOFF.md; docs/TEAM_OVERVIEW.md … (+22 more) (32 files) | `f2678e1` — docs: sweep Beta date Aug 3 → Aug 1 and old Vercel URL → canonical |
| 56 | 2026-07-04 · Saturday · 01:14 | Direct push to `main` (no PR) | — none | AGENTS.md; mobile/capacitor.config.ts (2 files) | `aede80e` — fix(mobile): point Capacitor server.url at canonical URL; docs Aug 3 → Aug 1 |
| 57 | 2026-07-04 · Saturday · 01:21 | Direct push to `main` (no PR) | — none | CLAUDE.md; docs/REMAINING_SETUP.md; docs/master-overview.md (3 files) | `7f77d92` — docs: mark old frontend Vercel project as deleted |
| 58 | 2026-07-04 · Saturday · 01:30 | PR #40 merged 2026-07-04 01:30 IST | Yes — this fix *is* that review's 1 finding | frontend/src/app/(dashboard)/… (1 files) | `b606ae0` — fix(community): stream filter falls back to All for non-selectable streams (#40) |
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
| 78 | 2026-07-10 · Friday · 00:39 | Direct push to `main` (no PR) | — none | AGENTS.md; CLAUDE.md; HANDOFF.md; README.md; docs/CODEBASE_MAP.md; docs/EXECUTION_PLAN.md; docs/README.md; docs/project-space/CHANGELOG.md; docs/project-space/FEATURES.md; docs/project-space/TASKS.md … (+8 more) (18 files) | `785359e` — fix(attendance): dead-parallel-query bug + full doc sweep post-native-apps |
| 79 | 2026-07-10 · Friday · 00:43 | Direct push to `main` (no PR) | — none | workupdate.md (1 files) | `043c17c` — docs(workupdate): add commit-by-commit appendix — pushed/reviewed/files |
| 80 | 2026-07-10 · Friday · 00:50 | Direct push to `main` (no PR) | — none | workupdate.md (1 files) | `cc5f84e` — docs(workupdate): make PDF-friendly — narrower tables, print CSS |
| 81 | 2026-07-10 · Friday · 01:22 | Direct push to `main` (no PR) | — none | frontend/src/lib/api-auth.ts (1 files) | `0e06aea` — fix(auth): widen auth-cache type to Plan + email/name, unbreaks prod build |
| 82 | 2026-07-10 · Friday · 01:42 | Direct push to `main` (no PR) | Yes — Opus security review (Jul 10), 0 findings‡ | frontend/.env.example; frontend/package.json; frontend/src/app/api/…; frontend/src/lib/rate-limit.ts; package-lock.json (43 files) | `26645b0` — security: rate limiting + schema validation on all 39 API routes |
| 83 | 2026-07-10 · Friday · 01:52 | Direct push to `main` (no PR) | — none | docs/DEVOPS.md; docs/project-space/BUGS.md; docs/project-space/CHANGELOG.md; docs/project-space/WORKLOG.md; docs/project-space/areas/backend.md; workupdate.md (6 files) | `5777d4b` — docs: log BUG-015/016 + security pass, restructure workupdate.md by date |
| 84 | 2026-07-10 · Friday · 01:59 | Direct push to `main` (no PR) | — none | docs/project-space/WORKLOG.md; workupdate.md (2 files) | `16cd871` — docs: log live verification of rate limiting/validation, close out session |
| 85 | 2026-07-10 · Friday · 02:06 | Direct push to `main` (no PR) | — none | android-native/app/src/main/…; docs/project-space/CHANGELOG.md; docs/project-space/WORKLOG.md; docs/project-space/areas/mobile.md; workupdate.md (5 files) | `146232a` — fix(android-native): clear a Kotlin warning; verify both mobile apps post-hardening |
| 86 | 2026-07-10 · Friday · 02:17 | Direct push to `main` (no PR) | — none | workupdate.md (1 files) | `91d4318` — docs(workupdate): log security review, refresh appendix to all 85 commits |
| 87 | 2026-07-10 · Friday · 02:23 | Direct push to `main` (no PR) | — none | workupdate.md (1 files) | `f2eac4d` — docs(workupdate): add Vercel deployment history, split into sections |
| 88 | 2026-07-10 · Friday · 02:26 | Direct push to `main` (no PR) | — none | workupdate.md (1 files) | `d1b5dc4` — docs(workupdate): add status snapshot, open issues, and team sections |
| 89 | 2026-07-10 · Friday · 02:33 | Direct push to `main` (no PR) | — none | workupdate.md (1 files) | `43aec30` — docs(workupdate): add repo structure section — what's where, when created |
| 90 | 2026-07-10 · Friday · 02:36 | Direct push to `main` (no PR) | — none | workupdate.md (1 files) | `087cc8d` — fix(workupdate): clean up stale section refs and duplicate rows |
| 91 | 2026-07-10 · Friday · 02:45 | Direct push to `main` (no PR) | — none | workupdate.md (1 files) | `a5cd799` — docs(workupdate): add Bug/Feature/Decision/Risk registries + Roadmap/Launch Checklist/Feedback Log/Glossary |
| 92 | 2026-07-10 · Friday · 02:52 | Direct push to `main` (no PR) | — none | workupdate.md (1 files) | `9e220cb` — docs(workupdate): log the 6 self-referential commits + today's deploy/site checks |
| 93 | 2026-07-10 · Friday · 02:54 | Direct push to `main` (no PR) | — none | workupdate.md (1 files) | `a146c02` — docs(workupdate): add Testing & Review Checklists section, flag stale launch-readiness template |
| 94 | 2026-07-10 · Friday · 09:30 | PR #1, merged 09:30 | — none | .github/workflows/ci.yml (1 files) | `0fe5b56` — chore(deps): bump actions/setup-node from 4 to 6 |
| 95 | 2026-07-10 · Friday · 09:30 | PR #2, merged 09:30 | — none | .github/workflows/codeql.yml (1 files) | `e75d7a9` — build(deps): bump github/codeql-action from 3 to 4 |
| 96 | 2026-07-10 · Friday · 09:30 | PR #3, merged 09:30 | — none | .github/workflows/secret-scan.yml (1 files) | `76fc345` — build(deps): bump gitleaks/gitleaks-action from 2 to 3 |
| 97 | 2026-07-10 · Friday · 09:35 | PR #4, merged 09:35 | — none | .github/workflows/ci.yml; .github/workflows/codeql.yml; .github/workflows/secret-scan.yml (3 files) | `3e08da9` — chore(deps): bump actions/checkout from 4 to 7 |
| 98 | 2026-07-10 · Friday · 09:41 | Direct push to `main` (no PR) | — none | frontend/src/app/landing/page.tsx (1 files) | `169c2c4` — chore(frontend): add standalone /landing route |
| 99 | 2026-07-10 · Friday · 09:42 | Direct push to `main` (no PR) | — none | docs/project-space/BUGS.md; docs/project-space/CHANGELOG.md; docs/project-space/RISKS.md; docs/project-space/TASKS.md; docs/project-space/WORKLOG.md; docs/project-space/master-overview.md (6 files) | `659482d` — docs: log GitHub Actions PR merges, CodeQL/GHAS plan limitation, and the /landing route |
| 100 | 2026-07-10 · Friday · 09:52 | Direct push to `main` (no PR) | — none | HANDOFF.md (1 files) | `a953ecf` — docs(handoff): rewrite for end-of-session handoff, drop stale commit narrative |
| 101 | 2026-07-10 · Friday · 09:56 | Direct push to `main` (no PR) | — none | HANDOFF.md (1 files) | `c4e8664` — docs(handoff): restructure into GOAL/CURRENT STATE/FILES/CHANGED/FAILED ATTEMPTS/NEXT STEP |
| 102 | 2026-07-10 · Friday · 10:02 | Direct push to `main` (no PR) | — none | workupdate.md (1 files) | `6f82adf` — docs(workupdate): log the HANDOFF.md rewrite + restructure commits |
| 103 | 2026-07-10 · Friday · 10:07 | Direct push to `main` (no PR) | — none | CLAUDE.md (1 files) | `1c3953e` — docs(claude): fix stale monorepo structure, add multi-file architecture notes |
| 104 | 2026-07-10 · Friday · 10:09 | Direct push to `main` (no PR) | — none | workupdate.md (1 files) | `3bfdd6b` — docs(workupdate): log the /init CLAUDE.md rewrite + self-catch-up |
| 105 | 2026-07-10 · Friday · 10:17 | Direct push to `main` (no PR) | — none | workupdate.md (1 files) | `5675378` — docs(workupdate): log self-catch-up, /run verification, empty-diff reviews |
| 106 | 2026-07-10 · Friday · 10:27 | Direct push to `main` (no PR) | — none | .claude/agents/ (10 files) | `773e3cd` — chore(agents): add 10 project subagents mapped to Vespor's actual surface areas |
| 107 | 2026-07-10 · Friday · 10:29 | Direct push to `main` (no PR) | — none | .claude/agents/cloud-infrastructure-engineer.md; .claude/agents/project-manager.md (2 files) | `35648fd` — chore(agents): add cloud-infrastructure-engineer and project-manager |
| 108 | 2026-07-10 · Friday · 10:32 | Direct push to `main` (no PR) | — none | workupdate.md (1 files) | `38f5e8d` — docs(workupdate): log all 12 subagents + fix a 1-commit appendix count drift |
| 109 | 2026-07-10 · Friday · 10:42 | Direct push to `main` (no PR) | — none | .claude/agents/qa-engineer.md; .claude/agents/debugger.md; .claude/agents/billing-engineer.md (3 files) | `cc04225` — chore(agents): add qa-engineer, debugger, and billing-engineer |
| 110 | 2026-07-10 · Friday · 10:47 | Direct push to `main` (no PR) | — none | .claude/agents/docs-tracker.md; .claude/agents/billing-engineer.md (2 files) | `1d67a1a` — chore(agents): differentiate model assignment per agent's actual work |
| 111 | 2026-07-10 · Friday · 10:50 | Direct push to `main` (no PR) | — none | workupdate.md (1 files) | `4c91212` — docs(workupdate): log qa-engineer/debugger/billing-engineer + model differentiation |
| 112 | 2026-07-10 · Friday · 11:21 | Direct push to `main` (no PR) | — none | ~55 files across docs/, workspace READMEs, `.claude/agents/`, source-file owner comments — deleted `docs/team/{sarosh,ayham}/` (8 files) | `29e6bba` — chore(team): remove Sarosh and Ayham, Nisham absorbs their ownership areas |
| 113 | 2026-07-10 · Friday · 11:25 | Direct push to `main` (no PR) | — none | .claude/agents/git-controller.md; .github/workflows/reset-today-workupdate.yml; todayworkupdate.md (3 files) | `9d287bf` — feat(docs): add todayworkupdate.md (daily reset) + git-controller subagent |
| 114 | 2026-07-10 · Friday · 11:33 | Direct push to `main` (no PR) | — none (pure `.claude/agents/` config — lighter path, no code-reviewer/security-reviewer gate) | .claude/agents/principal-engineer.md; .claude/agents/principal-security-engineer.md (2 files) | `39c2972` — chore(agents): add principal-engineer and principal-security-engineer |
| 115 | 2026-07-10 · Friday · 11:40 | Direct push to `main` (no PR) | — none (pure-docs — lighter path, no code-reviewer/security-reviewer gate) | docs/project-space/RISKS.md; workupdate.md; todayworkupdate.md (3 files) | (this commit) — docs(risks): add RISK-11 — in-memory cache plan-staleness on multi-instance Vercel |
| 116 | 2026-07-10 · Friday · 11:48 | Direct push to `main` (no PR) | — none (pure-docs — lighter path, no code-reviewer/security-reviewer gate) | docs/project-space/BUGS.md; workupdate.md; todayworkupdate.md (3 files) | (this commit) — docs(bugs): add BUG-018/BUG-019 — webhook replay-protection gaps (Razorpay, WhatsApp) |
| 117 | 2026-07-10 · Friday · 12:15 | Direct push to `main` (no PR) | — none (pure-docs — lighter path, no code-reviewer/security-reviewer gate) | HANDOFF.md (1 files) | `735bdd9` — docs(handoff): update for mid-session state — subagents, team restructure, security findings, uncommitted BUG-018/019 fixes |
| 118 | 2026-07-10 · Friday · 12:20 | Direct push to `main` (no PR) | — none | database/prisma/schema.prisma; frontend/prisma/schema.prisma; frontend/src/app/api/webhooks/razorpay/route.ts; frontend/src/app/api/webhooks/whatsapp/route.ts; frontend/src/lib/whatsapp.ts (5 files) | `1c2035e` — fix(webhooks): add replay-protection guards for Razorpay and WhatsApp (BUG-018, BUG-019) |
| 119 | 2026-07-10 · Friday · 12:25 | Direct push to `main` (no PR) | — none (pure-docs — lighter path, no code-reviewer/security-reviewer gate) | todayworkupdate.md; workupdate.md; docs/project-space/BUGS.md; docs/project-space/CHANGELOG.md; docs/project-space/WORKLOG.md (5 files) | `4b4d272` — docs(trackers): log HANDOFF update + BUG-018/BUG-019 webhook fixes across all 5 trackers |
| 120 | 2026-07-10 · Friday · 12:30 | Direct push to `main` (no PR) | — none | database/prisma/rls.sql; frontend/src/app/api/webhooks/razorpay/route.ts (2 files) | `4f907d7` — fix(webhooks): add ProcessedWebhookEvent to RLS + upgrade Razorpay handler to full transaction-based dedup |
| 121 | 2026-07-10 · Friday · 12:35 | Direct push to `main` (no PR) | — none (pure-docs — lighter path, no code-reviewer/security-reviewer gate) | todayworkupdate.md; workupdate.md; docs/project-space/CHANGELOG.md (3 files) | `ced1040` — docs(trackers): log RLS + Razorpay transaction-based dedup upgrade (entry 120) |
| 122 | 2026-07-10 · Friday · 12:40 | Direct push to `main` (no PR) | — none (pure-docs — lighter path, no code-reviewer/security-reviewer gate) | HANDOFF.md (1 files) | `8429d9d` — docs(handoff): refresh for end-of-session — BUG-018/019 fixed, transaction-based dedup, fail-closed hardening |
| 123 | 2026-07-10 · Friday · 12:42 | Direct push to `main` (no PR) | — none (pure-docs — lighter path, no code-reviewer/security-reviewer gate) | todayworkupdate.md; workupdate.md; docs/project-space/CHANGELOG.md (3 files) | `32b2a4c` — docs(trackers): log HANDOFF refresh (entry 122) |
| 124 | 2026-07-10 · Friday | Direct push to `main` (no PR) | ✅ Reviewed — `code-reviewer` + `security-reviewer` reviewed the diff earlier this session, found the prior fix broken, and gave a clean "fixed" verdict on this corrected version (review gate satisfied) | frontend/src/app/api/webhooks/razorpay/route.ts (1 file) | `a9b9593` — fix(webhooks): replace broken Razorpay replay guard with fail-closed event-id idempotency (BUG-018) — supersedes/corrects `1c2035e` + `4f907d7` |
| 125 | 2026-07-10 · Friday | Direct push to `main` (no PR) | — none (pure-docs — lighter path, no code-reviewer/security-reviewer gate) | docs/project-space/BUGS.md; workupdate.md; todayworkupdate.md; docs/project-space/CHANGELOG.md; docs/project-space/WORKLOG.md (5 files) | (this commit) — docs(trackers): correct BUG-018 entries to the working fix + `a9b9593` across all 5 trackers |
| 126 | 2026-07-10 · Friday · 12:50 | Direct push to `main` (no PR) | — none (pure-docs — lighter path, no code-reviewer/security-reviewer gate) | HANDOFF.md (1 files) | `b9cbbf1` — docs(handoff): final end-of-session refresh — tree clean, BUG-018 3-attempt history, 125 entries |
| 127 | 2026-07-10 · Friday · 12:52 | Direct push to `main` (no PR) | — none (pure-docs — lighter path, no code-reviewer/security-reviewer gate) | todayworkupdate.md; workupdate.md; docs/project-space/CHANGELOG.md (3 files) | `b6be60c` — docs(trackers): log final HANDOFF refresh (entry 126) |
| 128 | 2026-07-10 · Friday · 12:55 | Direct push to `main` (no PR) | — none (pure-docs — lighter path, no code-reviewer/security-reviewer gate) | HANDOFF.md (1 files) | `7ed5e97` — docs(handoff): bump entry counts 125→127, refresh latest commit ref |
| 129 | 2026-07-10 · Friday · 12:56 | Direct push to `main` (no PR) | — none (pure-docs — lighter path, no code-reviewer/security-reviewer gate) | todayworkupdate.md; workupdate.md (2 files) | `d701744` — docs(trackers): log HANDOFF number-bump (entry 128) |
| 130 | 2026-07-10 · Friday · 12:56 | Direct push to `main` (no PR) | — none (pure-docs — lighter path, no code-reviewer/security-reviewer gate) | todayworkupdate.md; workupdate.md (2 files) | `0006fa0` — docs(trackers): self-log entry 129 |
| 131 | 2026-07-10 · Friday · 13:15 | Direct push to `main` (no PR) | — none (pure-docs — lighter path, no code-reviewer/security-reviewer gate) | HANDOFF.md; workupdate.md; todayworkupdate.md (3 files) | docs(trackers): identify the concurrent second session (PID 73913) as the cause of the BUG-018 race + the entries-122→129 self-log loop; catch the ledger up to `HEAD`; correct HANDOFF's stale "20 subagents" → 19. **Loop deliberately ends here — no row 132.** |
| 132 | 2026-07-10 · Friday · 13:30 | Direct push to `main` (no PR) | — none (pure UI copy — no auth/data/webhook surface, standard lighter path) | 17 files under `frontend/src/` (nav, layout, manifest, marketing pages, admin panel, CSS) | Vespor rebrand Phase 1/7: web UI copy `Scholr` → `Vespor` across nav logos, page titles, PWA manifest, marketing/pricing/contact/waitlist copy, admin panel title, AI chat "Ask Vespor," and cosmetic CSS class renames (`.scholr-spotlight` → `.vespor-spotlight` etc.). `npm run lint`/`build -w frontend` clean, 50 routes generated. Flagged, not touched: `api/**`'s Supabase storage bucket constant `scholr-files` — renaming that needs an actual bucket migration, not a text edit; deferred to a dedicated pass. Commit `548fe0f`. |
| 133 | 2026-07-10 · Friday · 13:38 | Direct push to `main` (no PR) | — none (pure copy) | `frontend/src/lib/email.ts`, `frontend/src/lib/whatsapp-bot.ts` (2 files) | Vespor rebrand Phase 2/7: email sender/subjects/body copy and WhatsApp bot help text + AI system prompt renamed `Scholr` → `Vespor`, including the sender address `hello@scholr.app` → `hello@vespor.app`. Left the `NEXT_PUBLIC_APP_URL`-driven fallback URL in `email.ts` for Phase 3 (domain-dependent, gated on Resend DNS setup). `npm run lint -w frontend` clean. Commit `d28bcdc`. |
| 134 | 2026-07-10 · Friday · 13:48 | Direct push to `main` (no PR) | — none (internal package rename, verified via real backend boot) | root `package.json`; `database/package.json`; `ai/package.json`; `backend/package.json`; `backend/src/index.ts`; `database/prisma/schema.prisma` + synced `frontend/prisma/schema.prisma`; `package-lock.json` (7 files) | Vespor rebrand Phase 4/7: internal npm workspace names `@scholr/database`/`@scholr/ai`/root `scholr` → `@vespor/*`/`vespor`. Confirmed blast radius was small (frontend has zero `@scholr/*` refs — only `backend` consumes it). `npm install` (lockfile regen), `db:generate`, `build -w backend`, `prisma validate` all clean; backend booted on :4321 and `require.resolve('@vespor/database')` confirmed correct resolution. Flagged for Phase 7: two harmless self-referencing comments in `database/index.ts`/`ai/src/index.ts`, and the backend health-check response hardcodes `"service":"scholr-backend"`. Commit `7c25ab8`. |
| 135 | 2026-07-10 · Friday · 14:00 | Direct push to `main` (no PR) | — none | `.env.example`; `frontend/.env.example`; `database/.env.example`; `frontend/src/lib/email.ts`; `database/prisma/demo-seed.ts` (5 files) | Vespor rebrand Phase 3/7: domain-dependent strings — email.ts fallback URL `scholr.app`→`vespor.app`, `EMAIL_FROM` + header comments in all 3 `.env.example` files, demo-seed default email `demo@scholr.app`→`demo@vespor.app`. `prisma validate` clean; demo seed itself was deliberately NOT run against the live shared Supabase DB (would wipe/rebuild real data with no scratch DB available) — verified via `tsc --noEmit` typecheck instead. |
| 136 | 2026-07-10 · Friday · 14:45 | Direct push to `main` (no PR) | — none | ~40 doc files (README, CLAUDE.md, AGENTS.md, HANDOFF.md, BUILD_PLAN.md, docs/lifecycle/** 22 files, docs/project-space/** 17 files, `.claude/agents/cloud-infrastructure-engineer.md`); 10 `git mv` renames (`Scholr_PRD_BetaV1.{md,pdf}`→`Vespor_*`, 5× `Scholr_SprintN_PRD.md`→`Vespor_*`, `WHY_SCHOLR.md`→`WHY_VESPOR.md`, `scholrorg.md`→`vespororg.md`, `scholr_roadmaps.md`→`vespor_roadmaps.md`) + content pass inside them; `docs/legal/PRIVACY_POLICY.md` + `TERMS_OF_SERVICE.md` (hand-edited, not sed) | Vespor rebrand Phase 5/7: full docs sweep. Content-only pass deliberately preserved historical narrative in `workupdate.md`/`todayworkupdate.md` (past events described under the Scholr name stay as written) and live infra identifiers not yet migrated (`scholr-in.vercel.app`, `scholr.ed.co`, `scholr-files` storage bucket, `scholr-beta` Supabase project, `scholr-beta-v1` git references). Legal docs done by hand, zero automated find-replace — confirmed **Tuenx Technologies Pvt. Ltd.** and **Gaphatch** (the legal entity and venture studio) untouched, only the product-brand mentions renamed. Also caught and fixed a gap the Phase 6 iOS pass would have missed: `mobile-native/.gitignore` still ignored `Scholr.xcodeproj/` instead of `Vespor.xcodeproj/`; deleted the stale local `Scholr.xcodeproj`. |
| — | 2026-07-10 · Friday · ~15:10 | **Session stopped by user request, mid-rebrand** | — | `HANDOFF.md` (1 file) | **Session paused.** Phase 6 (mobile rename, iOS + Android) is functionally done and both builds verified green (`xcodebuild` → `BUILD SUCCEEDED`; `./gradlew clean assembleDebug` → `BUILD SUCCESSFUL`) but **left uncommitted** in the working tree (~59 files) — stopped before the commit step. Phase 7 (final sweep) never started. Rewrote `HANDOFF.md` end-to-end as a resume guide: exact phase-by-phase status table, the uncommitted Phase 6 state, ordered next steps, the still-open Track B external-dashboard checklist, and the deferred/flagged items (`scholr-files` bucket, backend health string, 2 npm self-comments, waitlist CSV filename). Full plan on disk at `/Users/nishhaamm/.claude/plans/squishy-cuddling-yeti.md`. |
| 137 | 2026-07-10 · Friday · ~15:30 | Direct push to `main` (no PR) | — none (pure app-identity rename, no auth/data/webhook surface) | mobile-native/ (~35 files: renamed `Scholr/`→`Vespor/` tree, `project.yml`, new `Vespor.xcodeproj/` dir); android-native/ (~22 files: renamed `com/scholr/android/`→`com/vespor/android/` tree, `build.gradle.kts`, `settings.gradle.kts`, res files); workupdate.md; todayworkupdate.md | Vespor rebrand Phase 6/7: mobile bundle ID rename (iOS + Android), resumed from HANDOFF.md. iOS: `Scholr/`→`Vespor/`, `ScholrApp.swift`→`VesporApp.swift`, Xcode project regenerated as `Vespor.xcodeproj` via XcodeGen, bundle ID `com.scholr.native`→`com.vespor.native`, Info.plist keys renamed, full design-system symbol rename. Verified: real `xcodebuild` → `BUILD SUCCEEDED`, zero warnings. Android: package-folder move `com/scholr/android/`→`com/vespor/android/`, `applicationId`/`namespace` `com.scholr.android`→`com.vespor.android`, `ScholrApp.kt`→`VesporApp.kt`, all `package`/`import` lines updated, design-system symbols renamed. Verified: real clean rebuild `./gradlew clean :app:assembleDebug --rerun-tasks` → `BUILD SUCCEEDED in 15m 48s`, not cached. Both left `https://scholr-in.vercel.app` untouched (Track B — Vercel domain not migrated yet). |
| 138 | 2026-07-10 · Friday · ~16:00 | Direct push to `main` (no PR) | — none | 56 files across root/, docs/ (~44 docs content pass + stale Scholr_→Vespor_ cross-refs in 9 docs), frontend/src/app/api/ai/chat/route.ts (AI system prompt), frontend/public/ (sw.js, icon.svg), backend/src/index.ts, database/prisma/ (rls.sql, storage.sql), ai/README.md, backend/README.md, database/README.md, frontend/README.md, cloud/README.md, LICENSE, CONTRIBUTING.md, SECURITY.md, START_HERE.md, HANDOFF.md, workupdate.md, todayworkupdate.md | Vespor rebrand Phase 7/7 — final sweep, resumed from HANDOFF.md. Repo-wide grep found ~50 missed `Scholr` references: AI system prompt fixed (critical — AI was still introducing itself as "Scholr" to users), root project files, package READMEs, SQL comment headers, backend log, PWA assets, and ~44 docs still using "Scholr" as the current product name. Security-reviewer on legal docs: clean. Full build sweep: lint ✅, build ✅ (50 routes), prisma validate ✅. Intentionally preserved (Track B): live URLs, `scholr-files` bucket, `scholr-beta` project, `"service":"scholr-backend"`, GitHub repo URL. **All 7 rebrand phases complete. Remaining: Track B external dashboards.** |
| 139 | 2026-07-10 · Friday · ~16:15 | Direct push to `main` (no PR) | — none (pure-docs — lighter path) | HANDOFF.md; docs/project-space/ (6 files: CHANGELOG.md, WORKLOG.md, TASKS.md, DECISIONS.md, FEATURES.md, master-overview.md) | `0325e67` — docs(rebrand): finalize HANDOFF.md + trackers — all 7 Vespor rebrand phases complete |
| 140 | 2026-07-10 · Friday · ~16:30 | Direct push to `main` (no PR) | — none (pure-docs — lighter path) | CLAUDE.md; README.md; docs/BUILD_PLAN.md; docs/EXECUTION_PLAN.md (4 files) | `aaf5098` — chore(repo): update canonical URL to vespor.app across docs + Vercel env |
| 141 | 2026-07-10 · Friday · ~23:30 | Direct push to `main` (no PR) | — none (pure-docs — lighter path) | HANDOFF.md; workupdate.md (2 files) | `d001a71` — docs(handoff): mark Vercel domain as fully done — DNS live, SSL issued |
| 142 | 2026-07-10 · Friday · ~23:30 | Direct push to `main` (no PR) | — none | CLAUDE.md, README.md, docs/BUILD_PLAN.md, docs/EXECUTION_PLAN.md, HANDOFF.md, todayworkupdate.md, workupdate.md (7 files) | **vespor.app domain live.** Added domain to Vercel `scholr` project, updated `NEXT_PUBLIC_APP_URL` env var to `https://vespor.app` for production + preview, configured DNS A + CNAME records at Namecheap, Vercel auto-issued SSL, confirmed site serving HTTP/2 200 at `https://vespor.app`. Updated primary production URL across repo docs. Track B Vercel item complete. |
| 143 | 2026-07-10 · Friday · ~23:50 | Direct push to `main` (no PR) | — none (pure-docs — lighter path) | todayworkupdate.md; workupdate.md (2 files) | `8c332a5` — docs(trackers): log vespor.app domain + DNS setup across trackers |
| 144 | 2026-07-10 · Friday · ~23:55 | Direct push to `main` (no PR) | — none (pure-docs — lighter path) | docs/project-space/ (6 files: CHANGELOG.md, DECISIONS.md, FEATURES.md, TASKS.md, WORKLOG.md, master-overview.md); workupdate.md (7 files) | `41057d3` — docs(project-space): full tracker sync — rebrand complete, vespor.app live |
| 145 | 2026-07-10 · Friday · ~23:57 | Direct push to `main` (no PR) | — none (chore — config-only, no code path) | .claude/settings.json (1 file) | `02675fb` — chore(hooks): add Stop hook — remind to update docs/project-space + HANDOFF before session end |
| 146 | 2026-07-11 · Saturday · 00:05 | Direct push to `main` (no PR) | — none (pure-docs — lighter path) | .claude/agents/ (6 agents), .github/workflows/ci.yml, HANDOFF.md, docs/ (10 docs), workupdate.md, frontend/src/app/api/admin/waitlist/export/route.ts (21 files) | `d6510ec` — docs: full sync — trackers, HANDOFF, and remaining scholr→vespor references (21 files): docs-tracker sweep covering all project-space trackers, HANDOFF.md rewrite for post-rebrand steady-state, ~16 files with remaining non-preserved scholr→vespor references (agent descriptions, CI config, waitlist export filename, onboarding commands, doc cross-references). BUG-019 status corrected in workupdate.md. |
| 147 | 2026-07-11 · Saturday · 00:07 | Direct push to `main` (no PR) | — none (pure-docs — lighter path) | CLAUDE.md; AGENTS.md; CONTRIBUTING.md (3 files) | `10b199f` — chore(docs): update build-location paths — scholr → vespor in CLAUDE.md, AGENTS.md, CONTRIBUTING.md |
| 148 | 2026-07-11 · Saturday · 00:08 | Direct push to `main` (no PR) | — none (pure-docs — lighter path) | HANDOFF.md (1 file) | `43b49a0` — docs(handoff): bump HEAD ref + update paths to vespor |
| 149 | 2026-07-11 · Saturday | Direct push to `main` (no PR) | — none (pure-docs — lighter path) | 12 files across docs/project-space/, HANDOFF.md, workupdate.md, todayworkupdate.md | `9d13c1d` — docs: exhaustive tracker sync — HEAD 43b49a0, all docs current, 3 missing appendix entries added |
| 150 | 2026-07-14 · Sunday · (this session) | Direct push to `main` (no PR) | — none (org/workflow setup — config + org infrastructure) | `.github/CODEOWNERS` (new); `.github/workflows/auto-assign.yml` (new); 6 long-lived branches (`frontend`, `backend`, `ai`, `database`, `mobile-native`, `android-native`); 3 GitHub Projects (`gaphatch-com/vespor.app`/projects: Bug Tracker, Feature Tracker, Sprint Roadmap); local git remote updated to `https://github.com/gaphatch-com/vespor.app.git` | GitHub org migration: `devcnisham` → `gaphatch-com`. Created new org with profile (Gaphatch, Tuenx, nisham@gaphatch.com, India). Invited 4 collaborators (all **pending** acceptance). Transferred repo from `devcnisham/vespor` → `gaphatch-com/vespor.app`. Added `.github/CODEOWNERS` (folder-to-owner mappings). Added `.github/workflows/auto-assign.yml` (auto-assigns issues to author). Created 6 long-lived branches for team workflow. Created 3 GitHub Projects and migrated all 19 bugs, 39 features, 38 sprint tasks from `docs/project-space/` into them. Known gap: branch protection requires GitHub Pro (not available on Free plan). |
| 151 | 2026-07-14 · Sunday · (this session) | Direct push to `main` (no PR) | — none (UI redesign) | frontend/src/app/page.tsx; frontend/src/app/landing/page.tsx; frontend/src/components/landing/hero-bunk-widget.tsx (new); frontend/src/app/globals.css | `27840ac` — feat(landing): landing page redesigned with Indian-academic aesthetic. Hero: indigo notebook cover with torn-paper edge + rust margin rule with serif annotations. Features: subject-code timetable tiles (SUB101, ATN204, AI310, etc.). Pricing: student-ID-card style panels. Testimonials: margin-note style. **Signature:** real interactive Bunk Calculator widget in hero using actual `calculateBunk()` math, not a mockup. Added CSS utilities (torn-edge, ruled-lines, perforation). |
| 152 | 2026-07-14 · Sunday · (this session) | Direct push to `main` (no PR) | — none (UI redesign) | frontend/src/app/waitlist/page.tsx | `42d5787` — feat(waitlist): waitlist page redesigned as enrollment form. Stream picker (checkbox-style), perforated dividers, Student ID card as success state (not generic checkmark). |
| — | 2026-07-14 · Sunday · (this session, in progress) | — | — | frontend/src/ (~9 files) + public/icons/icon.svg (old "S" from Scholr, never updated) | **Logo work delegated to subagent** (frontend-engineer) — design + implement real logo (replacing placeholder "V" hardcoded across ~9 files) + fix real bug: `frontend/public/icons/icon.svg` still has old "S" from pre-rebrand "Scholr" name. Not yet committed / reviewed as of EOD. |
| — | 2026-07-14 · Sunday · (this session, critical) | ⚠️ **GitHub App connection lost, worked around** | Vercel GitHub App was tied to personal account `devcnisham`. Broke during org transfer to `gaphatch-com`. No auto-deployments since commit `810cf02` (Jul 11). | Verified via Vercel API: deployment list showed `810cf02` as the last auto-triggered deployment. **Fixed for this session** via manual `vercel deploy --prod` from repo root (deployment `dpl_BSD3hjD1G87R3vYdzhtiVg9GsUp8`, READY, aliased to `vespor.app`) — commits `27840ac` + `42d5787` are now live. **Permanent fix still needed:** user must reconnect the GitHub App in Vercel settings (https://vercel.com/integrations/github or project Settings → Git) so future pushes auto-deploy again; until then, every session must repeat the manual `vercel deploy --prod` step. |
| 153 | 2026-07-14 · Sunday · (this session) | Direct push to `main` (no PR) | — none (UI redesign) | frontend/src/lib/clerk-appearance.ts (new); frontend/src/components/layout/providers.tsx; frontend/src/app/(auth)/sign-in/[[...sign-in]]/page.tsx; frontend/src/app/(auth)/sign-up/[[...sign-up]]/page.tsx | Sign-in/sign-up pages redesigned to match the notebook/admit-card language: themed Clerk `appearance` config (CSS-variable-backed colors so it auto-adapts light/dark, hides Clerk's default header to avoid duplicate titles), each page wrapped in a bordered card with an eyebrow tag + serif-italic heading + perforation divider. Not yet committed — verify alongside the logo work above once it lands, since both touch nearby auth-page files. |
| 154 | 2026-07-14 · Tuesday · (this session) | Direct push to `main` (no PR) | — none | frontend/src/app/waitlist/page.tsx; frontend/src/app/api/waitlist/route.ts | `cb39b39` — redesign(waitlist): rebuild as a queue-token counter ticket. Punched-ticket-spine design along form card's left edge; on submit, "prints" a real token number (actual `prisma.waitlistEntry.count()` at signup time) with digit-roll animation (respects reduced-motion). API response includes genuine `token` count. Verified `eslint` + `tsc --noEmit` clean; tested curl POST against real Supabase DB. Deployed `dpl_28PeoJJKdycNTfJdr8zkra18EAbw` to prod. |
| 155 | 2026-07-14 · Tuesday · (this session) | Direct push to `main` (no PR) | ✅ Yes — `code-reviewer` (2 low: Prettier wrap + missing ConfirmDialogHost, both fixed) + `security-reviewer` (zero findings) | frontend/src/app/ (~16 app pages: Dashboard, Subjects list+detail, Notes list+editor, Files, Tasks, Attendance, AI Chat/Flashcards/Quiz/Tools, Settings, Community, Admin panel); frontend/src/components/ (NotchCard / StatCard / EmptyState / ConfirmDialog wrapper + useConfirm hook / StatProgress); deleted frontend/src/components/dashboard/stat-ring.tsx + frontend/src/components/attendance/attendance-ring.tsx (zero callers); frontend/src/app/globals.css (added .vespor-notch CSS utility) | `8835a4a` — redesign(dashboard): unify all 16 authenticated app pages + admin panel on shared design-system foundation (NotchCard/StatCard/EmptyState/ConfirmDialog+useConfirm/StatProgress applied across every page, admin panel got new AdminTopBar + AdminSidebar from admin-nav.ts + shadcn Table/Select, Settings split into 4-tab Tabs layout, 2 files deleted). Pre-deploy review: security-reviewer zero findings (admin allowlist untouched, no XSS, window.confirm→useConfirm guard behavior preserved). Code-reviewer found 2 lows (Prettier line wrap + missing ConfirmDialogHost in admin layout), both fixed. `npm run lint` clean, `tsc --noEmit` clean, `npm run build` succeeds (~70 routes). Deployed `dpl_CBHhp1fm3yA7eRjcMsrseNhPH1QP` to prod. |
| 156 | 2026-07-17 · Thursday · (this session) | Direct push to `main` (no PR) | — none (visual polish — no auth/data/webhook surface, standard lighter path) | frontend/src/components/landing/launch-countdown.tsx (1 file) | `e43a183` — fix(mobile): launch-countdown digit tiles resized for 375px viewport (removed 21px overflow) |
| 157 | 2026-07-17 · Thursday · (this session) | Direct push to `main` (no PR) | — none (UI feature — no auth/data/webhook surface, lighter path) | frontend/src/components/landing/join-cta.tsx (new); frontend/src/components/layout/app-shell.tsx (new); frontend/src/components/layout/topbar.tsx; frontend/src/app/(dashboard)/layout.tsx; frontend/src/store/app-store.ts (5 files) | `3b6ea18` — feat(landing): kinso-style "Join N others" CTA component + hideable sidebar (desktop toggle, preference persisted via Zustand `skipHydration`) |
| 158 | 2026-07-17 · Thursday · (this session) | Direct push to `main` (no PR) | — none (visual redesign — no auth/data/webhook surface, standard lighter path) | frontend/src/app/page.tsx; frontend/src/components/landing/join-cta.tsx (2 files) | `f38afc9` — redesign(landing): move the "Join N others" stack into the hero (simplify CTA hierarchy; remove preview microcopy) |

---

## Keeping this file alive

This is a **living document** — useful only if it stays exactly in sync with
the repo. The rule:

> **Every time anything is added, changed, updated, or removed anywhere in the
> project — code, a doc, a decision, a bug, a feature — a new row goes under
> today's date above, the same day, before the session ends.**

If you regenerate the underlying commit data yourself:

```bash
git log --reverse --date=format:'%Y-%m-%d|%H:%M|%A' --pretty=format:'%H|%ad|%an|%s'
```

Related trackers (shorter, differently-angled views of the same history):
`docs/project-space/CHANGELOG.md` (PR/date list), `docs/project-space/WORKLOG.md`
(narrative journal), `docs/project-space/BUGS.md` (bug log only),
`docs/project-space/DECISIONS.md` (decisions only), `HANDOFF.md` (forward-looking,
not history).
