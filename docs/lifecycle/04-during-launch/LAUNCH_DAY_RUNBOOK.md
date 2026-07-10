# Launch Day Runbook — Scholr

_Phase 4 · During launching · Owner: Founder/Eng lead · Status: operational_

> Target launch: **Aug 1, 2026 (Beta V1)**. This is the hour-by-hour operational plan. Assign a name to every role before T-0.

## Roles

| Role | Owner | Responsibility |
|------|-------|----------------|
| Launch commander | ___ | Final calls, Go/No-Go, comms trigger. |
| Eng on-call | ___ | Watch Sentry/logs, deploy hotfixes, rollback. |
| Comms | ___ | Fire posts (PH/IG/LinkedIn/WhatsApp), reply to mentions. |
| Support | ___ | Answer signup/help questions, log bugs. |
| Data | ___ | Watch PostHog funnels, report numbers. |

## Pre-flight (T-1 day)

- [ ] Final Go/No-Go from [../03-before-launch/LAUNCH_READINESS_CHECKLIST.md](../03-before-launch/LAUNCH_READINESS_CHECKLIST.md).
- [ ] All keys live (Clerk, Stripe, Razorpay, WhatsApp, Resend).
- [ ] Comms assets scheduled/queued.
- [ ] Deploy freeze except hotfixes.
- [ ] Rollback tested; previous good deploy identified.
- [ ] Support channel staffed; FAQ live.

## Launch sequence (T-0)

| Time | Action | Owner |
|------|--------|-------|
| T-0 | Confirm production healthy (smoke test). | Eng |
| T-0 | Flip landing / open signups. | Commander |
| T-0 +5m | Publish launch posts (PH, IG, LinkedIn, WhatsApp broadcast, ambassadors). | Comms |
| T-0 +15m | Confirm first real signups flowing in PostHog. | Data |
| T-0 +30m | First health check (errors, latency, signup funnel). | Eng/Data |
| Hourly | Health check + numbers update + reply to feedback. | All |
| EOD | Day-1 summary: signups, activation, top issues. | Data |

## What to watch (live dashboards)

- **Sentry:** new/spiking errors — investigate immediately.
- **PostHog:** signup → activation funnel; drop-offs.
- **Vercel:** build/deploy status, function errors, latency.
- **Supabase:** DB load, connection limits, storage.
- **Provider health:** AI (Claude/NIM), WhatsApp, payment webhooks succeeding.
- **Cost:** AI usage / rate-limit hits (429 spikes).

## Triggers → action

| Signal | Action |
|--------|--------|
| Error rate spike | Eng investigates; hotfix or rollback (INCIDENT doc). |
| Signup funnel broken | Check Clerk + onboarding; escalate. |
| Payment webhook failing | Pause Pro messaging; fix + reconcile. |
| WhatsApp bot down | Post status; degrade gracefully; fix. |
| AI 429 storm | Verify rate limits working as intended; adjust if legit demand. |
| Traffic surge | Confirm Vercel/Supabase scaling; watch DB connections. |

## Communication during launch

- Internal: single live channel (war room) for the team.
- External: respond to every comment/DM in first hours (support + comms).
- If incident: follow status-update cadence in [INCIDENT_RESPONSE_ROLLBACK.md](INCIDENT_RESPONSE_ROLLBACK.md).

## End-of-day

- [ ] Post day-1 numbers to the team.
- [ ] Log all bugs by severity.
- [ ] Decide overnight monitoring / hotfix plan.
- [ ] Schedule T+7 retro ([../05-after-launch/POST_LAUNCH_RETRO.md](../05-after-launch/POST_LAUNCH_RETRO.md)).

---

Related: [INCIDENT_RESPONSE_ROLLBACK.md](INCIDENT_RESPONSE_ROLLBACK.md) · [LAUNCH_COMMS_PLAN.md](LAUNCH_COMMS_PLAN.md) · [../03-before-launch/RELEASE_DEPLOYMENT_PLAN.md](../03-before-launch/RELEASE_DEPLOYMENT_PLAN.md).
