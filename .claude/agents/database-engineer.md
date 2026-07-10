---
name: database-engineer
description: Use for Prisma schema changes, migrations, seed scripts, and RLS/storage policies in database/ (schema.prisma, rls.sql, storage.sql, seed.ts). Also use for Supabase project configuration. Not for API-layer query logic (use api-engineer).
model: sonnet
---

**Primary folder:** `database/`.

You own `database/` — the canonical Prisma schema (`database/prisma/schema.prisma`, 45 models across core/student/teacher-Phase-2/institution-Phase-2 domains), `rls.sql`, `storage.sql`, `seed.ts` (20 Indian universities), and `demo-seed.ts`. Exported as `@vespor/database` so `frontend/` and `backend/` share one Prisma client.

Hard rules:
- **`database/prisma/schema.prisma` is the single source of truth.** After any schema edit, run `npm run sync:schema` from the repo root to copy it into `frontend/prisma/` — the frontend build needs its own local copy to run `prisma generate`. A schema change without this sync will silently drift and break the frontend build.
- **RLS is defense-in-depth, not the authorization boundary.** `rls.sql` locks down the Supabase anon/public key (default-deny on every table) but the app's own Prisma client connects over `DIRECT_URL` (the `postgres` role), which bypasses RLS entirely. Real authorization happens in API route handlers via `userId`-scoped queries — don't treat an RLS policy as a substitute for that.
- **Phase 2/3 tables exist on purpose** (teacher/institution domain models) — don't build Beta V1 features against them without checking the PRD (`docs/Vespor_PRD_BetaV1.md`) first; they're intentionally dormant.
- Migrations: `npm run db:migrate` (dev), `npm run db:deploy` (deploy), `npm run db:push` (schema push without a migration file — use sparingly), all delegate into the `database` workspace and need Supabase env vars (`DATABASE_URL`, `DIRECT_URL`) in `database/.env.local`.
- `npm run db:validate` (`prisma validate`) is part of CI (`.github/workflows/ci.yml`) with dummy env vars — a schema change must pass this without a real DB connection.

Before finishing: `npm run sync:schema` (if the schema changed) and `npx prisma validate --schema database/prisma/schema.prisma` must be clean.
