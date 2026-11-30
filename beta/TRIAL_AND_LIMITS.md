# Trial behavior and limits

Updated 2026-11-30. **Confirmed:** public registration; a 30-day Pro trial without a card; transition to Free afterwards; no AI in beta. **Not decided:** benefits, plan/storage limits or most lifecycle details below.

## What can be promised now

A card is not required for the 30-day trial, and its confirmed destination is Free rather than an automatic paid renewal. No AI benefit may be advertised or enabled, even if a historical Pro entitlement includes AI. “Pro trial” is a named experience; it does not by itself define a benefit schedule or a future paid price.

Live payments are a recommended deferral, not an approved decision. If payment scope changes later, it needs separate founder approval and must not change the no-card/trial-to-Free promise silently.

## Proposed lifecycle — requires approval

| State / event | Proposed behavior | Open detail |
|---|---|---|
| Registration | Provision account once, then start eligible trial once using a server timestamp | Start at registration, verification or completed setup? Existing users eligible? |
| Trial active | Show remaining time and approved trial benefits; authorize from durable server data | Exact benefits; calendar-day versus elapsed-time definition; timezone/display |
| Trial nearing expiry | Explain Free transition and any excess usage; optional transactional notices | Notice timing, channel and retention policy |
| Trial expires | Resolve effective plan to Free at every relevant server check, not just when a scheduled job eventually runs | Entitlement refresh/caching; exact boundary semantics |
| Usage exceeds Free | Preserve access to existing data; explain restricted new growth or editing under agreed policy | Read/download/export rights, editing, grace period and allowed deletions |
| Account deleted/recreated | Apply the agreed deletion and eligibility policy without accidental trial reset | Abuse prevention, identity mapping, lawful/minimal retention |

**Recommended:** no automatic deletion of academic records or uploaded files at expiry. This is a proposal awaiting approval, not a confirmed retention guarantee. Do not silently block students from reading notes or recovering coursework. Separate data retention/deletion consent from entitlement limits.

## Proposed entitlement decisions

No candidate number is selected here.

| Dimension | Free | 30-day trial | Required decision |
|---|---|---|---|
| Subjects / active semesters | TBD | TBD | Counts, archive treatment, over-limit behavior |
| Notes / note size / revisions | TBD | TBD | Autosave frequency, document bytes, version retention |
| Tasks / planner blocks | TBD | TBD | Count limits or fair use, recurring items |
| Private storage | TBD | TBD | Per-account quota; trial peak exposure; backups |
| Upload/download | TBD | TBD | Types, per-file bytes, simultaneous transfers, bandwidth/fair-use policy |
| Marks / grade features | TBD | TBD | Which candidate functions differ by tier |
| Focus Mode | TBD | TBD | Timer/session history availability and retention |
| Life Track habits / expenses | TBD | TBD | Whether any caps are necessary; data recovery at expiry |
| Heatmap/streaks | TBD | TBD | Qualifying events and historic retention |
| Offline behavior / device use | TBD | TBD | Supported browser persistence, sync and conflicts |
| Operational email / support | TBD | TBD | Security/account notices must not be confused with a paid reminder perk |
| AI | Excluded | Excluded | Confirmed for this beta |

Do not inherit historical numbers automatically. [Current plan-gate source](../frontend/src/lib/auth/plan-gate.ts) contains five subjects and 1 GiB Free versus unlimited subjects and 10 GiB Pro; [file API](../frontend/src/app/api/files/route.ts) has its own quota/upload constants. These are **observed implementation facts, not approved beta limits**. [Old PRD pricing](../docs/Vespor_PRD_BetaV1.md) and [current marketing price](../frontend/src/features/marketing/marketing.ts) also conflict; neither establishes a new beta paid price.

## Required implementation design — not implemented here

- Define durable trial start/end, eligibility/grant history and effective entitlements. Existing generic subscription status/expiry fields do not prove this lifecycle exists or is safe.
- Enforce on the server and centralize rules so UI, APIs, storage finalization, workers and retained clients cannot disagree.
- Make account provisioning and trial grants idempotent across first-request/webhook races. Repeated sign-in or account-link events must not extend the trial accidentally.
- Reserve storage/quota atomically for concurrent writes/uploads; finalize/reconcile failures. Free-to-trial-to-Free races must have an agreed result.
- Keep app trial distinct from Clerk's vendor plans/trials and from Stripe/Razorpay paid subscription state.
- Document eligibility/abuse rules with privacy review; do not collect payment cards as a hidden anti-abuse requirement.

## Acceptance tests to plan

Trial start exactly once; midnight/DST/clock display boundaries; expiry during an edit/upload; stale caches; concurrent tabs; delayed webhook/job; server restart; user identity relinking; duplicate provisioning; deletion/re-registration; reading/exporting/deleting over-limit data. Verify no card prompt or charge, no AI access, and identical effective entitlements after refresh/new session.

No approved trial-capacity forecast exists until limits are chosen. Model 5,000 users starting trials together, aggregate object growth and a cohort expiring on the same day. Sources for cost assumptions: [COSTS.md](COSTS.md). Decisions: [DECISIONS.md](DECISIONS.md).
