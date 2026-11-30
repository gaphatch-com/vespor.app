# Public beta readiness checklist

Updated 2026-11-30. Target window: **early January 2027**, exact date undecided. All boxes below are **open acceptance gates**, not completed work or instructions to deploy. Owners and evidence links must be assigned before execution.

## 1. Product and decisions

- [ ] Approve the candidate features and explicit deferrals in [SCOPE.md](SCOPE.md), including **Life Track** and **Focus Mode** boundaries.
- [ ] Reconcile January/web-first/no-AI requirements with the historical PRDs through an approved addendum/decision record.
- [ ] Choose the exact release date and define a go/no-go owner; keep the target contingent on readiness.
- [ ] Approve the trial start/expiry/eligibility, benefit schedule, Free limits and over-limit retention/access rules.
- [ ] Define supported browsers/devices, offline policy, latency/error targets, burst durations, upload sizes and RTO/RPO.
- [ ] Approve workload assumptions and an operating/test budget. No approved peak-capacity feasibility exists yet.

## 2. Student website and public registration

- [ ] Implement and accept the approved student web journeys; retired redirects alone are not a student app.
- [ ] Provide mobile-friendly and usable desktop layouts. Do not restore the old QR-only desktop behavior.
- [ ] Test registration, email verification, sign-in, session refresh, logout, setup retries and account deletion using ordinary non-admin users.
- [ ] Reconcile `/sign-up`, waitlist CTAs, launch gate, production auth instance and API policy together; confirm users are not trapped at the launch page.
- [ ] Validate every approved feature's loading/error/empty/pending/saved states, accessibility and keyboard/touch behavior.
- [ ] Publish accurate FAQ/help/support/privacy/terms and trial/limit copy. Label native apps as later; do not expose fictitious app downloads or launch dates.
- [ ] Remove AI promises from beta copy and enforce no-AI availability in APIs/jobs as well as UI, with a compatibility plan for retained native clients.

## 3. Security, data and trial correctness

- [ ] Review current implementation rather than assuming historical “security clean” claims still apply; run the repository-required adversarial code/security review.
- [ ] Verify cross-user denial for subjects, notes, tasks, attendance, Life Track, grades and file authorization; test admin/cron/provider authentication.
- [ ] Check client bundles/logs/errors for secrets and personal-data leakage; perform dependency and committed-secret scans.
- [ ] Verify trial-to-Free enforcement and quota behavior under concurrency, retries, expiry and re-registration; no automatic charge/card requirement.
- [ ] Test durable-save operation ledgers, duplicate retries, same-record edit conflicts, object checksums, failed upload finalization and orphan/reservation reconciliation.
- [ ] Separate staging and production credentials/data, minimize permissions and document migration/rollback compatibility. No production `db push`/reset.

## 4. Capacity and budget evidence

- [ ] Run all dedicated [capacity scenarios](CAPACITY_AND_TESTING.md): 10,000 active users; 10,000 simultaneous sign-ins; saves; uploads; mixed workload.
- [ ] Agree provider-authorized load-test arrangements and synthetic account/email handling before tests.
- [ ] Include realistic histories/file sizes, ramp/burst/hold/soak, constrained networks and generator validation.
- [ ] Verify page/action latency, sign-in/upload availability and data reconciliation against approved targets; unresolved targets cannot be marked passed.
- [ ] Inject provider/DB/storage delays, throttles, failed responses and restart/disconnects; measure retry amplification and clean recovery.
- [ ] Capture topology, versions/commit, data shape, scripts, target versus observed metrics, bottlenecks and actual test spend.
- [ ] Measure ongoing and repeated-peak cost; verify headroom and reserve inside the approved budget or explicitly revise scope/capacity/budget. Do not claim zero failures.

## 5. Operations and recovery

- [ ] Activate appropriate error/performance telemetry with redaction, sampling and retention; verify an intentional test error and alert delivery.
- [ ] Configure independent uptime checks for public pages and a safe authenticated journey; assign incident/on-call ownership and support expectations.
- [ ] Verify identity mail versus app email responsibilities, domain authentication, delivery, bounces, retry/dedup and burst-related queues.
- [ ] Verify database pooling, bounded lists/indexes, shared rate-limit behavior and upload transport under the tested topology.
- [ ] Approve database **and file-byte** backup retention/access; restore both to an isolated environment and measure RTO/RPO plus cross-object consistency.
- [ ] Rehearse application rollback and recovery after data/schema changes; a code rollback alone may not reverse a migration or recover uploads.
- [ ] Test spending and capacity alerts, hard-cap consequences, emergency controls and incident communications.

## 6. Proposed rollout and go/no-go

- [ ] Complete an internal staging rehearsal with synthetic accounts, then limited observational pilot traffic before broad announcement, if founder-approved.
- [ ] Preserve the **public registration** requirement at public launch. Invite-only registration, enrollment caps or waitlist fallback would be separate founder decisions, not silent rollout defaults.
- [ ] Confirm launch checks against the exact release artifact/configuration and current provider plans, not an earlier local build.
- [ ] Open public registration only after coordinated routing, auth, entitlement, privacy and operational verification.
- [ ] Observe sign-in/save/upload success, tail latency, integrity reconciliation, DB connections, storage queues, trial events, support demand and spend.
- [ ] Record a release decision with evidence and known limitations. If essential gates fail, delay or explicitly revise commitments rather than relabeling failure as success.

## 7. Rollback/recovery drill

- [ ] Define thresholds for pausing new writes/uploads/registration versus rolling back; protect existing data and clearly explain temporary restrictions.
- [ ] Preserve pending/unknown save outcomes and upload identifiers for reconciliation; avoid automatic repeat writes or destructive cleanup.
- [ ] Assign who can operate recovery controls, who checks data integrity and who communicates status.
- [ ] Restore DB/file state only under an approved incident procedure with understood data-loss implications; verify ownership and accessibility afterward.
- [ ] Resume gradually, reconcile accepted operations and audit trial/plan state; document the incident and evidence.

Native release gates come later: first define website traction (active/retained users, reliability, support and cost measures), then decide timing/scope for iOS/Android. None of these boxes authorizes a merge, migration, service change or deploy during the documentation task.
