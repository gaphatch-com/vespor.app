# Vespor — Tiers & Free Limits

_Phase 1 · Status: **all features free — gating designed but switched off** · 26 Jul 2026_

---

## Current state: everything is free

Per your call, **no feature is gated.** Every user gets every capability, unlimited. No paywalls, no upgrade prompts, no billing.

The tier *machinery* still ships from day one:

- `profiles.tier` and the `subscriptions` table exist in the schema
- Server Actions read limits from one config object
- That config currently returns unlimited for everyone

Switching gating on later is **one boolean**, not a refactor. The reason to carry the plumbing now rather than add it later is that retrofitting tier checks means touching every write path in the app — the exact change that's cheap today and expensive once there are twenty features and real users.

```ts
// config/tiers.ts
export const BILLING_ENABLED = false;   // ← the whole switch
```

While `false`, every gate check returns "allowed" regardless of `profiles.tier`.

---

## One thing that is NOT a monetization limit

**The email digest has a hard operational ceiling that exists whether or not you charge for anything.**

Resend's free tier caps at **100 emails/day**. If the daily digest goes out by email to every active user, that cap is exhausted at ~100 daily-active users — and sends start failing silently. This is infrastructure, not pricing, so "everything is free" doesn't make it go away.

Recommended handling while everything is free:

- **Digest defaults to push + in-app**, which is free and unlimited through FCM
- **Email digest is opt-in**, off by default, in notification settings
- Watch the daily send count; move to a paid Resend plan (~$20/mo) before it binds

This keeps the morning briefing working for everyone at any scale, and means the first real bill arrives on your schedule rather than as a wave of undelivered emails. `notification_prefs.email_enabled` already exists to carry the default.

Same shape applies to file storage in v1.1 — Supabase's ~1 GB free tier is a real ceiling regardless of tier policy. Not urgent now; storage isn't an MVP feature.

---

## When you say go — the designed split

Nothing below is active. Recorded so the decision doesn't have to be re-derived later.

| | Free | Pro |
|---|---|---|
| **Subjects per term** | 10 | Unlimited |
| **Attendance + full history** | ✅ | ✅ |
| **Bunk calculator** | ✅ | ✅ |
| **Timetable** | Unlimited | Same |
| **Tasks & assignments** | Unlimited | Same |
| **Assessments & marks** | Unlimited | Same |
| **Current CGPA** | ✅ | ✅ |
| **Term history** | Current + 1 previous | Unlimited |
| **CGPA trend graph** (v1.1) | ❌ | ✅ |
| **Daily digest — push + in-app** | ✅ | ✅ |
| **Daily digest — email** | ❌ | ✅ |
| **Task reminders** | 1 per task, fixed lead | Multiple, custom lead |
| **Themes** | Light / dark / system | + accent colours |
| **Global search** | Unlimited | Same |
| **Cross-device sync** | Unlimited | Same |
| **Export PDF / CSV** (v1.1) | ❌ | ✅ |
| **What-if GPA calculator** (v1.1) | ❌ | ✅ |
| **File storage** (v1.1) | 100 MB | 5 GB |

### The two rules behind that split

**Never gate the daily habit.** Marking attendance, the bunk calculator, adding a task, today's timetable — unlimited on free, permanently. A student who hits a paywall on day 3 doesn't upgrade, they uninstall. The product's retention argument is "open it every morning"; charging for that kills the loop before it forms.

**Gate what costs money, or what accrues value over time.** Email has a real per-send cost and a hard ceiling. Term history costs nothing to serve but grows more valuable every month a student stays — making it the natural upgrade trigger, arriving right when they've already proven the app is worth keeping.

### Why the specific numbers

**Subjects at 10, not 5.** A typical Indian engineering semester runs 6–8 subjects once labs count. A 5-cap — the reflexive SaaS default — would break the app for the median student in the launch market on day one. 10 is a safety rail against abuse, not a conversion lever.

**Term history is the primary trigger.** Current + 1 previous covers a full year. The wall arrives at semester 3, roughly 8–12 months in, when the student has an attendance record they don't want to lose and a habit they've kept through two terms.

**Current CGPA stays free; the trend graph doesn't.** CGPA is a headline dashboard stat — hiding the number would gut the free experience. Browsing archived terms and seeing the multi-semester trend are what compound with tenure.

### Deliberately never gated

Each of these is a gate a competitor would take, and each would be a mistake:

- **Attendance history depth** — truncating a student's own record to sell a subscription damages trust in the exact data the product exists to protect
- **Cross-device sync** — a headline MVP feature; gating makes free a single-device toy, and students move between phone and laptop constantly
- **Task and marks counts** — zero marginal cost, high friction, and a capped to-do list is an unusable to-do list
- **Dark mode** — charging for it in a student app reads as petty and would lead every bad review

---

## Implementation

Limits live in application config, **never in the schema** — changing a number should be a one-line edit, not a migration.

```ts
// config/tiers.ts
export const BILLING_ENABLED = false;

const LIMITS = {
  free: {
    maxSubjectsPerTerm: 10,
    termHistoryCount:    2,      // current + 1 previous
    emailDigest:         false,
    remindersPerTask:    1,
    customReminderLead:  false,
    cgpaTrendGraph:      false,  // v1.1
    exports:             false,  // v1.1
    whatIfGpa:           false,  // v1.1
    storageBytes:        100 * 1024 * 1024,
  },
  pro: {
    maxSubjectsPerTerm: Infinity,
    termHistoryCount:   Infinity,
    emailDigest:        true,
    remindersPerTask:   5,
    customReminderLead: true,
    cgpaTrendGraph:     true,
    exports:            true,
    whatIfGpa:          true,
    storageBytes:       5 * 1024 * 1024 * 1024,
  },
} as const;

// While billing is off, everyone gets pro limits.
export const limitsFor = (tier: 'free' | 'pro') =>
  BILLING_ENABLED ? LIMITS[tier] : LIMITS.pro;
```

**Enforcement is server-side only.** Every gate is checked inside the Server Action that performs the write, never in a client component — a client-side check is a UI affordance, not a limit, and is trivially bypassed. The client reads the same config to decide whether to show an upgrade prompt.

`profiles.tier` is the read path; `subscriptions` is the record of truth that sets it.

**Call `limitsFor()` in every write path from the start, even now.** It returns unlimited today, so it changes nothing — but it means turning billing on later is flipping one boolean rather than auditing every action for a missing check. Adding the call sites later is where the bugs come from.

---

## Open when you're ready to charge

1. **Pricing.** Starting proposal: ₹99/mo or ₹799/yr (India), $3/$24 (US). Student demand is unusually elastic — the gap between ₹99 and ₹199 is a large share of discretionary spend, and starting low beats cutting later. `subscriptions.currency` exists, so regional pricing needs no migration.
2. **Grandfathering.** Committing early users to their original price is cheap goodwill — worth deciding before the first paying user exists.
3. **Payment provider.** Razorpay for India (UPI is non-negotiable there), Stripe for the US. Schema already allows both.
4. **Free trial?** Leaning no — students convert better hitting the term-history wall naturally at month 8, when the data they'd lose is real, than on a 14-day timer.

---

Related: [DATA_MODEL.md](DATA_MODEL.md) · [CORE_FLOWS.md](CORE_FLOWS.md)
