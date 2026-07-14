# Feedback Log

Every piece of user/tester feedback. Goal: spot **patterns** to act on, not just collect quotes.

**Type:** 🐞 Bug · 💡 Feature idea · 😍 Praise · 😟 Complaint · ❓ Question
**Status:** 🆕 New · 🔁 Actioned · ✅ Closed
_Last updated: 2026-07-11._

> **How to add one:** date, who/where it came from, their words, type, a short theme tag, and the action (e.g. "logged as BUG-014", "added to FEATURES backlog", "replied").
> When it becomes a bug or feature, cross-link the `BUG-###` / `FEAT-###`.

---

## External feedback

_None captured yet — sign-up is behind the waitlist; real users arrive after launch (MVP 2026-07-06). First source will be the waitlist + campus seeding._

| Date | Who | Channel | Feedback | Type | Theme | Action | Status |
|---|---|---|---|---|---|---|---|
| _—_ | | | | | | | |

## Internal / dogfooding observations

From founder-side testing and the production E2E pass (2026-07-04):

| Date | Source | Observation | Type | Theme | Action | Status |
|---|---|---|---|---|---|---|
| 2026-07-04 | Prod E2E | AI tools failed on production (provider outage) | 🐞 Bug | AI reliability | Logged as BUG-004; swapped to DeepSeek (#43) | ✅ Closed |
| 2026-07-04 | Prod E2E | AI request hung minutes before failing | 🐞 Bug | AI UX | Logged as BUG-005; 45s timeout guard (#42) | ✅ Closed |
| 2026-07-04 | Code review | Community filter breaks for COMMERCE profile | 🐞 Bug | Community | Logged as BUG-002; fixed (#40) | ✅ Closed |
| 2026-07-04 | Security review | Admin password too weak for a founder dashboard | 😟 Complaint | Security | Logged as BUG-003; Clerk allowlist (#39) | ✅ Closed |

---

## Themes to watch (update as patterns emerge)

- **AI reliability** — free-tier provider stability (DeepSeek now; monitor).
- _(add themes here as feedback accumulates: attendance, pricing, speed, onboarding…)_
