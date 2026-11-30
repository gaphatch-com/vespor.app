# Task-by-task review — 2026-11-29

> **Superseded by stabilization on 2026-11-30.** This report describes the mixed checkout before reconciliation. Current status: [PROJECT_STATUS.md](../PROJECT_STATUS.md). On current main, canonical/frontend schemas match, matching migrations are present, CI already uses Node 22 and runs Vitest. The stabilization branch fixes the task ownership and date/title validation findings with regression coverage. Other production/native acceptance remains unverified.

Scope: repository review of BUILD_PLAN.md D1–D35, EXECUTION_PLAN.md M0–M7/B1–B8, and the historical project-space task board. Current priority is the live marketing website locally; student web redesign, backend expansion and native development remain paused. This is not a production service audit, native build verification, or a full adversarial security review. Historical deployment/key claims were not revalidated remotely.

## Findings to resolve first

1. **High — database schema copies differ.** The canonical database/prisma/schema.prisma has 80 models, while frontend/prisma/schema.prisma adds PushDelivery, IdempotencyKey and ScheduleBlockSource.AI_PLAN. The frontend build generates the shared @prisma/client package from its schema; database commands use the older canonical copy. Both frontend and backend import @prisma/client, so generated client shape depends on which generation command last ran. CI's explicit schema comparison fails. **Cause:** the earlier frontend-only restoration combined newer origin/main frontend code with the older database workspace. origin/main:database/prisma/schema.prisma has the same SHA-1 as the restored frontend schema (5fb76d00775c6f3a88bd2623378859788327222c). Two matching migrations exist on origin/main but are absent locally: 20260930100000_push_delivery_idempotency_ai_plan and 20260930100100_rls_refresh_push_idempotency. This is a restoration inconsistency introduced by the earlier work, not evidence of a defect on main or production. Reconcile against origin/main migrations and the actual deployed schema before generating any migration; do not blindly overwrite the newer frontend schema with the older canonical file. No database migration was run during this review.
2. **High — task update permits a foreign subject association.** frontend/src/app/api/tasks/[id]/route.ts:55 scopes the task to the caller, but :68 writes supplied subjectId without checking subject ownership. POST /api/tasks already checks it. A caller who knows another student's subject ID can associate their own task to it. This establishes a cross-owner relationship; data disclosure through downstream consumers was not demonstrated. Restore the ownership check and add a two-user regression test before shipping API changes. The earlier local fix was removed when the live frontend was restored.
3. **Medium — CI runtime does not match the restored stack.** Root package.json requires Node >=22; .github/workflows/ci.yml uses Node 20 in both jobs. Align CI with the supported runtime. Its workflow also does not run the existing Vitest suite.
4. **Medium — task input validation remains incomplete.** Task PUT accepts any short string for dueAt and constructs new Date without validating it; malformed dates can reach Prisma. Empty titles pass validation then become a silent no-op. Test invalid deadlines, empty titles and clearing optional fields.
5. **Scheduling is unverified.** frontend/vercel.json contains no cron schedules. Digest/reminder handlers exist, but no application scheduler was found in the inspected scripts/workflows. External scheduling may exist; check the hosting configuration before claiming reminders are operational.
6. **Trackers overstate current availability.** Student web routes are retired in next.config.mjs. Historical app screens, July launch dates, 44-model descriptions, old repository names, fonts, prices and provider claims cannot be treated as today's status. Service code being present does not establish configured or delivered service.

## D1–D35 review

“Present” means source exists; it does not mean a production integration or student journey passed.

