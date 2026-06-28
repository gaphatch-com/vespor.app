# 🔑 Keys Needed — Scholr

Running checklist of credentials to hand Claude to unblock the build. Setup
walkthroughs are in [`BUILD_PLAN.md §5`](./BUILD_PLAN.md#5-service-setup-guide-click-by-click-in-the-order-youll-need-them).

> **How to hand them over safely:** paste the values in chat, or put them in
> `.env.local` yourself (`! open -e .env.local`). `.env.local` is gitignored — secrets
> are never committed. Template lives in [`.env.example`](../.env.example).

_Last updated: Jun 28, 2026 — paused after Days 2–3 written offline._

---

## 🔴 Tier 1 — Unblocks Days 2 & 3 right now (get these first)

### Supabase — finishes Day 2 (schema migration)
Create project `scholr-beta`, region `ap-south-1` (Mumbai), Free tier — see §5.1.

- [ ] `NEXT_PUBLIC_SUPABASE_URL` — Settings → API → Project URL
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Settings → API → anon public key
- [ ] `SUPABASE_SERVICE_ROLE_KEY` — Settings → API → service_role key
- [ ] `DATABASE_URL` — Settings → Database → Connection string → **Pooling** (port 6543)
- [ ] `DIRECT_URL` — Settings → Database → Connection string → **Direct** (port 5432)

> For both connection strings, swap your DB password into the `[YOUR-PASSWORD]` placeholder before sending.

**Once received, Claude runs:** `db:migrate` (creates 44 tables + pgvector) → apply
`prisma/rls.sql` + `prisma/storage.sql` (`scholr-files` bucket) → `db:seed` (20
universities) → verify all 44 tables in Prisma Studio. ✅ closes Day 2.

### Clerk — verifies Day 3 (sign-in flow)
Create app `Scholr`, enable **Email + Google** — see §5.2. (Instant, no approval.)

- [ ] `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` — API Keys → Publishable key (`pk_test_…`)
- [ ] `CLERK_SECRET_KEY` — API Keys → Secret key (`sk_test_…`)

**Once received:** sign-in/sign-up pages go live; can test the auth flow locally.

---

## 🟡 Tier 2 — Needs a Vercel deploy first (around Day 6–7)

- [ ] `CLERK_WEBHOOK_SECRET` (`whsec_…`) — needs a public URL to register the webhook
      endpoint (`/api/webhooks/clerk`). This is what makes the Clerk → Supabase user
      sync actually fire. Add Endpoint in Clerk → Webhooks, events
      `user.created`, `user.updated`, `user.deleted`.

---

## ⏰ Tier 3 — Slow approvals: START THE APPLICATIONS NOW (keys come later)

These don't block current work but approval takes **days** and they block Sprint 4.

### WhatsApp Cloud API (Meta) — §5.5
- [ ] Start: Meta Business app + business verification
- [ ] `WHATSAPP_ACCESS_TOKEN`
- [ ] `WHATSAPP_PHONE_NUMBER_ID`
- [ ] `WHATSAPP_VERIFY_TOKEN` (you invent this string)
- [ ] `WHATSAPP_APP_SECRET`

### Razorpay — §5.6
- [ ] Start: sign up + KYC / business verification
- [ ] `RAZORPAY_KEY_ID` (`rzp_test_…`)
- [ ] `RAZORPAY_KEY_SECRET`
- [ ] `RAZORPAY_WEBHOOK_SECRET`
- [ ] `RAZORPAY_PLAN_MONTHLY` (₹99/mo plan ID)
- [ ] `RAZORPAY_PLAN_YEARLY` (₹799/yr plan ID)
- [ ] `NEXT_PUBLIC_RAZORPAY_KEY_ID`

---

## ⚪ Tier 4 — Not needed until their sprint

### Anthropic (Claude) — Sprint 3, §5.4
- [ ] `ANTHROPIC_API_KEY` (`sk-ant-…`)

### Stripe — Sprint 4, §5.7
- [ ] `STRIPE_SECRET_KEY` (`sk_test_…`)
- [ ] `STRIPE_PUBLISHABLE_KEY` (`pk_test_…`)
- [ ] `STRIPE_PRICE_MONTHLY`
- [ ] `STRIPE_PRICE_YEARLY`
- [ ] `STRIPE_WEBHOOK_SECRET` (after deploy)

### Resend — Sprint 5, §5.8
- [ ] `RESEND_API_KEY`
- [ ] `EMAIL_FROM` (defaults to `hello@scholr.app`)

### Monitoring — Sprint 5, §5.9
- [ ] `NEXT_PUBLIC_SENTRY_DSN`
- [ ] `SENTRY_AUTH_TOKEN`
- [ ] `NEXT_PUBLIC_POSTHOG_KEY`
- [ ] `NEXT_PUBLIC_POSTHOG_HOST` (defaults to `https://app.posthog.com`)

---

**To resume the build:** hand over **Tier 1** (Supabase 5 + Clerk 2) and Claude
finishes Days 2–3.
