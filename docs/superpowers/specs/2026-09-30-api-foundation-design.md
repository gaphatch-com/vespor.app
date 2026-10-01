# Vespor — API and Web Foundation (Phase 2)

Date: 2026-09-30 · Status: draft for founder review · Depends on: `2026-09-30-product-strategy-design.md`, `2026-09-30-brand-design-system-design.md`

## 1. Goal and scope

Make the existing Next.js API a sound backend for the two native apps: unblock real users, add the server pieces the Phase 0 native features need (push, widgets, offline writes, study plan), meet store-review requirements (account deletion), and publish a checked API contract.

**In scope:** launch gate, push registration and delivery, reminder and digest scheduling, account deletion, idempotent writes, widget endpoint, AI study plan, `sync` rate tier, route audit, API contract and drift check, one schema migration.

**Out of scope:** payments (deferred by the founder to a later phase), Express `backend/` migration (dropped; routes stay in Next.js and `backend/` remains an unused scaffold), any route or page deletion (Phase 5), native UI (Phase 3), marketing site (Phase 4), delta sync.

**Every new route follows the existing recipe:** `serviceConfigured()` guard → `getCurrentUserId()`/`getOrCreateCurrentUser()` → `checkRateLimit()` against a `RATE_LIMITS` tier → `.strict()` Zod body → Prisma query scoped to that `userId`. Authorization is enforced in handlers (Prisma bypasses RLS), so every new query must filter by user.

## 2. Findings that drive the design

| Finding | Where |
|---|---|
| Launch gate redirects every signed-in non-admin user, including `/api/*`, to `/launching-soon`; not tied to `WAITLIST_MODE`; date (Aug 10) has passed | `frontend/src/middleware.ts` |
| Gate calls the Clerk API on every gated request (`isAdminUser`), no cache | `middleware.ts` |
| `PushToken` model exists but no route creates rows; nothing can receive a push | `database/prisma/schema.prisma`, grep of `frontend/src` |
| Push sender uses the legacy FCM `fcm/send` endpoint with a server key; that API is retired | `frontend/src/lib/notifications/notify.ts` |
| Digest cron is scheduled daily; handler is built for hourly (DEC-035) | `frontend/vercel.json`, `app/api/cron/digest/route.ts` |
| No account deletion endpoint (`user/me` has GET and PATCH only); App Store requires in-app deletion | `app/api/user/me/route.ts` |
| Free AI cap 3/day, Pro unlimited | `lib/ai/ai-rate-limit.ts` |
| `ScheduleBlock` has `source` GENERATED or MANUAL; a plain heuristic optimizer already exists | schema, `features/schedule/schedule-optimizer.ts` |
| Native bearer JWT auth against `https://vespor.app` already works | `ios-native/.../APIClient.swift`, `android-native/.../ApiClient.kt` |

## 3. Design

### 3.1 Launch gate

- New `lib/auth/launch-gate.ts` holds the logic; `middleware.ts` calls it.
- `LAUNCH_GATE=on|off`, default `on`. When `off`, any signed-in user passes.
- When `on`, passes: `ADMIN_EMAILS` and new `BETA_EMAILS` (comma-separated, verified Clerk emails only).
- Result cached in-memory per Clerk user id for 5 minutes (same Map+TTL pattern as `lib/auth/api-auth.ts`). Lookup errors still fail closed.
- Gated `/api/*` requests get `403 {"error":"launch_gate"}`; gated pages redirect to `/launching-soon` as today. Native apps map the 403 body to a "not open yet" screen instead of following an HTML redirect.
- Public whitelist (marketing, auth, webhooks, waitlist, universities, cron) unchanged.
- `LAUNCH_DATE` in `features/marketing/marketing.ts` is updated in Phase 4.

### 3.2 Push registration and delivery

- `POST /api/push-tokens` body `{ token, platform: "ios"|"android" }` upserts by unique `token`, rebinding to the current user and refreshing `lastSeenAt`. `DELETE /api/push-tokens` body `{ token }` removes it (called on sign-out). Rate tier `write`.
- `lib/notifications/notify.ts` is rewritten to **FCM HTTP v1**: `FCM_PROJECT_ID` and `FCM_SERVICE_ACCOUNT_JSON` (guarded by `pushConfigured()`; no-op without them), OAuth token minted from the service account and cached until expiry. iOS is delivered through FCM using an uploaded APNs key. Tokens FCM reports `UNREGISTERED` or `INVALID_ARGUMENT` are deleted.
- New table `PushDelivery(userId, kind, refKey)` with unique `(userId, kind, refKey)`; a send inserts first and skips on conflict, so cron retries and overlapping runs never double-notify.

### 3.3 Scheduling