| Task | Current assessment | Evidence / remaining acceptance work |
|---|---|---|
| D1 Scaffold | Present; original description obsolete | Restored Next 15.5.29 / React 19 baseline, bundled fonts and marketing theme. Lint/build passed in restoration. Align CI runtime. |
| D2 Database | Needs reconciliation | 80 canonical models; frontend schema differs. Production RLS, migrations, storage and seed claims unverified. |
| D3 Authentication | Partial verification | Clerk middleware, sign-in, user endpoint and webhook exist. Web sign-up redirects to waitlist. Local public preview uses no Clerk keys to avoid a hostname proxy loop; this does not verify login. |
| D4 Onboarding | API retained; web UI retired | onboarding/complete route exists; /onboarding redirects. Native provisioning journey requires verification. |
| D5 App shell | Retired on web | Marketing/admin shells remain; former student dashboard layout is absent. Do not label student web shell complete. |
| D6 Auth E2E | Historical only | July browser results do not cover restored frontend/native clients. |
| D7 Buffer/review 1 | Open acceptance | Historical partial review is not a current full auth/tenant isolation review. |
| D8 Dashboard | Web UI retired | API support remains, /dashboard redirects; native data rendering unreviewed. |
| D9 Subjects | API present | subjects routes retained; student web UI retired. Free-tier limits and tenant isolation need integration checks. |
| D10 Subject detail | Web UI retired | Subject APIs retained; native detail/related data journey unverified. |
| D11 Files | API present | files CRUD/download handlers retained; verify upload authorization, quotas, signed URL expiry and deletion against isolated storage. |
| D12 Notes | API present | notes/sharing handlers retained; retired web editor cannot satisfy current web acceptance. Native save/offline/share tests outstanding. |
| D13 Tasks | Changes required | CRUD retained; foreign-subject and invalid-date findings above. No student task page. |
| D14 Responsive/state review 2 | Open | Marketing is a separate responsive surface; old student UI audit no longer applies. Full storage/IDOR review remains outstanding. |
| D15 Attendance | API present, partial tests | day/summary/unmarked/settings routes and summary tests exist. Verify present/absent/cancelled/unmarked end to end in native app. |
| D16 Bunk calculator | Unit coverage present | bunk-calculator-safety.test.ts passes. Native percentage, threshold and recovery labels still require journey checks. |
| D17 AI flashcards | API present | generation/review routes retained. Real provider response, quotas, persistence and billing-cost behavior unverified here. |
| D18 AI quiz | API present | generate/submit handlers retained. Student generation-to-results journey unverified. |
| D19 Explainer/chat/mindmap | API present | Handlers exist; no student web tool pages. Provider availability and output behavior not exercised. |
| D20 AI validation/rate limits | Partial | Auth/rate-limit helpers and selected tests exist; cross-instance limits and model-output validation need focused review. |
| D21 Review 3 | Open | Current AI cost, authorization and malformed-output review not completed by running unit tests. |
| D22 Community | API/admin present | Community/download and moderation surfaces retained. Upload/download/moderation flows need authenticated verification. |
| D23 Stripe | Integration code present | Checkout/portal/webhook retained; keys, product prices, signatures, retries and entitlement transitions need sandbox verification. |
| D24 Razorpay | Integration code present | Checkout/webhook retained; keys, webhook setup and subscription lifecycle unverified. |
| D25 WhatsApp core | Integration code present | Link/webhook retained; verifyCode/codeExpiresAt already exist in canonical schema. Old instruction to run a migration is not evidence one is needed today. |
| D26 WhatsApp extras/reminders | Delivery unverified | Bot handlers and digest/reminder routes exist; scheduling and real message delivery unverified. |
| D27 Settings/profile | API retained; web UI retired | user/me and notification preferences retained. Native account, plan and sign-out acceptance outstanding. |
| D28 E2E/review 4 | Open | Historical partial security reviews do not establish current payment/bot production readiness. |
| D29 Landing | Restored and locally observed | Verified live landing source/style against deployment in previous task; current marketing route has features, pricing and waitlist CTAs. |
| D30 Mobile/responsive | Native sources retained, paused | ios-native is newer than legacy mobile-native; android-native retained. No native build/store/offline certification in this review. |
| D31 Performance/monitoring | Open acceptance | No fresh Lighthouse >=85 report or production telemetry delivery verification. Guarded integrations alone are insufficient. |
| D32 Email | Code present; delivery unverified | notifications/email.ts and digest handler retained. Verify sending domain, credentials, scheduling, deduplication and actual delivery. |
| D33 Seed/demo | Source retained | database/prisma/demo-seed.ts exists. Do not run against production to prove a checklist item. Current fixtures need isolated database verification. |
| D34 Final QA/review 5 | Not complete | Schema/CI mismatches and API findings prevent a clean release gate. Browser, legal, webhook and service checks remain. |
| D35 Submit/release | Outside current authorized work; not performed | Local restoration is not a release. No new deploy, migration, store submission, demo recording or release tag performed. |

## Execution-plan milestone reconciliation

