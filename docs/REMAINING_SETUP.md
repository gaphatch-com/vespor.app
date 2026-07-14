# Remaining Setup & Follow-ups

Outstanding items from the CI / deploy hardening pass. Done items are in git
(`main`); the rest need your Vercel dashboard access or a follow-up change.

Last updated: 2026-07-02

---

## ✅ Done (merged to `main`)

- **#25** — File-upload subject ownership check (security). A file can only be
  attached to a subject the uploader owns (`src/app/api/files/route.ts`).
- **#26** — gitleaks workflow permissions. Added `contents: read` +
  `pull-requests: read` so the "Scan for committed secrets" check runs instead
  of failing with a 403. Verified passing.
- **#27** — Documented `CRON_SECRET` in the three `.env.example` templates.

---

## ✅ Fixed 2026-07-03 — Vercel `scholr` project (via API)

The `scholr` project (`prj_0WTbRE3pvh0SDejkCvpk45bdySF0`) is now the
**canonical deployment**: Git auto-deploys `main` to
**https://scholr-phi-opal.vercel.app**.

### 1. Project settings — done
- [x] **Framework Preset:** `Services` → **`Next.js`**
- [x] **Root Directory:** `./` → **`frontend`** ("Include files outside the
      root directory" left on — the monorepo shares deps at the repo root)

### 2. Environment variables — partially done
Copied to **Preview + Production** on 2026-07-03: Core group, Clerk group
(except `CLERK_WEBHOOK_SECRET` — register the webhook in Clerk first),
`DEEPSEEK_API_KEY` (AI; NVIDIA retired), `ADMIN_EMAILS` (Clerk admin allowlist;
replaced `ADMIN_SECRET`), and `NEXT_PUBLIC_WAITLIST_MODE=true`.

Still missing (add when those services are connected): Stripe, Razorpay,
WhatsApp, Resend, Monitoring, `CRON_SECRET`, `CLERK_WEBHOOK_SECRET`.

### 3. Follow-up
- [x] **Deleted the old `frontend` project** (Jul 4) — it served a stale,
      manually-deployed build at frontend-ashen-nu-40.vercel.app (now 404).
      `scholr` (scholr-phi-opal.vercel.app, Git auto-deploy from `main`) is the
      only project.

`NEXT_PUBLIC_*` keys must exist at **build time** (they're inlined into the
client bundle). Canonical list lives in `.env.example`. Groups:

- **Core:** `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`,
  `DATABASE_URL`, `DIRECT_URL`
- **Clerk:** `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`,
  `CLERK_WEBHOOK_SECRET`, `NEXT_PUBLIC_CLERK_SIGN_IN_URL`,
  `NEXT_PUBLIC_CLERK_SIGN_UP_URL`, `NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL`,
  `NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL`
- **AI:** `ANTHROPIC_API_KEY`
- **Stripe:** `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`,
  `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_YEARLY`
- **Razorpay:** `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`,
  `RAZORPAY_WEBHOOK_SECRET`, `RAZORPAY_PLAN_MONTHLY`, `RAZORPAY_PLAN_YEARLY`,
  `NEXT_PUBLIC_RAZORPAY_KEY_ID`
- **WhatsApp:** `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`,
  `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`
- **Resend:** `RESEND_API_KEY`, `EMAIL_FROM`
- **Monitoring:** `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`,
  `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST`
- **Cron:** `CRON_SECRET`
- **Admin:** `ADMIN_SECRET` (founder dashboard at `/admin`; long random string)
- **Waitlist:** `NEXT_PUBLIC_WAITLIST_MODE` (`true` pre-launch; flip to `false` at launch to restore sign-up CTAs)

### 3. Redeploy & verify
- [ ] Deployments tab → latest → **⋯ → Redeploy** (uncheck build cache)
- [ ] Ping Claude to trigger/watch a fresh deployment and confirm it goes green

> **Alternative:** if the `frontend` project already deploys PRs correctly, you
> could instead **disconnect/delete the `scholr` project** to remove the
> redundancy and stop the failing check. Pick one — don't keep both.

---

## 🔍 Remaining — other CI checks (unverified, worth a look)

These were already red on `main` before this pass (e.g. on PR #24) and were
**not** diagnosed here:

- [ ] **Lint, type-check, validate & build** — failing in CI, though
      `tsc --noEmit` passes locally across all workspaces. Likely an
      env/step/config difference in the workflow. Needs the CI log read.
- [ ] **Analyze (javascript-typescript)** (CodeQL) — failing; check the run log.
- [ ] **Dependency audit (report-only)** — report-only, non-blocking; review
      whatever it surfaces but it won't gate merges.
