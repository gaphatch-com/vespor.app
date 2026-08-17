# Nisham — My Tasks

**My personal task list.** Full context: `[README.md](./README.md)`. Live tracking for the whole team: `[../../project-space/](../../project-space/README.md)` (TASKS · BUGS · LAUNCH_CHECKLIST).

**Status:** ⬜ To do · 🔄 Doing · 👀 In review · ✅ Done · ⛔ Blocked
*Updated: 2026-07-04 · MVP 2026-07-06 · Beta 2026-08-01.*

---

## 🧭 Leadership (ongoing)

- [ ] Run standup; clear blockers same-day; keep `main` green; review PRs
- [ ] Protect scope — not in the PRD → it waits

## ✅ Done

- [x] Distributed keys (Supabase + Clerk); verified Clerk auth E2E (sign-up → onboarding → dashboard)
- [x] Stripe billing built — checkout, webhook, `plan-gate`, portal, pricing page (guarded)
- [x] Landing page
- [x] **Adversarial reviews:** `/security-review` (clean) + `/code-review high` (1 finding → fixed #40)
- [x] Led **student streams** feature (4 PRs #34/#38/#36/#37) — built + verified E2E
- [x] **Admin → Clerk email allowlist** (#39) — verified I can log in
- [x] **AI provider migration** NVIDIA → Groq (#43) + 45s timeout guard (#42) + logging (#41)
- [x] Deleted the deprecated `frontend` Vercel project; doc sweeps (dates, URL, provider)
- [x] Set up the `project-space/` tracking hub



## 🔴 Now — before MVP (Jul 6)

- [x] **Full authenticated E2E re-run** on prod — 10/10, AI live
- [x] Live on **scholr-in.vercel.app** (dev Clerk — fine for MVP)
- [ ] **Demo video + one-pager**
- [ ] **Decide waitlist vs open sign-up** (`NEXT_PUBLIC_WAITLIST_MODE`)



## 🔵 Before Beta (Aug 1)

- [x] ~~Production Clerk + custom domain~~ `scholr.ed.co` — custom domain plan dropped 2026-07-14 (`vespor.app` is enough); production Clerk instance (`pk_live`/`sk_live`/`whsec`) still needed
- [ ] **Start Razorpay + WhatsApp applications NOW** (slow approvals — the critical path; RISK-01)
- [ ] Oversee: Resend, Sentry/PostHog, community, medical-mode polish
- [ ] Legal: get Privacy/ToS drafts lawyer-reviewed (`../../legal/`)
- [ ] Pick beachhead college/city

---

> Daily: standup → clear blockers → review PRs → build. Keep `[../../project-space/WORKLOG.md](../../project-space/WORKLOG.md)` + BUGS current.

