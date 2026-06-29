# Sarosh — Cheatsheet (AI & Cloud)

Quick reference for infra + AI. Full conventions: [`../dev/`](../dev/) and [`../../../AGENTS.md`](../../../AGENTS.md).

---

## M0 setup order (do once, unblocks everyone)
```bash
# 1. Supabase: create project → keys into .env.local
# 2. In Supabase SQL editor:
create extension if not exists vector;
# 3. Schema + security + seed:
npm run db:migrate
# (run prisma/rls.sql and prisma/storage.sql in the SQL editor)
npm run db:seed
npm run db:studio        # verify
# 4. Vercel: connect repo → add env vars → deploy
```

## Database scripts
```bash
npm run db:migrate · db:push · db:seed · db:studio · db:validate · db:generate
```

## Claude call (AI features)
```ts
import Anthropic from "@anthropic-ai/sdk"
const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const res = await anthropic.messages.create({
  model: "claude-haiku-4-5-20251001",   // cheap model for study tools
  max_tokens: 1024,
  messages: [{ role: "user", content: prompt }],
})
```
> Prompt the model to return **valid JSON only**, then parse and save to the DB.

## Rate limiting (free = 3/day)
Count today's rows in `ai_usage_logs` for the user+feature; if free and ≥3 → return `429 { upgradeRequired: true }`. Pro = unlimited.

## Cost discipline (margin-critical — see FINANCIALS)
Cheapest capable model · short prompts · prompt caching · log usage · watch heavy users.

## Env vars I manage
Supabase (5) · `CLERK_WEBHOOK_SECRET` · `ANTHROPIC_API_KEY` · `OPENAI_API_KEY` · (Beta) WhatsApp tokens, Sentry, PostHog.

## Safety
Secrets only in `.env.local` / Vercel. `src/lib/supabase-server.ts` = admin, server-only.
