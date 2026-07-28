# Launch Checklist (Go / No-Go)

The specific gates that must be green to ship — distinct from the general [`TASKS.md`](./TASKS.md) board. A red **blocking** gate = no launch. Complements the fuller `../lifecycle/03-before-launch/LAUNCH_READINESS_CHECKLIST.md`.

**Legend:** ✅ Done · 🟡 In progress / partial · ⬜ Open · 🚫 Blocking (must be ✅ to ship)
_Last updated: 2026-07-28._

> **Changes since 2026-07-14:** The **v1-rethink port** landed and deployed (2026-07-27) — marks/GPA, session-backed attendance, digest v2, ⌘K; schema is now 59 tables, migrations applied and seeded on prod. **Onboarding was rewritten to 9 steps and now provisions the account** (2026-07-28) — **merged as `8ecb48e`**, but still **not deployed** (`main` is four merges ahead of prod), and it cannot be exercised by a real student while the launch gate is up (**#158**). The two launch switches are now listed **separately** under Beta V1 below, because flipping one without the other breaks the funnel (RISK-18).

---

## 🏁 MVP — 2026-07-06 (Engineering)

**Product**
- ✅ Core flows work on prod: auth → onboarding → subjects → notes → files → tasks → attendance
- ✅ AI study tools generate on prod (DeepSeek)
- ✅ Mobile-responsive (web/PWA) — sideways-scroll + iOS status-bar issues fixed 2026-07-14
- ✅ **Full authenticated E2E re-run — 10/10 on prod (Jul 6), AI live**

**Infra / auth**
- ✅ Live on **vespor.app** (dev Clerk instance — fine for MVP and confirmed working on the prod domain; ~100-user cap + "Development mode" badge are the only limits)
- ✅ **Sign-in works** — the blank-widget bug (broken CSP `'strict-dynamic' 'nonce-'`) was fixed 2026-07-14; ClerkJS + Google logo load
- ↪ Production Clerk instance + `CLERK_WEBHOOK_SECRET` → **Beta** (for scale + removing the dev badge; NOT required for sign-in to function)
- ✅ Supabase live (59 tables + RLS on all + storage; 6 system grade scales). Universities are **no longer seeded** — students type their college and the row is created on first use (DEC-037); the original 65 rows are still in production pending a call on deleting them (**#157**).
- ✅ Admin dashboard secured (Clerk allowlist)

**Quality / security**
- ✅ Security review clean · code review clean
- ✅ No open 🔴 Blocker bugs ([`BUGS.md`](./BUGS.md))
- ✅ CI green on `main` (build + secret-scan + audit; CodeQL is a GHAS-plan limitation, non-blocking)

**Go-to-market**
- ⬜ Demo video + one-pager
- 🟡 Waitlist vs open sign-up — **currently in waitlist mode** (`NEXT_PUBLIC_WAITLIST_MODE` ≠ `false`, CTAs → `/waitlist`); flip to `false` to open direct sign-up at launch. ⚠️ **This is only one of two switches** — see the Beta V1 pair below.
- ✅ Landing + pricing **fully redesigned & live**; also `/features`, `/news`, `/privacy`, `/terms`, `/contact`

**MVP go/no-go:** ✅ **Live and working** on `vespor.app` (dev Clerk). Only the two go-to-market items (demo, final waitlist decision) are open — neither blocks the app.

---

## 🚀 Beta V1 — 2026-08-01 (Engineering + Medical)

**Everything in MVP, plus:**
- ⬜ **Production Clerk instance** (`pk_live`/`sk_live`, `CLERK_WEBHOOK_SECRET`) 🚫 for scale — removes the dev badge + raises the user cap. (Sign-in already works on the dev instance, so this is about scale, not function.) Guide: `docs/CLERK_PRODUCTION_SETUP.md` (note: its "why" section is stale — the blank sign-in was CSP, not the dev instance).
- ⬜ Razorpay live (approval + keys + webhook) 🚫 for paid — **slow approval, start now**
- ⬜ WhatsApp bot live (Meta approval + keys) 🚫 for the ⭐ feature — **slow approval, start now**
- ⬜ Resend emails (key + domain + `CRON_SECRET`)
- ⬜ Sentry + PostHog (DSNs/keys)
- ⬜ Medical-mode content polish
- ⬜ Perf: Lighthouse ≥ 85 · cross-browser QA
- ✅ Production domain — `vespor.app` is the only domain (the `vespor.ed.co` plan was dropped 2026-07-14; no separate custom domain needed)
- 🟡 Legal: Privacy Policy + ToS **drafted in-app** (`/privacy`, `/terms`) — still need **lawyer review**
- ⬜ Beachhead college/city chosen
- 🟡 **App/dashboard redesign** — started (calm elevation, 9/14 student pages on the shared shell + `PageHeader`); finish per `docs/APP_REDESIGN_PLAN.md`
- ⬜ **Rotate the dev Clerk `sk_test`** (exposed in chat 2026-07-14) before/at Beta — Clerk dashboard → roll → update Vercel + local `.env.local`
- ✅ **PR #156 merged** (`8ecb48e`) — the 9-step onboarding rewrite that provisions the account (Semester + Subjects + ClassSlots) is on `main`.
- ⬜ **Deploy `main` to production** 🚫 — `main` is **four merges ahead of prod** (`8ecb48e` onboarding, `c48f6df` deps, `1309477` deps, `c06644f` cleanup). Git auto-deploy does not fire on this project, so none of it is live: run `vercel deploy --prod`. Nothing else on this checklist can be verified against production until this happens.
- ⬜ **Confirm `DEEPSEEK_MODEL` is set in Vercel** — `deepseek-chat` was deprecated 2026-07-24 (BUG-041). The code default is now the live model, so a deploy fixes it either way, but check what production actually has rather than assuming.

**The two launch switches — both must flip, in this order** (RISK-18; flipping one alone breaks the funnel):

- ⬜ **1. Lift or widen the launch gate** (`ADMIN_EMAILS`, issue **#158**) 🚫 — `middleware.ts` redirects every signed-in user who isn't an admin to `/launching-soon`, so **onboarding is unreachable in production today** and has never been walked there by a real account.
- ⬜ **2. Set `NEXT_PUBLIC_WAITLIST_MODE=false`** 🚫 — swaps every sign-up CTA back from `/waitlist` to direct sign-up.
- ⚠️ Both are env vars: neither takes effect on an existing build without `vercel deploy --prod`. Verify onboarding end-to-end on prod with a non-admin account **between** step 1 and step 2.

**Beta go/no-go:** full product live; all 🚫 green.

---

## Day-of runbook
See `../lifecycle/04-during-launch/LAUNCH_DAY_RUNBOOK.md` for the hour-by-hour launch-day plan, comms, and rollback.
