# Phase 2A — Launch Gate, Schema, Push Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Unblock real users past the launch gate, add the schema Phase 2 needs, let devices register push tokens, and move push delivery to FCM HTTP v1.

**Architecture:** Pure, dependency-injected modules under `frontend/src/lib/` (launch gate, FCM client, token helpers, delivery claim) that are unit-tested with Vitest, wired into the existing Next.js middleware and API routes. Migrations are generated against a local scratch Postgres only; production is never touched.

**Tech Stack:** Next.js 14 App Router, TypeScript strict, Clerk v6, Prisma 6 (Postgres + pgvector), Zod 4, Vitest 3 (new), Node crypto (FCM service-account JWT).

**Spec:** `docs/superpowers/specs/2026-09-30-api-foundation-design.md` §3.1, §3.2 (registration and delivery client), §3.11. Cron, reminders, deletion, idempotency, widget, study plan and contract check are Plan 2B.

## Global Constraints

- Commands run from the worktree root `/Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde` (called `$WT`). Use absolute paths; shell cwd can drift.
- Prettier style: no semicolons, double quotes, 2-space indent, `trailingComma: es5`.
- Every API route follows: `serviceConfigured()` guard, `getCurrentUserId()`, `checkRateLimit()` with a `RATE_LIMITS` tier, `.strict()` Zod body, Prisma query scoped to `userId`.
- Optional services are guarded: an `xConfigured()` check, no throw at import time.
- **Never run `npm run db:migrate`, `db:deploy`, `danger:db:push`, or any Prisma command that reads `frontend/.env.local` or `database/.env.local`.** Those point at production. Use explicit `DATABASE_URL`/`DIRECT_URL`/`SHADOW_DATABASE_URL` overrides to a local scratch database (Task 2).
- Never `git add -A` or `git add .` (parallel sessions share the tree). Add explicit paths.
- Commit messages end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- No secrets in `NEXT_PUBLIC_*`. New env vars here: `LAUNCH_GATE`, `BETA_EMAILS`, `FCM_PROJECT_ID`, `FCM_SERVICE_ACCOUNT_JSON`.
- Gated `/api/*` responses are `403 {"error":"launch_gate"}`; pages still redirect to `/launching-soon`.
- Push token platform values: `"ios" | "android"` only.
- Tokens per user capped at 10 (oldest by `lastSeenAt` pruned).

---

### Task 0: Vitest test runner

**Files:**
- Create: `frontend/vitest.config.ts`
- Modify: `frontend/package.json` (devDependency, `test` script)
- Modify: `.github/workflows/ci.yml` (add a test step after the lint step)

**Interfaces:**
- Produces: `npm run test -w frontend` runs every `frontend/src/**/*.test.ts`; alias `@` resolves to `frontend/src`.

- [ ] **Step 1: Install Vitest**

Run:
```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm install -D vitest@^3 -w frontend
```
Expected: installs without error; `frontend/package.json` gains `"vitest"` under devDependencies.

- [ ] **Step 2: Add the config**

Create `frontend/vitest.config.ts`:
```ts
import path from "node:path"
import { defineConfig } from "vitest/config"

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "src") },
  },
})
```

- [ ] **Step 3: Add the script**

In `frontend/package.json` `"scripts"`, add after `"lint"`:
```json
    "lint": "next lint",
    "test": "vitest run"
```
(keep the comma placement valid JSON).

- [ ] **Step 4: Add a smoke test and watch it pass**

Create `frontend/src/lib/smoke.test.ts`:
```ts
import { describe, expect, it } from "vitest"

describe("test runner", () => {
  it("runs and resolves the @ alias", async () => {
    const mod = await import("@/lib/utils")
    expect(typeof mod.cn).toBe("function")
  })
})
```
Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend`
Expected: `1 passed`.

- [ ] **Step 5: Delete the smoke test and stage the CI step for Task 1**

Run: `rm /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde/frontend/src/lib/smoke.test.ts`

In `.github/workflows/ci.yml`, insert after the "Lint (frontend)" step:
```yaml
      - name: Unit tests (frontend)
        run: npm run test -w frontend
```
With zero test files Vitest exits non-zero, so this CI edit is committed in Task 1 Step 9, together with the first real test, not in this task.

- [ ] **Step 6: Commit config only**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
git add frontend/vitest.config.ts frontend/package.json package-lock.json
git commit -m "chore(test): add vitest for frontend unit tests

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```
Leave `.github/workflows/ci.yml` unstaged until Task 1 lands (so CI never runs `vitest` with zero tests).

---

### Task 1: Launch gate module and middleware wiring

**Files:**
- Create: `frontend/src/lib/auth/launch-gate.ts` (pure logic)
- Create: `frontend/src/lib/auth/launch-gate-clerk.ts` (Clerk-backed instance)
- Test: `frontend/src/lib/auth/launch-gate.test.ts`
- Modify: `frontend/src/middleware.ts:40-99`
- Modify: `frontend/.env.example` (document `LAUNCH_GATE`, `BETA_EMAILS`)
- Modify: `.github/workflows/ci.yml` (the test step from Task 0, now that a test exists)

**Interfaces:**
- Produces (`launch-gate.ts`):
  - `parseEmailList(raw: string | undefined): string[]`, lowercased, trimmed, empties removed
  - `isGateDisabled(env: Record<string, string | undefined>): boolean` true only when `LAUNCH_GATE` equals `off` (case-insensitive, trimmed)
  - `createLaunchGate(opts: { fetchVerifiedEmails: (userId: string) => Promise<string[]>; getEnv?: () => Record<string, string | undefined>; now?: () => number; ttlMs?: number }): { isAllowed(userId: string): Promise<boolean> }`
