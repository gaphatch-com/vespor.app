# Service keys — connection runbook

**Status:** none of the six connected · **Audited against code 2026-07-21**
**Blocker class:** all six need accounts/approvals no agent can obtain. Claude can
set the env vars and verify, once the values exist.

Ordered by **lead time**, not by importance. WhatsApp and Razorpay involve
third-party review that takes days — start those first, even though Sentry and
PostHog are the ones you could finish in ten minutes.

---

## 0. What the audit found (read this before setting anything)

The claim in `CLAUDE.md` — "code for all of these is built and guarded/no-op
until keys land" — was verified, not assumed:

- **All four webhook routes verify signatures unconditionally and fail closed.**
  Telegram, WhatsApp, Stripe and Razorpay each reject with 401/403 when the
  signature or secret is absent or wrong. Constant-time comparison in all four.
  There is no `if (configured && !verified)` bypass anywhere.
- **Both checkout routes handle half-configuration gracefully.** Set
  `STRIPE_SECRET_KEY` but forget `STRIPE_PRICE_MONTHLY` and you get a clean
  `503 {"error":"No price configured for monthly"}`, not a crash.
- **Payments are redirect-based hosted checkout.** Both routes return `{ url }`
  and the client does `window.location.href`. There is **no client-side payment
  SDK**, so no publishable key is needed for either provider. Two vestigial
  entries (`STRIPE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_RAZORPAY_KEY_ID`) have been
  removed from `.env.example` — they were never read by anything, and would have
  sent you hunting for where to paste a key that has no home.

`.env.example` is now exactly in sync with what the code reads.

## 1. WhatsApp Cloud API — **start first, slowest approval**

Meta business verification plus phone-number review; budget days, not hours.
Pro-only channel (Telegram is the universal one), so it does not block launch —
but it blocks the Pro feature set, so start it now.

```
WHATSAPP_ACCESS_TOKEN      # permanent token (System User, not the 24h test one)
WHATSAPP_PHONE_NUMBER_ID
WHATSAPP_VERIFY_TOKEN      # you invent this; echoed on the webhook GET handshake
WHATSAPP_APP_SECRET        # App Dashboard → Settings → Basic; signs payloads
```

Webhook: `https://vespor.app/api/webhooks/whatsapp`. The GET handshake compares
`hub.verify_token` against `WHATSAPP_VERIFY_TOKEN`; POST payloads are HMAC-checked
against `WHATSAPP_APP_SECRET`. **Without `WHATSAPP_APP_SECRET` every webhook 401s
by design** — the bot will look dead rather than insecure. That is intentional.

## 2. Razorpay — **second slowest; needs a registered business**

KYC on an Indian entity. Primary processor for the ₹99/mo India-first product.

```
RAZORPAY_KEY_ID          RAZORPAY_KEY_SECRET
RAZORPAY_WEBHOOK_SECRET  RAZORPAY_PLAN_MONTHLY   RAZORPAY_PLAN_YEARLY
```

Create two **Plans** (₹99 monthly, ₹799 yearly) in the dashboard and paste their
IDs. Webhook: `https://vespor.app/api/webhooks/razorpay`, subscribe to the
subscription lifecycle events. Checkout redirects to Razorpay's hosted
`subscription.short_url` — nothing to embed.

## 3. Stripe — fast to open, needed for non-India cards

```
STRIPE_SECRET_KEY  STRIPE_WEBHOOK_SECRET  STRIPE_PRICE_MONTHLY  STRIPE_PRICE_YEARLY
```

Two Prices on one Product. Webhook: `https://vespor.app/api/webhooks/stripe`.
`STRIPE_WEBHOOK_SECRET` comes from the endpoint you create, **not** the API keys
page — mixing these up is the usual first failure.

`plan-actions.tsx` tries **Razorpay first, then Stripe**, then falls back to the
pricing page. So Stripe alone is a working configuration, and Razorpay alone is
too.

## 4. Resend — email, minutes plus DNS propagation

```
RESEND_API_KEY   EMAIL_FROM   # optional; defaults to "Vespor <hello@vespor.app>"
```

Needs SPF/DKIM records on `vespor.app`. If you are already adding Clerk's DNS
records (see `CLERK_PRODUCTION_SETUP.md`), do both in one sitting.

## 5. Sentry — ten minutes

```
NEXT_PUBLIC_SENTRY_DSN   SENTRY_AUTH_TOKEN   # token is build-time sourcemaps only
```

## 6. PostHog — ten minutes

```
NEXT_PUBLIC_POSTHOG_KEY   NEXT_PUBLIC_POSTHOG_HOST   # defaults to us.i.posthog.com
```

`NEXT_PUBLIC_VERCEL_ENV` is set by Vercel automatically and keeps preview traffic
out of production analytics. Nothing to configure.

---

## Setting them (Claude can run this once values exist)

```bash
npx vercel env add STRIPE_SECRET_KEY production
# …repeat per var, then redeploy — env changes do not apply to an existing build:
npx vercel deploy --prod
```

## Verifying

Each service has an `xConfigured()` guard, so an unconfigured route returns
**503**, never a 500. After adding keys, the same route should stop returning 503.

```bash
# should be 503 before keys, not 503 after
curl -s -o /dev/null -w '%{http_code}\n' -X POST https://vespor.app/api/billing/stripe/checkout
```

Webhooks are best verified from each provider's dashboard "send test event" —
a 401 there means the signing secret is wrong, a 200 means it is right.

## Two traps

1. **Env changes need a redeploy.** Vercel does not retro-apply them to the
   running build. Every "I set the key and nothing happened" starts here.
2. **Webhook secrets are per-endpoint, not per-account** (Stripe and Razorpay
   both). Recreating an endpoint issues a new secret and silently breaks the old
   one — the same failure mode called out for Clerk in
   `CLERK_PRODUCTION_SETUP.md §3.3`.
