# Launch Checklist (Go / No-Go)

The specific gates that must be green to ship — distinct from the general [`TASKS.md`](./TASKS.md) board. A red **blocking** gate = no launch. Complements the fuller `../lifecycle/03-before-launch/LAUNCH_READINESS_CHECKLIST.md`.

**Legend:** ✅ Done · 🟡 In progress / partial · ⬜ Open · 🚫 Blocking (must be ✅ to ship)
_Last updated: 2026-07-28._

> **⚠️ There is now a second, more granular launch instrument: [`VERSION_CHECKLIST.md`](../../VERSION_CHECKLIST.md) at the repo root.** This file holds the go/no-go *gates*; that one holds ~74 per-feature verification boxes organised by what a student does, plus a §11/§12 v1 scope call (19 features in, 3 out: billing, the bots, the mobile apps). Use both: gates here, walkthrough there.
>
> **⚠️ `main` is ahead of production again.** `c4f4c14` is the live build; the marketing-copy fix (`2431b8c`) and every doc commit after it are on `main` only. Ship with `vercel deploy --prod`.

> **Changes since 2026-07-14:** The **v1-rethink port** landed and deployed (2026-07-27) — marks/GPA, session-backed attendance, digest v2, ⌘K; schema is now 59 tables, migrations applied and seeded on prod. **Onboarding was rewritten to 9 steps and now provisions the account** (2026-07-28) — **merged as `8ecb48e`** and **deployed 2026-07-28** (`c4f4c14`) — but it still cannot be exercised by a real student while the launch gate is up (**#158**). The two launch switches are now listed **separately** under Beta V1 below, because flipping one without the other breaks the funnel (RISK-18).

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
- ↪ **WhatsApp + Telegram bots → v1.1, no longer a Beta V1 gate** (DEC-041, 2026-07-28). Both are code-complete and return 503; Meta Business verification / a public Telegram webhook cannot complete by Aug 1. The public site was corrected the same day so neither is advertised as shipped and neither is a tier perk (BUG-043, `2431b8c`) — **that fix is on `main` and not yet on production.** Start the Meta application anyway; it is the long pole for v1.1.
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
- ✅ **Deployed to production 2026-07-28** (`c4f4c14`, `dpl_4CGWAeb9rsvCtkRXGdcjoLWdnbwN`) — shipped `8ecb48e` onboarding + `c48f6df`/`1309477` deps + `c06644f` cleanup. Verified live: public pages 200, every authed API route 401 unauthenticated, cron 401, protected routes 307 to the Clerk handshake. Git auto-deploy does not fire — future ships need `vercel deploy --prod`.
- ✅ **`DEEPSEEK_MODEL` set to `deepseek-v4-flash`** on production + preview (2026-07-28), recreated as type `encrypted` rather than `sensitive` so its value can actually be verified — `vercel env pull` now returns it. ⚠️ Earlier notes claiming this var was *empty* and that AI had been broken for four days were **wrong**: Vercel `sensitive` vars are unreadable and pull as `""` whatever they contain. What prod was running beforehand is unknown. See the correction on BUG-041 and the rule in DEC-042.
- ✅ **The site no longer sells features that return 503** (2026-07-28, `2431b8c`). The WhatsApp and Telegram bots were advertised across the marketing page, `/features`, `/waitlist` and the footer, and on `/pricing` the Telegram bot was a **Free-tier perk** while both were **Pro perks** — the ₹99/mo upgrade partly sold on a feature that does not exist (BUG-043). Corrected; bots are now "coming next". **Live** — shipped as part of the `526ccd4` deploy (`2431b8c` is an ancestor commit). Recurring control: `VERSION_CHECKLIST.md` §8, walked against the live site before launch (RISK-20).
- ⬜ **Deploy `main`** — `c4f4c14` is live; `2431b8c` and the doc commits after it are not. `vercel deploy --prod`.

**The two launch switches — both must flip, in this order** (RISK-18; flipping one alone breaks the funnel):

- ⬜ **1. Lift or widen the launch gate** (`ADMIN_EMAILS`, issue **#158**) 🚫 — `middleware.ts` redirects every signed-in user who isn't an admin to `/launching-soon`, so **onboarding is unreachable in production today** and has never been walked there by a real account.
- ⬜ **2. Set `NEXT_PUBLIC_WAITLIST_MODE=false`** 🚫 — swaps every sign-up CTA back from `/waitlist` to direct sign-up.
- ⚠️ Both are env vars: neither takes effect on an existing build without `vercel deploy --prod`. Verify onboarding end-to-end on prod with a non-admin account **between** step 1 and step 2.

**Beta go/no-go:** full product live; all 🚫 green.

---

## Day-of runbook
See `../lifecycle/04-during-launch/LAUNCH_DAY_RUNBOOK.md` for the hour-by-hour launch-day plan, comms, and rollback.
