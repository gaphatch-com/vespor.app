# Architecture — As Built

_Phase 2 · After building · Owner: Eng · Status: living (update as code changes)_

> The design intent is in [../01-before-building/ARCHITECTURE_DESIGN.md](../01-before-building/ARCHITECTURE_DESIGN.md). This records what actually exists. Keep it honest — mark ✅ built, ⏳ in progress, ⬜ not started.

## System snapshot (as of 2026-07-02)

- ✅ **Monorepo** (npm workspaces): `frontend/` (Next.js) · `backend/` (Express scaffold) · `database/` (Prisma) · `ai/`.
- ✅ **Supabase connected** — project `jhzlyipurjooqclnlijk`: 44 tables + pgvector + RLS on all tables + storage + 20 seeded universities.
- ✅ **Auth scaffolding** (Clerk), onboarding + app shell.
- ✅ **Dashboard + subject library (CRUD)** built & deployed.
- ✅ **AI study tools** — flashcards + quiz + explainer + mindmap + chat wired to **DeepSeek** (`deepseek-chat`, OpenAI-compatible; was Groq); provider-swappable in `lib/anthropic.ts` (needs `DEEPSEEK_API_KEY`).
- ✅ **AI chat copilot** (Claude-style) + true-black theme; premium UI (aurora background, dark default).
- ⏳ **Clerk API keys** — next step to enable real sign-in + user data.
- ⬜ Stripe/Razorpay billing (M6), WhatsApp bot, PYQ Intelligence, OCR/Graveyard, community library (later sprints).

## Deployed URL

`https://vespor-phi-opal.vercel.app` (Vercel).

## Repo structure (frontend)

```
frontend/src/
  app/            (auth)/ (dashboard)/ (onboarding)/ api/   — App Router route groups
  components/     ui/ (shadcn) · layout/ (providers, Sidebar/TopBar) · shared/
  hooks/  lib/  store/ (zustand)  styles/  types/
database/prisma/  schema.prisma (canonical)  — synced to frontend/prisma via `npm run sync:schema`
backend/          Express scaffold (WhatsApp webhook / async jobs)
ai/               AI helpers
docs/             PRDs, BUILD_PLAN, EXECUTION_PLAN, lifecycle/
```

## Key files

| File | Role |
|------|------|
| `frontend/src/lib/utils.ts` | `cn()` class helper. |
| `frontend/src/lib/supabase.ts` | Browser Supabase client. |
| `frontend/src/lib/supabase-server.ts` | Server/admin factory — **never import client-side**. |
| `frontend/src/store/app-store.ts` | Zustand global store. |
| `frontend/src/components/layout/providers.tsx` | Clerk (guarded) + Query + Theme + Toaster. |
| `frontend/src/types/index.ts` | Shared TS types. |
| `database/prisma/schema.prisma` | Canonical DB schema. |

## Data flow (built paths)

1. **Subject CRUD:** UI → server action / route handler → Prisma/Supabase (RLS-scoped) → TanStack Query cache.
2. **AI study tools:** UI → `api/` route → Claude or NIM → response rendered; rate-limit per tier (as tiers land).
3. **Auth (pending keys):** Clerk provider guards routes; user id keys all RLS policies.

## Providers & clients (guarded until keyed)

Providers/clients are written to no-op or guard until env keys exist, so the app builds before every service is connected. Connection order per `docs/BUILD_PLAN.md §5`: Supabase ✅ → Clerk ⏳ → DeepSeek (AI) ⏳ → Stripe/Razorpay → Telegram (free) / WhatsApp (Pro) / Resend.

## Build & path notes

- Build **only** from local SSD `/Users/nishhaamm/projects/vespor`. The SMB share copy is an abandoned backup — npm/Next.js corrupt over it.
- Schema is canonical in `database/prisma/` and copied to `frontend/prisma/` for deploy via `npm run sync:schema`.

---

Related: [API_REFERENCE.md](API_REFERENCE.md) · [DATA_MODEL.md](DATA_MODEL.md) · `docs/CODEBASE_MAP.md` · `docs/EXECUTION_PLAN.md`.
