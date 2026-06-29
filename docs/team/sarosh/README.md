# Sarosh — Work Playbook (AI & Cloud / Infrastructure)

**Your job:** make Scholr *run* (cloud + database + deployment) and make it *smart* (the AI features). You unblock the whole team at the start, then own everything AI.
Part of the Scholr team · See [`../WORK_PLAN.md`](../../WORK_PLAN.md) for the overall plan.

📁 **In this folder:** this playbook · [`TASKS.md`](./TASKS.md) (my tasks) · [`CHEATSHEET.md`](./CHEATSHEET.md) · [`NOTES.md`](./NOTES.md). Shared dev toolkit → [`../dev/`](../dev/).

---

## 1. What you own
- **Cloud & infra:** Supabase project, Vercel deployment, environment variables / keys.
- **Database setup (with Ayham):** running migrations, pgvector, Row-Level Security (RLS), storage buckets, seed.
- **AI features:** Claude-powered flashcards, quiz, and explainer; rate limiting; embeddings (pgvector).
- **Later (Beta):** WhatsApp bot, monitoring (Sentry/PostHog), performance.

## 2. What you use (your tools & tech)
| Area | Tool |
|---|---|
| Database | **Supabase** (Postgres + pgvector + Storage) |
| ORM / migrations | **Prisma** (`npm run db:*` scripts) |
| Hosting / deploy | **Vercel** |
| AI — generation | **Anthropic Claude** (`@anthropic-ai/sdk`) |
| AI — embeddings / audio | **OpenAI** (`text-embedding-3-small`; Whisper later) |
| Messaging (Beta) | **WhatsApp Cloud API** (Meta) |
| Monitoring (Beta) | **Sentry**, **PostHog** |
| Secrets | `.env.local` (local), Vercel env vars (prod) |

## 3. Where you work (files & folders)
```
prisma/
  schema.prisma        ← the 44-table schema (with Ayham)
  rls.sql              ← Row-Level Security — apply this
  storage.sql          ← storage buckets — apply this
  seed.ts              ← seeds 22 universities
src/lib/
  supabase-server.ts   ← admin client (NEVER import client-side)
  ai-rate-limit.ts     ← you create this (free = 3 AI uses/day)
  whatsapp.ts          ← you create this (Beta)
src/app/api/ai/
  flashcards/generate/route.ts   ← you create
  quiz/generate/route.ts         ← you create
  explain/route.ts               ← you create (Beta)
.env.local / .env.example        ← keys live here
```

## 4. What you build — step by step

### 🔴 M0 — Unblock everyone (DO THIS FIRST — others wait on you)
1. Create a **Supabase** project. Copy the 5 keys into `.env.local` (template in `.env.example`).
2. In the Supabase SQL editor, **enable pgvector**: `create extension if not exists vector;`
3. Run the schema → `npm run db:migrate` (creates all 44 tables). If it complains, `npm run db:validate` first.
4. Apply security & storage: run `prisma/rls.sql` and `prisma/storage.sql` in the SQL editor.
5. Seed data → `npm run db:seed` (loads 22 universities).
6. Verify everything in **Prisma Studio** → `npm run db:studio`.
7. Create the **Vercel** project, connect the GitHub repo, add all env vars, deploy.
8. After deploy, get the **Clerk webhook secret** from the deployed URL and give it to Nisham.
> When this is green, tell the team in standup — it unblocks Ayham (APIs) and Affan (UI).

### 🟡 M3 — Storage (with Ayham)
- Configure Supabase Storage buckets, file-size limits (1 GB free / 10 GB Pro), and signed-URL generation. Ayham builds the upload API on top of this.

### 🟢 M5 — AI study tools (your headline feature)
1. Add the SDK: `npm install @anthropic-ai/sdk` and set `ANTHROPIC_API_KEY` in `.env.local`.
2. Build **`POST /api/ai/flashcards/generate`** — takes notes/text, prompts Claude to return JSON cards, saves to `flashcard_decks` + `flashcards`, logs to `ai_usage_logs`. (Full spec: [`../Scholr_Sprint3_PRD.md`](../../Scholr_Sprint3_PRD.md) Day 17.)
3. Build **`POST /api/ai/quiz/generate`** — same pattern, returns MCQs, saves to `quiz_sessions` + `quiz_questions`. (Sprint 3 Day 18.)
4. Build **`src/lib/ai-rate-limit.ts`** — free users capped at **3 AI uses/day** (count `ai_usage_logs` for today); Pro unlimited. Return `429` when exceeded. Apply to every AI route.
5. **Cost discipline:** use the cheapest capable model (Haiku-class) for these; short prompts. (See [`../FINANCIALS.md`](../../FINANCIALS.md) §1 — this is the margin-critical part.)
6. Hand Affan the request/response shapes so he can build the UI in parallel.

### ⚪ Beta (after MVP)
- **Explainer** (`/api/ai/explain`, streaming), **embeddings** (OpenAI → pgvector for note search), **WhatsApp bot** (`src/lib/whatsapp.ts` + webhook), **Sentry + PostHog**, Lighthouse/perf.

## 5. When (timeline)
- **M0 = day one, top priority.** Everyone is blocked until the DB + deploy are live.
- **M5 (AI)** is mid-MVP, after notes exist (M3) — needs the `ANTHROPIC_API_KEY`.
- Authoritative schedule: [`../EXECUTION_PLAN.md`](../../EXECUTION_PLAN.md). Target: **MVP July 6**, Beta Aug 3.

## 6. How you work day-to-day
- Branch per task → open a **PR** → Nisham reviews & merges. Never push to `main`.
- Keep the build green: `npm run lint` + `npm run build` must pass.
- **Never commit secrets** — keys go in `.env.local` (gitignored) and Vercel env, never in code.
- `supabase-server.ts` is **admin-only** — never import it into client components.
- Post in daily standup: *done / doing / blocked?*

## 7. Who you coordinate with
- **Ayham** — you set up the DB; he builds APIs on it. Agree on schema changes together.
- **Affan** — give him AI endpoint shapes so he builds the flashcard/quiz UI in parallel.
- **Nisham** — needs your deploy + webhook config for billing (M6); reviews your PRs.

## 8. Definition of done (every task)
Works on real data · matches the PRD acceptance criteria · build green · PR reviewed & merged · no secrets committed · for AI: rate limit enforced + errors handled gracefully.

---

*Scholr · Sarosh's Playbook · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
