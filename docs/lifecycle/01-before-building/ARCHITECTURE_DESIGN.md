# Architecture & Technical Design — Scholr

_Phase 1 · Before building · Owner: Eng · Status: baseline (design intent)_

> This is the *intended* design at planning time. The as-built record lives in [../02-after-building/ARCHITECTURE_AS_BUILT.md](../02-after-building/ARCHITECTURE_AS_BUILT.md).

## Goals & constraints

- Ship Beta V1 by Aug 3, 2026 with a small team.
- Mobile-first, India-first, low cost, secure by default (RLS).
- Serverless-friendly (Vercel) with a managed Postgres (Supabase).

## High-level architecture

```
                     ┌──────────────────────────┐
   Student (web)  ──▶ │  Next.js 14 (App Router) │  ── Vercel
   Student (phone)    │  frontend/               │
        │             └──────────┬───────────────┘
        │                        │  server actions / route handlers
        │                        ▼
   WhatsApp Cloud API ──▶  API layer (Next route handlers + backend/ Express scaffold)
                                 │
        ┌────────────────────────┼───────────────────────────┐
        ▼                        ▼                            ▼
   Supabase Postgres       Supabase Storage              AI providers
   (+ pgvector, RLS)       (files, images)               Anthropic Claude
        │                                                OpenAI (embeddings/Whisper)
        ▼                                                NVIDIA NIM (Llama 3.3 70B)
   Prisma (schema)
        │
        ▼
   Clerk (auth) · Stripe + Razorpay (billing) · Resend (email)
   PostHog (analytics) · Sentry (errors)
```

## Layers

- **Frontend** (`frontend/`): Next.js 14 App Router, TS, `@/*`, shadcn/ui (new-york) + Tailwind 3.4, Zustand (client state), TanStack Query (server state), TipTap (notes editor), sonner (toasts). Route groups: `(auth)`, `(dashboard)`, `(onboarding)`, `api/`.
- **API**: Next.js route handlers + server actions for app data; `backend/` Express scaffold reserved for the WhatsApp webhook and long-running/async jobs.
- **Data**: Supabase Postgres with pgvector for semantic search; Prisma as schema/ORM. Canonical schema in `database/prisma/schema.prisma`, synced into `frontend/prisma/` via `npm run sync:schema`.
- **Storage**: Supabase Storage buckets for user files and OCR images.
- **AI**: Claude for study tools/explainer; OpenAI embeddings for semantic search + Whisper for audio; NVIDIA NIM (Llama 3.3 70B, free tier) as a cost lever for some generation.
- **Auth**: Clerk v6 (pinned — v7 requires Next 15).
- **Billing**: Stripe (cards/global) + Razorpay (India/UPI).
- **Comms**: Resend (email), WhatsApp Cloud API (bot + reminders).
- **Observability**: Sentry + PostHog.

## Key design decisions (ADR-style summary)

| Decision | Choice | Why |
|----------|--------|-----|
| Framework | Next.js 14 App Router | SSR + serverless on Vercel; one codebase for UI + API. |
| Auth | Clerk v6 (pinned) | Fast, secure; v7 needs Next 15 which we're not on. |
| DB | Supabase Postgres + pgvector | Managed Postgres + vector search + storage + RLS in one. |
| Access control | Row-Level Security on every table | Prevent IDOR/cross-user reads at the DB, not just app layer. |
| ORM | Prisma | Type-safe schema; canonical in `database/`, synced to frontend. |
| Payments | Stripe **and** Razorpay | Razorpay/UPI is essential for Indian students; Stripe for global. |
| AI | Claude + OpenAI + NIM | Quality (Claude) + embeddings/Whisper (OpenAI) + cost (NIM). |
| WhatsApp | Cloud API via backend scaffold | Core differentiator; slow approval → start early. |
| State | Zustand + TanStack Query | Light client state + robust server cache. |

## Security posture (design)

- RLS policies scoped to the authenticated user on every table.
- Server-only Supabase admin factory (`supabase-server.ts`) never imported client-side.
- All webhooks (Stripe, Razorpay, WhatsApp, Clerk) verify signatures.
- No secrets in `NEXT_PUBLIC_`; secrets in `.env.local`, template in `.env.example`.
- AI endpoints rate-limited per tier to prevent abuse/cost blowups.

## Environments

- **Local:** built on local SSD at `/Users/nishhaamm/projects/scholr` (never the SMB share).
- **Production:** Vercel (`https://frontend-ashen-nu-40.vercel.app`) + Supabase project `jhzlyipurjooqclnlijk`.

## Risks & mitigations

| Risk | Mitigation |
|------|-----------|
| WhatsApp/Razorpay approval delays | Start applications early (per BUILD_PLAN §5). |
| AI cost overrun | Per-tier rate limits; NIM free tier; cache where possible. |
| RLS gaps → IDOR | Adversarial review each sprint; RLS on all 44 tables. |
| Vendor lock-in | Standard Postgres + Prisma; providers behind clients. |

---

Related: [REQUIREMENTS_SPEC.md](REQUIREMENTS_SPEC.md) · `docs/BUILD_PLAN.md` · `docs/CODEBASE_MAP.md` · `docs/DEVOPS.md`.