- Produces (`launch-gate-clerk.ts`): `launchGate` (a `createLaunchGate` instance using Clerk's Backend API).
- Behavior: gate off means allowed with no lookup; on means allowed only if a verified email is in `ADMIN_EMAILS` or `BETA_EMAILS`; a positive or negative result is cached per user id for 5 minutes; a lookup error returns false and is not cached.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/lib/auth/launch-gate.test.ts`:
```ts
import { describe, expect, it, vi } from "vitest"
import {
  createLaunchGate,
  isGateDisabled,
  parseEmailList,
} from "@/lib/auth/launch-gate"

describe("parseEmailList", () => {
  it("lowercases, trims and drops empties", () => {
    expect(parseEmailList(" A@x.com, ,b@Y.com ,")).toEqual([
      "a@x.com",
      "b@y.com",
    ])
  })
  it("handles undefined", () => {
    expect(parseEmailList(undefined)).toEqual([])
  })
})

describe("isGateDisabled", () => {
  it("is true only for off", () => {
    expect(isGateDisabled({ LAUNCH_GATE: "off" })).toBe(true)
    expect(isGateDisabled({ LAUNCH_GATE: " OFF " })).toBe(true)
    expect(isGateDisabled({ LAUNCH_GATE: "on" })).toBe(false)
    expect(isGateDisabled({ LAUNCH_GATE: "false" })).toBe(false)
    expect(isGateDisabled({})).toBe(false)
  })
})

function gate(
  emails: string[],
  env: Record<string, string | undefined>,
  clock = { t: 0 }
) {
  const fetchVerifiedEmails = vi.fn(async () => emails)
  const g = createLaunchGate({
    fetchVerifiedEmails,
    getEnv: () => env,
    now: () => clock.t,
  })
  return { g, fetchVerifiedEmails, clock }
}

describe("createLaunchGate", () => {
  it("allows everyone and skips the lookup when the gate is off", async () => {
    const { g, fetchVerifiedEmails } = gate(["x@x.com"], { LAUNCH_GATE: "off" })
    expect(await g.isAllowed("u1")).toBe(true)
    expect(fetchVerifiedEmails).not.toHaveBeenCalled()
  })

  it("allows an admin email when on", async () => {
    const { g } = gate(["Admin@X.com"], { ADMIN_EMAILS: "admin@x.com" })
    expect(await g.isAllowed("u1")).toBe(true)
  })

  it("allows a beta email when on", async () => {
    const { g } = gate(["tester@x.com"], { BETA_EMAILS: "tester@x.com" })
    expect(await g.isAllowed("u1")).toBe(true)
  })

  it("blocks everyone else when on", async () => {
    const { g } = gate(["random@x.com"], {
      ADMIN_EMAILS: "admin@x.com",
      BETA_EMAILS: "tester@x.com",
    })
    expect(await g.isAllowed("u1")).toBe(false)
  })

  it("blocks when both lists are empty", async () => {
    const { g } = gate(["random@x.com"], {})
    expect(await g.isAllowed("u1")).toBe(false)
  })

  it("caches per user for five minutes, then refetches", async () => {
    const { g, fetchVerifiedEmails, clock } = gate(["tester@x.com"], {
      BETA_EMAILS: "tester@x.com",
    })
    await g.isAllowed("u1")
    clock.t = 4 * 60_000
    await g.isAllowed("u1")
    expect(fetchVerifiedEmails).toHaveBeenCalledTimes(1)
    clock.t = 5 * 60_000 + 1
    await g.isAllowed("u1")
    expect(fetchVerifiedEmails).toHaveBeenCalledTimes(2)
  })

  it("caches negative results too", async () => {
    const { g, fetchVerifiedEmails } = gate(["random@x.com"], {
      BETA_EMAILS: "tester@x.com",
    })
    await g.isAllowed("u1")
    await g.isAllowed("u1")
    expect(fetchVerifiedEmails).toHaveBeenCalledTimes(1)
  })

  it("fails closed on lookup error and does not cache the failure", async () => {
    const fetchVerifiedEmails = vi
      .fn<(id: string) => Promise<string[]>>()
      .mockRejectedValueOnce(new Error("clerk down"))
      .mockResolvedValueOnce(["tester@x.com"])
    const g = createLaunchGate({
      fetchVerifiedEmails,
      getEnv: () => ({ BETA_EMAILS: "tester@x.com" }),
      now: () => 0,
    })
    expect(await g.isAllowed("u1")).toBe(false)
    expect(await g.isAllowed("u1")).toBe(true)
  })

  it("flipping the flag to off takes effect immediately despite the cache", async () => {
    let env: Record<string, string | undefined> = {}
    const g = createLaunchGate({
      fetchVerifiedEmails: async () => ["random@x.com"],
      getEnv: () => env,
      now: () => 0,
    })
    expect(await g.isAllowed("u1")).toBe(false)
    env = { LAUNCH_GATE: "off" }
    expect(await g.isAllowed("u1")).toBe(true)
  })
})
```

- [ ] **Step 2: Run tests, verify they fail**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend`
Expected: FAIL, "Failed to resolve import @/lib/auth/launch-gate" (module missing).

- [ ] **Step 3: Implement the pure module**

Create `frontend/src/lib/auth/launch-gate.ts`:
```ts
// Launch gate: while LAUNCH_GATE is on (the default), only admins and beta
// testers get past it. Flip LAUNCH_GATE=off at store launch and everyone
// signed in passes. Pure and dependency-injected so it can be unit tested;
// the Clerk-backed instance lives in launch-gate-clerk.ts.

type Env = Record<string, string | undefined>

const TTL_MS = 5 * 60 * 1000

export function parseEmailList(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

export function isGateDisabled(env: Env): boolean {
  return env.LAUNCH_GATE?.trim().toLowerCase() === "off"
}

interface Options {
  fetchVerifiedEmails: (userId: string) => Promise<string[]>
  getEnv?: () => Env
  now?: () => number
  ttlMs?: number
}

export function createLaunchGate(opts: Options) {
  const getEnv = opts.getEnv ?? (() => process.env)
  const now = opts.now ?? Date.now
  const ttlMs = opts.ttlMs ?? TTL_MS
  const cache = new Map<string, { allowed: boolean; expiresAt: number }>()

  async function isAllowed(userId: string): Promise<boolean> {
    const env = getEnv()
    // The flag is read on every call, so flipping it takes effect at once even
    // for users whose per-email result is still cached.
    if (isGateDisabled(env)) return true

    const hit = cache.get(userId)
    if (hit && now() < hit.expiresAt) return hit.allowed

    try {
      const allowedEmails = new Set([
        ...parseEmailList(env.ADMIN_EMAILS),
        ...parseEmailList(env.BETA_EMAILS),
      ])
      const emails = await opts.fetchVerifiedEmails(userId)
      const allowed = emails.some((e) => allowedEmails.has(e.toLowerCase()))
      cache.set(userId, { allowed, expiresAt: now() + ttlMs })
      return allowed
    } catch {
      // Fail closed, and do not cache: the next request retries the lookup.
      return false
    }
  }

  return { isAllowed }
}
```

- [ ] **Step 4: Run tests, verify they pass**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend`
Expected: all tests in `launch-gate.test.ts` pass (11 passed), output clean.

- [ ] **Step 5: Add the Clerk-backed instance**

Create `frontend/src/lib/auth/launch-gate-clerk.ts`:
```ts
import { clerkClient } from "@clerk/nextjs/server"
import { createLaunchGate } from "@/lib/auth/launch-gate"

// Only verified addresses count; an unverified email a user typed in must not
// be enough to pass the gate.
export const launchGate = createLaunchGate({
  fetchVerifiedEmails: async (userId) => {
    const client = await clerkClient()
    const user = await client.users.getUser(userId)
    return user.emailAddresses
      .filter((e) => e.verification?.status === "verified")
      .map((e) => e.emailAddress)
  },
})
```

- [ ] **Step 6: Wire the middleware**

In `frontend/src/middleware.ts`:

1. Replace the import line 1-2 block so it also imports the gate. Change:
```ts
import { clerkMiddleware, createRouteMatcher, clerkClient } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
```
to:
```ts
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { launchGate } from "@/lib/auth/launch-gate-clerk"
```
2. Delete the whole `isAdminUser` function (the `/** Fetch the Clerk user record ... */ async function isAdminUser ...` block, currently lines 66-86).
3. Replace the launch-gating block inside `clerkMiddleware` (currently lines 92-99):
```ts
      // Launch gating: signed-in users get redirected to /launching-soon
      // unless they are on the whitelist or are an admin.
      if (userId && !isLaunchWhitelist(req)) {
        const admin = await isAdminUser(userId)
        if (!admin) {
          return NextResponse.redirect(new URL("/launching-soon", req.url))
        }
      }
```
with:
```ts
      // Launch gating (LAUNCH_GATE, default on): only admins and BETA_EMAILS
      // pass until LAUNCH_GATE=off. API callers get a machine-readable 403 the
      // native apps can map to a "not open yet" screen; pages redirect.
      if (userId && !isLaunchWhitelist(req)) {
        const allowed = await launchGate.isAllowed(userId)
        if (!allowed) {
          if (req.nextUrl.pathname.startsWith("/api/")) {
            return NextResponse.json(
              { error: "launch_gate" },
              { status: 403 }
            )
          }
          return NextResponse.redirect(new URL("/launching-soon", req.url))
        }
      }
```
Also update the comment above `isLaunchWhitelist` from "during the launch-gating period" to "while LAUNCH_GATE is on".

- [ ] **Step 7: Document env vars**

Append to `frontend/.env.example` after the `ADMIN_EMAILS` line:
```
# Launch gate. "off" lets every signed-in user through; anything else (or unset)
# keeps the gate on, admitting only ADMIN_EMAILS and BETA_EMAILS.
LAUNCH_GATE=on
# Comma-separated verified emails allowed while the gate is on (beta testers).
BETA_EMAILS=
```

- [ ] **Step 8: Verify types, lint, tests**

Run:
```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
(cd frontend && npx tsc --noEmit) && npm run lint && npm run test -w frontend
```
Expected: tsc silent; lint "No ESLint warnings or errors"; tests pass. If `tsc` reports `isAdminUser`/`clerkClient` unused or missing, re-check Step 6 edits.

- [ ] **Step 9: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
git add frontend/src/lib/auth/launch-gate.ts frontend/src/lib/auth/launch-gate-clerk.ts frontend/src/lib/auth/launch-gate.test.ts frontend/src/middleware.ts frontend/.env.example .github/workflows/ci.yml
git commit -m "feat(auth): env-driven launch gate with beta allowlist and cached lookups

Gated /api requests now return 403 launch_gate JSON instead of an HTML redirect,
and the Clerk lookup is cached for five minutes instead of running per request.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Schema additions and migrations (local scratch database only)

**Files:**
- Modify: `database/prisma/schema.prisma` (User relations near the `pushTokens` line, `ScheduleBlockSource` enum, two new models after `PushToken`)
- Create: `database/prisma/migrations/20260930100000_push_delivery_idempotency_ai_plan/migration.sql`
- Create: `database/prisma/migrations/20260930100100_rls_refresh_push_idempotency/migration.sql`
- Modify: `frontend/prisma/schema.prisma` (via `npm run sync:schema`)

**Interfaces:**
- Produces Prisma models `PushDelivery { id, userId, kind, refKey, createdAt }` unique `(userId, kind, refKey)`; `IdempotencyKey { id, userId, key, route, responseStatus, responseBody (Json), createdAt }` unique `(userId, key)`; enum value `ScheduleBlockSource.AI_PLAN`. Tables `push_deliveries`, `idempotency_keys`.

This task is schema and generated SQL, so there is no unit test; the check is applying the whole migration chain to a scratch database and running the schema drift command CI uses.

- [ ] **Step 1: Find or create the local scratch database (never production)**

Run:
```bash
psql "postgresql://postgres@localhost:5433/postgres" -c "select version();" 2>&1 | head -3
```
Expected: a PostgreSQL 17 banner. If it prompts for a password or refuses, find the credentials from `docs/MIGRATION_ADOPTION_PLAN.md` §4.2 or `database/.env.local`'s `SHADOW_DATABASE_URL` (read only the shadow URL, never the production `DATABASE_URL`/`DIRECT_URL`). If port 5433 is not Postgres 17 with pgvector, start one instead:
```bash
docker run -d --name vespor-shadow -e POSTGRES_PASSWORD=shadow -p 5433:5432 pgvector/pgvector:pg17
```
Then export the URLs for this shell (adjust user/password to what worked above):
```bash
export SCRATCH_URL="postgresql://postgres:shadow@localhost:5433/vespor_scratch"
export SHADOW_URL="postgresql://postgres:shadow@localhost:5433/vespor_shadow"
psql "postgresql://postgres:shadow@localhost:5433/postgres" -c "create database vespor_scratch;" -c "create database vespor_shadow;"
psql "$SCRATCH_URL" -c "create extension if not exists vector;"
psql "$SHADOW_URL" -c "create extension if not exists vector;"
```
Expected: `CREATE DATABASE` twice, `CREATE EXTENSION` twice.

- [ ] **Step 2: Apply the existing migration chain to the scratch database**

Run:
```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
DATABASE_URL="$SCRATCH_URL" DIRECT_URL="$SCRATCH_URL" SHADOW_DATABASE_URL="$SHADOW_URL" \
  npx prisma migrate deploy --schema database/prisma/schema.prisma
```
Expected: "All migrations have been successfully applied." The `DATABASE_URL=` prefix overrides anything in `.env.local`; `migrate deploy` does not read it when the variables are already set.

- [ ] **Step 3: Edit the schema**

In `database/prisma/schema.prisma`:

a) In the `User` model, after the line `pushTokens             PushToken[]` add:
```prisma
  pushDeliveries         PushDelivery[]
  idempotencyKeys        IdempotencyKey[]
```
b) Change the enum:
```prisma
enum ScheduleBlockSource {
  GENERATED
  MANUAL
  AI_PLAN
}
```
c) Immediately after the closing brace of `model PushToken`, add:
```prisma
// One row per push actually sent (or claimed). The unique key is what makes
// the cron safe to retry and to overlap: a second attempt for the same
// (user, kind, refKey) fails to insert and is skipped.
model PushDelivery {
  id        String   @id @default(cuid())
  userId    String   @map("user_id")
  kind      String // class | task | attendance | digest
  refKey    String   @map("ref_key") // e.g. "<slotId>:2026-09-30"
  createdAt DateTime @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, kind, refKey])
  @@index([createdAt])
  @@map("push_deliveries")
}

