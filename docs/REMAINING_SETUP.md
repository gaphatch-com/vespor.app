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

## 🔧 Remaining — Vercel `scholr` project (needs dashboard access)

The `scholr` project (`prj_0WTbRE3pvh0SDejkCvpk45bdySF0`) posts the failing
**"Vercel"** check on every PR. Root cause: its **Framework Preset is set to
`services`**, so the build dies immediately with:

> Project framework is set to "services", but no services are declared.

The separate `frontend` project (`prj_L8TDomppPojAvWxtKXqAsh9FVvJA`) is
correctly configured (`nextjs`) and serves the live site.

### 1. Fix project settings — Settings → General
- [ ] **Framework Preset:** `Services` → **`Next.js`**
- [ ] **Root Directory:** `./` → **`frontend`** (keep "Include files outside the
      root directory" on — the monorepo shares deps at the repo root)

### 2. Add environment variables — Settings → Environment Variables
Scope each to **Preview + Production**. `NEXT_PUBLIC_*` keys must exist at
**build time** (they're inlined into the client bundle), so they specifically
need to be present for the **Preview** environment.

Canonical list lives in `.env.example`. Groups:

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
