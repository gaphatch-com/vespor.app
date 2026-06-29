# ☁️ Cloud / Infrastructure

**Owner:** Sarosh · **Area:** hosting, database hosting, deployment, environment keys.

> Unlike the other areas, "cloud" isn't app code — it's the **services and config** that run Scholr. This folder holds infra notes and checklists; the live config lives in the dashboards (Supabase, Vercel) and in `.env.local` / Vercel env vars.

## What this area covers
| Thing | Where |
|---|---|
| **Database hosting** | Supabase (Postgres + pgvector + Storage) — project dashboard |
| **Hosting / deploy** | Vercel — connected to the GitHub repo |
| **Secrets / keys** | `../frontend/.env.local` (app) + `../database/.env.local` (Prisma) + Vercel env vars (prod) |
| **Admin DB client** | `../frontend/src/lib/supabase-server.ts` (server-only) |

## M0 setup order (do first — unblocks the whole team)
```bash
# 1. Create Supabase project → copy keys to .env.local
# 2. In Supabase SQL editor:  create extension if not exists vector;
# 3. npm run db:migrate        # 44 tables
# 4. run prisma/rls.sql + prisma/storage.sql in the SQL editor
# 5. npm run db:seed           # 22 universities
# 6. npm run db:studio         # verify
# 7. Vercel: connect repo → add env vars → deploy
# 8. Give Nisham the Clerk webhook secret from the deployed URL
```

## Deploy checklist (later)
- [ ] All env vars set in Vercel (prod)
- [ ] Webhooks (Clerk/Stripe) fire on the deployed URL
- [ ] Custom domain connected
- [ ] Monitoring (Sentry/PostHog) on — Beta

## The rules
**Never commit secrets** — keys live only in `.env.local` (gitignored) and Vercel env. `supabase-server.ts` is admin/server-only — never import it client-side.

📋 Full details: [`../docs/team/sarosh/`](../docs/team/sarosh/README.md) · keys: [`../docs/KEYS_NEEDED.md`](../docs/KEYS_NEEDED.md) · map: [`../docs/CODEBASE_MAP.md`](../docs/CODEBASE_MAP.md)