// Replay protection for writes queued by the native apps while offline. A
// repeated (userId, key) returns the stored response instead of creating a
// duplicate. Rows older than 24 hours are purged by the reminders cron.
model IdempotencyKey {
  id             String   @id @default(cuid())
  userId         String   @map("user_id")
  key            String
  route          String
  responseStatus Int      @map("response_status")
  responseBody   Json     @map("response_body")
  createdAt      DateTime @default(now()) @map("created_at")

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, key])
  @@index([createdAt])
  @@map("idempotency_keys")
}
```

- [ ] **Step 4: Validate and generate the migration SQL from the migration history**

Run:
```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
DATABASE_URL="$SCRATCH_URL" DIRECT_URL="$SCRATCH_URL" SHADOW_DATABASE_URL="$SHADOW_URL" \
  npx prisma validate --schema database/prisma/schema.prisma
mkdir -p database/prisma/migrations/20260930100000_push_delivery_idempotency_ai_plan
npx prisma migrate diff \
  --from-migrations database/prisma/migrations \
  --to-schema-datamodel database/prisma/schema.prisma \
  --shadow-database-url "$SHADOW_URL" \
  --script > database/prisma/migrations/20260930100000_push_delivery_idempotency_ai_plan/migration.sql
cat database/prisma/migrations/20260930100000_push_delivery_idempotency_ai_plan/migration.sql
```
Expected: "The schema ... is valid". The SQL contains exactly: `ALTER TYPE "ScheduleBlockSource" ADD VALUE 'AI_PLAN';`, `CREATE TABLE "push_deliveries"`, `CREATE TABLE "idempotency_keys"`, unique and non-unique indexes, and two `ADD CONSTRAINT ... FOREIGN KEY ... ON DELETE CASCADE`. If it contains anything else (e.g. changes to unrelated tables), stop: the schema and migration history had drifted before this task; report it, do not commit.

Prepend a header comment: open the file and add as the first lines:
```sql
-- Phase 2: push delivery idempotency, offline-write replay protection, and the
-- AI_PLAN schedule block source. Additive only; no existing table is altered.
```

- [ ] **Step 5: Create the RLS refresh migration**

The previous refresh migration re-runs the enumerating `rls.sql`; new tables need it or they come up unprotected.
```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde/database/prisma/migrations
mkdir -p 20260930100100_rls_refresh_push_idempotency
{
  cat <<'EOF'
-- RLS refresh after the Phase 2 push and idempotency tables.
--
-- rls.sql enumerates pg_tables rather than listing them, so re-running it is
-- how new tables get protected. push_deliveries and idempotency_keys did not
-- exist when 20260801150900_rls_refresh_board ran, so without this they would
-- come up UNPROTECTED and readable by the anon key in the browser bundle.
-- The guard at the end of rls.sql fails loudly if any public table escaped.
EOF
  sed -n '8,$p' 20260801150900_rls_refresh_board/migration.sql
} > 20260930100100_rls_refresh_push_idempotency/migration.sql
head -14 20260930100100_rls_refresh_push_idempotency/migration.sql
```
Expected: the new header, a blank line, then `-- Vespor — Row Level Security ...` (the enumerating script). Compare `diff` against the previous file: only the header differs.
Run: `diff 20260801150900_rls_refresh_board/migration.sql 20260930100100_rls_refresh_push_idempotency/migration.sql`
Expected: differences confined to the first ~8 lines.

- [ ] **Step 6: Apply everything to the scratch DB and verify drift is clean and RLS covers the new tables**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
DATABASE_URL="$SCRATCH_URL" DIRECT_URL="$SCRATCH_URL" SHADOW_DATABASE_URL="$SHADOW_URL" \
  npx prisma migrate deploy --schema database/prisma/schema.prisma
npx prisma migrate diff \
  --from-migrations database/prisma/migrations \
  --to-schema-datamodel database/prisma/schema.prisma \
  --shadow-database-url "$SHADOW_URL" --exit-code
echo "diff exit: $?"
psql "$SCRATCH_URL" -Atc "select tablename, rowsecurity from pg_tables where tablename in ('push_deliveries','idempotency_keys') order by 1;"
```
Expected: two migrations applied; diff prints "No difference detected" and `diff exit: 0`; the psql query prints `idempotency_keys|t` and `push_deliveries|t`.

