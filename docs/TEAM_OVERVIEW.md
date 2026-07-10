# Vespor — Team Overview

**Holding co:** Tuenx Technologies Pvt. Ltd. · **Studio (operator):** Gaphatch · **Product:** Vespor · **Stage:** Active build (pre-launch)
**Audience:** Engineering, design, and product team · **Updated:** June 2026

> This is the get-up-to-speed doc for anyone joining the build. For the business/investor framing see [`INVESTOR_OVERVIEW.md`](./INVESTOR_OVERVIEW.md). For full specs see [`Vespor_PRD_BetaV1.md`](./Vespor_PRD_BetaV1.md) + the Sprint PRDs. For the day-by-day plan see [`EXECUTION_PLAN.md`](./EXECUTION_PLAN.md) and [`BUILD_PLAN.md`](./BUILD_PLAN.md). Keys: [`KEYS_NEEDED.md`](./KEYS_NEEDED.md).

---

## 1. What we're building (in one paragraph)

Vespor is an "academic second brain" for college students (India-first). One place for **subjects, notes, files, tasks, attendance + a bunk calculator**, plus **AI study tools** (flashcards, quiz, explainer), a **community library**, and a **WhatsApp bot**. Free tier + **Student Pro (₹99/mo)**. We ship in two milestones: **MVP on July 6**, then full **Beta V1 on August 1, 2026**.

**Golden rule:** the PRD is the single source of truth. *If it's not in the PRD, it's not in Beta V1.*

---

## 2. Two milestones, one codebase

```
MVP (investor-ready core) ──▶ July 6   ── 8 screens + 1 live AI feature
Beta V1 (full product)   ──▶ Aug 1    ── + community, Razorpay, WhatsApp, monitoring
```

**MVP scope (build this first):** landing · auth · onboarding · dashboard (real data) · subject library + detail · notes (TipTap) + tasks · attendance + bunk calculator · AI flashcards + quiz · Stripe billing · mobile responsive.

**Deferred to Beta:** community library, Razorpay, WhatsApp bot, Resend emails, PostHog/Sentry, AI explainer/tutor.

