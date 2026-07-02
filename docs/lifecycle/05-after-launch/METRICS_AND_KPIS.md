# Metrics & KPIs — Scholr

_Phase 5 · After launching · Owner: Founder/Data · Status: living_

> Instrumented in **PostHog** (product) + **Sentry** (reliability). Fill target columns before launch; review weekly in retro.

## North Star

**Weekly Active Subjects** — a subject is "weekly active" when the student interacts with at least one piece of its content (note, file, attendance record, or AI tool) within a 7-day window. This measures genuine academic engagement, not just logins. (Definition per `docs/Scholr_PRD_BetaV1.md` §12.)

> Beta V1 targets below are the PRD's launch targets (within 30 days of Aug 3, 2026). `___` marks metrics the PRD doesn't set a number for.

## Metric tree

### Acquisition
| Metric | Definition | Target |
|--------|-----------|--------|
| Landing visits | Unique visits | ___ |
| Signup rate | Signups / visits | ___ |
| Signups | New accounts | 500 total (PRD) |

### Activation
| Metric | Definition | Target |
|--------|-----------|--------|
| Activation rate | Created subject + saved first material within 24h | ___ |
| Time-to-activation | Median minutes signup → first material | ___ |
| Onboarding completion | Finished university + subjects | ___ |
| Bunk calculator usage | Active users who add ≥1 attendance subject | ≥ 70% (PRD) |

### Engagement / retention
| Metric | Definition | Target |
|--------|-----------|--------|
| Weekly Active Subjects (North Star) | Avg weekly-active subjects per active user | ≥ 3 (PRD) |
| Day-7 retention | New users returning on Day 7 | ≥ 40% (PRD) |
| Core interactions / subject / week | Notes + files + attendance + AI-tool uses | ___ |

### Differentiator pull
| Metric | Target |
|--------|--------|
| **Bunk calculator** — active users adding ≥1 attendance subject | ≥ 70% (PRD) |
| **WhatsApp bot** — Pro users who link their number | ≥ 30% (PRD) |
| **AI study tools** — Pro users generating ≥1 flashcard deck | ≥ 60% (PRD) |
| **PYQ Intelligence** — active users running an analysis | ___ |
| **OCR/Graveyard** — active users using OCR | ___ |

### Monetization
| Metric | Definition | Target |
|--------|-----------|--------|
| Free→Pro conversion | Paid conversions / signups | 10% — 50 subscribers (PRD) |
| Pro MRR | ₹99 × active Pro | ___ |
| Churn (Pro) | Monthly cancels / Pro base | ___ |
| Gateway split | Razorpay vs Stripe | monitor |

### Reliability & cost
| Metric | Target |
|--------|--------|
| Error rate (Sentry) | < 1% of sessions |
| API p95 (excl. AI) | < 500ms |
| AI cost / active user | within budget (see `docs/FINANCIALS.md`) |
| Uptime | best-effort beta, trend up |

## Events to instrument (PostHog)

`signup`, `onboarding_completed`, `subject_created`, `material_saved`, `attendance_marked`, `bunk_checked`, `study_tool_used` (tool prop), `pyq_uploaded`, `ocr_used`, `whatsapp_linked`, `whatsapp_action`, `upgrade_started`, `upgrade_completed`, `subscription_cancelled`.

## Dashboards

1. **North Star + funnel** (acquisition → activation → retention → Pro).
2. **Differentiator usage** breakdown.
3. **Reliability** (Sentry errors, latency).
4. **Revenue** (Pro count, MRR, churn, gateway split).

## Review cadence

- **Daily** (launch week): signups, activation, errors, cost.
- **Weekly:** full funnel + North Star in retro.
- **Monthly:** retention cohorts + monetization + roadmap input.

---

Related: [POST_LAUNCH_RETRO.md](POST_LAUNCH_RETRO.md) · [POST_LAUNCH_ROADMAP.md](POST_LAUNCH_ROADMAP.md) · `docs/FINANCIALS.md` · `../01-before-building/VISION_AND_GOALS.md`.