- [ ] **Step 7: Sync the frontend schema copy and regenerate the client**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
npm run sync:schema
diff database/prisma/schema.prisma frontend/prisma/schema.prisma && echo IDENTICAL
npx prisma generate --schema database/prisma/schema.prisma
```
Expected: `IDENTICAL`; client generated.

- [ ] **Step 8: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
git add database/prisma/schema.prisma frontend/prisma/schema.prisma database/prisma/migrations/20260930100000_push_delivery_idempotency_ai_plan database/prisma/migrations/20260930100100_rls_refresh_push_idempotency
git commit -m "feat(db): push delivery and idempotency tables, AI_PLAN schedule source

Generated and verified against a local scratch database only; not applied to
production.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```
Do not run `npm run db:deploy`. Applying to production requires the founder's explicit approval at release time.

---

### Task 3: Push token registration route

**Files:**
- Create: `frontend/src/lib/notifications/push-tokens.ts` (Zod bodies and prune helper)
- Test: `frontend/src/lib/notifications/push-tokens.test.ts`
- Create: `frontend/src/app/api/push-tokens/route.ts`

**Interfaces:**
- Produces (`push-tokens.ts`):
  - `RegisterBody` Zod schema: `{ token: string (20..4096, trimmed), platform: "ios" | "android" }` `.strict()`
  - `UnregisterBody` Zod schema: `{ token: string (20..4096, trimmed) }` `.strict()`
  - `MAX_TOKENS_PER_USER = 10`
  - `tokenIdsToPrune(tokens: { id: string; lastSeenAt: Date }[], max?: number): string[]` returns ids of the oldest tokens beyond `max`
- Produces routes: `POST /api/push-tokens` body `RegisterBody`, response `200 {"ok":true}`; `DELETE /api/push-tokens` body `UnregisterBody`, response `200 {"ok":true}`. Rate tier `write`.
- Consumes: `getCurrentUserId`, `serviceConfigured` from `@/lib/auth/api-auth`; `checkRateLimit`, `rateLimitResponse`, `RATE_LIMITS` from `@/lib/auth/rate-limit`; `prisma` from `@/lib/prisma`.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/lib/notifications/push-tokens.test.ts`:
```ts
import { describe, expect, it } from "vitest"
import {
  MAX_TOKENS_PER_USER,
  RegisterBody,
  UnregisterBody,
  tokenIdsToPrune,
} from "@/lib/notifications/push-tokens"

const goodToken = "a".repeat(64)

describe("RegisterBody", () => {
  it("accepts ios and android", () => {
    expect(
      RegisterBody.safeParse({ token: goodToken, platform: "ios" }).success
    ).toBe(true)
    expect(
      RegisterBody.safeParse({ token: goodToken, platform: "android" }).success
    ).toBe(true)
  })
  it("rejects web and unknown platforms", () => {
    expect(
      RegisterBody.safeParse({ token: goodToken, platform: "web" }).success
    ).toBe(false)
  })
  it("rejects a too-short token", () => {
    expect(
      RegisterBody.safeParse({ token: "short", platform: "ios" }).success
    ).toBe(false)
  })
  it("rejects unknown fields", () => {
    expect(
      RegisterBody.safeParse({
        token: goodToken,
        platform: "ios",
        userId: "someone-else",
      }).success
    ).toBe(false)
  })
  it("trims the token", () => {
    const r = RegisterBody.parse({ token: `  ${goodToken}  `, platform: "ios" })
    expect(r.token).toBe(goodToken)
  })
})

describe("UnregisterBody", () => {
  it("requires a token and nothing else", () => {
    expect(UnregisterBody.safeParse({ token: goodToken }).success).toBe(true)
    expect(UnregisterBody.safeParse({}).success).toBe(false)
    expect(
      UnregisterBody.safeParse({ token: goodToken, extra: 1 }).success
    ).toBe(false)
  })
})

describe("tokenIdsToPrune", () => {
  const mk = (n: number) =>
    Array.from({ length: n }, (_, i) => ({
      id: `t${i}`,
      lastSeenAt: new Date(2026, 0, 1 + i),
    }))

  it("prunes nothing at or under the cap", () => {
    expect(tokenIdsToPrune(mk(MAX_TOKENS_PER_USER))).toEqual([])
  })
  it("prunes the oldest beyond the cap", () => {
    const pruned = tokenIdsToPrune(mk(12))
    expect(pruned.sort()).toEqual(["t0", "t1"])
  })
  it("does not depend on input order", () => {
    const shuffled = mk(12).reverse()
    expect(tokenIdsToPrune(shuffled).sort()).toEqual(["t0", "t1"])
  })
})
```

- [ ] **Step 2: Run to verify failure**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend`
Expected: FAIL, cannot resolve `@/lib/notifications/push-tokens`.

- [ ] **Step 3: Implement the helper module**

Create `frontend/src/lib/notifications/push-tokens.ts`:
```ts
import { z } from "zod"

// Device tokens are opaque FCM registration strings (typically 150+ chars).
// The bounds only keep obviously wrong input out; FCM is the real validator.
const tokenField = z.string().trim().min(20).max(4096)

// .strict() rejects any field not listed here, so a client cannot try to
// register a token against someone else's userId.
export const RegisterBody = z
  .object({
    token: tokenField,
    platform: z.enum(["ios", "android"]),
  })
  .strict()

export const UnregisterBody = z.object({ token: tokenField }).strict()

export const MAX_TOKENS_PER_USER = 10

// Returns the ids of the oldest tokens beyond the per-user cap. A user who
// reinstalls repeatedly leaves dead tokens behind; capping keeps a push from
// fanning out to dozens of stale devices.
export function tokenIdsToPrune(
  tokens: { id: string; lastSeenAt: Date }[],
  max: number = MAX_TOKENS_PER_USER
): string[] {
  if (tokens.length <= max) return []
  return [...tokens]
    .sort((a, b) => b.lastSeenAt.getTime() - a.lastSeenAt.getTime())
    .slice(max)
    .map((t) => t.id)
}
```