| Milestone | Current assessment |
|---|---|
| M0 Foundation | Source exists; schema mismatch and auth/service verification remain. |
| M1 Onboarding/shell | Native/API direction retained; student web UI retired. |
| M2 Dashboard/subjects | API retained; native acceptance outstanding. |
| M3 Notes/files/tasks | API retained; task fixes required and storage journey unverified. |
| M4 Attendance | Selected unit coverage passes; native journey still required. |
| M5 AI | Code retained; real provider/quota verification outstanding. |
| M6 Billing | Code retained; payment sandbox lifecycle unverified. |
| M7 Polish/release | Local landing restored; broader release acceptance incomplete. |
| B1 Community | API/moderation retained; E2E unverified. |
| B2 Razorpay | Implementation present; operational status unverified. |
| B3 WhatsApp | Implementation present; migration/credentials/delivery must be checked rather than inferred from old notes. |
| B4 Settings | Native/API work retained; student web settings retired. |
| B5 Explainer | API retained; provider/journey unverified. |
| B6 Email | Implementation present; scheduling/delivery unverified. |
| B7 Monitoring/performance | No fresh operational/performance acceptance. |
| B8 Final QA | Open; cannot equate passing build with release readiness. |

## Historical project-space tasks

**Coverage limitation:** this section summarizes the historical board; it does not independently audit every entry, issue, native implementation or service connection. D1–D35 rows are implementation-presence/acceptance triage, not deep code reviews of each subsystem.

The August board contains duplicate statuses (for example Doing headings whose text says merged/deployed). Preserve it as history, not an active queue. Rebuild/design audit tasks targeting the deleted student web screens are superseded. Production Clerk/account migration, seeded-university deletion, launch-gate changes, payments, bots and store release require fresh environment/product evidence. No destructive cleanup or launch switch was performed. The old middleware-protection concern is superseded in source by deny-by-default middleware, though API authorization remains independently necessary. weekStartDay/country, digest delivery/timezone behavior, unwalked sign-up and manual attendance/marks acceptance remain unverified rather than automatically done.

## Checks and limits

- Fresh run: `npm run test -w frontend` — 22 files, 170 tests passed.
- Fresh comparison: canonical/frontend schemas differ; CI schema-sync gate would fail.
- Previous restoration run: lint passed; isolated full-site production build passed; canonical Prisma schema validated with dummy connection strings (no database connection).
- Inspected route inventory, task update/create handlers, middleware, redirect configuration, CI and cron configuration.
- No new production access, native builds, external service calls, migration, deployment, or full endpoint security audit.

## Recommended sequence

1. Reconcile schema/migrations and Node/CI requirements.
2. Fix task ownership and input validation with regression coverage.
3. Keep the current landing-page work as the active product task; run responsive/accessibility/performance checks before publishing changes.
4. When native/backend work resumes, verify authentication, attendance/tasks/files and offline replay in an isolated test environment.
5. Verify integrations and scheduler delivery, then run the full pre-release adversarial review and release acceptance.

## Audit of this review — 2026-11-29

- Confirmed schema mismatch with local hashes and comparison to origin/main; added its restoration provenance and missing migration names. A matching live frontend source does not establish a coherent restored monorepo.
- Corrected the generated-client explanation: both workspaces import the shared @prisma/client; the backend is not guaranteed a separate canonical-schema client.
- Confirmed the task PUT ownership gap by inspecting the complete handler and the contrasting ownership check in POST. This is a source-level finding; no authenticated exploit or production data disclosure was tested.
- Confirmed Node requirement versus CI configuration and explicit schema-sync gate. Runtime mismatch does not alone prove npm install fails; schema mismatch does prove the comparison gate fails.
- Retained scheduler finding as “unverified,” not “missing in production”; external scheduler configuration was not inspected.
- Corrected D35's contradictory “not authorized/in progress” wording.
- Narrowed completeness claim: all D1–D35 and M/B milestone labels were covered, but historical board entries were summarized and most subsystems were not deeply reviewed. Missing evidence is not proof a feature is broken or unfinished.
- Unit-test result remains 170 passed / 22 files from the previous task; no repeat run was necessary for these documentation-only corrections. The suite is not full endpoint/native/E2E coverage.
- No application fixes, database changes or deployment occurred during this audit. The schema restoration inconsistency and task API findings remain open.
