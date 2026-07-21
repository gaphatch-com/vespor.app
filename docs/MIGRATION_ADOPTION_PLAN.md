# Adopting Prisma Migrate — plan

**Status: ✅ EXECUTED 2026-07-21** (Phases 0–5 all complete) · **Owner:** Nisham

> **Outcome.** Production is baselined on `0_init` + `0_init_rls` with **zero data
> touched** — the baseline was recorded, never executed, against prod. A database
> built from this repo alone now has 52 tables, RLS on 52/52, and differs from
> production only by four Supabase-managed extensions (`pg_stat_statements`,
> `pgcrypto`, `supabase_vault`, `uuid-ossp`), which Prisma does not manage.
> Shadow DB is **local PG 17.10 + pgvector 0.8.0 on port 5433** (not Docker —
> Docker Desktop is not installed on this machine, only the CLI; Homebrew
> Postgres was used instead, and pgvector was built from source against PG17 to
> match prod's 0.8.0 exactly). The CI drift gate was verified both ways: exit 0
> clean, exit 2 when a model is added without a migration.
>
> Deviations from the plan as written are noted inline below.

Vespor has never used `prisma migrate`. Schema changes have always gone out via
`prisma db push` against the live Supabase project. This plan moves the project
onto a real migration history **without touching a single row of production
data**, and fixes two things the audit below turned up along the way.

---

## 1. What is actually true right now

Verified 2026-07-21 against the live database, not assumed:

| Fact | Value |
| --- | --- |
| `database/prisma/migrations/` | **Does not exist** — no migration history at all |
| Prisma | CLI 6.19.3, dep 6.16.3 |
| Models in `schema.prisma` | **52** |
| Tables in `public` (prod) | **52** — exact match |
| `prisma migrate diff` (prod vs schema) | **"No difference detected"** |
| `database/prisma/schema.prisma` vs `frontend/prisma/schema.prisma` | identical |
| `prisma validate` | clean |
| RLS on prod | **enabled + forced on all 52 tables**, 1 policy (`universities_public_read`) |
| Extensions | `vector 0.8.0` **in schema `public`**, plus `pgcrypto`, `uuid-ossp`, `pg_stat_statements`, `supabase_vault` |
| Vector indexes | **none** — the three `Unsupported("vector(1536)")` columns are unindexed |

**The database and the schema are in perfect agreement.** That is the ideal
starting condition for adopting migrations, and it will not stay true for long
once collaborators start landing schema changes.

## 2. Two problems found while checking

### 2.1 `rls.sql` is stale — 6 tables missing (latent, not live)

`rls.sql` enables RLS by looping over a **hardcoded array of 46 table names**.
The schema has 52 models. Missing from the array:

```
telegram_accounts   study_sessions   modules   lessons   formulas   class_slots
```

Production is currently fine — all 52 tables have RLS enabled, so those 6 were
switched on by some other path (dashboard, or an ad-hoc SQL run). **But
`rls.sql` is the checked-in source of truth, and it no longer reproduces
production.** Rebuild the database from the repo today — a new environment, a
restore, a staging project — and those 6 tables come up with **no RLS**.

This matters more than it looks. Per `CLAUDE.md`, RLS is defense-in-depth for
the Supabase anon key; Prisma connects as `postgres` and bypasses it. A table
with RLS off is readable by anyone holding the public anon key, which ships in
the browser bundle. `telegram_accounts` holds chat IDs and verification codes.

**Fix:** stop hardcoding the list. Enumerate `pg_tables` in `public` and enable
RLS on everything, with an explicit opt-out array if one is ever needed. Then it
cannot go stale again — this is a fix at the mechanism, not another name added
to a list that will drift again in three models' time.

### 2.2 The `vector` extension lives in `public`

Prisma will emit `CREATE EXTENSION IF NOT EXISTS "vector"` in the baseline.
Supabase's convention is to install extensions into the `extensions` schema, but
this project has it in `public`. The baseline must record **what is actually
there**, not the convention, or every future `migrate dev` will see phantom
drift. Do not "fix" this as part of the migration adoption — moving an extension
between schemas is a separate, riskier change.

---

## 3. The decision: is this worth doing?

`db push` works and has shipped the whole product. Honest trade:

**Reasons to adopt migrations now**
- **4 collaborators were invited to the repo** (Jul 14). `db push` has no
  ordering, no review surface, and no record of who changed what. Two people
  pushing different schemas at the same database is a silent-corruption story.
- **A migration is reviewable**; a `db push` is not. Schema changes currently
  bypass the PR review that every line of TypeScript goes through.
- **Reproducibility.** Right now there is no way to stand up a fresh, correct
  Vespor database from the repo — the RLS gap in §2.1 is a direct symptom.
- **Pre-launch is the cheap moment.** The database holds ~9 users and test data.
  Baselining is nearly free today and gets more expensive every week.
- `db push` can silently drop columns when it decides a change isn't additive.
  It has not bitten yet. With real student data it eventually will.

**Reasons to wait**
- It adds a shadow database dependency (§4.2) — real setup cost.
- Beta V1 is Aug 1. This is infrastructure work, not launch-blocking scope.
- The team is one person today; the collaborator argument is anticipatory.

**Recommendation: do it now, before the Aug 1 keys/Clerk work.** The window
where the schema and database agree perfectly is the only cheap window, and it
closes the moment someone else lands a model. But it is genuinely optional —
if the Aug 1 date is tight, deferring is defensible. It is **not** a launch
blocker either way.

---

## 4. The plan

### 4.1 Phase 0 — safety net (do not skip)

1. **Take a Supabase backup / PITR checkpoint** before anything else. Dashboard
   → Database → Backups. Note the timestamp in `HANDOFF.md`.
2. Confirm the tree is clean and `main` is deployed (it is, as of `5fc456b`).
3. Re-run the drift check and require **"No difference detected"**:
   ```bash
   cd database
   npx dotenv -e .env.local -- npx prisma migrate diff \
     --from-schema-datasource prisma/schema.prisma \
     --to-schema-datamodel prisma/schema.prisma
   ```
   If this reports *any* difference, **stop** — something changed the database
   out of band and the baseline would be wrong. Resolve that first.

### 4.2 Phase 1 — a shadow database (the one real prerequisite)

`prisma migrate dev` needs a **shadow database** it can drop and recreate to
detect drift. The Supabase `postgres` role cannot `CREATE DATABASE`, so this
must be provided explicitly via `shadowDatabaseUrl`. Two options:

**Option A — local Postgres in Docker (recommended).** Free, fast, offline, no
cloud coupling. Must include pgvector, so use the `pgvector/pgvector:pg16` image
rather than stock `postgres`:
```bash
docker run -d --name vespor-shadow \
  -e POSTGRES_PASSWORD=shadow -p 54320:5432 \
  pgvector/pgvector:pg16
# SHADOW_DATABASE_URL="postgresql://postgres:shadow@localhost:54320/postgres"
```
The pgvector requirement is not optional — the schema declares
`extensions = [vector]`, and a shadow without it fails immediately.

**Option B — a second free Supabase project** named `vespor-shadow`. No Docker,
matches prod's Postgres build exactly, but slower (network round-trips on every
`migrate dev`) and burns a project slot.