- [ ] **Step 3b: Run tests, verify pass**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend`
Expected: all `push-tokens` tests pass; earlier tests still pass.

- [ ] **Step 4: Implement the route**

Create `frontend/src/app/api/push-tokens/route.ts`:
```ts
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"
import {
  RegisterBody,
  UnregisterBody,
  tokenIdsToPrune,
} from "@/lib/notifications/push-tokens"

// POST /api/push-tokens — register (or refresh) this device for push.
//
// A token belongs to one device. If the same token shows up under a different
// user (shared phone, sign-out then sign-in as someone else) it is rebound to
// the current user, so the previous user stops receiving this device's pushes.
export async function POST(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${userId}:push-tokens:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = RegisterBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const { token, platform } = parsed.data

  await prisma.pushToken.upsert({
    where: { token },
    create: { userId, token, platform },
    update: { userId, platform, lastSeenAt: new Date() },
  })

  // Keep only the newest tokens for this user.
  const all = await prisma.pushToken.findMany({
    where: { userId },
    select: { id: true, lastSeenAt: true },
  })
  const stale = tokenIdsToPrune(all)
  if (stale.length > 0) {
    await prisma.pushToken.deleteMany({
      where: { id: { in: stale }, userId },
    })
  }

  return NextResponse.json({ ok: true })
}

// DELETE /api/push-tokens — called on sign-out so this device stops receiving
// the signed-out user's notifications. Scoped to the caller: a user can only
// remove their own tokens.
export async function DELETE(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${userId}:push-tokens:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = UnregisterBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }

  await prisma.pushToken.deleteMany({
    where: { token: parsed.data.token, userId },
  })
  return NextResponse.json({ ok: true })
}
```

- [ ] **Step 5: Type-check, lint**

Run:
```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
(cd frontend && npx tsc --noEmit) && npm run lint
```
Expected: no errors.

- [ ] **Step 6: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
git add frontend/src/lib/notifications/push-tokens.ts frontend/src/lib/notifications/push-tokens.test.ts frontend/src/app/api/push-tokens/route.ts
git commit -m "feat(api): register and remove device push tokens

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 4: FCM HTTP v1 client and `sendPush` rewrite

**Files:**
- Create: `frontend/src/lib/notifications/fcm.ts`
- Test: `frontend/src/lib/notifications/fcm.test.ts`
- Modify: `frontend/src/lib/notifications/notify.ts` (whole file)
- Modify: `frontend/.env.example`

**Interfaces:**
- Produces (`fcm.ts`):
  - `type ServiceAccount = { client_email: string; private_key: string }`
  - `type PushMessage = { title: string; body: string; url?: string }`
  - `type SendOutcome = "sent" | "unregistered" | "failed"`
  - `signServiceAccountJwt(sa: ServiceAccount, nowSeconds: number): string`
  - `buildFcmMessage(token: string, m: PushMessage): { message: {...} }`
  - `classifyFcmFailure(status: number, bodyText: string): "unregistered" | "auth" | "failed"`
  - `createFcmClient(opts: { projectId: string; serviceAccount: ServiceAccount; fetchImpl?: typeof fetch; now?: () => number }): { send(deviceToken: string, message: PushMessage): Promise<SendOutcome> }`
- Produces (`notify.ts`): unchanged public API: `pushConfigured(): boolean`, `sendPush(userId, message): Promise<PushResult>`, `PushResult`. `pushConfigured()` now requires `FCM_PROJECT_ID` and `FCM_SERVICE_ACCOUNT_JSON`. Tokens FCM reports as unregistered are deleted.
- Consumes: the existing caller `app/api/cron/digest/route.ts` imports `sendPush`, `pushConfigured`; their signatures do not change.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/lib/notifications/fcm.test.ts`:
```ts
import { createPublicKey, createVerify, generateKeyPairSync } from "node:crypto"
import { describe, expect, it, vi } from "vitest"
import {
  buildFcmMessage,
  classifyFcmFailure,
  createFcmClient,
  signServiceAccountJwt,
} from "@/lib/notifications/fcm"

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
})
const sa = { client_email: "svc@proj.iam.gserviceaccount.com", private_key: privateKey }

function decode(part: string) {
  return JSON.parse(Buffer.from(part, "base64url").toString("utf8"))
}

describe("signServiceAccountJwt", () => {
  it("builds a verifiable RS256 assertion with the FCM scope", () => {
    const jwt = signServiceAccountJwt(sa, 1_000)
    const [h, c, s] = jwt.split(".")
    expect(decode(h)).toEqual({ alg: "RS256", typ: "JWT" })
    expect(decode(c)).toEqual({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: 1_000,
      exp: 1_000 + 3600,
    })
    const ok = createVerify("RSA-SHA256")
      .update(`${h}.${c}`)
      .verify(createPublicKey(publicKey), Buffer.from(s, "base64url"))
    expect(ok).toBe(true)
  })
})

describe("buildFcmMessage", () => {
  it("wraps token, notification, string-only data, and platform hints", () => {
    const m = buildFcmMessage("tok", { title: "T", body: "B", url: "/plan" })
    expect(m.message.token).toBe("tok")
    expect(m.message.notification).toEqual({ title: "T", body: "B" })
    expect(m.message.data).toEqual({ url: "/plan" })
    expect(m.message.android.priority).toBe("HIGH")
    expect(m.message.apns.payload.aps.sound).toBe("default")
  })
  it("defaults the deep link to /digest", () => {
    expect(buildFcmMessage("t", { title: "a", body: "b" }).message.data.url).toBe(
      "/digest"
    )
  })
})

describe("classifyFcmFailure", () => {
  it("flags UNREGISTERED error codes", () => {
    const body = JSON.stringify({
      error: {
        status: "NOT_FOUND",
        details: [
          {
            "@type": "type.googleapis.com/google.firebase.fcm.v1.FcmError",
            errorCode: "UNREGISTERED",
          },
        ],
      },
    })
    expect(classifyFcmFailure(404, body)).toBe("unregistered")
  })
  it("flags an invalid registration token", () => {
    const body = JSON.stringify({
      error: {
        status: "INVALID_ARGUMENT",
        message: "The registration token is not a valid FCM registration token",
      },
    })
    expect(classifyFcmFailure(400, body)).toBe("unregistered")
  })
  it("does not treat a malformed message as a dead token", () => {
    const body = JSON.stringify({
      error: {
        status: "INVALID_ARGUMENT",
        message: "Invalid JSON payload received. Unknown name",
      },
    })
    expect(classifyFcmFailure(400, body)).toBe("failed")
  })
  it("flags auth failures", () => {
    expect(classifyFcmFailure(401, "{}")).toBe("auth")
    expect(classifyFcmFailure(403, "")).toBe("auth")
  })
  it("treats other or unparseable errors as failed", () => {
    expect(classifyFcmFailure(500, "boom")).toBe("failed")
  })
})

function res(status: number, body: unknown) {
  return new Response(typeof body === "string" ? body : JSON.stringify(body), {
    status,
  })
}
const tokenOk = () => res(200, { access_token: "AT", expires_in: 3600 })

describe("createFcmClient", () => {
  it("exchanges a token then sends, and reuses the token", async () => {
    const calls: string[] = []
    const fetchImpl = vi.fn(async (url: string | URL | Request) => {
      calls.push(String(url))
      return String(url).includes("oauth2") ? tokenOk() : res(200, { name: "m" })
    })
    const c = createFcmClient({
      projectId: "proj",
      serviceAccount: sa,
      fetchImpl: fetchImpl as unknown as typeof fetch,
      now: () => 0,
    })
    expect(await c.send("d1", { title: "a", body: "b" })).toBe("sent")
    expect(await c.send("d2", { title: "a", body: "b" })).toBe("sent")
    expect(calls.filter((u) => u.includes("oauth2"))).toHaveLength(1)
    expect(calls.filter((u) => u.includes("/v1/projects/proj/messages:send"))).toHaveLength(2)
  })

  it("sends the bearer token and a v1 body", async () => {
    let seen: { headers?: HeadersInit; body?: BodyInit | null } = {}
    const fetchImpl = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      if (String(url).includes("oauth2")) return tokenOk()
      seen = { headers: init?.headers, body: init?.body }
      return res(200, {})
    })
    const c = createFcmClient({
      projectId: "proj",
      serviceAccount: sa,
      fetchImpl: fetchImpl as unknown as typeof fetch,
      now: () => 0,
    })
    await c.send("dev", { title: "Hi", body: "There" })
    expect((seen.headers as Record<string, string>).Authorization).toBe("Bearer AT")
    expect(JSON.parse(String(seen.body)).message.token).toBe("dev")
  })

  it("refreshes the token once on a 401 and retries", async () => {
    let sends = 0
    let tokens = 0
    const fetchImpl = vi.fn(async (url: string | URL | Request) => {
      if (String(url).includes("oauth2")) {
        tokens++
        return tokenOk()
      }
      sends++
      return sends === 1 ? res(401, {}) : res(200, {})
    })
    const c = createFcmClient({
      projectId: "p",
      serviceAccount: sa,
      fetchImpl: fetchImpl as unknown as typeof fetch,
      now: () => 0,
    })
    expect(await c.send("d", { title: "a", body: "b" })).toBe("sent")
    expect(tokens).toBe(2)
    expect(sends).toBe(2)
  })

  it("re-exchanges after the cached token nears expiry", async () => {
    let tokens = 0
    let t = 0
    const fetchImpl = vi.fn(async (url: string | URL | Request) => {
      if (String(url).includes("oauth2")) {
        tokens++
        return tokenOk()
      }
      return res(200, {})
    })
    const c = createFcmClient({
      projectId: "p",
      serviceAccount: sa,
      fetchImpl: fetchImpl as unknown as typeof fetch,
      now: () => t,
    })
    await c.send("d", { title: "a", body: "b" })
    t = 3600 * 1000 - 4 * 60_000 // inside the 5-minute refresh margin
    await c.send("d", { title: "a", body: "b" })
    expect(tokens).toBe(2)
  })

  it("reports unregistered tokens", async () => {
    const fetchImpl = vi.fn(async (url: string | URL | Request) =>
      String(url).includes("oauth2")
        ? tokenOk()
        : res(404, {
            error: {
              status: "NOT_FOUND",
              details: [{ errorCode: "UNREGISTERED" }],
            },
          })
    )
    const c = createFcmClient({
      projectId: "p",
      serviceAccount: sa,
      fetchImpl: fetchImpl as unknown as typeof fetch,
      now: () => 0,
    })
    expect(await c.send("d", { title: "a", body: "b" })).toBe("unregistered")
  })

  it("returns failed instead of throwing when the network fails", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new Error("network down")
    })
    const c = createFcmClient({
      projectId: "p",
      serviceAccount: sa,
      fetchImpl: fetchImpl as unknown as typeof fetch,
      now: () => 0,
    })
    const spy = vi.spyOn(console, "error").mockImplementation(() => {})
    expect(await c.send("d", { title: "a", body: "b" })).toBe("failed")
    spy.mockRestore()
  })
})
```

