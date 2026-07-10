# Feedback & Support — Scholr

_Phase 5 · After launching · Owner: Support/Founder · Status: living_

## Goals

- Every user can get help fast.
- Every piece of feedback is captured, themed, and fed into the roadmap.
- Support quality is a retention lever, not an afterthought.

## Support channels

| Channel | Use | Notes |
|---------|-----|-------|
| In-app | Primary help + report a bug | Lowest friction. |
| WhatsApp | Native to the audience | Reuse the bot infra; opt-in. |
| Email (Resend) | Account/billing issues | Verified domain. |
| FAQ / Help page | Self-serve top questions | Reduces ticket volume. |

## Response targets (beta)

| Severity | First response | Resolution aim |
|----------|---------------|----------------|
| Blocking (can't sign in / pay / data issue) | < 4h | ASAP, same day |
| Feature broken | < 12h | 1–2 days |
| Question / how-to | < 24h | via FAQ where possible |
| Feature request | acknowledge < 24h | logged to backlog |

## Feedback capture loop

1. **Collect** — in-app widget, WhatsApp, email, app-store/social mentions, PostHog session insights.
2. **Log** — single feedback tracker; tag: bug / activation / retention / monetization / moat / expansion.
3. **Theme** — weekly, cluster into top issues.
4. **Feed** — top themes go into [POST_LAUNCH_RETRO.md](POST_LAUNCH_RETRO.md) → scored in [POST_LAUNCH_ROADMAP.md](POST_LAUNCH_ROADMAP.md).
5. **Close the loop** — tell users when their request ships.

## Bug intake

- Capture: what happened, expected, steps, device/OS, screenshot, user id.
- Assign severity (S1–S4 per TESTING_QA_PLAN).
- S1/S2 → incident flow ([../04-during-launch/INCIDENT_RESPONSE_ROLLBACK.md](../04-during-launch/INCIDENT_RESPONSE_ROLLBACK.md)).

## Canned answers (seed set)

- **Can't sign in:** check email/OTP, try again; escalate if Clerk issue.
- **Payment taken, no Pro:** reassure, verify webhook, reconcile within 24h.
- **AI limit reached:** explain tier limits; point to Pro.
- **WhatsApp bot not responding:** confirm number linked; known-status note.
- **Delete my account/data:** confirm identity → run deletion (cascade).

## Voice-of-customer reporting

- Weekly one-pager: ticket volume, top 3 themes, sentiment, notable quotes.
- Feed into retro + roadmap.

## Building the community

- Encourage sharing to the community library (moat + engagement).
- Highlight power users / testimonials (with consent) in comms.

---

Related: [POST_LAUNCH_RETRO.md](POST_LAUNCH_RETRO.md) · [METRICS_AND_KPIS.md](METRICS_AND_KPIS.md) · [../02-after-building/TESTING_QA_PLAN.md](../02-after-building/TESTING_QA_PLAN.md) · `docs/ONBOARDING.md`.
