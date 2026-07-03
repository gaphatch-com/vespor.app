# Area — Backend

Next.js API route handlers (`frontend/src/app/api`) + libs (`frontend/src/lib`). No separate server — the Express `backend/` workspace is a scaffold; the app runs on API routes.

_Last updated: 2026-07-04._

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

## To-do

- ⬜ Register `CLERK_WEBHOOK_SECRET` (prod webhook).
- ⬜ Stripe: live keys + webhook registration → go-live.
- ⬜ Razorpay + WhatsApp: keys + webhooks (after approvals).
- ⬜ Resend: key + `CRON_SECRET` + `vercel.json` cron entry.

## Watch-outs

- All providers are written to **guard/no-op** until keys exist (routes return 503 "not configured"). Keep that pattern for anything new.
