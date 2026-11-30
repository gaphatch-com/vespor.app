# Capacity and testing plan

Updated 2026-11-30. **No requested capacity has been demonstrated.** This document defines proposed tests, not test results or a promise of zero failures.

## Confirmed load requirements

Approximately **5,000 initial registered users** is a population forecast. **10,000 simultaneously active users** is a separate engineering/verification requirement. Also test 10,000 simultaneous sign-ins, saves and file uploads as distinct scenarios, plus a mixed workload. An idle tab is not an active user; a monthly authentication allowance is not concurrency capacity.

Use at least 10,000 isolated synthetic identities/records where the scenario needs distinct users, even though the initial real-user forecast is 5,000. Separately exercise many tabs/devices editing the same records; it tests conflict correctness rather than independent-user throughput.

## Parameters requiring approval before a pass/fail run

| Parameter | Status |
|---|---|
| Definition of active session; navigation/action cadence and think time | Undecided |
| Sign-in methods and verification/retry behavior | Undecided |
| Exact meaning of simultaneous: start window/burst duration | Undecided |
| Ramp rate, sustained hold, soak length and repetition count | Undecided |
| File types; typical, maximum and pathological sizes; multipart/resume policy | Undecided |
| Latency percentiles/targets for page usable, sign-in usable, durable save, upload completion | Undecided |
| Availability/error budgets and retry/time-out bounds per action | Undecided |
| Geographic mix, browser/device/network mix, background/return behavior | Undecided |
| Recovery time objective (RTO) and recovery point objective (RPO) | Undecided |
| Test spending ceiling, provider coordination and stop conditions | Undecided |

Unset targets mean the test can collect measurements but cannot prove acceptance. The older PRD's general Lighthouse/API metrics do not supply these missing workload-specific targets.

## Required scenario matrix

| ID | Scenario | Work and correctness checks | Evidence to capture |
|---|---|---|---|
| C1 | 10,000 active users | Repeated authenticated navigation and approved actions with realistic seeded history; not just homepage hits | Arrival/completion rates, page/API p50/p95/p99, resource saturation, errors, backlog and cost |
| C2 | 10,000 simultaneous sign-ins | Distinct synthetic identities start within the agreed burst window; continue through account provisioning/setup/session refresh | Provider throttles/challenges, email/verification delays, callbacks, duplicate user creation, time to usable page, recovery |
| C3 | 10,000 simultaneous saves | Distinct-user tasks, note autosaves, attendance and other approved mutations; confirm persistent rows after acknowledgement | Accepted/rejected/unknown outcomes, durable latency, operation-ID ledger, lost/duplicate/conflicting writes |
| C4 | 10,000 simultaneous uploads | Real permitted test files at approved size matrix; include authorization, transfer, finalization and download verification | Active transfers, aggregate bytes, memory/connection pressure, checksums, quota consistency, expired permissions, cleanup and storage/egress bill |
| C5 | Mixed workload | 10,000 active users with a representative split of reads, saves, auth refresh and uploads | Same metrics plus cross-workload interference: uploads must not silently starve sign-in/saves |
| C6 | Failure and recovery | During separate and mixed loads, inject DB/provider/storage slowness, 429/5xx, connection loss, instance restart and interrupted responses | Retry amplification, queue drain, truthful UI state, reconciliation, time to recovery and any data discrepancy |
| C7 | Soak and adversarial behavior | Long-running approved workload plus multi-tab/device collisions, replayed requests, duplicate callbacks and unauthorized file requests | Resource growth, idempotency/conflict behavior, tenant isolation and cleanup |

**Illustrative mixed split, not approved:** 60% browsing, 20% saving, 10% authenticating and 10% uploading (6,000/2,000/1,000/1,000 concurrently active participants). Final ratios must come from product behavior or measured pilot usage. C5 never replaces the dedicated 10,000-event scenarios.

## Translate concurrency into work

For one action every `T` seconds per active user, nominal request demand is approximately `N / T`, before fan-out, polling and retries. Simultaneous burst demand is `10,000 / B` initial operations per second for agreed window `B`. Save fan-out and auth provisioning add database work beyond one HTTP request.

Upload payload is `10,000 × S` bytes for file size `S`; minimum aggregate transfer throughput to finish within `D` seconds is that total divided by `D`, before overhead. HTTP concurrency, active users, RPS and database connections are different quantities. Log all four, not a single “supports 10K” number.

## Proposed acceptance framework

Founder-confirmed outcomes: responsive actions; reliable saves without lost/duplicated data; sign-in/uploads available; clean recovery. Proposed measurable acceptance:

- Compare each action's p95/p99 and availability against approved targets, separating first attempts, throttles, retries and final outcomes. Classify expected validation/auth denials separately; do not hide unexpected failures inside them.
- For every acknowledged successful save, read from durable storage after cache bypass/restart and reconcile the operation ledger. Any unexplained missing or duplicate accepted operation fails integrity acceptance for that run; this is a release criterion, not a guarantee of zero future failures.
- Unknown outcomes (for example write succeeded but response was lost) must be recoverable without blind duplicate creation. Explicit failures may be retried safely; UI must not report “saved” early.
- Uploaded bytes must match their checksums; metadata belongs to the right user; failed/incomplete reservations and orphan objects have an observable reconciliation path. Cross-user access must fail.
- Concurrent edits follow the approved conflict policy rather than silently overwriting accepted work.
- Recovery meets agreed RTO/RPO; backlog and failed operations reconcile within approved bounds. Run an actual DB-and-file restore exercise.
- No-AI requests are unavailable to beta users; a trial cannot extend itself through client-clock changes/retries; expiration applies on the server.

## Test environment and execution — future work

Use production-like versions, regions, pool settings, quotas and realistic data sizes in an isolated environment. Report any differences from production. Coordinate identity/storage/email load testing with providers; use authorized test modes/accounts/sinks so no real people receive load-test mail or notifications. Do not load-test production or buy capacity as part of planning.

First validate the generator, then baseline → incremental load → required peaks → mixed/soak → failure/recovery → repeat. Monitor generator CPU/network and provider limits to distinguish application bottlenecks from test limitations. Capture spend continuously and apply agreed stop conditions for uncontrolled cost, integrity loss or unsafe external impact.

Each report must record commit/dirty-tree status, topology and provider tiers, data cardinality, workload script/version, exact parameters, time window, metrics, operation reconciliation, failures, recovery, cost and reproducible artifacts. Preserve sanitized evidence without credentials or personal data.

## Existing evidence and gaps

[PROJECT_STATUS.md](../docs/PROJECT_STATUS.md) records earlier lint/unit/build and a public homepage smoke check. Existing tests under `frontend/src` and the API contract script are useful regression checks; they do **not** exercise provider authentication, real multi-instance DB contention, 10,000 uploads, web student journeys or restore capability. Pending audit work in the current tree is not release sign-off.

Missing: usable student pages, approved SLOs/workloads, browser end-to-end tests, production-like load/soak reports, provider sign-in burst agreement, real storage reconciliation tests, full restore evidence and measured cost at peak. Launch gates remain open in [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md).
