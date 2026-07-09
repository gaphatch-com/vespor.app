# Area — Backend

Next.js API route handlers (`frontend/src/app/api`) + libs (`frontend/src/lib`). No separate server — the Express `backend/` workspace is a scaffold; the app runs on API routes.

_Last updated: 2026-07-10._

---

## Built (current state)

- **~30 API routes:** `user/me` · `onboarding/complete` · `subjects` · `notes` · `files` · `tasks` · `attendance` · `ai/{chat,explain,mindmap,flashcards,quiz,usage}` · `community` (+ `download`) · `billing/{stripe,razorpay}` · webhooks · `whatsapp` · `waitlist` · `admin/waitlist/export` · `cron`.
- **Libs:** `api-auth` (`getOrCreateCurrentUser`, `getCurrentStream`) · `prisma` · `plan-gate` · `ai-rate-limit` · `admin-auth` · `bunk-calculator` · `stripe` · `razorpay` · `whatsapp` · `email` · `supabase(-server)` · `anthropic` (AI client).
- **Auth pattern:** every mutating route gates on `getOrCreateCurrentUser()` → 401; writes target the caller's own records (no IDOR). Enum inputs allowlist-validated → 400 on bad values.

## Changed this cycle (Jul 3–4)

- `api-auth`: added **`getCurrentStream(userId)`** (#34) — used by the 5 AI routes.
- **`PATCH /api/user/me`**: new — allowlist-validated `stream` upsert (backfill path) (#34/#38).
- `onboarding/complete`: validates + persists `stream` (#38).
- `community` GET: `?stream=` filter (OTHER matches legacy null); POST: **stamps `stream`** from uploader profile at upload (#36).
- `admin-auth`: rewritten from password/cookie to **Clerk email allowlist** (`ADMIN_EMAILS`, verified-email check) (#39); deleted `api/admin/{login,logout}`.
- AI client (`anthropic.ts`): provider **NVIDIA → Groq**; added **45s `AbortSignal` timeout** (#42) + **upstream-error logging** (#41).

## Changed Jul 9 — perf pass (`6d8ef9a`)

- **`Cache-Control` headers** on every GET route (`private, max-age=30, stale-while-revalidate=60`; `user/me` gets 120s) — browsers, WebViews, and `URLSession` all respect these.
- **`api-auth`**: new in-memory **auth cache** (5-min TTL, clerkId→userId) — skips the DB user lookup on ~95%+ of calls, ~50ms saved per request.
- **New `GET /api/attendance/summary`** — batch endpoint returning attendance % + bunk stats for every subject in one round-trip (was N+1, one call per subject row, hit by both native apps).
- 2026-07-10: fixed a bug in that endpoint — one of the "3 parallel" `Promise.all` queries was a dead `attendanceSetting.findMany({ subjectId: { in: [] } })` that always returned nothing, while the real settings query ran again sequentially afterward. Fixed to fetch subjects first, then records + the real settings query together.

## To-do

- ⬜ Register `CLERK_WEBHOOK_SECRET` (prod webhook).
- ⬜ Stripe: live keys + webhook registration → go-live.
- ⬜ Razorpay + WhatsApp: keys + webhooks (after approvals).
- ⬜ Resend: key + `CRON_SECRET` + `vercel.json` cron entry.

## Watch-outs

- All providers are written to **guard/no-op** until keys exist (routes return 503 "not configured"). Keep that pattern for anything new.