- [ ] **Step 2: Run to verify failure**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend`
Expected: FAIL, cannot resolve `@/lib/notifications/fcm`.

- [ ] **Step 3: Implement the client**

Create `frontend/src/lib/notifications/fcm.ts`:
```ts
import { createSign } from "node:crypto"

// Firebase Cloud Messaging HTTP v1. The legacy `fcm/send` endpoint with a
// server key is retired; v1 authenticates with an OAuth2 access token minted
// from a service-account key. iOS devices are reached through FCM as well
// (an APNs key is uploaded to the Firebase project), so one path serves both.

export type ServiceAccount = { client_email: string; private_key: string }
export type PushMessage = { title: string; body: string; url?: string }
export type SendOutcome = "sent" | "unregistered" | "failed"

const SCOPE = "https://www.googleapis.com/auth/firebase.messaging"
const TOKEN_URL = "https://oauth2.googleapis.com/token"
const REFRESH_MARGIN_MS = 5 * 60 * 1000

const b64url = (input: string | Buffer) =>
  Buffer.from(input).toString("base64url")

export function signServiceAccountJwt(
  sa: ServiceAccount,
  nowSeconds: number
): string {
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }))
  const claims = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: SCOPE,
      aud: TOKEN_URL,
      iat: nowSeconds,
      exp: nowSeconds + 3600,
    })
  )
  const signer = createSign("RSA-SHA256")
  signer.update(`${header}.${claims}`)
  const signature = signer.sign(sa.private_key)
  return `${header}.${claims}.${b64url(signature)}`
}

export function buildFcmMessage(token: string, m: PushMessage) {
  return {
    message: {
      token,
      notification: { title: m.title, body: m.body },
      // FCM v1 data values must all be strings.
      data: { url: m.url ?? "/digest" },
      android: { priority: "HIGH" as const },
      apns: { payload: { aps: { sound: "default" } } },
    },
  }
}

interface FcmErrorBody {
  error?: {
    status?: string
    message?: string
    details?: { errorCode?: string }[]
  }
}

// Only a token FCM says is dead may be deleted. INVALID_ARGUMENT alone is not
// enough: it is also what a malformed message of ours looks like, and deleting
// every user's token because we shipped a bad payload would silently end push.
export function classifyFcmFailure(
  status: number,
  bodyText: string
): "unregistered" | "auth" | "failed" {
  if (status === 401 || status === 403) return "auth"
  let parsed: FcmErrorBody | null = null
  try {
    parsed = JSON.parse(bodyText) as FcmErrorBody
  } catch {
    return "failed"
  }
  const err = parsed?.error
  const codes = Array.isArray(err?.details)
    ? err.details.map((d) => d?.errorCode).filter(Boolean)
    : []
  if (codes.includes("UNREGISTERED")) return "unregistered"
  if (
    status === 400 &&
    err?.status === "INVALID_ARGUMENT" &&
    typeof err.message === "string" &&
    /registration token/i.test(err.message)
  ) {
    return "unregistered"
  }
  return "failed"
}

interface ClientOptions {
  projectId: string
  serviceAccount: ServiceAccount
  fetchImpl?: typeof fetch
  now?: () => number
}

export function createFcmClient(opts: ClientOptions) {
  const doFetch = opts.fetchImpl ?? fetch
  const now = opts.now ?? Date.now
  let cached: { token: string; expiresAt: number } | null = null

  async function accessToken(force = false): Promise<string> {
    if (!force && cached && now() < cached.expiresAt - REFRESH_MARGIN_MS) {
      return cached.token
    }
    const assertion = signServiceAccountJwt(
      opts.serviceAccount,
      Math.floor(now() / 1000)
    )
    const res = await doFetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }).toString(),
      // A hung upstream must fail fast rather than ride the serverless limit.
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) throw new Error(`FCM token exchange failed: ${res.status}`)
    const json = (await res.json()) as {
      access_token: string
      expires_in: number
    }
    cached = {
      token: json.access_token,
      expiresAt: now() + json.expires_in * 1000,
    }
    return cached.token
  }

  function post(deviceToken: string, message: PushMessage, bearer: string) {
    return doFetch(
      `https://fcm.googleapis.com/v1/projects/${opts.projectId}/messages:send`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${bearer}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(buildFcmMessage(deviceToken, message)),
        signal: AbortSignal.timeout(10_000),
      }
    )
  }

  async function send(
    deviceToken: string,
    message: PushMessage
  ): Promise<SendOutcome> {
    try {
      let res = await post(deviceToken, message, await accessToken())
      if (res.status === 401 || res.status === 403) {
        res = await post(deviceToken, message, await accessToken(true))
      }
      if (res.ok) return "sent"
      const text = await res.text()
      return classifyFcmFailure(res.status, text) === "unregistered"
        ? "unregistered"
        : "failed"
    } catch (err) {
      console.error("[fcm] send failed:", err)
      return "failed"
    }
  }

  return { send }
}
```

- [ ] **Step 4: Run tests, verify pass**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend`
Expected: all `fcm` tests pass; earlier suites still pass; output clean.

