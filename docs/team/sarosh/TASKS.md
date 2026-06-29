# Sarosh — My Tasks

**My personal task list** (AI & cloud/infra). Mirrors the board; tick as you go. Full context: [`README.md`](./README.md).

**Status:** ⬜ To do · 🔄 Doing · 👀 In review · ✅ Done · ⛔ Blocked
**Remember:** M0 is top priority — the whole team is blocked until the DB + deploy are live.

---

## 🔴 M0 — Unblock everyone (DO FIRST)
- [ ] Create the Supabase project; copy 5 keys into `.env.local`
- [ ] Enable pgvector (`create extension if not exists vector;`)
- [ ] Run the migration → `npm run db:migrate` (44 tables)
- [ ] Apply `prisma/rls.sql` + `prisma/storage.sql`
- [ ] Seed → `npm run db:seed` (22 universities)
- [ ] Verify in `npm run db:studio`
- [ ] Set up Vercel, connect repo, add env vars, deploy
- [ ] Give Nisham the Clerk webhook secret from the deployed URL

## 🟡 M3 — Storage
- [ ] Configure Supabase Storage buckets + 1 GB / 10 GB limits + signed URLs (Ayham builds the API on top)

## ⭐ M5 — AI study tools
- [ ] `npm install @anthropic-ai/sdk`; set `ANTHROPIC_API_KEY`
- [ ] Flashcards API — `POST /api/ai/flashcards/generate` (JSON cards → save deck/cards → log usage)
- [ ] Quiz API — `POST /api/ai/quiz/generate`
- [ ] `src/lib/ai-rate-limit.ts` — free = 3/day, Pro unlimited, 429 when over
- [ ] Use cheapest capable model (Haiku-class) — cost discipline
- [ ] Share endpoint shapes with Affan

## 💳 M6 / 🚀 M7
- [ ] Webhook deploy config in Vercel (Stripe) — support Nisham
- [ ] Production deploy + domain (with Nisham)

## 🔵 Beta
- [ ] Explainer API (streaming) · embeddings (OpenAI → pgvector) · WhatsApp bot · Sentry + PostHog · Lighthouse/perf

---

> Never commit secrets — keys live in `.env.local` and Vercel env. `supabase-server.ts` is admin-only — never import it client-side.