**Phase 2+ (NOT in scope — do not build):** lecture recording + Whisper, full PYQ pipeline, screenshot OCR, AI tutor/RAG, Telegram, gamification, teacher mode, institution mode. *(Their DB tables already exist in the schema — that's intentional, don't delete them, but don't build the features.)*

---

## 3. Tech stack (LOCKED — no changes without a decision record)

| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js 14** App Router, TypeScript, `src/`, `@/*` paths | Hybrid SSR/CSR, deployed on Vercel |
| Database | **Supabase** — Postgres + **pgvector** + Storage | Row-Level Security on **all** tables |
| ORM | **Prisma** | migrations via Prisma Migrate |
| Auth | **Clerk v6** (pinned — v7 needs Next 15) | webhook syncs users → Supabase |
| AI | **Anthropic Claude** (study tools, bot) + **OpenAI** (embeddings + Whisper) | |
| Payments | **Stripe** (global) + **Razorpay** (India/UPI) | |
| Messaging | **WhatsApp Cloud API** + **Resend** (email) | |
| UI | **shadcn/ui** (new-york) + **Tailwind 3.4** + MD3 tokens | fonts: Manrope + Inter |
| State / data | **Zustand** + **TanStack Query** | |
| Editor / UX | **TipTap** + **sonner** (toasts) | |
| Ops | **Vercel** · **PostHog** (analytics) · **Sentry** (errors) | |

> **Important pins:** Clerk stays on **v6** (v7 requires Next 15). Add shadcn components with `npx shadcn@2 add <name>` — **v2, not v3** (v3 assumes Tailwind 4; we're on Tailwind 3 / React 18).

---

## 4. Repo structure

```
src/
  app/
    (auth)/        sign-in, sign-up + auth layout
    (onboarding)/  multi-step onboarding wizard
    (dashboard)/   app shell + dashboard
    api/           webhooks/ (clerk), user/me, universities, onboarding/complete
  components/
    ui/            shadcn primitives (themed via tokens — don't restyle, change the token)
    layout/        providers, sidebar, topbar, theme-toggle, user-menu
    onboarding/    onboarding-wizard
    shared/
  hooks/           use-user.ts
  lib/             utils (cn), prisma, supabase (browser), supabase-server (admin), nav
  store/           app-store.ts (Zustand)
  types/           index.ts
prisma/            schema.prisma (44 models) · seed.ts (22 universities) · rls.sql · storage.sql
docs/              PRDs, build plan, execution plan, keys checklist
```

**Key files to know:**
- `src/lib/utils.ts` — `cn()` class helper
- `src/lib/supabase.ts` — browser client · `src/lib/supabase-server.ts` — admin factory (**never import client-side**)
- `src/lib/prisma.ts` — Prisma client singleton
- `src/components/layout/providers.tsx` — Clerk (guarded) + Query + Theme + Toaster
- `src/middleware.ts` — Clerk route protection
- `prisma/schema.prisma` — the 44-model schema

---

## 5. Conventions (follow these — CI enforces some)

- **Prettier:** no semicolons · double quotes · 2-space indent · `trailingComma: es5`. Match it everywhere.
- **Design tokens (MD3):** use semantic Tailwind classes mapped to CSS vars — `bg-primary` (`#3525cd`), `bg-secondary` (`#9d4300`), `bg-tertiary` (`#005338`), `bg-surface`, `text-muted-foreground`, `border-border`. **Never hardcode hex.** Light + dark vars live in `src/app/globals.css`.
- **Fonts:** `font-display` = Manrope (headings/numbers), `font-sans` = Inter (body), via `next/font`.
- **shadcn:** components live in `src/components/ui` and are themed via CSS vars — **don't edit them to restyle; change the tokens.**
- **Env:** secrets in `.env.local` (gitignored), template in `.env.example`. **Clients are written to no-op / guard until their keys exist**, so the app builds and runs before every service is connected. Keep new integrations guarded the same way.
- **Build location:** build at **`/Users/.../projects/scholr` (local SSD)**, not the SMB share — npm/Next time out and corrupt `node_modules` over the network mount.

---

## 6. Commands

```bash
npm run dev        # dev server → localhost:3000
npm run build      # production build (also type-checks)
npm run lint       # eslint (next/core-web-vitals + prettier)
npm run format     # prettier --write .

npm run db:migrate # prisma migrate dev (needs Supabase keys)
npm run db:push    # push schema without a migration
npm run db:seed    # seed 22 universities
npm run db:studio  # Prisma Studio
npm run db:validate
```

---

## 7. Data model — 44 tables

Postgres + pgvector, RLS on all tables. Grouped:

- **Core (5):** `users`, `student_profiles`, `universities`, `subscriptions`, `storage_files`
- **Student mode (27):** subjects, notes (with 1536-d embeddings), tasks, attendance_records/settings, flashcard_decks/flashcards, quiz_sessions/questions, ai_usage_logs, streaks, community_files, whatsapp_accounts, bot_messages, reminders, lectures/segments, ocr_captures, pyq_papers/questions, document_embeddings, ai_conversations, forum_posts/replies, study_groups/members, achievements
- **Teacher mode — Phase 2 (8):** teacher_profiles, courses, course_materials, course_enrollments, assignments, submissions, timetable_slots, announcements
- **Institution mode — Phase 3 (4):** institutions, departments, institution_members, institution_analytics

The Phase 2/3 tables are scaffolded ahead of time so the ecosystem is architected in — leave them in place.

---

## 8. Where we are right now

**✅ Done (code written, build green, in CI):**
- **D1 — Scaffold:** Next.js 14 + Tailwind MD3 tokens + Manrope/Inter + theming + Providers + ESLint/Prettier
- **D2 — Schema (offline):** full 44-model `schema.prisma` + pgvector + Prisma singleton + seed (22 universities) + `rls.sql` + `storage.sql` + `db:*` scripts. `prisma validate` ✓
- **D3 — Auth (offline):** Clerk middleware, sign-in/up pages, svix-verified webhook → Prisma user/subscription sync, `useUser()`, `/api/user/me`, auth-aware root redirect — all guarded so the build stays green without keys
- **M1 — App shell + onboarding UI (offline):** sidebar, topbar (theme toggle + user menu), dashboard shell, onboarding wizard, `/api/universities` + `/api/onboarding/complete`
- **Repo/tooling:** private GitHub `devcnisham/scholr`, CI (lint + type-check + build on every push/PR), README/LICENSE/SECURITY/CONTRIBUTING + PR/issue templates, pre-release tag `v0.1.0`

**Verified gates:** `npm run lint` clean · `npm run build` green (7 routes + middleware) · `prisma validate` ✓.

> Note: the offline work (DB writes, onboarding persistence, auth E2E) is **written but not yet verified against live services** — it verifies the moment keys land.

---

## 9. ⛔ What's blocking us (the critical path)

Everything past the foundation needs **service keys**. Priority order (see `KEYS_NEEDED.md` Tier 1):

1. **Supabase** project + keys → run `db:migrate` (44 tables + pgvector) → apply `rls.sql` + `storage.sql` → `db:seed` → verify in Studio. **This unblocks the most.**
2. **Clerk** pub/secret keys → verify sign-in flow E2E locally.
3. **Vercel** deploy → then `CLERK_WEBHOOK_SECRET` (makes the webhook fire).
4. **Anthropic** key → AI study tools (MVP phase M5).
5. **Stripe** test keys + price IDs → billing (MVP phase M6).
6. **Start the slow approvals NOW (don't wait):** **WhatsApp Cloud API** + **Razorpay** applications — both have slow approval and are needed for Beta.

---

## 10. MVP build phases (→ July 6)

| Phase | Scope | Depends on |
|---|---|---|
| **M0 — Unblock** | Supabase migrate + seed + RLS + storage; Clerk keys; verify auth E2E | Supabase + Clerk keys |
| **M1 — Onboarding + shell** | 4-step onboarding → `student_profiles`; sidebar/topbar/dashboard layout; Zustand wiring *(UI built; data-writes verify on M0)* | M0 |
| **M2 — Dashboard + subjects** | Dashboard on real data (streak, mastery, activity chart, tasks); subject library CRUD + detail (tabs) | M1 |
| **M3 — Notes + files + tasks** | TipTap notes (auto-save, pin, tags, search); Supabase Storage upload (1/10 GB); task tracker | M2 |
| **M4 — Attendance + bunk calc ⭐** | Mark present/absent/late; per-subject ring; "safe to bunk?" + threshold + projection | M2 |
| **M5 — AI study tools ⭐** | Claude flashcards + quiz; deck mgmt; flip UI; scoring; free-tier gating (3/day) | M3 + Anthropic key |
| **M6 — Billing** | Stripe subscription, webhook → `subscriptions`, free→Pro upgrade, AI gating, portal | M0 + Stripe keys |
| **M7 — Landing + QA** | Investor-quality landing; mobile pass (375px); seed demo account; E2E; prod deploy | all above |

Beta V1 phases (B1–B8: community, Razorpay, WhatsApp, profile, AI explainer, emails, monitoring, final QA) are detailed in `EXECUTION_PLAN.md §4`.

---

## 11. Quality gates (non-negotiable)

At the **end of every sprint** and **before any production deploy**, run an **Adversarial Review**: `/code-review high|ultra` + `/security-review`. Focus areas:

- **Auth gaps** and **RLS / IDOR** — one user must never read another user's data
- **Webhook signature verification** (Clerk/Stripe/Razorpay/WhatsApp)
- **`NEXT_PUBLIC_` secret leaks** — nothing sensitive in client bundles
- **AI rate-limit bypass** — free-tier gating must hold
- Targets: Lighthouse ≥ 85 on key pages · API error rate < 1% in prod (Sentry)

---

## 12. Immediate next actions

1. **Create the Supabase project** and distribute Tier-1 keys (Supabase ×5 + Clerk ×2) → unblocks M0.
2. **Start WhatsApp Cloud API + Razorpay approvals today** (slow — needed for Beta).
3. Grab **Stripe** test keys + **Anthropic** key when convenient (mid-MVP).
4. Once M0 keys land → run the migration, verify auth, start **M2**.

---

*Vespor · a Gaphatch venture · Tuenx Technologies Pvt. Ltd. · Internal — for the build team.*