- [ ] **Step 5: Rewrite `notify.ts` to use the client and prune dead tokens**

Replace the entire contents of `frontend/src/lib/notifications/notify.ts` with:
```ts
import { prisma } from "@/lib/prisma"
import {
  createFcmClient,
  type PushMessage,
  type ServiceAccount,
} from "@/lib/notifications/fcm"

// Push delivery, guarded like every other optional service: it builds and runs
// before the keys exist and no-ops once called without them (see the
// xConfigured() convention in CLAUDE.md).
//
// Email goes through lib/notifications/email.ts, which is guarded the same way.

export function pushConfigured(): boolean {
  return Boolean(
    process.env.FCM_PROJECT_ID && process.env.FCM_SERVICE_ACCOUNT_JSON
  )
}

export type PushResult = { ok: boolean; skipped?: string; sent?: number }

let client: ReturnType<typeof createFcmClient> | null = null

// Built lazily so a missing or malformed key never throws at import time.
function getClient() {
  if (client) return client
  const serviceAccount = JSON.parse(
    process.env.FCM_SERVICE_ACCOUNT_JSON as string
  ) as ServiceAccount
  client = createFcmClient({
    projectId: process.env.FCM_PROJECT_ID as string,
    serviceAccount,
  })
  return client
}

/**
 * Send one notification to every device a user has registered.
 *
 * Failures are logged and swallowed: a push that does not go out must never
 * take down the cron run that was also going to send their email. Tokens FCM
 * reports as unregistered are deleted so the next run does not retry them.
 */
export async function sendPush(
  userId: string,
  message: PushMessage
): Promise<PushResult> {
  if (!pushConfigured()) {
    console.warn("FCM not configured — skipping push for", userId)
    return { ok: false, skipped: "not configured" }
  }

  let fcm: ReturnType<typeof createFcmClient>
  try {
    fcm = getClient()
  } catch (err) {
    console.error("[notify] FCM_SERVICE_ACCOUNT_JSON is not valid JSON:", err)
    return { ok: false, skipped: "bad service account" }
  }

  const tokens = await prisma.pushToken.findMany({
    where: { userId },
    select: { token: true },
  })
  if (tokens.length === 0) return { ok: false, skipped: "no devices" }

  let sent = 0
  const dead: string[] = []
  for (const { token } of tokens) {
    const outcome = await fcm.send(token, message)
    if (outcome === "sent") sent++
    else if (outcome === "unregistered") dead.push(token)
  }

  if (dead.length > 0) {
    await prisma.pushToken
      .deleteMany({ where: { token: { in: dead }, userId } })
      .catch((err: unknown) =>
        console.error("[notify] failed to prune dead tokens:", err)
      )
  }
  return { ok: sent > 0, sent }
}
```

- [ ] **Step 6: Document env vars**

Append to `frontend/.env.example`:
```
# Push (FCM HTTP v1). Both required for pushConfigured(); push no-ops without them.
# FCM_SERVICE_ACCOUNT_JSON is the whole service-account key file as a single-line
# JSON string. Server-side only: never prefix with NEXT_PUBLIC_.
FCM_PROJECT_ID=
FCM_SERVICE_ACCOUNT_JSON=
```
Also delete any existing `FCM_SERVER_KEY` line and its comment from `frontend/.env.example` if present (`grep -n FCM_SERVER_KEY frontend/.env.example`; the earlier grep showed none).

- [ ] **Step 7: Verify types, lint, tests, build**

Run:
```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
(cd frontend && npx tsc --noEmit) && npm run lint && npm run test -w frontend
grep -rn "FCM_SERVER_KEY" frontend/src docs 2>/dev/null | head
```
Expected: tsc, lint, tests clean. The grep may list documentation mentions (e.g. the digest cron comment "RESEND_API_KEY / FCM_SERVER_KEY"); update the comment in `frontend/src/app/api/cron/digest/route.ts` from `FCM_SERVER_KEY` to `FCM_SERVICE_ACCOUNT_JSON` so it stays true. No source file should still read `FCM_SERVER_KEY`.

- [ ] **Step 8: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
git add frontend/src/lib/notifications/fcm.ts frontend/src/lib/notifications/fcm.test.ts frontend/src/lib/notifications/notify.ts frontend/src/app/api/cron/digest/route.ts frontend/.env.example
git commit -m "feat(push): FCM HTTP v1 client, prune dead tokens

Replaces the retired legacy fcm/send server-key call. Guarded: no-ops without
FCM_PROJECT_ID and FCM_SERVICE_ACCOUNT_JSON.

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Delivery claim helper

**Files:**
- Create: `frontend/src/lib/notifications/delivery.ts`
- Test: `frontend/src/lib/notifications/delivery.test.ts`

**Interfaces:**
- Consumes: Prisma model `PushDelivery` from Task 2.
- Produces: `DELIVERY_KINDS`, `type DeliveryKind`, and `claimDelivery(userId: string, kind: DeliveryKind, refKey: string, db?: DeliveryDb): Promise<boolean>`; true means this caller inserted the row and should send; false means it already exists and must skip. Any error other than a unique violation is rethrown. Used by Plan 2B's reminder cron.

- [ ] **Step 1: Write the failing tests**

Create `frontend/src/lib/notifications/delivery.test.ts`:
```ts
import { describe, expect, it } from "vitest"
import { claimDelivery } from "@/lib/notifications/delivery"

function fakeDb(behaviour: "ok" | "duplicate" | "boom") {
  const rows: unknown[] = []
  return {
    rows,
    db: {
      pushDelivery: {
        create: async (args: { data: unknown }) => {
          if (behaviour === "duplicate") {
            throw Object.assign(new Error("Unique constraint failed"), {
              code: "P2002",
            })
          }
          if (behaviour === "boom") throw new Error("db offline")
          rows.push(args.data)
          return args.data
        },
      },
    },
  }
}

describe("claimDelivery", () => {
  it("returns true and records the row on first claim", async () => {
    const { db, rows } = fakeDb("ok")
    expect(await claimDelivery("u1", "class", "slot1:2026-09-30", db)).toBe(true)
    expect(rows).toEqual([
      { userId: "u1", kind: "class", refKey: "slot1:2026-09-30" },
    ])
  })

  it("returns false when the row already exists", async () => {
    const { db } = fakeDb("duplicate")
    expect(await claimDelivery("u1", "class", "slot1:2026-09-30", db)).toBe(false)
  })

  it("rethrows anything that is not a unique violation", async () => {
    const { db } = fakeDb("boom")
    await expect(
      claimDelivery("u1", "task", "t1:2026-09-30", db)
    ).rejects.toThrow("db offline")
  })
})
```

- [ ] **Step 2: Run to verify failure**

Run: `cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde && npm run test -w frontend`
Expected: FAIL, cannot resolve `@/lib/notifications/delivery`.

- [ ] **Step 3: Implement**

