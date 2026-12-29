import { defineConfig } from "prisma/config"

// Prisma 7 CLI configuration. Connection strings are read here, not from
// schema.prisma. The CLI (migrate, db, studio) must use the DIRECT connection:
// the pooler (DATABASE_URL) cannot run migrations. The running app uses
// DATABASE_URL through a driver adapter, see ./index.ts.
//
// `prisma generate` and `prisma validate` need no database, so the URL may be
// unset (CI). Env files are loaded by `dotenv-cli` in the db:* scripts.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DIRECT_URL ?? process.env.DATABASE_URL,
    // Local only: `migrate dev` needs a scratch database it can drop and
    // recreate. Never set in Vercel or CI. See docs/MIGRATION_ADOPTION_PLAN.md §4.2.
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
})
