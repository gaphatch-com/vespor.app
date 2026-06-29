# 🗄️ database/ — Prisma + Schema

**Owner:** Ayham (setup with Sarosh) · **Workspace:** `@scholr/database` · its own `package.json`.

The data layer for the whole monorepo. The frontend and backend both use the Prisma client generated here.

## Structure
```
database/
├── package.json          (@prisma/client, prisma, tsx)
├── index.ts              exports the shared `prisma` client → import { prisma } from "@scholr/database"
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

## Rules
Every table has **Row-Level Security** — one student can never read another's data. After editing `schema.prisma`, run `npm run db:generate`. Needs `DATABASE_URL` + `DIRECT_URL` in `database/.env.local` (from Supabase — M0).

📋 Playbook: [`../docs/team/ayham/`](../docs/team/ayham/README.md) · map: [`../docs/CODEBASE_MAP.md`](../docs/CODEBASE_MAP.md)
