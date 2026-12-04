<div align="center">

# 📚 Vespor

### Your academic second brain.

Subjects, notes, tasks, a timetable and attendance with a **bunk calculator** —
built for college students, India-first.

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20pgvector-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License: Proprietary](https://img.shields.io/badge/license-Proprietary-red.svg)](./LICENSE)

</div>

---

Docs index: [docs/README.md](docs/README.md) · Code map: [CODEBASE_MAP.md](CODEBASE_MAP.md)

## Overview

**Vespor** is an academic second brain for college students. It brings everything a
student juggles — subjects, notes, files, deadlines, attendance — into one place, then
layers AI study tools and a community library on top. A WhatsApp bot meets students
where they already are.

**Live:** https://vespor.app. Next release: the **web app beta on 1 January 2027**,
then the mobile app on **31 January 2027**. Beta scope is set by the
[web beta PRD](./docs/Vespor_PRD_WebBeta.md) and [TRD](./docs/Vespor_TRD_WebBeta.md).
File upload, AI study tools, payments, community, bots and marks import are not
in the web beta; their code stays in the repository, hidden or closed.

> 💡 **Scope & roadmap.** Product requirements live in [`docs/`](./docs); the day-by-day
> build plan, service setup, and risk log live in [`docs/BUILD_PLAN.md`](./docs/BUILD_PLAN.md).
> Live status: [`docs/project-space/`](./docs/project-space/README.md).

## Features in the codebase

Not all of these are in the web beta.

| Area                  | What it does                                                                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| 🗂️ **Organize**       | Subjects (modules, lessons, formula cheat sheets), rich notes (TipTap), file storage                                                            |
| ✅ **Plan**           | Tasks & deadlines, a weekly timetable, and a planner that merges today's classes, exams, tasks and reviews                                      |
| 📊 **Attendance**     | Session-backed tracking + the **bunk calculator** ("how many classes can I skip?"). An unmarked class is _unknown_, never an absence            |
| 🎓 **Marks & GPA**    | Assessments, published results and CGPA, on your own grading scale (India / US / UK / Canada / Germany / percentage), with two-phase CSV import |
| 📰 **Daily briefing** | A timezone-aware digest of what's due, what's at risk and what's on today                                                                       |
| 🤖 **AI study tools** | Flashcards, quizzes, an explainer and a study chat, powered by **DeepSeek**                                                                     |
| 🎯 **Practice**       | Focus timer, spaced-repetition review, and a toolbox of unit/reference calculators                                                              |
| 🔍 **Search**         | ⌘K across subjects, notes, tasks, assessments and files                                                                                         |
| 🌐 **Community**      | A shared library of student-contributed material                                                                                                |
| 💬 **Bots**           | WhatsApp and Telegram — interact with Vespor from chat                                                                                          |

Onboarding sets the account up rather than just profiling it: it asks for your grading
scale, attendance rule, current term, subjects and timetable, and creates them. Your
college is **typed, not picked from a list** — Vespor is for students at any college.

**Tiers:** Free · **Student Pro** (₹499/mo in code; payments are not in the beta).

## Tech stack

- **Framework** — Next.js 15 (App Router, React 19, TypeScript, `src/`, `@/*` paths)
- **Data** — Supabase (Postgres + pgvector + Storage) via Prisma, on Prisma Migrate
- **Auth** — Clerk v6
- **AI** — **DeepSeek**, OpenAI-compatible chat API. Live model is `deepseek-v4-flash` (set via `DEEPSEEK_MODEL`; `deepseek-chat` is only the in-code fallback). One swappable client in `frontend/src/lib/ai/client.ts`
- **Payments** — Stripe + Razorpay
- **Messaging** — WhatsApp Cloud API · Telegram · Resend (email)
- **UI** — shadcn/ui (new-york) + Tailwind CSS 4 · semantic design tokens · Bricolage Grotesque + Hanken Grotesk + Instrument Serif
- **State / data** — Zustand · TanStack Query
- **Editor / UX** — TipTap · sonner (toasts)
- **Ops** — Vercel · PostHog (analytics) · Sentry (errors)

> Every optional service is **guarded** — the app builds and runs before its keys exist
> and returns a clean error once called without them. For which services are connected,
> see [PROJECT_STATUS.md](docs/PROJECT_STATUS.md).

## Current project status

See [PROJECT_STATUS.md](docs/PROJECT_STATUS.md) for the current scope, checks, and remaining work. Older sprint checklists are historical.

## Getting started

> 👥 **Vespor is built by two full-stack developers** — **Nisham** (founder) and **Affan** — working together across the whole codebase. No swim lanes, no per-area owners: either of them touches any part of it. Between them they also cover the QA, design and ops work older docs hand to other people.
>
> Setting up a fresh machine? [`START_HERE.md`](./START_HERE.md) → [`docs/ONBOARDING.md`](./docs/archive/ONBOARDING.md) has the install-to-first-PR path.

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

| Command               | Description                                                                         |
| --------------------- | ----------------------------------------------------------------------------------- |
| `npm run dev`         | Start the dev server on `localhost:3000`                                            |
| `npm run build`       | Production build (also type-checks)                                                 |
| `npm run start`       | Serve the production build                                                          |
| `npm run lint`        | ESLint (`next/core-web-vitals` + prettier)                                          |
| `npm run format`      | Prettier — write all files                                                          |
| `npm run sync:schema` | Copy `database/prisma/schema.prisma` → `frontend/prisma/` (CI fails if they differ) |
| `npm run db:migrate`  | `prisma migrate dev` — the only way to change the schema                            |
| `npm run db:deploy`   | Apply migrations to production                                                      |
| `npm run db:diff`     | Drift check: does the live DB match `schema.prisma`?                                |
| `npm run db:seed`     | Seed the system grade scales                                                        |

> Unit tests: `npm run test -w frontend` (Vitest). Browser smoke tests:
> `npm run test:e2e -w frontend` (Playwright). CI also runs lint, type checks,
> schema validation, a migration drift gate, a production build, a secret scan and
> a dependency audit.

## Project structure

```
frontend/       Next.js app — src/app (routes + api), src/components, hooks, lib, store, types
backend/        Express API server (scaffold; routes migrate here over time)
database/       Prisma — prisma/schema.prisma (82 models) + migrations + seed + rls.sql + storage.sql
ai/             Shared AI logic (@vespor/ai)
mobile-native/  Native SwiftUI iOS app
android-native/ Native Kotlin/Compose Android app
cloud/          Infra notes (Supabase/Vercel)
docs/           PRDs, plans, business docs, team folders + toolkits
```

> Mobile is native-only — the original Capacitor WebView app (`mobile/`) was removed 2026-07-09 in favor of `mobile-native/` (iOS) and `android-native/` (Android), both built and shipped. See [`docs/PLATFORMS.md`](./docs/PLATFORMS.md).

## Conventions

- **Prettier** — no semicolons, double quotes, 2-space indent, `trailingComma: es5`
- **Design tokens** — semantic Tailwind classes mapped to CSS vars
  (`bg-primary`, `bg-surface`, `text-muted-foreground`, …); never hardcode hex.
  `frontend/src/app/globals.css` is the only source of truth for the palette — a warm
  burnt-orange identity ("Ember", evolved into "v2")
- **Fonts** — `font-display` (Bricolage Grotesque) for headings/numbers, `font-sans`
  (Hanken Grotesk) for body, Instrument Serif for italic accent words
- **shadcn** — add components with `npx shadcn@2 add <name>`; theme via tokens, not edits
- **Schema changes go through Prisma Migrate** — edit `database/prisma/schema.prisma`,
  run `npm run db:migrate`, then `npm run sync:schema`. `db push` is retired; the
  `danger:db:*` scripts point at production

See [`CLAUDE.md`](./CLAUDE.md) for the full working guide and [`CONTRIBUTING.md`](./CONTRIBUTING.md)
for the contribution workflow.

## Security

Found a vulnerability? Please follow the disclosure process in [`SECURITY.md`](./SECURITY.md).

## License

© 2026 Vespor. All rights reserved. This is proprietary software — see [`LICENSE`](./LICENSE).