- Vercel `crons` block is removed from `frontend/vercel.json`. Vercel Hobby cannot run sub-daily crons.
- A GitHub Actions workflow with `schedule` calls, with `Authorization: Bearer $CRON_SECRET`:
  - `/api/cron/digest` hourly (restores DEC-035 behavior; handler already idempotent by the user's local date).
  - `/api/cron/reminders` every 10 minutes.
- `/api/cron/reminders` (new, `runtime = nodejs`, `dynamic = force-dynamic`, same `authorized()` check as digest; rate tier `cron`): for each user with `pushEnabled`, finds
  - class starts within `reminderLeadMinutes` (from `ClassSlot`, user local time, skipping days with a cancelled session),
  - tasks with `dueAt` within lead time and not completed (`taskReminders`),
  - attendance alerts when a subject crosses into `critical` (`attendanceAlerts`, via `lib/attendance/bunk-calculator.ts` `summarize()`),
  and sends through `sendPush` guarded by `PushDelivery`. Scanning is paged like the digest cron; the send count is capped per run.
- The existing `Reminder` model is left as is; it is task-scoped and does not model classes.

### 3.4 Account deletion

- `DELETE /api/user/me` body `{ confirm: "DELETE" }` (strict Zod). Order: verify auth, list and remove the user's Supabase Storage objects, delete the Clerk user via the Backend API, then delete the `User` row (relations cascade). If storage or Clerk deletion fails, return 500 and leave the DB row so the user can retry; every step is safe to repeat. Rate tier `write`.
- Subscriptions: an active paid subscription is not cancelled automatically in this phase (payments deferred); the response includes `activeSubscription: true` when one exists so the app can warn before confirming.
- Web `Settings` and the native Profile screen call it (UI in Phases 3 and 5).

### 3.5 Offline writes

- Create endpoints for tasks, notes, and attendance marks accept an optional `Idempotency-Key` header (UUID). New table `IdempotencyKey(userId, key, route, responseStatus, responseBody, createdAt)` unique on `(userId, key)`; a repeat returns the stored response; rows older than 24 h are purged by the reminders cron.
- Conflict rule: last-write-wins by server receipt time for tasks and notes; attendance is already idempotent through `@@unique([userId, slotId, date])`.
- No delta sync in v1. After reconnect the app replays its queue, then refetches. If Phase 3 finds that too slow, `updatedSince` plus tombstones is a follow-up.

### 3.6 Widget endpoint

- `GET /api/widget/today`: today's classes (time, subject, room), next class, per-subject bunk margin sentence and band (`safe|caution|critical`), tasks due today. Built from existing helpers; payload under 5 KB. Sends `ETag`, honors `If-None-Match` with 304. Rate tier `sync`.
- Widget token sharing (shared Keychain access group on iOS, shared storage on Android) is a Phase 3 problem; the endpoint needs no server change for it.

### 3.7 AI study plan (Pro)

- `POST /api/ai/study-plan` body: `{ subjectIds[], examDates: { subjectId, date }[], hoursPerDay (1..12), startDate? }`, strict Zod.
- Gate: `isPro(plan)` else `403 {"error":"pro_required"}`. Then the usual `checkGlobalAiBudget`, `checkAiLimit` (Pro unlimited), `logAiUsage` reserve-then-backfill, `RATE_LIMITS.ai`.
- Inputs assembled server-side: subjects, `ClassSlot` gaps, open `Task`s, `SubjectResult` and `Assessment` marks, attendance risk. The model (`lib/ai/client.ts`, DeepSeek) returns structured blocks; response is validated with Zod before writing.
- Output persisted as `ScheduleBlock` rows with new `ScheduleBlockSource.AI_PLAN`. Regenerating replaces only `AI_PLAN` blocks in the affected date range (same rule as GENERATED today). Response returns the created blocks.
- The free heuristic optimizer (`schedule/generate`) stays available to everyone.

### 3.8 Rate limits

- Add `sync: { limit: 120, windowMs: 60_000 }` to `RATE_LIMITS` for native full-refetch bursts and widget refreshes; use it on list endpoints the apps hit on launch and on `widget/today`. Limiter remains per-serverless-instance (known limitation).

### 3.9 Route audit (no deletions)

Each existing route is tagged; Phase 2 changes only the ones marked Change.

| Group | Routes | Tag |
|---|---|---|
| Account | `user/me`, `onboarding/complete`, `universities` | Keep. Change: add DELETE to `user/me` |
| Academics | `subjects`, `semesters`, `modules`, `lessons`, `class-slots`, `attendance/*`, `marks`, `grade-scales`, `subject-results`, `assessments` | Keep (v1 contract) |
| Planning | `tasks`, `schedule`, `schedule/generate`, `study-sessions`, `habits` | Keep. Change: `Idempotency-Key` on tasks POST; `schedule` reads AI_PLAN blocks |
| Content | `notes`, `files`, `flashcards`, `quiz`, `pyq/*`, `digest`, `search`, `notification-prefs` | Keep. Change: `Idempotency-Key` on notes POST |
| AI | `ai/explain`, `ai/flashcards/generate`, `ai/quiz/generate`, `ai/ocr`, `ai/transcribe`, `ai/usage` | Keep. New: `ai/study-plan` |
| Community | `community`, `library-items` | Keep |
| New | `push-tokens`, `widget/today`, `cron/reminders` | Add |
| Social | `forum`, `friends`, `study-groups`, `shared-notes`, `notes/[id]/share` | Defer, untouched |
| Career and life | `resume/*`, `skills`, `certifications`, `internship-applications`, `expenses`, `ai/expenses` | Defer, untouched |
| Other AI | `ai/chat`, `ai/mindmap`, `formulas`, `resource-links` | Defer, untouched |
| Bots | `whatsapp/link`, `telegram/link`, `webhooks/whatsapp`, `webhooks/telegram` | Defer, untouched |
| Billing | `billing/*`, `webhooks/stripe`, `webhooks/razorpay` | Untouched; payment rail decided later |
| Platform | `admin/*`, `cron/digest`, `reports`, `dashboard-layout`, `bridge/metrics`, `waitlist`, `webhooks/clerk` | Untouched (`cron/digest` schedule moves to Actions) |

### 3.10 API contract and drift check

- `docs/api/v1-contract.md` lists every v1 endpoint: method, path, auth, rate tier, plan gate, request body, response shape, error codes (`launch_gate`, `pro_required`, `rate_limited`, `unauthorized`). Shapes are copied from the route Zod schemas; Zod is the source of truth.
- `scripts/api-contract-check.mjs` parses the contract, then checks each path maps to a `route.ts` under `frontend/src/app/api` that exports the listed method. Added to `.github/workflows/ci.yml`. It detects missing routes, not body-shape drift; shape drift is caught in review.

### 3.11 Schema migration

One migration through `npm run db:migrate`, then `npm run sync:schema`:
- `PushDelivery` (unique `(userId, kind, refKey)`, index on `createdAt` for cleanup)
- `IdempotencyKey` (unique `(userId, key)`, index on `createdAt`)
- `ScheduleBlockSource` gains `AI_PLAN`

Requires the local shadow DB (PG17 + pgvector on :5433). `frontend/.env.local` is production: **never run `db push`, and do not run `db:deploy` without explicit founder approval.** RLS needs no bookkeeping (enumerating script).

## 4. New environment variables

`LAUNCH_GATE`, `BETA_EMAILS`, `FCM_PROJECT_ID`, `FCM_SERVICE_ACCOUNT_JSON`; GitHub Actions secrets `CRON_SECRET` and `APP_URL`. All read behind `xConfigured()`-style guards; none throw at import time. `NEXT_PUBLIC_` prefix is not used for any of them.

## 5. Verification

No test suite exists; the correctness bar is CI's gates plus real requests.
- `npm run lint`, `tsc --noEmit` (frontend and backend), `prisma validate`, `npm run build` all clean; `db:diff` clean against the local shadow DB.
- Local dev server plus scratch Postgres on :5433. Curl walkthroughs with a Clerk bearer token (Backend-API sign-in ticket, as in the 2026-07-28 walkthrough):
  - Launch gate: non-admin non-beta token gets `403 launch_gate` on `/api/subjects`; adding the email to `BETA_EMAILS` or setting `LAUNCH_GATE=off` lets it through; second call inside 5 min makes no Clerk API call.
  - Push: register, re-register from another user (rebinds), delete; with a stub FCM endpoint check payload shape and that an `UNREGISTERED` reply deletes the token.
  - Reminders: seed a class 30 min out; two cron invocations produce exactly one `PushDelivery` row and one send.
  - Deletion: user with a file and a task is fully gone (DB, storage), second call is safe.
  - Idempotency: same key twice returns identical response, one row.
  - Widget: 200 with ETag, 304 on repeat.
  - Study plan: FREE gets `403 pro_required`; PRO gets blocks, regeneration replaces only `AI_PLAN`.
- Security pass on new routes (`/security-review`): every query scoped to `userId`, cron secret required in production, no secrets in `NEXT_PUBLIC_`.

## 6. Risks and open items

- **FCM/APNs setup** needs the founder: Firebase project, service account JSON, APNs auth key. Code is guarded and merges without them; push cannot be tested end to end until they exist.
- **GitHub Actions cron** can lag a few minutes and is disabled after 60 days of repo inactivity; note in the workflow file. The digest is hour-granular so lag is harmless; class reminders use a lead time large enough to absorb it.
- **Per-instance rate limiter and clerk cache** are not distributed guarantees (existing limitation).
- **Account deletion with an active paid subscription** is not resolved until the payment phase; the flag is returned so apps can warn.
- **AI cost**: study-plan prompts are larger than existing features; `checkGlobalAiBudget` stays the ceiling.
- **Deferred routes stay live** and reachable by any authenticated user; they remain rate limited and user scoped. Revisit before Phase 5 cuts.

## 7. Next step

On approval: implementation plan for Phase 2 via the writing-plans skill, then build in this order: launch gate, schema migration, push registration and FCM v1, cron workflows and reminders, account deletion, idempotency, widget, study plan, contract and check script.
