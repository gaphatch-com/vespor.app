# Scholr — Master Overview

**One file that explains everything: what Scholr is, what's built, what's live, what's left, how it all fits together.**

_Last updated: **July 3, 2026** (evening — after the streams feature merged and deployed)._
_Deeper detail always lives in `docs/` — this file is the map. Update this file when big things change._

---

## 1. TL;DR — where the app is RIGHT NOW

- **The app is live**: https://scholr-phi-opal.vercel.app (auto-deploys from `main` on GitHub).
- **Every MVP and Beta feature is built.** Auth (Clerk), database (Supabase), and AI (NVIDIA) are **connected and working**. Sign-up is behind a **waitlist** on the landing page until launch.
- **Today the "student streams" feature shipped end-to-end** (4 PRs merged): students pick Engineering / Medical / Other at onboarding, and the whole app (community library, AI tools) tailors itself to their stream. This is the core of the Engineering + Medical "modes" strategy.
- **What's actually left before launch**: connect the money + messaging services (Stripe, Razorpay, WhatsApp, Resend, Sentry/PostHog keys), run the full end-to-end QA + adversarial security review, record the demo video, flip off waitlist mode.
- **Dates: MVP July 6, 2026 · Beta V1 August 1, 2026.**

---

## 2. What Scholr is

An **"academic second brain"** web app for college students, **India-first**:

- Subjects, rich notes (TipTap editor), file storage, task tracker
- **Attendance tracker + bunk calculator** ⭐ ("can I safely skip this class?")
- **AI study tools** ⭐ — flashcards, quizzes, concept explainer, mind maps, chat copilot
- **Community library** — students share notes/papers, filtered by university and stream
- **WhatsApp bot** ⭐ — save notes, ask AI, check bunk status from WhatsApp (built, awaiting Meta approval + keys)
- **Pricing**: Free tier + **Student Pro ₹99/mo** (unlimited AI, 10 GB storage, community upload)

**Launch strategy (founder decision, Jul 3):** India only. Two student **modes** at Beta — **Engineering** (MVP focus) and **Medical** (NMC 75% attendance rule means the bunk calculator carries over). Commerce deferred post-Beta. Positioning: _"academic second brain for Indian engineering students."_

**Who's behind it:** built by studio **Gaphatch** (venture studio of **Tuenx Technologies Pvt. Ltd.**), founder-led. See §10 Team.

---

## 3. Live URLs & environments

| Thing              | URL / value                             | Notes                                                                                                    |
| ------------------ | --------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| **Production app** | https://scholr-phi-opal.vercel.app      | Canonical. Vercel project `scholr`, auto-deploys `main`                                                  |
| Old deployment     | https://frontend-ashen-nu-40.vercel.app | **Deprecated** (stale Jun 30 build, Vercel project `frontend` — should be deleted)                       |
| GitHub repo        | `devcnisham/scholr` (private)           | CI runs lint + typecheck + build + gitleaks on every push/PR                                             |
| Local dev          | http://localhost:3000 (`npm run dev`)   | Builds only from `/Users/nishhaamm/projects/scholr` (local SSD — **never** the `/Volumes/...` SMB share) |
| Founder dashboard  | `/admin` on the prod URL                | Password-gated (`ADMIN_SECRET`); shows waitlist, usage, sales pipeline                                   |
| Waitlist page      | `/waitlist`                             | Landing CTA while `NEXT_PUBLIC_WAITLIST_MODE=true`; set `false` to restore sign-up                       |

---

## 4. Tech stack (locked)

