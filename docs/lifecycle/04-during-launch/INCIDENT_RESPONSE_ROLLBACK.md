# Incident Response & Rollback — Scholr

_Phase 4 · During launching · Owner: Eng on-call · Status: operational_

## Severity levels

| Sev | Definition | Response time | Example |
|-----|-----------|---------------|---------|
| **SEV1** | Down, data leak, or payments broken for all/most users | Immediate, all hands | RLS bug exposing other users' notes; app 500s. |
| **SEV2** | Core feature broken, no workaround, many users | < 30 min | Signup/onboarding broken; AI tools all failing. |
| **SEV3** | Partial/degraded, workaround exists | Same day | WhatsApp reminders delayed; one AI tool flaky. |
| **SEV4** | Minor/cosmetic | Backlog | UI glitch. |

## Roles during an incident

- **Incident lead** — coordinates, decides rollback, owns comms cadence.
- **Operator** — makes the fix / performs rollback.
- **Scribe** — timestamps actions for the post-mortem.
- **Comms** — updates users/status if user-facing.

## Response flow

1. **Detect** — Sentry alert, dashboard anomaly, or user report.
2. **Declare** — assign severity + incident lead; open war-room thread.
3. **Assess** — scope: who/what affected? data involved?
4. **Contain** — stop the bleeding (disable feature flag, rate-limit, rollback).
5. **Communicate** — if user-facing, post status; update on cadence (SEV1/2: every 30 min).
6. **Resolve** — deploy fix; verify with smoke test.
7. **Recover** — confirm normal metrics; reconcile any data (e.g., payments).
8. **Post-mortem** — blameless write-up within 48h; feed actions into backlog.

## Rollback procedures

### App (Vercel)
1. Vercel → Deployments → select last known-good → **Promote to Production**.
2. Confirm live; run production smoke test.
3. Note: rollback reverts code, **not** DB schema.

### Database (Supabase)
- Prefer forward-fix migrations. Only restore from backup for data corruption.
- Restore may lose writes since the backup — coordinate + communicate.
- For a bad migration: apply a corrective migration rather than restoring, if possible.

### Feature-level
- Disable a broken feature via flag/config instead of a full rollback where possible (e.g., turn off WhatsApp bot or one AI tool).

## Provider-specific playbooks

| Provider down | Immediate action |
|---------------|------------------|
| AI (Claude/NIM) | Show graceful "try again" state; consider fallback model; don't crash. |
| WhatsApp Cloud API | Queue/skip reminders; post status; app still works. |
| Stripe/Razorpay | Pause upgrade CTAs; log attempts; reconcile when restored; verify webhooks. |
| Clerk | Auth outage = SEV1; check Clerk status; comms. |
| Supabase | Check status; DB is critical → SEV1/2. |

## Data incident (privacy)

If personal data may be exposed: treat as SEV1 → contain → assess scope → follow DPDP breach-notification obligations ([../03-before-launch/LEGAL_COMPLIANCE.md](../03-before-launch/LEGAL_COMPLIANCE.md)) → notify affected users → remediate → post-mortem.

## Contacts / status pages

- Vercel, Supabase, Clerk, Anthropic, Stripe, Razorpay, Meta status pages — keep links handy.
- Internal escalation list — fill in before launch.

## Post-mortem template

```
Incident: <title>   Sev: <n>   Date/time:
Detection: how found, when
Impact: who/what, duration
Timeline: t0 ... resolved
Root cause:
What went well / poorly:
Action items (owner, due):
```

---

Related: [LAUNCH_DAY_RUNBOOK.md](LAUNCH_DAY_RUNBOOK.md) · [../03-before-launch/RELEASE_DEPLOYMENT_PLAN.md](../03-before-launch/RELEASE_DEPLOYMENT_PLAN.md) · [../02-after-building/SECURITY_PRIVACY.md](../02-after-building/SECURITY_PRIVACY.md).