Then add to `schema.prisma`:
```prisma
datasource db {
  provider          = "postgresql"
  url               = env("DATABASE_URL")
  directUrl         = env("DIRECT_URL")
  shadowDatabaseUrl = env("SHADOW_DATABASE_URL")
  extensions        = [vector]
}
```
…add `SHADOW_DATABASE_URL` to `database/.env.local` and `frontend/.env.example`
(documented, empty), and run `npm run sync:schema`.

> `shadowDatabaseUrl` is only used by `migrate dev` on a developer machine. It is
> **never** needed in Vercel, CI, or production. Do not set it there.

### 4.3 Phase 2 — baseline the existing database

This is the step that adopts history **without recreating anything**. The
generated SQL is never executed against production; it is only recorded as
already-applied.

```bash
cd database
mkdir -p prisma/migrations/0_init

npx dotenv -e .env.local -- npx prisma migrate diff \
  --from-empty \
  --to-schema-datamodel prisma/schema.prisma \
  --script > prisma/migrations/0_init/migration.sql
```

**Review `0_init/migration.sql` by hand before continuing.** Check that it:
- contains `CREATE EXTENSION IF NOT EXISTS "vector"`,
- creates all 52 tables and every enum,
- contains **no `DROP`** of anything.

Then mark it applied — this writes a row to `_prisma_migrations` and touches
nothing else:

```bash
npx dotenv -e .env.local -- npx prisma migrate resolve --applied 0_init
```

Verify:
```bash
npx dotenv -e .env.local -- npx prisma migrate status   # expect: up to date
```

**Anti-goal:** never run `prisma migrate dev` against the production URL before
this baseline exists. With no history, it treats the database as needing a reset
and will offer to **drop every table**. That is the single destructive failure
mode in this whole plan.

### 4.4 Phase 3 — fold RLS and storage into the history

Right now `rls.sql` and `storage.sql` are manual, out-of-band, and (per §2.1)
already drifted. Bring them under the same mechanism so a fresh database comes
up complete and correct.

1. **Rewrite `rls.sql` to enumerate tables dynamically** instead of a hardcoded
   array — loop over `pg_tables where schemaname = 'public'`, skipping
   `_prisma_migrations` and an explicit opt-out list. Keep it idempotent.
2. Add it as a real migration: `prisma/migrations/0_init_rls/migration.sql`
   (contents = the rewritten RLS + the storage bucket insert), then
   `migrate resolve --applied 0_init_rls` since production already has this
   state.
3. From then on, RLS for a new table is not a thing anyone has to remember — the
   next migration picks it up because it enumerates.

### 4.5 Phase 4 — wire it into the workflow

1. **CI** (`.github/workflows/ci.yml`) — add a drift gate so a schema edit
   without a migration fails the PR:
   ```bash
   npx prisma migrate diff --from-migrations ./prisma/migrations \
     --to-schema-datamodel ./prisma/schema.prisma \
     --shadow-database-url "$SHADOW_DATABASE_URL" --exit-code
   ```
   (needs a Postgres service container with pgvector in the workflow)
2. **Deploy** — production applies migrations with `prisma migrate deploy`, never
   `migrate dev`. Decide where it runs: Vercel build step, or a deliberate manual
   step. **Recommend manual for now**, given auto-deploy is already broken and a
   schema change should be a conscious act.
3. **Update `CLAUDE.md`** — it currently documents `db:migrate` and `db:push`
   side by side with no guidance. State plainly: `db push` is dead, migrations
   are the only path, and `migrate dev` never points at production.
4. **Retire `db:push`** from `database/package.json` or rename it
   `db:push:danger` so it can't be run on reflex.

### 4.6 Phase 5 — prove it

The plan is not done when the commands succeed. It is done when a **fresh
database built only from the repo** is byte-identical to production's structure:

```bash
# against a scratch database
npx prisma migrate deploy
npx prisma migrate diff \
  --from-url "$SCRATCH_URL" --to-url "$DIRECT_URL"   # expect: no difference
```
Then assert RLS is on for all 52 tables in the scratch database — the exact
check that caught §2.1. If both pass, the repo can now rebuild Vespor's
database from nothing. That is the whole point of the exercise.

---

## 5. Risk register

| Risk | Likelihood | Mitigation |
| --- | --- | --- |
| `migrate dev` run against prod before baselining → **offers to drop all 52 tables** | Low, catastrophic | Phase 2 before anything else; never put the prod URL in a `migrate dev` invocation; backup in Phase 0 |
| Baseline SQL doesn't match reality → permanent phantom drift | Medium | Hand-review `0_init`; Phase 5 round-trip check |
| Shadow DB lacks pgvector → `migrate dev` fails | High if stock postgres used | Use `pgvector/pgvector:pg16` |
| `SHADOW_DATABASE_URL` leaks into Vercel/CI prod env | Low | It is dev-only; document in `.env.example`, never set in Vercel |
| RLS rewrite disables RLS somewhere by accident | Low | Idempotent + additive only; verify count is 52 before and after |
| Collaborator runs `db push` after adoption and desyncs everything | Medium | Phase 4.4 — remove/rename the script |

## 6. Effort

Roughly **half a day**, sequenced: Phase 0–2 (~1h, the delicate part), Phase 3
(~1h, includes the RLS rewrite), Phase 4 (~1–2h, mostly CI), Phase 5 (~30m).
Phases 0–2 are the ones that must not be interrupted.

## 7. Do this even if the migration is deferred

§2.1 is independent of everything else here. **`rls.sql` should be fixed
regardless** — it is a checked-in security control that no longer reproduces
production, and the fix is a small, self-contained rewrite. Do not let it wait
on a decision about migration tooling.