| Layer      | Choice                                                                                                                                              |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework  | **Next.js 14** (App Router, TypeScript, `src/` dir, `@/*` alias)                                                                                    |
| UI         | Tailwind 3.4 + **shadcn/ui** (new-york) + MD3 design tokens (`bg-primary` #3525cd etc.) · Manrope (display) + Inter (body)                          |
| State/data | Zustand (app store) + TanStack Query (server state) · TipTap (notes editor) · sonner (toasts)                                                       |
| Auth       | **Clerk v6** (pinned — v7 needs Next 15)                                                                                                            |
| Database   | **Supabase** Postgres + pgvector + Storage, via **Prisma** ORM                                                                                      |
| AI         | **NVIDIA NIM** free tier (Llama 3.3 70B, OpenAI-compatible API) — _not_ Anthropic right now; the client in `lib/anthropic.ts` is provider-swappable |
| Payments   | Stripe (global) + Razorpay (India/UPI) — both built, awaiting keys                                                                                  |
| Email      | Resend (welcome/upgrade/digest + cron) — built, awaiting key                                                                                        |
| Messaging  | WhatsApp Cloud API bot — built, awaiting Meta approval                                                                                              |
| Hosting    | **Vercel** (frontend)                                                                                                                               |
| Monitoring | Sentry + PostHog — wired, awaiting DSNs/keys                                                                                                        |
| Mobile     | PWA + Capacitor (`mobile/` — generated iOS + Android projects)                                                                                      |

---

## 5. Repo structure (npm workspaces monorepo)

```
scholr/
├── frontend/          ★ the actual app (Next.js) — 95% of the work lives here
│   ├── src/app/
│   │   ├── (auth)/          sign-in, sign-up (Clerk)
│   │   ├── (onboarding)/    onboarding wizard (5 steps: mode → stream → college → branch → year)
│   │   ├── (dashboard)/     the app shell: dashboard, subjects, notes, files, tasks,
│   │   │                    attendance, ai (tools), community, settings
│   │   ├── admin/           founder dashboard: (panel)/ overview + waitlist + sales, login
│   │   ├── api/             ~30 route handlers:
│   │   │                    user/me · onboarding/complete · subjects · notes · files · tasks
│   │   │                    attendance · ai/{chat,explain,mindmap,flashcards,quiz,usage}
│   │   │                    community (+ download) · billing/{stripe,razorpay} · webhooks
│   │   │                    whatsapp · waitlist · admin/{login,logout,waitlist} · cron
│   │   ├── waitlist/ · pricing/ · contact/  public pages
│   │   └── globals.css      design tokens (light + dark)
│   │   └── middleware.ts    Clerk route protection (/dashboard, /onboarding)
│   ├── src/components/   ui/ (shadcn) · layout/ (providers, Sidebar, TopBar) · shared/
│   │                     (stream-picker, plan-actions, whatsapp-link…) · onboarding/ · admin/
│   ├── src/hooks/        use-user, use-subjects, use-notes, use-files, use-community…
│   ├── src/lib/          prisma · api-auth (getOrCreateCurrentUser, getCurrentStream) ·
│   │                     anthropic (AI client) · stream-persona · ai-rate-limit · plan-gate ·
│   │                     admin-auth · bunk-calculator · stripe · razorpay · whatsapp ·
│   │                     email · supabase(-server) · analytics · utils
│   ├── src/store/        Zustand app store
│   └── prisma/           schema copy (auto-synced — see below)
├── database/          ★ canonical Prisma schema + seeds + RLS/storage SQL
│   └── prisma/schema.prisma   ← edit HERE, then `npm run sync:schema` copies to frontend/
├── backend/           Express scaffold (mostly unused — the app runs on Next.js API routes)
├── ai/                AI experiments workspace (thin)
├── mobile/            Capacitor PWA wrapper (iOS + Android projects generated)
├── cloud/             infra bits
├── docs/              all planning docs (see §11 doc map)
├── CLAUDE.md          instructions for Claude Code sessions
└── START_HERE.md      original orientation doc
```

**Key rule:** the DB schema is edited in `database/prisma/schema.prisma`, then `npm run sync:schema` copies it to `frontend/prisma/` for deploys.

### Everyday commands

```bash
npm run dev          # dev server → localhost:3000
npm run build        # production build (⚠️ kills a running dev server — restart dev after)
npm run lint         # eslint
npm run db:push      # push schema changes to Supabase (only when schema changed)
npm run db:studio    # browse the DB
npm run db:seed:demo # demo data
```

---

## 6. Database (Supabase)

- **Project**: `jhzlyipurjooqclnlijk` (ap-northeast-1) — dashboard: https://supabase.com/dashboard/project/jhzlyipurjooqclnlijk
- **44 tables** + pgvector + **RLS enabled on all** + Storage bucket `scholr-files` + 20 universities seeded
- Core models: `User` (plan FREE/PRO) → `StudentProfile` (university, branch, year, **stream**) · `Subject` → `Note`/`File`/`Task`/`AttendanceRecord` · `CommunityFile` (stream-stamped) · `Subscription` · `WhatsappAccount` · `WaitlistEntry` · `AiUsage` · plus tables reserved for post-Beta features (lectures, PYQ, OCR, gamification, teacher/institution modes)
- **`StudentStream` enum**: `ENGINEERING | MEDICAL | COMMERCE (reserved) | OTHER` — `null` profile stream = "never asked", treated as OTHER everywhere
- Schema is fully pushed as of Jul 3 (streams columns + waitlist table live). **`db:push` is only needed again when the schema changes** — it is not a routine task.
- ⚠️ One pending migration note from the WhatsApp bot: `verifyCode`/`codeExpiresAt` fields — covered by the Jul 3 full-schema push; verify when WhatsApp keys land.

---

## 7. Services, accounts & keys

**Secrets are never committed.** Local values live in `frontend/.env.local` (gitignored); production values live in Vercel → project `scholr` → Environment Variables. Template: `.env.example`. Checklist doc: `docs/KEYS_NEEDED.md`.

| Service                | Purpose                             | Status                                                                                                                                                               | Env vars (names)                                                                                                                     |
| ---------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **Supabase**           | DB + storage                        | ✅ **connected** (local + Vercel)                                                                                                                                    | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL`, `DIRECT_URL`               |
| **Clerk**              | Auth                                | ✅ **connected** (dev instance `sincere-lab-40`, pk_test/sk_test, local + Vercel)                                                                                    | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, sign-in/up URL vars; ⬜ `CLERK_WEBHOOK_SECRET` (register webhook, then add) |
| **Vercel**             | Hosting                             | ✅ project `scholr`, framework Next.js, root `frontend`, Git auto-deploy from `main`                                                                                 | —                                                                                                                                    |
| **NVIDIA NIM**         | AI (Llama 3.3 70B)                  | ✅ key set (local + Vercel) — ⚠️ free tier is intermittently slow/times out; watch before launch                                                                     | `NVIDIA_API_KEY`                                                                                                                     |
| **Admin dashboard**    | Founder-only `/admin`               | ✅ working — password = value of `ADMIN_SECRET` (set by founder Jul 3; in `.env.local` + Vercel). ⚠️ 6-digit + no rate limit → swap to Clerk allowlist before launch | `ADMIN_SECRET`                                                                                                                       |
| **Anthropic**          | (optional AI provider swap)         | key present locally, unused by code                                                                                                                                  | `ANTHROPIC_API_KEY`                                                                                                                  |
| **Stripe**             | Global billing                      | ⬜ code built & guarded — needs keys + price IDs + webhook registration                                                                                              | `STRIPE_SECRET_KEY`, price IDs, `STRIPE_WEBHOOK_SECRET`                                                                              |
| **Razorpay**           | India/UPI billing (₹99/mo, ₹799/yr) | ⬜ code built & guarded — needs account approval (slow — start early) + keys + webhook                                                                               | `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, webhook secret                                                                             |
| **WhatsApp Cloud API** | WhatsApp bot ⭐                     | ⬜ code built & guarded — needs Meta approval (slow) + keys                                                                                                          | `WHATSAPP_*` set                                                                                                                     |
| **Resend**             | Emails (welcome/upgrade/digest)     | ⬜ code built & guarded — needs key + domain                                                                                                                         | `RESEND_API_KEY`                                                                                                                     |
| **Sentry / PostHog**   | Errors / analytics                  | ⬜ wired & guarded — needs DSN/keys                                                                                                                                  | `SENTRY_DSN`, `NEXT_PUBLIC_POSTHOG_KEY`                                                                                              |
| **Cron**               | Task digest email cron              | ⬜ needs `CRON_SECRET` + `vercel.json` cron entry                                                                                                                    | `CRON_SECRET`                                                                                                                        |

> Every provider is written to **no-op or guard gracefully** until its keys exist — that's why the app builds and runs with services missing.

---

## 8. What's DONE ✅ (all built, deployed, and on `main`)

### Foundation

- Next.js scaffold, design system (MD3 tokens, dark/light), fonts, providers, ESLint/Prettier, CI (lint+typecheck+build+gitleaks), monorepo workspaces, README/LICENSE/SECURITY/CONTRIBUTING, release tag `v0.1.0`
- 44-table schema live on Supabase with RLS; Clerk auth wired end-to-end (middleware, webhook → user sync, `useUser`)

### MVP features (all built)

- Onboarding wizard (now 5 steps incl. stream) · app shell (Sidebar/TopBar) · dashboard (stats, streak, weekly chart)
- Subjects CRUD (+ free-tier 5-subject gate) · Notes (TipTap) · Files (Supabase Storage) · Tasks
- **Attendance + bunk calculator** ⭐
- **AI suite** (flashcards, quiz, explainer, mindmap, chat) with per-tier rate limits (3/day free)
- Stripe billing code (guarded) · landing/pricing/contact/settings · PWA + Capacitor mobile shells

### Beta features (all built)

- **Community library** (browse/search/university filter, Pro-gated upload, downloads)
- Razorpay + WhatsApp bot + Resend emails + Sentry/PostHog — all coded, all guarded awaiting keys
- Subject detail page, demo seed, session security review (clean)

### Shipped this week (Jul 3)

- **Waitlist** page + landing CTA swap (#30) · **Founder/admin dashboard** (#32) · Vercel project fixed as canonical (#33)
- **Student streams — the whole feature, merged & live** (#34 schema → #38 onboarding+settings → #36 community stamping/filter → #37 stream-aware AI personas). Every piece was runtime-verified end-to-end (real sign-ins, real uploads, AI echoing the persona back).
- Clerk keys + DB connected (the long-standing "last blocker" is **gone**)

---

## 9. What's REMAINING ⬜ (the actual to-do list)

### Before MVP (July 6) — launch-critical

1. **Full E2E QA pass** on production with a real account (sign-up → onboarding → subjects → notes → attendance → AI) — everything is verified piecemeal; one clean run-through is owed
2. **Adversarial review** (`/code-review` high|ultra + `/security-review`) — required by the quality gates in `docs/BUILD_PLAN.md`; auth/RLS/IDOR/webhooks focus. A big feature stack just merged — do this next.
3. **Admin auth hardening** — swap the `ADMIN_SECRET` password for a Clerk email allowlist (small PR, keys are live now)
4. Demo video + one-pager · decide waitlist-vs-open sign-up for launch day (`NEXT_PUBLIC_WAITLIST_MODE`)
5. Production Clerk instance (currently dev/pk_test keys) + register `CLERK_WEBHOOK_SECRET`

### Before Beta (August 1)

6. **Stripe** keys + webhook → billing live · **Razorpay** approval + keys (start now — slow)
7. **WhatsApp** Meta approval + keys (start now — slow) → bot live
8. **Resend** key + domain → emails + `CRON_SECRET` cron
9. **Sentry + PostHog** keys → monitoring live · Lighthouse ≥ 85 perf pass
10. Cross-browser QA, custom domain, medical-mode content polish
11. Delete the deprecated Vercel `frontend` project · pick the beachhead college/city (open founder decision)

### Post-Beta (Phase 2 — schema already supports these)

Lecture recording + Whisper, PYQ intelligence, screenshot OCR, AI tutor/RAG, Commerce mode, Telegram, gamification, teacher/institution modes.

---

## 10. Team

Founder-led, studio-backed (**Gaphatch** venture studio / **Tuenx Technologies** holding co). Cadence: sprints in Jira project **SCHOLV1**.

| Person              | Role                                                                              |
| ------------------- | --------------------------------------------------------------------------------- |
| **Mohammad Nisham** | Founder, CEO & lead full-stack developer — vision, strategy, product, fundraising |
| **Affan**           | Frontend & backend                                                                |
| **Ayham Mustafa**   | Backend & database                                                                |
| **Sarosh**          | AI & cloud/infrastructure                                                         |
| **Sumayya Hilal**   | Operations & Quality Lead (full-time) — QA, tracking, docs, community, support    |
| **Claude Code**     | AI co-founder/pair engineer — feature builds, verification, reviews, ops          |

Full bios and working model: `docs/TEAM.md`, `docs/TEAM_OVERVIEW.md`, `docs/Gaphatch.md`.

---

## 11. Doc map — where to read more

| Question                                     | Doc                                                                                                  |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| What exactly is in scope?                    | `docs/Scholr_PRD_BetaV1.md` + `docs/Scholr_Sprint{1..5}_PRD.md` (**source of truth for scope**)      |
| How are we building it / task checklist?     | `docs/BUILD_PLAN.md`                                                                                 |
| Current milestone status?                    | `docs/EXECUTION_PLAN.md` (and this file)                                                             |
| What keys are needed & how to get them?      | `docs/KEYS_NEEDED.md`, `docs/REMAINING_SETUP.md`                                                     |
| Business: market, GTM, financials, investors | `docs/MARKET_ANALYSIS.md`, `docs/GO_TO_MARKET.md`, `docs/FINANCIALS.md`, `docs/INVESTOR_OVERVIEW.md` |
| Why Scholr / problem narrative               | `docs/WHY_SCHOLR.md`, `docs/PRODUCT_BRIEF.md`, `docs/lifecycle/`                                     |
| Codebase tour                                | `docs/CODEBASE_MAP.md`, `docs/WALKTHROUGH.md`                                                        |
| Claude Code session rules                    | `CLAUDE.md`                                                                                          |

---

## 12. Operational gotchas (learned the hard way — read before touching things)

1. **Never run `npm run build` while the dev server is running** — they share `frontend/.next` and the dev server corrupts (unstyled pages, "Cannot find module './NNN.js'"). Fix: kill dev, `rm -rf frontend/.next`, `npm run dev`.
2. **Build only from the local SSD** (`~/projects/scholr`) — the `/Volumes/os-projects/...` SMB copy corrupts `node_modules`.
3. **`db:push` ≠ routine** — only when `database/prisma/schema.prisma` changes; then `npm run sync:schema` too.
4. **Vercel CLI must run from the repo root** (that's where `.vercel/project.json` links the project) — from `frontend/` the commands silently fail.
5. **Testing sign-in in automation:** Clerk's sign-up UI has a CAPTCHA. Use a sign-in token instead (`POST https://api.clerk.com/v1/sign_in_tokens` with the secret key → open `/sign-in?__clerk_ticket=<token>`). Tokens are single-use.
6. **Env changes on Vercel need a redeploy** to take effect (`vercel redeploy <prod-url>` or any push to `main`).
7. **Stacked PRs + squash merge:** GitHub may close (not retarget) downstream PRs when a base branch is deleted — retarget downstream PRs to `main` _before_ merging/deleting their base.
