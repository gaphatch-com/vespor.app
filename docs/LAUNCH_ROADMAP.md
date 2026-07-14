# Vespor — Launch Roadmap

> **Purpose.** The time-boxed *execution* plan for taking Vespor from today's private beta to a public **Beta V1** and into early growth. This is the "when & in what order" layer; the strategy/positioning/channel detail lives in `GO_TO_MARKET.md`, and the engineering gates live in `PRODUCTION_ROADMAP.md`.
>
> **As of:** 2026-07-14 · **Beta V1 target:** **2026-08-01** · **Model:** B2C, direct-to-student.

**Who we're actually selling to.** Vespor is for **Indian college students** (Engineering / Medical / Commerce / Other), sold **direct to the student** — Free + **Student Pro ₹99/mo**. This is *not* K-12 school/district sales: no FERPA/procurement/pilot-committee motion. Buyer == user. Growth is **viral + campus-led**, not enterprise sales.

**Status legend:** ✅ done · 🟡 in progress · ⬜ not started · 🔗 depends on `PRODUCTION_ROADMAP.md`

---

## L0 — Pre-launch (now → Aug 1): prove stickiness + fill the funnel

*Don't spend on ads yet. If students churn in 3 days, acquisition is wasted.*

| Task | Status |
|------|--------|
| Waitlist live at `/waitlist` (queue-token page, real DB count, college picker) | ✅ |
| Grow waitlist — share in 3–5 college WhatsApp/Telegram groups, class reps, seniors | ⬜ |
| Recruit **20–50 seed students** (people you know) onto prod once auth is live | 🔗 P1 |
| Instrument + watch **D1 / D7 / D14 activation** (needs PostHog) | 🔗 P4 |
| Interview churners — "what was too annoying/boring to finish?" → fix top 3 | ⬜ |
| Capture 3–5 short **screen-rec demos** (bunk calc, AI flashcards, attendance) | ⬜ |
| Legal pages lawyer-reviewed before opening signups | 🔗 P5 |
| Onboarding < 60s, no friction (Google one-tap) | 🟡 |

**Exit criteria for launch:** D7 retention on seed cohort is healthy (users come back unprompted), production roadmap P1–P2 done, legal cleared.

---

## L1 — Beta V1 launch week (target Aug 1): go public

| Task | Status |
|------|--------|
| GA cutover — flip `NEXT_PUBLIC_WAITLIST_MODE=false`, open signups, drop the admin gate | 🔗 P6 |
| Email/DM the **entire waitlist** — "you're in, first through the gate" | ⬜ |
| **In-app**: highlight the hero hooks (bunk calculator, AI study tools) | ⬜ |
| Post launch demos to **student Instagram / YouTube Shorts** | ⬜ |
| **Product Hunt** (optional, Tue–Thu 12:01 PT) — framed as "the app that saves your attendance %", seed students comment day-of | ⬜ |
| Monitor Sentry + PostHog + support in real time | 🔗 P4 |

---

## L2 — Beachhead (launch → ~500 users): win the first colleges

*Go deep in 2–3 campuses, not wide. Density drives word-of-mouth.* (Detail: `GO_TO_MARKET.md` Phase 1.)

| Task | Status |
|------|--------|
| Recruit **campus ambassadors** (1–2 per beachhead college) | ⬜ |
| Seed subject/notes into the **community library** so it's not empty for a college | ⬜ |
| Weekly feedback calls with the most-active users | ⬜ |
| Partner with **5 micro-influencer students** (5k–20k) for reaction clips | ⬜ |

---

## L3 — Growth engine (~500 → 5,000): make it repeatable

| Task | Status |
|------|--------|
| **Refer-a-friend** loop in-app (invite classmates → both get a Pro perk) | ⬜ |
| "Ask your class group to try Vespor" share flow around the bunk calculator | ⬜ |
| Content engine — exam-season posts, bunk/CGPA tools as top-of-funnel | ⬜ |
| Repeat the campus-ambassador playbook in new colleges | ⬜ |

---

## L4 — Monetization: convert Free → Student Pro (₹99/mo)

| Task | Status |
|------|--------|
| Payments live (Razorpay-first, Stripe for cards) | 🔗 P2 |
| Tune the paywall — surface Pro at the moment of value (AI daily cap hit, storage, WhatsApp/Telegram Pro) | ⬜ |
| Watch **Free→Pro conversion** + retention of paid users | ⬜ |
| Consider annual plan / student-friendly discounts | ⬜ |

---

## Metrics that matter (set up in PostHog)

- **Activation:** % who complete a first meaningful action D1 (add subject / mark attendance / generate AI).
- **Retention:** D1 / D7 / D14 return rate (the north star pre-launch).
- **Funnel:** waitlist → signup → activated → W1 retained → Pro.
- **Virality:** invites sent per active user; K-factor.
- **Business:** Free→Pro conversion, MRR, paid retention.

Targets from the PRD are tracked in `GO_TO_MARKET.md §6`.

---

## Hard dependencies on the Production Roadmap

Launch **cannot** proceed past L0 until: **P1 (prod Clerk)** — users literally can't reach the app; **P5 (legal + security)** — before opening signups; **P2 (payments)** — before L4. Analytics **(P4/PostHog)** must be live *before* L0's retention measurement, or you're flying blind.

**Cross-refs:** `GO_TO_MARKET.md` (strategy, channels, funnel) · `PRODUCTION_ROADMAP.md` (engineering gates) · `Vespor_PRD_BetaV1.md` (scope & targets).
