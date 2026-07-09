# CLAUDE.md — Scholr

Guidance for Claude Code working in this repo. Read this first.

## ⚠️ Critical: build location

This project builds at **`/Users/nishhaamm/projects/scholr`** (local SSD). It is **not** built from the SMB share `/Volumes/os-projects/open-project/scholr` — npm/Next.js time out and corrupt `node_modules` over that network mount. Run all `npm`/`next`/`git` commands here. The `/Volumes/...` copy is an abandoned backup.

## What Scholr is

An "academic second brain" web app for college students (India-first): subjects, notes, files, tasks, attendance + **bunk calculator**, AI study tools (flashcards/quiz/explainer), a community library, and a **WhatsApp bot**. Free + Student Pro (₹99/mo) tiers. Being built over 5 sprints. **MVP release: July 6, 2026 · Beta V1 release: August 1, 2026.**

- **Source of truth for scope:** `docs/Scholr_PRD_BetaV1.md` + `docs/Scholr_Sprint{1..5}_PRD.md`.
- **How we build it (roadmap, agents, skills, service setup, risks, live task checklist):** `docs/BUILD_PLAN.md`. Keep this updated as days complete.
- **Lifecycle docs (problem → build → launch → after):** `docs/lifecycle/` (index at `docs/lifecycle/README.md`) — narrative "why/what/how/after" layer across 5 phases. Scope authority remains the PRD; keep the as-built/status docs in sync as work lands.

## Tech stack (locked)

Next.js 14 (App Router, TS, `src-dir`, `@/*`) · Supabase (Postgres + pgvector + Storage) · Prisma · **Clerk v6** (pinned — v7 needs Next 15) · Anthropic Claude · OpenAI (embeddings/Whisper) · Stripe + Razorpay · Resend · WhatsApp Cloud API · Vercel · PostHog · Sentry · shadcn/ui (new-york) + Tailwind 3.4 · Zustand · TanStack Query · TipTap · sonner (toasts).

## Commands

```bash
npm run dev      # dev server (localhost:3000)
npm run build    # production build (also type-checks)
npm run lint     # eslint (next/core-web-vitals + prettier)
npm run format   # prettier --write .
```

## Structure

```
src/
  app/            (auth)/ (dashboard)/ (onboarding)/ api/ — App Router route groups
  components/     ui/ (shadcn) · layout/ (providers, Sidebar/TopBar) · shared/
  hooks/  lib/  store/ (zustand)  styles/  types/
prisma/           schema + seed (Sprint 1 Day 2 onward)
docs/             PRDs + BUILD_PLAN.md
```

Key files: `src/lib/utils.ts` (`cn()`), `src/lib/supabase.ts` (browser), `src/lib/supabase-server.ts` (admin factory — never import client-side), `src/store/app-store.ts`, `src/components/layout/providers.tsx` (Clerk guarded + Query + Theme + Toaster), `src/types/index.ts`.

## Conventions

- **Prettier:** no semicolons, double quotes, 2-space, `trailingComma: es5`. Match this in all code.
- **Design tokens (MD3):** use semantic Tailwind classes mapped to CSS vars — `bg-primary` `#3525cd`, `bg-secondary` `#9d4300`, `bg-tertiary` `#005338`, `bg-surface`, `text-muted-foreground`, `border-border`. Don't hardcode hex. Light + dark vars live in `src/app/globals.css`.
- **Fonts:** `font-display` = Manrope (headings/numbers), `font-sans` = Inter (body), via `next/font`.
- **shadcn components:** add with `npx shadcn@2 add <name>` (pinned to v2 for Tailwind 3 / React 18; v3 assumes Tailwind 4). Components live in `src/components/ui` and are themed via the CSS vars — don't edit them to restyle; change the tokens.
- **Env:** secrets in `.env.local` (gitignored); template in `.env.example`. Providers/clients are written to no-op or guard until keys exist, so the app builds before services are connected.

## Services / keys

**Connected:** Supabase, Clerk (dev instance), Groq (AI). **Not yet connected:** Stripe, Razorpay, WhatsApp Cloud API, Resend, Sentry, PostHog — code for all of these is built and guarded/no-op until keys land. Setup walkthroughs are in `docs/BUILD_PLAN.md §5`, ordered by the day each is needed. WhatsApp + Razorpay have slow approval — start those early.

## Quality gates

Per `docs/BUILD_PLAN.md`, run an **Adversarial Review** (`/code-review` high|ultra + `/security-review`) at the end of every sprint and before the production deploy. Focus areas: auth gaps, RLS/IDOR (one user reading another's data), webhook signature verification, `NEXT_PUBLIC_` secret leaks, AI rate-limit bypass.

## Status

**Live:** https://scholr-in.vercel.app (primary MVP URL; `scholr-phi-opal.vercel.app` also serves. Vercel `scholr` project — Git auto-deploys from `main`). Auth is the **dev Clerk instance** for the MVP; production Clerk + custom domain `scholr.ed.co` are deferred to Beta. AI runs on **Groq**. Full state: `docs/project-space/`.

- ✅ Monorepo (npm workspaces): `frontend/` (Next.js) · `backend/` (Express scaffold) · `database/` (Prisma) · `ai/`.
- ✅ **Supabase connected** (project `jhzlyipurjooqclnlijk`): 44 tables + pgvector + RLS on all + storage + 20 universities.
- ✅ Auth (Clerk, dev instance) wired end-to-end and verified in prod; onboarding + app shell, dashboard, subjects/notes/files/tasks, attendance + bunk calculator, AI suite, community, admin dashboard, student streams — all built & deployed.
- ✅ **Mobile is native-only.** The Capacitor WebView app (`mobile/`) was removed Jul 9 — **native SwiftUI iOS** (`mobile-native/`) and **native Kotlin/Compose Android** (`android-native/`) are the mobile path, both built and committed, core-surface parity (Dashboard, Subjects, Attendance+bunk, Tasks, Notes, Settings).
- ✅ **Perf pass (Jul 9):** API `Cache-Control` headers, in-memory auth cache, 4 composite DB indexes, batch `/api/attendance/summary` endpoint, iOS `URLCache` + response cache.
- ⏳ **Next: Stripe/Razorpay/WhatsApp/Resend/Sentry/PostHog keys** (all guarded, code-complete), then production Clerk + custom domain for Beta.
- Path note: app code is under `frontend/src/…`; DB schema canonical in `database/prisma/schema.prisma` (auto-copied to `frontend/prisma/` for deploy — `npm run sync:schema`). Live tracking: `docs/project-space/` (see `master-overview.md`); day-by-day history: `docs/EXECUTION_PLAN.md`.
