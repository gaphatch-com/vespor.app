<div align="center">

# 📚 Vespor

### Your academic second brain.

Subjects, notes, files, tasks, attendance with a **bunk calculator**, AI study tools,
a community library, and a WhatsApp bot — built for college students, India-first.

[![Next.js](https://img.shields.io/badge/Next.js-14-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20pgvector-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License: Proprietary](https://img.shields.io/badge/license-Proprietary-red.svg)](./LICENSE)

</div>

---

## Overview

**Vespor** is an academic second brain for college students. It brings everything a
student juggles — subjects, notes, files, deadlines, attendance — into one place, then
layers AI study tools and a community library on top. A WhatsApp bot meets students
where they already are.

**MVP is live:** https://scholr-in.vercel.app. The product ships as **Beta V1** across five
sprints, targeting an **August 1, 2026** launch.

> 💡 **Scope & roadmap.** Product requirements live in [`docs/`](./docs); the day-by-day
> build plan, service setup, and risk log live in [`docs/BUILD_PLAN.md`](./docs/BUILD_PLAN.md).
> Live status: [`docs/project-space/`](./docs/project-space/README.md).

## Features

| Area | What it does |
| --- | --- |
| 🗂️ **Organize** | Subjects, rich notes (TipTap), file storage |
| ✅ **Plan** | Tasks & deadlines |
| 📊 **Attendance** | Tracking + a **bunk calculator** ("how many classes can I skip?") |
| 🤖 **AI study tools** | Flashcards, quizzes, and an explainer powered by Claude |
| 🌐 **Community** | A shared library of student-contributed material |
| 💬 **WhatsApp bot** | Interact with Vespor from chat |

**Tiers:** Free · **Student Pro** (₹99/mo).

## Tech stack

- **Framework** — Next.js 14 (App Router, TypeScript, `src/`, `@/*` paths)
- **Data** — Supabase (Postgres + pgvector + Storage) via Prisma
- **Auth** — Clerk v6
- **AI** — Anthropic Claude (study tools) · OpenAI (embeddings / Whisper)
- **Payments** — Stripe + Razorpay
- **Messaging** — WhatsApp Cloud API · Resend (email)
- **UI** — shadcn/ui (new-york) + Tailwind CSS 3.4 · MD3 design tokens · Manrope + Inter
- **State / data** — Zustand · TanStack Query
- **Editor / UX** — TipTap · sonner (toasts)
- **Ops** — Vercel · PostHog (analytics) · Sentry (errors)

## Getting started

> 👋 **New teammate? Start with [`START_HERE.md`](./START_HERE.md) → [`docs/ONBOARDING.md`](./docs/ONBOARDING.md)** — it walks you from the GitHub invite to your first pull request.

> 🧱 **This is a monorepo** (npm workspaces): `frontend/` (Next.js app), `backend/` (API), `database/` (Prisma), `ai/` (AI logic). One `npm install` at the root sets up all of them. See [`docs/CODEBASE_MAP.md`](./docs/CODEBASE_MAP.md).

### Prerequisites

- Node.js 20+ and npm
- A Supabase project (and other service keys, added as each sprint needs them)

### Setup

```bash
# 1. Install dependencies (installs all workspaces)
npm install

# 2. Configure environment
cp frontend/.env.example frontend/.env.local   # then fill in keys
cp database/.env.example database/.env.local

# 3. Run the dev server (frontend)
npm run dev          # → http://localhost:3000
npm run dev:api      # (optional) backend → http://localhost:4000
```

Open [http://localhost:3000](http://localhost:3000).

> Clients and providers are written to no-op or guard until their keys exist, so the app
> builds and runs before every service is connected.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server on `localhost:3000` |
| `npm run build` | Production build (also type-checks) |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (`next/core-web-vitals` + prettier) |
| `npm run format` | Prettier — write all files |

## Project structure

```
frontend/       Next.js app — src/app (routes + api), src/components, hooks, lib, store, types
backend/        Express API server (scaffold; routes migrate here over time)
database/       Prisma — prisma/schema.prisma (44 models) + seed + rls.sql + storage.sql
ai/             Shared AI logic (@vespor/ai)
mobile-native/  Native SwiftUI iOS app
android-native/ Native Kotlin/Compose Android app
cloud/          Infra notes (Supabase/Vercel)
docs/           PRDs, plans, business docs, team folders + toolkits
```

> Mobile is native-only — the original Capacitor WebView app (`mobile/`) was removed 2026-07-09 in favor of `mobile-native/` (iOS) and `android-native/` (Android), both built and shipped. See [`docs/PLATFORMS.md`](./docs/PLATFORMS.md).

## Conventions

- **Prettier** — no semicolons, double quotes, 2-space indent, `trailingComma: es5`
- **Design tokens (MD3)** — semantic Tailwind classes mapped to CSS vars
  (`bg-primary`, `bg-surface`, `text-muted-foreground`, …); never hardcode hex
- **Fonts** — `font-display` (Manrope) for headings/numbers, `font-sans` (Inter) for body
- **shadcn** — add components with `npx shadcn@2 add <name>`; theme via tokens, not edits

See [`CLAUDE.md`](./CLAUDE.md) for the full working guide and [`CONTRIBUTING.md`](./CONTRIBUTING.md)
for the contribution workflow.

## Security

Found a vulnerability? Please follow the disclosure process in [`SECURITY.md`](./SECURITY.md).

## License

© 2026 Vespor. All rights reserved. This is proprietary software — see [`LICENSE`](./LICENSE).
