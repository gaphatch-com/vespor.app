# Vespor — Production Roadmap

> **Purpose.** The sequenced path from *today's locked-down beta* to a **production-ready Beta V1** you can safely open to real users. This is the go-live readiness roadmap — the "what's left and in what order" — distinct from `BUILD_PLAN.md` (build-from-scratch) and `GO_TO_MARKET.md` / `LAUNCH_ROADMAP.md` (audience & timing).
>
> **As of:** 2026-07-14 · **Target:** Beta V1 — **2026-08-01** (~18 days) · **Live:** https://vespor.app (`main` == prod, manual `vercel deploy --prod`).

**Status legend:** ✅ done · 🟡 in progress · ⛔ blocked / needs external action · ⬜ not started

---

## Snapshot — where we are today

- ✅ App live on vespor.app; all core student surfaces built (dashboard, subjects, notes, files, tasks, attendance+bunk, AI suite, community, admin).
- ✅ **AI working** — DeepSeek (`deepseek-v4-flash`, thinking-mode disabled) wired + verified; global **100M-token (~$1–2) cost cap** live across all users.
- ✅ **Access locked to 2 admins** — Clerk allowlist (`devc.nisham@`, `affaanahmed004@`) + `ADMIN_EMAILS` launch gate. No outside signups possible.
- 🟡 **Auth is the critical blocker** — prod runs a Clerk **dev** instance; server-side session fails on the custom domain, so `/dashboard` 404s for everyone. Nothing else can be user-tested until this is fixed.
- ⛔ Payments, email, messaging, observability — all code-complete but **keyless / not connected**.

---

## P1 — Auth to production ⛔ **(CRITICAL PATH — nothing ships to users before this)**

The dev Clerk instance authenticates client-side but the middleware sees signed-out on vespor.app → every protected route 404s. Fix = a Clerk **production** instance. Full steps in `CLERK_PRODUCTION_SETUP.md` (being rewritten to reflect this true cause).

| # | Task | Owner | Status |
|---|------|-------|--------|
| 1 | Create Clerk **Production** instance, domain `vespor.app` | Founder (dashboard) | ⬜ |
| 2 | Add Clerk CNAMEs at DNS host (3rd-party NS, not Vercel) → **Verified** | Founder (DNS) | ⬜ |
| 3 | Enable **Google (custom Google Cloud creds)** + **Email/password** | Founder | ⬜ |
| 4 | Swap `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` + `CLERK_SECRET_KEY` (`pk_live`/`sk_live`) in Vercel | Claude | ⬜ |
| 5 | Re-apply allowlist restriction (2 emails) on prod instance | Claude | ⬜ |
| 6 | Deploy + verify `/dashboard` returns 200 for an admin | Claude | ⬜ |

**Note:** prod instance starts with an empty user table — everyone re-signs-up. Allowlisting is by email, so it carries over.

---

## P2 — Monetization live ⛔

Student Pro is ₹99/mo. Razorpay is the India-primary rail; Stripe for international/cards. Both handlers + webhook signature verification are built (`api/webhooks/{stripe,razorpay}`), keyless today.

| Task | Owner | Status |
|------|-------|--------|
| Razorpay account + KYC (**slow — start now**), keys → Vercel | Founder | ⬜ |
| Stripe account, product "Vespor Student Pro", keys → Vercel | Founder | ⬜ |
| Wire webhook secrets; verify signature + replay protection | Claude | ⬜ |
| End-to-end test: upgrade → Pro entitlements unlock → cancel | Claude/QA | ⬜ |

---

## P3 — Comms & lifecycle ⛔

| Task | Owner | Status |
|------|-------|--------|
| **Resend** — verify `mail.vespor.app`; `EMAIL_FROM=hello@vespor.app` already set, silently failing until verified | Founder | ⬜ |
| Telegram bot token (+ run `scripts/setup-telegram-webhook.sh`) | Founder | ⬜ |
| WhatsApp Cloud API (Pro channel; **slow approval — start now**) | Founder | ⬜ |

---

## P4 — Observability & ops ⬜

| Task | Owner | Status |
|------|-------|--------|
| Sentry DSN → Vercel (error tracking) | Founder | ⬜ |
| PostHog key → Vercel (product analytics — needed to measure launch) | Founder | ⬜ |
| **Reconnect Vercel GitHub App** to `gaphatch-com` (auto-deploy broken; every deploy is manual today) | Founder | ⛔ |

---

## P5 — Hardening & compliance ⬜

| Task | Owner | Status |
|------|-------|--------|
| Adversarial review (`/code-review high\|ultra` + `/security-review`) — focus: auth gaps, IDOR, webhook sig, `NEXT_PUBLIC_` leaks, AI rate-limit bypass | Claude | ⬜ |
| **Lawyer review** of `/privacy` `/terms` `/refund` before public launch | Founder | ⬜ |
| Rotate the DeepSeek key (pasted in chat) + dev `sk_test` (pasted earlier) | Founder | ⬜ |
| Supabase: confirm RLS on all tables, backups/PITR, `scholr-*` → `vespor-*` cosmetic renames | Claude/Founder | ⬜ |

---

## P6 — GA cutover (Beta V1) ⬜

| Task | Owner | Status |
|------|-------|--------|
| Flip `NEXT_PUBLIC_WAITLIST_MODE=false` (restores signup CTAs) | Claude | ⬜ |
| Remove the `ADMIN_EMAILS`-only launch gate + Clerk allowlist restriction (open signups) | Claude | ⬜ |
| Onboard waitlist cohort (see `LAUNCH_ROADMAP.md`) | Founder | ⬜ |
| Smoke-test full journey on prod: signup → onboarding → each surface → Pro upgrade | QA | ⬜ |

---

## Critical path (do in this order)

**P1 (Clerk) → P5 security/legal + P2 payments (parallel) → P4 analytics → P6 cutover.**
Start the **slow external approvals now** (Razorpay KYC, WhatsApp, Resend domain, Clerk DNS) — they gate everything and can't be rushed on launch week.

**Cross-refs:** `CLERK_PRODUCTION_SETUP.md` · `KEYS_NEEDED.md` · `REMAINING_SETUP.md` · `BUILD_PLAN.md §5` (service setup) · `LAUNCH_ROADMAP.md` (audience/timing).
