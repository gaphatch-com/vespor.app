# AGENTS.md — Vespor

Guidance for AI coding agents working in this repo. Read this first. For the full working guide see [`CLAUDE.md`](./CLAUDE.md); for product/business context see [`docs/`](./docs) (start at [`docs/README.md`](./docs/README.md)).

## ⚠️ Critical: build location

Build at **`/Users/nishhaamm/projects/vespor`** (local SSD) — **not** the SMB share `/Volumes/os-projects/open-project/vespor` (npm/Next.js time out and corrupt `node_modules` over that network mount). Run all `npm` / `next` / `git` commands here. The `/Volumes/...` copy is an abandoned backup.

## What Vespor is

**Company structure:** Tuenx Technologies Pvt. Ltd. (holding company, owns Gaphatch) → **Gaphatch** (venture studio — runs operations) → **Vespor** (its first venture). See `docs/Gaphatch.md`.

An "academic second brain" web app for college students (India-first): subjects, notes, files, tasks, attendance + **bunk calculator**, AI study tools (flashcards/quiz/explainer), a community library, and a **WhatsApp bot**. Free + Student Pro (₹99/mo) tiers. **MVP: July 6, 2026 · Beta V1: August 1, 2026.**

- **Scope source of truth:** `docs/Vespor_PRD_BetaV1.md` + `docs/Vespor_Sprint{1..5}_PRD.md`. *If it's not in the PRD, it's not in Beta V1.*
- **Roadmap / live task checklist:** `docs/BUILD_PLAN.md` and `docs/EXECUTION_PLAN.md` — keep updated as work completes.

## Tech stack (locked — no changes without a decision record)

Next.js 14 (App Router, TS, `src/`, `@/*`) · Supabase (Postgres + pgvector + Storage) · Prisma · **Clerk v6** (pinned — v7 needs Next 15) · Anthropic Claude · OpenAI (embeddings/Whisper) · Stripe + Razorpay · Resend · WhatsApp Cloud API · Vercel · PostHog · Sentry · shadcn/ui (new-york) + Tailwind 3.4 · Zustand · TanStack Query · TipTap · sonner.

## Commands

Run from the repo root (monorepo — root scripts delegate to the workspaces):
```bash
npm install        # installs ALL workspaces (frontend, backend, database, ai)
npm run dev        # frontend dev server (localhost:3000)
npm run dev:api    # backend dev server (localhost:4000)
npm run build      # build frontend (also type-checks)
npm run lint       # eslint
npm run db:migrate # prisma migrate dev (needs Supabase keys)
npm run db:seed    # seed universities
npm run db:studio  # Prisma Studio
```

## Structure — monorepo (npm workspaces)

```
frontend/         🎨 Next.js app — src/app (routes + api), src/components, hooks, lib, store, types, middleware
backend/          🔌 Express API server (scaffold) — routes migrate here from frontend/src/app/api incrementally
database/         🗄️ Prisma — prisma/schema.prisma (44 models) + seed + rls.sql + storage.sql; exports @vespor/database
ai/               🤖 Shared AI logic — @vespor/ai (Claude/OpenAI)
mobile-native/    📱 Native SwiftUI iOS app (Xcode/XcodeGen project, not an npm workspace)
android-native/   🤖 Native Kotlin/Compose Android app (Gradle project, not an npm workspace)
cloud/            ☁️ Infra notes (Supabase/Vercel/env)
docs/             PRDs, plans, business docs, team folders, toolkits
```

> **Mobile is native-only.** The original Capacitor WebView app (`mobile/`) was removed 2026-07-09 in favor of `mobile-native/` and `android-native/` — both talk directly to the `frontend/` API with native Clerk SDKs, no backend changes needed. See `docs/PLATFORMS.md`.

One `npm install` at the root installs all workspaces. Full map: `CODEBASE_MAP.md` (repo root).

Key files: `frontend/src/lib/utils.ts` (`cn()`), `frontend/src/lib/integrations/supabase.ts` (browser), `frontend/src/lib/integrations/supabase-server.ts` (admin — never import client-side), `frontend/src/lib/prisma.ts` (re-exports `@vespor/database`), `database/index.ts` (prisma singleton), `frontend/src/components/layout/providers.tsx`, `frontend/src/middleware.ts`, `frontend/src/types/index.ts`.

> **Path note:** older docs/playbooks say `src/...` — that now means `frontend/src/...`; `prisma/` is now `database/prisma/`.

## Conventions

- **Prettier:** no semicolons, double quotes, 2-space indent, `trailingComma: es5`. Match this in all code.
- **Design tokens (MD3):** use semantic Tailwind classes mapped to CSS vars — `bg-primary` `#3525cd`, `bg-secondary` `#9d4300`, `bg-tertiary` `#005338`, `bg-surface`, `text-muted-foreground`, `border-border`. **Never hardcode hex.** Light + dark vars live in `src/app/globals.css`.
- **Fonts:** `font-display` = Manrope (headings/numbers), `font-sans` = Inter (body), via `next/font`.
- **shadcn:** add with `npx shadcn@2 add <name>` (v2, not v3 — v3 assumes Tailwind 4). Components live in `src/components/ui` and are themed via CSS vars — don't edit them to restyle; change the tokens.
- **Env:** secrets in `.env.local` (gitignored); template in `.env.example`. Providers/clients are written to **no-op or guard until keys exist**, so the app builds before services are connected. Keep new integrations guarded the same way.

## Quality gates

Run an **Adversarial Review** (`/code-review high|ultra` + `/security-review`) at the end of every sprint and before any production deploy. Focus areas: auth gaps, **RLS / IDOR** (one user reading another's data), webhook signature verification, `NEXT_PUBLIC_` secret leaks, AI rate-limit bypass. Targets: Lighthouse ≥ 85 on key pages, API error rate < 1% in prod.

## Working agreements for agents

- **Don't invent scope.** If a feature isn't in the PRD/sprint docs, ask before building it.
- **Keep the build green.** `npm run lint` + `npm run build` + `prisma validate` must pass before considering work done.
- **Respect the locked stack and the pins** (Clerk v6, shadcn v2, Tailwind 3 / React 18).
- **Don't commit secrets.** Use `.env.local`; never hardcode keys.
- **Update the docs** (`BUILD_PLAN.md` / `EXECUTION_PLAN.md`) when you complete a day/phase.
- **Phase 2/3 tables exist on purpose** (teacher/institution) — leave them; don't build those features in Beta V1.
