# Architecture: observed baseline and proposals

Updated 2026-11-30. **No architecture change or service activation is approved by this document.** See [DECISIONS.md](DECISIONS.md) before changing the locked stack.

## Verified repository baseline

| Layer | Current source evidence | Qualification |
|---|---|---|
| Web/API | Next.js 15.5.29 App Router, React 19, TypeScript in [frontend/package.json](../frontend/package.json) | Guidance/PRDs still describe Next 14/React 18; record reconciliation rather than downgrading from historical prose |
| UI/data | Tailwind 4 package declarations, shadcn/Radix components, TanStack Query, Zustand; TipTap packages retained | Old Tailwind 3/font descriptions are not the observed dependency baseline; student web screens are absent |
| API hosting | Most handlers in `frontend/src/app/api`; [backend](../backend/src/index.ts) is an Express scaffold | A separate backend container is not a prerequisite established by this plan |
| Data | Supabase Postgres/Storage integration source, Prisma, [canonical schema](../database/prisma/schema.prisma) and migrations | Deployed sizing, pooling, RLS policies and restoration state were not inspected remotely |
| Auth | Clerk v6 middleware/SDK and webhook integration | Account limits do not establish sign-in burst throughput; production configuration unverified here |
| Delivery | Vercel config, GitHub repository and [Actions CI](../.github/workflows/ci.yml) | Source/config presence does not certify deployment health or current billing plans |
| Operations | Sentry, PostHog and Resend integration code retained | Activation, sample rates, delivery and alert ownership require verification |
| Other retained code | AI, payment/bot handlers and native apps | Existing code must not automatically become beta scope; no AI is confirmed |

This is a working-tree snapshot containing unrelated pending audit edits. Do not present those edits as merged security fixes. Prior status: [PROJECT_STATUS.md](../docs/PROJECT_STATUS.md); migration process: [MIGRATION_ADOPTION_PLAN.md](../docs/MIGRATION_ADOPTION_PLAN.md).

## Recommended baseline to evaluate

Keep Vercel, Supabase, Clerk and GitHub/Actions. Add appropriate operational monitoring and email delivery after review. Database remains the durable source of student records; file metadata and private object bytes have separate lifecycle/backup requirements. Browser caches are not authoritative. Shared cache/rate-limit data must be disposable or explicitly backed by durable records.

Proposed flow:

```text
Public/student browser → Vercel Next.js → authenticated, user-scoped API
                               │                  │
                             Clerk          pooled Postgres/Prisma
                                                  │
Browser ← short-lived upload authorization ← API checks ownership/quota
   └────────────────→ private Supabase Storage (or separately evaluated R2)
                       finalize metadata, validate object, reconcile failures
```

The direct-upload branch is **proposed**. Current [file upload source](../frontend/src/app/api/files/route.ts) parses multipart data and buffers bytes through the API. The source's 200 MiB cap is not an approved beta upload size or proof the deployment accepts that size. Check provider request/body/duration limits before selecting the transport.

## Evaluation work, not configuration instructions

| Proposal | Reason | Evidence required before adoption |
|---|---|---|
| Shared rate limiting | Per-instance counters reset and differ across instances | Global fairness, outage behavior, retry headers, abuse resistance and cost |
| Direct private uploads | Avoid proxying every upload byte through application compute | Scoped short-lived permissions; size/type policy; quota reservation/finalization; interrupted/multipart retry; orphan cleanup; unauthorized URL reuse tests |
| Database pooling | Concurrent web requests must not each demand a dedicated DB connection | Connection budget, Prisma compatibility, saturation/queue latency and transaction behavior under measured load |
| Pagination/indexes | Bound list response size, database scans and memory | Representative data, explain plans, stable cursors, user-scoped composite indexes; no blanket index additions |
| Monitoring + independent uptime | App telemetry can fail with the same host | External public and authenticated synthetic journeys; actionable alerts; redaction; retention and sampling budget |
| Email delivery | Registration/security/trial/support notices need reliable delivery | Distinguish Clerk-managed identity mail from app email; domain authentication, throttling, bounce/retry/dedup behavior |
| Backups and restore tests | DB recovery alone cannot restore private uploaded files | Consistent metadata/object snapshots, encryption/access control, retention, verified restore to isolated environment |
| Spending alerts | Bursts, storage and telemetry can exceed base fees | Vendor thresholds, responsible person, emergency controls and consequences of hard caps |

Supabase explicitly says database backups exclude Storage API objects. Plan independent uploaded-file backup/restore evidence; a database backup badge is insufficient. [Official backup documentation](https://supabase.com/docs/guides/platform/backups), checked 2026-11-30.

## Hosting tradeoffs

| Option | Benefit | Tradeoff / decision status |
|---|---|---|
| Retain current Vercel + Supabase + Clerk | Least application/operations change; concentrate on restoring student web journeys | Capacity still depends on service limits, DB sizing, topology and burst behavior; recommended evaluation baseline |
| Keep app hosting, evaluate Cloudflare R2 for private bytes only | Separate object-cost/egress decision from application runtime changes | Requires authorization, signed URL/CORS, lifecycle, backup and migration/reconciliation work; not approved |
| Full hosting/database/auth migration | May change cost/control characteristics | Replatforming and compatibility/security/reliability work competes with January web delivery; neither required nor approved |

R2 pricing does not make the app/database/auth free. A managed service's scalability claim is not a Vespor benchmark. Avoid equating 10,000 active browsers with 10,000 database connections.

## Boundaries and open choices

- Public registration must coexist with server-side tenant isolation. Prisma's privileged connection means every handler needs ownership enforcement; RLS is additional defense, not an excuse to omit it.
- No AI must be enforced for the beta audience across UI, APIs and jobs. Decide policy for retained native clients/endpoints.
- Trial entitlement must be server-authoritative and auditable; never grant Pro solely from browser state or confuse a no-card trial with a paid subscription.
- Decide online-only writes versus browser persistence/offline outbox, same-record conflict policy, notification delivery, worker/queue requirements and geographic regions from measured workloads.
- Define RTO/RPO and object-retention policy before selecting backup products or a paid database tier.

No region, Redis vendor, queue vendor, compute size, database SLA or upload size is selected here. Capacity evidence: [CAPACITY_AND_TESTING.md](CAPACITY_AND_TESTING.md). Financial evidence: [COSTS.md](COSTS.md).