Create `frontend/src/lib/notifications/delivery.ts`:
```ts
import { prisma } from "@/lib/prisma"

export const DELIVERY_KINDS = ["class", "task", "attendance", "digest"] as const
export type DeliveryKind = (typeof DELIVERY_KINDS)[number]

// The narrow slice of the Prisma client this needs, so tests can pass a fake.
export type DeliveryDb = {
  pushDelivery: {
    create(args: {
      data: { userId: string; kind: string; refKey: string }
    }): Promise<unknown>
  }
}

/**
 * Claim the right to send one notification. Insert-first: the unique key
 * (userId, kind, refKey) makes this a compare-and-set, so overlapping cron
 * runs and retries cannot both win. Returns true if the caller should send,
 * false if someone already claimed it.
 *
 * refKey identifies the occurrence, not just the item: a class slot recurs
 * weekly, so use `${slotId}:${localDate}`.
 */
export async function claimDelivery(
  userId: string,
  kind: DeliveryKind,
  refKey: string,
  db: DeliveryDb = prisma
): Promise<boolean> {
  try {
    await db.pushDelivery.create({ data: { userId, kind, refKey } })
    return true
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") return false
    throw err
  }
}
```

- [ ] **Step 4: Run tests, verify pass, and type-check the default `prisma` argument**

Run:
```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
npm run test -w frontend && (cd frontend && npx tsc --noEmit)
```
Expected: tests pass (3 new). `tsc` silent. If `tsc` reports the default `prisma` is not assignable to `DeliveryDb`, replace the default with a wrapper: `db: DeliveryDb = { pushDelivery: { create: (args) => prisma.pushDelivery.create(args) } }`.

- [ ] **Step 5: Commit**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
git add frontend/src/lib/notifications/delivery.ts frontend/src/lib/notifications/delivery.test.ts
git commit -m "feat(push): insert-first delivery claim for idempotent sends

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Full verification

**Files:** none modified (fixes only if a gate fails).

- [ ] **Step 1: Run every CI gate locally**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
npm run lint
(cd frontend && npx tsc --noEmit)
(cd backend && npx tsc --noEmit)
npm run test -w frontend
DATABASE_URL=postgresql://user:pass@localhost:5432/vespor \
DIRECT_URL=postgresql://user:pass@localhost:5432/vespor \
SHADOW_DATABASE_URL=postgresql://user:pass@localhost:5432/vespor_shadow \
  npx prisma validate --schema database/prisma/schema.prisma
diff database/prisma/schema.prisma frontend/prisma/schema.prisma && echo SCHEMA-IN-SYNC
```
(The dummy URLs match what CI uses; `validate` never connects.)
Expected: lint clean, both `tsc` silent, all Vitest suites pass (launch-gate 11, push-tokens 10, fcm 13, delivery 3), "schema ... is valid", `SCHEMA-IN-SYNC`.

- [ ] **Step 2: Build**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
npm run build
```
Expected: `next build` completes; route list includes `/api/push-tokens`. (Build needs no live env; guarded services do not throw at import.)

- [ ] **Step 3: Drift check against the scratch DB**

```bash
cd /Users/nishhaamm/Desktop/projects/vespor/.claude/worktrees/major-project-changes-f19fde
npx prisma migrate diff --from-migrations database/prisma/migrations --to-schema-datamodel database/prisma/schema.prisma --shadow-database-url "$SHADOW_URL" --exit-code; echo "exit $?"
```
Expected: "No difference detected", `exit 0`.

- [ ] **Step 4: Manual walkthrough of the gate and push routes (needs a local dev server and a Clerk test token)**

With `frontend/.env.local` (dev Clerk keys) and a local scratch `DATABASE_URL`/`DIRECT_URL` exported in the shell that starts the server (do not use the production URLs), run `npm run dev`, then with a signed-in bearer token `$TOKEN` for a non-admin user:
```bash
curl -s -i -H "Authorization: Bearer $TOKEN" http://localhost:3000/api/subjects | head -12
```
Expected with `LAUNCH_GATE=on` and the user not in `ADMIN_EMAILS`/`BETA_EMAILS`: `HTTP/1.1 403` and body `{"error":"launch_gate"}`. Restart with `BETA_EMAILS=<their verified email>`: expect `200`. Restart with `LAUNCH_GATE=off`: `200`.
Push routes:
```bash
T=$(printf 'x%.0s' {1..64})
curl -s -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "{\"token\":\"$T\",\"platform\":\"ios\"}" http://localhost:3000/api/push-tokens
curl -s -X POST -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "{\"token\":\"$T\",\"platform\":\"web\"}" http://localhost:3000/api/push-tokens
curl -s -X DELETE -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d "{\"token\":\"$T\"}" http://localhost:3000/api/push-tokens
```
Expected: `{"ok":true}`, then `{"error":"Invalid body"}` (400), then `{"ok":true}`. Confirm in the scratch DB: `psql "$SCRATCH_URL" -c "select count(*) from push_tokens;"` is `0` at the end. If no Clerk token is available in this environment, record that this step was not run rather than skipping silently.

- [ ] **Step 5: Security checklist for this plan's changes**

Confirm and note in the final report:
- `push-tokens` POST/DELETE filter by `userId`; DELETE cannot remove another user's token.
- `FCM_SERVICE_ACCOUNT_JSON` and `BETA_EMAILS` are not `NEXT_PUBLIC_`; grep: `grep -rn "NEXT_PUBLIC_.*\(FCM\|BETA\)" frontend/src frontend/.env.example` prints nothing.
- Gate fails closed on lookup errors and does not cache them (covered by test).
- Migrations were generated and applied to the local scratch DB only; production untouched: `git diff --stat` shows no `.env*` changes other than `.env.example`.

- [ ] **Step 6: Final commit of any fixes; report**

If any step required a fix, commit it with explicit paths. Then report the results of every command above to the founder, including anything not run.

---

## Self-review

**Spec coverage (Plan 2A scope):** §3.1 launch gate (Task 1: flag, beta list, 5-minute cache, fail closed, `403 launch_gate` for `/api/*`, redirects for pages, unchanged whitelist). §3.2 registration routes and the FCM v1 client with dead-token pruning (Tasks 3, 4). §3.2 `PushDelivery` idempotency table (Task 2 schema, Task 5 helper). §3.11 migration with `PushDelivery`, `IdempotencyKey`, `AI_PLAN` plus RLS refresh (Task 2). §4 env vars `LAUNCH_GATE`, `BETA_EMAILS`, `FCM_PROJECT_ID`, `FCM_SERVICE_ACCOUNT_JSON` (Tasks 1, 4). Spec §5 verification (lint, tsc, prisma validate, build, curl walkthrough, security check) is Task 6. Not in this plan, by design: §3.3 cron and reminders and GitHub Actions (2B), §3.4 deletion (2B), §3.5 idempotency use, §3.6 widget, §3.7 study plan, §3.8 `sync` tier, §3.10 contract check (2B). The added Vitest runner (Task 0) is a small deviation from the spec's "no test suite" statement, made so the new logic can be built test-first; the spec's verification steps still apply.

**Placeholder scan:** no TBD or "handle edge cases" steps; all code shown. Task 2 Step 1 has environment-dependent credentials that the engineer must discover; commands to discover them are given.

**Type consistency:** `PushMessage` defined in `fcm.ts` and imported by `notify.ts`; `sendPush(userId, message)` signature is unchanged for the digest cron; `claimDelivery(userId, kind, refKey, db?)` signature is the same in the interface block, the tests, and the implementation; `tokenIdsToPrune(tokens, max?)` and `MAX_TOKENS_PER_USER` are consistent across test, helper and route; `createLaunchGate` options match between tests and implementation.
