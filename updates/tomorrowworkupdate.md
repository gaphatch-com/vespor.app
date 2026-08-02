# Tomorrow's Work Update

**Planned work for tomorrow** — this file is regenerated daily at **00:00 IST** (see `.github/workflows/rotate-workupdates.yml`). Pulls next steps from [`HANDOFF.md`](../HANDOFF.md) and [`docs/project-space/TASKS.md`](../docs/project-space/TASKS.md). For the complete history, see [`workupdate.md`](../workupdate.md).

---

## 2026-08-03 — Sunday · **Eight days to Beta V1 launch (2026-08-10)**

> **Current state:** `feat/frontend-rebuild` merged to `main`, deployed to production. HEAD `060b24c`. Tree clean. Launch date moved to 2026-08-10 (was 08-01).
>
> **Everything below is still open.** Prioritize by external latency (slow approvals first).

### 1. Production Clerk instance — START FIRST (longest lead time)

**This is the #1 launch blocker and requires founder action.** The current prod instance is `pk_test` (dev). Swapping means every existing dev-instance account becomes unreachable on launch day — plan for account migration.

Prerequisites (founder-only):
- Create Clerk production instance in the Dashboard
- Add DNS records for custom domain (if any)

Then (Claude can script):
- `vercel env rm` the dev keys
- `vercel env add` the prod keys (including `CLERK_WEBHOOK_SECRET`)
- `vercel deploy --prod` and verify on prod
- Redirect post-login users through the sign-up flow again

See `docs/CLERK_PRODUCTION_SETUP.md` §3.1–3.4.

### 2. Sentry + PostHog — ten-minute setup each

Both guarded, code-complete. Just need keys:
- Sentry: create project, get DSN
- PostHog: create org, get API key
- Add to `vercel env`; redeploy

### 3. Payments decision — Stripe / Razorpay / both / none?

- Stripe ✅ ready, keys needed
- Razorpay 🟡 slower KYC (days), keys needed
- `/pricing` sells ₹99/mo Student Pro tier but cannot yet accept payment
- Either processor alone works; Razorpay's KYC does **not** block launching with Stripe

Decision: proceed with Stripe solo, or hold both?

### 4. Signed-in walkthrough — highest technical ROI

**Not verified in a browser yet.** 17 commits passed lint + tsc + build; Clerk's Turnstile blocks headless sign-up.

- Sign in as an admin (existing dev-instance account or new via Backend API token)
- `/dashboard` — mark a class inline; verify the gauge updates without reload
- `/subjects/<id>?tab=attendance` — edit a name; verify hex color migrates to token on save
- `/marks` — add an assessment; verify the total stays null until both internal + external are graded
- `/community` — trigger a 503 on the hook (kill the API mid-request); verify Retry card appears, never "You have nothing"
- Onboarding — answer to step 4, **refresh**, confirm "Picked up where you left off"

### 5. Launch-day switches (defer until Clerk prod + verified)

Two separate flags (don't flip just one):
- `middleware.ts`: remove `/launching-soon` redirect for signed-in non-admins
- `NEXT_PUBLIC_WAITLIST_MODE=false`: flip all 12 public pages' CTAs from `/waitlist` to `/sign-up`

### 6. Waitlist invite delivery

Email is off (Resend keys do not exist). Currently: no delivery mechanism for the ~N waitlist signups.

Options:
- Resend keys land → email invites resume
- Manual bulk CSV export + send via founder's email
- Defer invites to 2026-08-10

### 7. The nine unowned surfaces — still open (RISK-21)

`/expenses`, `/forum`, `/friends`, `/library`, `/placements`, `/resume`, `/schedule`, `/shared-notes`, `/skills`. Their 13 hooks still hand-roll error states (same bug fixed everywhere else, BUG-058…072). Lower priority than launch blockers, but worth fixing before day 1 users hit them.

---

**Launch Checklist:** See `docs/project-space/LAUNCH_CHECKLIST.md` for go/no-go gates.

**Version Checklist:** See `VERSION_CHECKLIST.md` for the ~74 verification boxes per-feature.
