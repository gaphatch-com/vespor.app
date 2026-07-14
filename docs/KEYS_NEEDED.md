# 🔑 Keys Needed — Vespor

Running checklist of credentials to hand Claude to unblock the build. Setup
walkthroughs are in [`BUILD_PLAN.md §5`](./BUILD_PLAN.md#5-service-setup-guide-click-by-click-in-the-order-youll-need-them).

> **How to hand them over safely:** paste the values in chat, or type
> `! open -e .env.local` (or `! code .env.local`) to fill them in yourself.
> `.env.local` is gitignored — secrets are never committed. Template lives in
> [`.env.example`](../.env.example).

_Last updated: Jun 28, 2026 — paused after Days 2–3 written offline._

---

## 🔴 Tier 1 — Unblocks Days 2 & 3 right now (get these first)

**Supabase (finishes Day 2 — the schema migration)**

Create project `scholr-beta`, region `ap-south-1` (Mumbai), Free tier → BUILD_PLAN §5.1. Then give me:

```
┌───────────────────────────────┬───────────────────────────────────────────────────────────────┐
│              Key              │                       Where to find it                        │
├───────────────────────────────┼───────────────────────────────────────────────────────────────┤
│ NEXT_PUBLIC_SUPABASE_URL      │ Settings → API → Project URL                                  │
├───────────────────────────────┼───────────────────────────────────────────────────────────────┤
│ NEXT_PUBLIC_SUPABASE_ANON_KEY │ Settings → API → anon public key                              │
├───────────────────────────────┼───────────────────────────────────────────────────────────────┤
│ SUPABASE_SERVICE_ROLE_KEY     │ Settings → API → service_role key                             │
├───────────────────────────────┼───────────────────────────────────────────────────────────────┤
│ DATABASE_URL                  │ Settings → Database → Connection string → Pooling (port 6543) │
├───────────────────────────────┼───────────────────────────────────────────────────────────────┤
│ DIRECT_URL                    │ Settings → Database → Connection string → Direct (port 5432)  │
└───────────────────────────────┴───────────────────────────────────────────────────────────────┘
```

▎ For the two connection strings, swap your DB password into the `[YOUR-PASSWORD]` placeholder before sending.

**Clerk (verifies Day 3 — the sign-in flow)**

Create app `Vespor`, enable Email + Google → BUILD_PLAN §5.2. Then give me:

```
┌───────────────────────────────────┬────────────────────────────────────────┐
│                Key                │            Where to find it            │
├───────────────────────────────────┼────────────────────────────────────────┤
│ NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY │ API Keys → Publishable key (pk_test_…) │
├───────────────────────────────────┼────────────────────────────────────────┤
│ CLERK_SECRET_KEY                  │ API Keys → Secret key (sk_test_…)      │
└───────────────────────────────────┴────────────────────────────────────────┘
```

(Clerk is instant — no approval wait.)

---

## 🟡 Tier 2 — Comes a bit later, but needs a Vercel deploy first

```
┌────────────────────────────────┬──────────────────────────────────┬──────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│              Key               │               When               │                                                   Note                                                   │
├────────────────────────────────┼──────────────────────────────────┼──────────────────────────────────────────────────────────────────────────────────────────────────────────┤
│ CLERK_WEBHOOK_SECRET (whsec_…) │ After first Vercel deploy (D6–7) │ Needs a public URL to register the webhook endpoint. This is what makes the Clerk→DB sync actually fire.  │
└────────────────────────────────┴──────────────────────────────────┴──────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

Register in Clerk → Webhooks, endpoint `/api/webhooks/clerk`, events `user.created`, `user.updated`, `user.deleted`.

---

## ⏰ Tier 3 — Slow approvals: start the applications now, keys come later

These don't block current work, but their approval takes days and they block Sprint 4. Worth starting the accounts even while paused:

```
┌───────────────────────────┬───────────────────────────────────────────────────────┬─────────────────────────────────────────────────────────────────────────────────────────────┐
│          Service          │                      Action now                       │                                        Keys (later)                                         │
├───────────────────────────┼───────────────────────────────────────────────────────┼─────────────────────────────────────────────────────────────────────────────────────────────┤
│ WhatsApp Cloud API (§5.5) │ Create Meta Business app, begin business verification │ WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_VERIFY_TOKEN, WHATSAPP_APP_SECRET  │
├───────────────────────────┼───────────────────────────────────────────────────────┼─────────────────────────────────────────────────────────────────────────────────────────────┤
│ Razorpay (§5.6)           │ Sign up, start KYC                                    │ RAZORPAY_KEY_ID/SECRET/WEBHOOK_SECRET, plan IDs, NEXT_PUBLIC_RAZORPAY_KEY_ID                 │
└───────────────────────────┴───────────────────────────────────────────────────────┴─────────────────────────────────────────────────────────────────────────────────────────────┘
```

> **Messaging (updated 2026-07-14):** the bot now has two channels. **Telegram is the universal channel** (free + Pro) — create a bot with **@BotFather**, then set `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_BOT_USERNAME` (and `db:push` to create the `telegram_accounts` table). **WhatsApp is Pro-only** and still needs Meta business verification + the `WHATSAPP_*` keys above.
>
> **AI (updated 2026-07-14):** the provider is **DeepSeek** (`deepseek-chat`, OpenAI-compatible) — get a `DEEPSEEK_API_KEY` from platform.deepseek.com (replaces the earlier Groq `DEEPSEEK_API_KEY`).

---

## ⚪ Tier 4 — Not needed until their sprint (ignore for now)

- Anthropic `ANTHROPIC_API_KEY` — Sprint 3
- Stripe keys + price IDs — Sprint 4
- Resend `RESEND_API_KEY` — Sprint 5
- Sentry / PostHog DSN + keys — Sprint 5

---

**To resume:** just paste me the Tier 1 values (Supabase 5 + Clerk 2). I'll drop them
into `.env.local`, then run `db:migrate` → RLS → storage → seed → verify 44 tables in
Studio (closes D2), and we can test the sign-in flow (closes the local half of D3).
