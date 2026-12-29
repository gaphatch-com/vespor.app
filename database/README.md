# 🗄️ database/ — Prisma + Schema

**Owner:** Nisham · **Workspace:** `@vespor/database` · its own `package.json`.

The data layer for the whole monorepo. The frontend and backend both use the Prisma client generated here.

## Structure
```
database/
├── package.json          (@prisma/client, @prisma/adapter-pg, prisma, tsx)
├── index.ts              exports the shared `prisma` client → import { prisma } from "@vespor/database"
├── client.ts             createPrismaClient(): driver adapter + pool settings
├── prisma.config.ts      Prisma 7 CLI config (datasource URLs, migrations path, seed)
├── .env.local            DATABASE_URL / DIRECT_URL for Prisma
└── prisma/
    ├── schema.prisma     the 44-table schema (source of truth)
    ├── seed.ts           seeds 22 universities
    ├── rls.sql           Row-Level Security (apply after migrate)
    └── storage.sql       storage buckets
```

## Commands
```bash
# from the repo root (these delegate to this workspace):
npm run db:migrate    # create/apply a migration
npm run db:seed       # load seed data
npm run db:studio     # browse the data
npm run db:validate   # check the schema
npm run db:generate   # regenerate the Prisma client
```

## Prisma 7 (connection setup)
- Connection strings are **not** in `schema.prisma` any more. The CLI (`migrate`, `studio`, `db seed`) reads `prisma.config.ts`: `DIRECT_URL` (direct connection, never the pooler), plus `SHADOW_DATABASE_URL` for local `migrate dev`.
- The running app connects through a driver adapter with `DATABASE_URL` (the pooler): `createPrismaClient()` in `client.ts`. Pool size is 2 on Vercel and 10 elsewhere; override with `DATABASE_POOL_MAX`. Set `DATABASE_CA` (PEM text) to verify the server certificate.
- Prisma 7 no longer loads `.env` by itself. The `db:*` scripts use `dotenv-cli`; other commands need the variables exported.
- Run any `prisma` CLI command from `database/` (or pass `--config database/prisma.config.ts`) so the config is found.

## Rules
Every table has **Row-Level Security** — one student can never read another's data. After editing `schema.prisma`, run `npm run db:generate`. Needs `DATABASE_URL` + `DIRECT_URL` in `database/.env.local` (from Supabase — M0).

📋 Playbook: [`../docs/team/nisham/`](../docs/team/nisham/README.md) · map: [`../docs/CODEBASE_MAP.md`](../docs/CODEBASE_MAP.md)
