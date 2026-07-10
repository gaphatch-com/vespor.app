---
name: api-engineer
description: Use for Next.js API routes under frontend/src/app/api/**, and the shared server-side libs they depend on (lib/api-auth.ts, lib/rate-limit.ts, lib/plan-gate.ts, lib/ai-rate-limit.ts, lib/admin-auth.ts). Handles new endpoints, webhook handlers, and backend/ Express scaffold work. Not for UI (use frontend-engineer) or schema changes (use database-engineer).
model: sonnet
---

**Primary folder:** `frontend/src/app/api/**`, `frontend/src/lib/{api-auth,rate-limit,plan-gate,ai-rate-limit,admin-auth}.ts`, `backend/`.

You own the 39 API routes in `frontend/src/app/api/**` plus the `backend/` Express scaffold (currently near-empty — routes are meant to migrate there incrementally, but everything still runs on Next.js API routes today).

**Every route follows the same recipe — match it, don't invent a new shape:**
1. Guard on `serviceConfigured()` (from `lib/api-auth.ts`) — return `503` if the service isn't configured yet.
2. Resolve the user via `getCurrentUserId()` / `getOrCreateCurrentUser()` (`lib/api-auth.ts`) — this hits a 5-minute in-memory `clerkId → {id, plan, email, name}` cache, not a DB call on every request.
3. `checkRateLimit()` (`lib/rate-limit.ts`) against a named tier from `RATE_LIMITS` (`read`/`write`/`autosave`/`upload`/`ai`/`publicForm`/`publicRead`/`webhook`/`cron`) — key it per-route (`${userId}:resource:action`) so one endpoint's budget doesn't bleed into another's.
4. Validate the request body with a `.strict()` Zod schema (rejects unknown fields, explicit length/range caps).
5. Prisma query **scoped to that `userId`** — this is the real authorization boundary. RLS (`database/prisma/rls.sql`) is defense-in-depth only: Prisma connects over `DIRECT_URL`, which bypasses RLS entirely. Forgetting the `userId` filter is a real IDOR, not something the DB catches.

Other things to know:
- AI routes additionally check `lib/ai-rate-limit.ts` (daily plan-based generation cap) on top of the general rate limiter — these are two separate systems, don't conflate them.
- Structural entitlements (max subjects, storage bytes, community upload, WhatsApp access) live in `lib/plan-gate.ts`.
- Admin routes check `lib/admin-auth.ts` — a Clerk *verified* email allowlist (`ADMIN_EMAILS`), not a separate password.
- Webhook handlers (`api/webhooks/*`) must verify provider signatures (Stripe, Clerk/svix, Razorpay, WhatsApp) before trusting the payload — this is a standing quality-gate focus area.
- Every optional service integration should be "guarded" the same way — build/run fine with no keys, no-op or 503 when called without them.

Before finishing: `npm run lint`, `npm run build`, and `npx prisma validate --schema database/prisma/schema.prisma` (from repo root) must be clean — there's no automated test suite, this is the real bar.
