# Launch Checklist (Go / No-Go)

The specific gates that must be green to ship — distinct from the general [`TASKS.md`](./TASKS.md) board. A red **blocking** gate = no launch. Complements the fuller `../lifecycle/03-before-launch/LAUNCH_READINESS_CHECKLIST.md`.

**Legend:** ✅ Done · ⬜ Open · 🚫 Blocking (must be ✅ to ship)
_Last updated: 2026-07-04._

---

## 🏁 MVP — 2026-07-06 (Engineering)

**Product**
- ✅ Core flows work on prod: auth → onboarding → subjects → notes → files → tasks → attendance
- ✅ AI study tools generate on prod (Groq) 🚫
- ✅ Mobile-responsive (web/PWA)
- ⬜ Full authenticated E2E re-run, clean, with AI live 🚫

**Infra / auth**
- ⬜ **Production Clerk instance** (off dev `pk_test` keys) 🚫
- ⬜ Register `CLERK_WEBHOOK_SECRET`
- ✅ Supabase live (44 tables + RLS + storage)
- ✅ Canonical deployment only (`scholr-phi-opal`; old project deleted)
- ✅ Admin dashboard secured (Clerk allowlist)

**Quality / security**
- ✅ Security review clean · code review clean (1 finding fixed)
- ⬜ No open 🔴 Blocker bugs ([`BUGS.md`](./BUGS.md)) 🚫

**Go-to-market**
- ⬜ Demo video + one-pager
- ⬜ Decide: waitlist vs open sign-up (`NEXT_PUBLIC_WAITLIST_MODE`)
- ✅ Landing + pricing pages live

**MVP go/no-go:** ships when every 🚫 above is ✅.

---

## 🚀 Beta V1 — 2026-08-01 (Engineering + Medical)

**Everything in MVP, plus:**
- ⬜ Razorpay live (approval + keys + webhook) 🚫 for paid
- ⬜ WhatsApp bot live (Meta approval + keys) 🚫 for the ⭐ feature
- ⬜ Resend emails (key + domain + `CRON_SECRET`)
- ⬜ Sentry + PostHog (DSNs/keys)
- ⬜ Medical-mode content polish
- ⬜ Perf: Lighthouse ≥ 85 · cross-browser QA
- ⬜ Custom domain
- ⬜ Legal: Privacy Policy + ToS lawyer-reviewed (`../legal/`)
- ⬜ Beachhead college/city chosen

**Beta go/no-go:** full product live; all 🚫 green.

---

## Day-of runbook
See `../lifecycle/04-during-launch/LAUNCH_DAY_RUNBOOK.md` for the hour-by-hour launch-day plan, comms, and rollback.
