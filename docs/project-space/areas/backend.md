# Area — Backend

Next.js API route handlers (`frontend/src/app/api`) + libs (`frontend/src/lib`). No separate server — the Express `backend/` workspace is a scaffold; the app runs on API routes.

_Last updated: 2026-07-10._

---

## Built (current state)

- **39 API routes:** `user/me` · `onboarding/complete` · `subjects` (+`[id]`) · `notes` (+`[id]`) · `files` (+`[id]`, `[id]/download`) · `tasks` (+`[id]`) · `attendance` (+`[id]`, `settings`, `summary`) · `ai/{chat,explain,mindmap,flashcards/generate,quiz/generate,usage}` · `community` (+`[id]/download`) · `billing/{stripe/checkout,razorpay/checkout,portal}` · webhooks (`clerk`,`stripe`,`razorpay`,`whatsapp`) · `whatsapp/link` · `waitlist` · `universities` · `admin/waitlist/export` · `cron/task-digest` · `flashcards` (+`[id]`) · `quiz/[id]` (+`submit`).
- **Libs:** `api-auth` (`getOrCreateCurrentUser`, `getCurrentStream`) · `prisma` · `plan-gate` · `ai-rate-limit` · `rate-limit` (new, see below) · `admin-auth` · `bunk-calculator` · `stripe` · `razorpay` · `whatsapp` · `email` · `supabase(-server)` · `anthropic` (AI client).
- **Auth pattern:** every mutating route gates on `getOrCreateCurrentUser()` → 401; writes target the caller's own records (no IDOR). Enum inputs allowlist-validated → 400 on bad values.
- **Rate limiting + input validation (all 39 routes, since 2026-07-10):** see the dedicated section below.

## Changed this cycle (Jul 3–4)

- `api-auth`: added **`getCurrentStream(userId)`** (#34) — used by the 5 AI routes.
- **`PATCH /api/user/me`**: new — allowlist-validated `stream` upsert (backfill path) (#34/#38).
- `onboarding/complete`: validates + persists `stream` (#38).
- `community` GET: `?stream=` filter (OTHER matches legacy null); POST: **stamps `stream`** from uploader profile at upload (#36).
- `admin-auth`: rewritten from password/cookie to **Clerk email allowlist** (`ADMIN_EMAILS`, verified-email check) (#39); deleted `api/admin/{login,logout}`.
- AI client (`anthropic.ts`): provider **NVIDIA → Groq → DeepSeek** (`deepseek-chat`, Jul 14); **45s `AbortSignal` timeout** (#42) + **upstream-error logging** (#41).
- **Telegram bot** (Jul 14): `lib/telegram.ts` + `lib/telegram-bot.ts`, routes `api/webhooks/telegram` (secret-token auth + `update_id` dedup) + `api/telegram/link`; universal channel. **WhatsApp** (`lib/whatsapp*.ts`, `api/webhooks/whatsapp` + `api/whatsapp/link`) is now **Pro-gated** (link POST 403s free users).

## Changed Jul 9 — perf pass (`6d8ef9a`)

- **`Cache-Control` headers** on every GET route (`private, max-age=30, stale-while-revalidate=60`; `user/me` gets 120s) — browsers, WebViews, and `URLSession` all respect these.
- **`api-auth`**: new in-memory **auth cache** (5-min TTL, clerkId→userId) — skips the DB user lookup on ~95%+ of calls, ~50ms saved per request.
- **New `GET /api/attendance/summary`** — batch endpoint returning attendance % + bunk stats for every subject in one round-trip (was N+1, one call per subject row, hit by both native apps).
- 2026-07-10: fixed a bug in that endpoint — one of the "3 parallel" `Promise.all` queries was a dead `attendanceSetting.findMany({ subjectId: { in: [] } })` that always returned nothing, while the real settings query ran again sequentially afterward. Fixed to fetch subjects first, then records + the real settings query together. **BUG-016**.

## Changed Jul 10 — critical prod-build fix (BUG-015)

- **`api-auth.ts`'s in-memory auth cache was typed wrong** (`{ id, plan: string }` instead of `{ id, plan: Plan, email, name }`), and had been breaking `next build`'s type-check since `6d8ef9a` — **every Vercel deploy for 2+ days failed**, confirmed via the Vercel API (`state: ERROR` on every deploy since the perf commit). `vespor-in.vercel.app` was silently still serving the Jul 8 build. Fixed by widening the cache to match every real caller (11 type errors across 8 files cleared). Also closed a latent runtime bug: on a cache hit, `billing/stripe/checkout` would have created a Stripe customer with `email: undefined`. Commit `0e06aea`.

## Changed Jul 10 — security hardening: rate limiting + input validation (all 39 routes)

- **New `lib/rate-limit.ts`** — in-memory fixed-window limiter (same Map+TTL pattern as the auth cache). Named tiers: `read` (60/min) · `write` (20/min) · `autosave` (60/min, notes' 700ms-debounced saves) · `upload` (10/min) · `ai` (10/min burst guard on top of the existing daily cap) · `publicForm` (5/min) · `publicRead` (30/min) · `webhook` (100/min) · `cron` (10/min).
- **Every one of the 39 API route files** now calls `checkRateLimit()` — public/unauthenticated routes (waitlist, universities, the 4 webhooks, cron) are keyed by IP (via `getClientIp()`), ahead of any signature/secret verification (defense-in-depth; the limiter never touches the request body, so it doesn't interfere with webhook signature checks that need the raw body). Authenticated routes are keyed by user id.
- **`zod` added as a new dependency** (frontend workspace only). Every route accepting a JSON body now validates it through a `.strict()` schema (rejects unknown fields, enforces explicit length/range limits) instead of ad-hoc manual type-narrowing. File-upload routes (`files`, `community`) keep FormData parsing manual (Zod doesn't fit multipart) but gained explicit field-length caps and a hard per-upload byte ceiling independent of the plan-based storage quota. `ai/chat`'s existing manual message-array sanitization was left as-is — it already met the bar.
- **Key-handling audit**: grepped all source for hardcoded secrets — none found (the only hardcoded values are Clerk `pk_test_*` publishable keys in the native app configs, safe-by-design to embed). Fixed one stale template: `frontend/.env.example` still had `ADMIN_SECRET` (removed scheme) instead of `ADMIN_EMAILS`.
- Verified: `tsc --noEmit`, `npm run lint`, `npm run build` all clean; `grep -L` confirms zero routes missing rate limiting. Commit `26645b0`.

## To-do

- ⬜ Register `CLERK_WEBHOOK_SECRET` (prod webhook).
- ⬜ Stripe: live keys + webhook registration → go-live.
- ⬜ Razorpay + WhatsApp: keys + webhooks (after approvals).
- ⬜ Resend: key + `CRON_SECRET` + `vercel.json` cron entry.

## Watch-outs

- All providers are written to **guard/no-op** until keys exist (routes return 503 "not configured"). Keep that pattern for anything new.
