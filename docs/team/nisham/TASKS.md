# Nisham — My Tasks

**My personal task list.** Mirrors the team board — tick here as you go, but the board is the source of truth. Full context: [`README.md`](./README.md) (my playbook).

**Status legend:** ⬜ To do · 🔄 Doing · 👀 In review · ✅ Done · ⛔ Blocked

---

## 🧭 Leadership (ongoing — every day)
- [ ] Run the daily standup; **clear blockers same-day**
- [ ] Review every open PR (within a day); keep `main` green
- [ ] Keep scope protected — anything not in the PRD waits
- [ ] Make architecture calls fast when someone's stuck

## 🔴 M0 — Unblock
- [ ] Get all keys to the team (Supabase + Clerk) — unblock Sarosh first
- [ ] Verify Clerk auth end-to-end once the DB is live → sign-up → onboarding → dashboard works; webhook syncs user
- [ ] Set up the board + invite the team; create the M0–M2 cards

## 💳 M6 — Billing
- [ ] Stripe checkout API (`/api/billing/stripe/checkout`)
- [ ] Stripe webhook handler → updates `subscriptions` (verify signature)
- [ ] `src/lib/plan-gate.ts` — free vs Pro gating
- [ ] Pricing page (`/pricing`) — with Affan
- [ ] Customer portal link

## 🚀 M7 — Landing + ship
- [ ] Landing page (`src/app/page.tsx`) — with Affan
- [ ] Adversarial review: `/code-review high` + `/security-review`; fix findings
- [ ] Production deploy + custom domain — with Sarosh
- [ ] Final end-to-end QA on the demo account

## 🔵 Beta (after MVP)
- [ ] Razorpay (India payments) — oversee
- [ ] Oversee WhatsApp bot, community, monitoring

---

> **Daily habit:** standup → clear blockers → review PRs → build my piece. The team comes first; my code second.
