# Beta decision register

Updated 2026-11-30. Source for confirmed decisions: founder's documentation request in this session. This register does not overwrite existing PRDs or historical decisions; it records explicit new direction and proposed amendments. See [existing decision history](../docs/project-space/DECISIONS.md) and [PRD](../docs/Vespor_PRD_BetaV1.md).

## Confirmed founder decisions

| ID | Decision | Still open within that decision |
|---|---|---|
| C01 | Aim for early January 2027 public beta | Exact date and release readiness |
| C02 | Student website first; mobile-friendly and supports desktop | Detailed design/navigation and supported browser matrix |
| C03 | Native iOS/Android after website traction | Traction threshold, observation window, native release date |
| C04 | Expect approximately 5,000 initial registered users | Acquisition timing, active/returning fractions and cohort distribution |
| C05 | Engineer and verify 10,000 simultaneously active users | Active-session/action definition and SLOs |
| C06 | Dedicated 10,000 simultaneous sign-in, save and upload scenarios plus mixed workload | Burst windows, file/data mix, duration and provider test arrangements |
| C07 | Responsive pages/actions, reliable non-lost/non-duplicated saves, available sign-in/uploads, clean failure recovery | Numeric latency, availability, conflict and recovery targets |
| C08 | No zero-failure or capacity claims without evidence | Acceptance parameters and reproducible reports |
| C09 | Public registration | Sign-in methods and verification/onboarding policy |
| C10 | No AI features in beta | Implementation boundary for retained legacy clients/routes/jobs |
| C11 | 30-day Pro trial, no card, then Free | Start/eligibility, benefits, caps and over-limit behavior |
| C12 | Operating target ₹10,000–₹25,000/month excluding marketing | Feasibility at requested peak; FX/tax/test/contingency treatment |
| C13 | Include Life Track and Focus Mode in scope discussions | Detailed inclusion, boundaries and acceptance approval |

C13 does not approve every historical Life/Campus feature. C10 excludes AI in the trial too. C09 is not equivalent to a waitlist or admin-only launch.

## Recommendations awaiting approval

| ID | Proposal | Detail |
|---|---|---|
| R01 | Candidate student feature set | [SCOPE.md](SCOPE.md), including subjects, timetable, attendance, tasks, notes/files, manual results, Focus, Life Track and support |
| R02 | Deferred social/community/career/import/customization features, bots, browser push and live payments | [SCOPE.md](SCOPE.md); these deferrals are not confirmed decisions |
| R03 | Public-site explanation/previews/registration/trial/FAQ/support/legal; native-later copy | [WEBSITE.md](WEBSITE.md) |
| R04 | Keep Vercel/Supabase/Clerk/GitHub; evaluate operational hardening and monitoring/email | [ARCHITECTURE.md](ARCHITECTURE.md); no purchases/configuration approved |
| R05 | Evaluate R2 separately as private object storage, not a full migration | [ARCHITECTURE.md](ARCHITECTURE.md), [COSTS.md](COSTS.md) |
| R06 | Server-authoritative trial and non-destructive expiry policy | [TRIAL_AND_LIMITS.md](TRIAL_AND_LIMITS.md); preserve/read/export/grace decisions still open |
| R07 | Evidence-led staged rollout and recovery gates | [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md); public-registration requirement must remain explicit |

## Verified observations — not approvals

- Read-only live checks on 2026-11-30 confirmed `/subjects` ends at `/launching-soon` and `/sign-up` at `/waitlist`; neither is an accepted student/registration journey.
- Current web source is marketing/admin oriented; former student routes are redirected and missing student pages are not restored by retained APIs/native source. See [WEBSITE.md](WEBSITE.md).
- Actual dependency declarations differ from older locked-stack prose. The observed Next/React/Tailwind versions are facts, not permission for another stack migration.
- Historic scope includes AI, community/bots/payments and old price/limit assumptions. They cannot silently override the newer explicit founder requirements.
- A generic subscription expiry field is not evidence of the required no-card trial. Old five-subject/1 GiB/10 GiB limits and advertised prices are not newly approved beta rules.
- Official base prices have been checked; topology, plan selection, peak performance and budget feasibility have not been verified. No load tests were run for these documents.
- The working tree includes unrelated uncommitted security work. This folder does not certify those edits or update the earlier PR's completion state.

## Open decisions and evidence needed

| ID | Decision | Why it matters / suggested next evidence |
|---|---|---|
| O01 | Exact launch date and go/no-go owner | Back-plan from accepted website and operational evidence |
| O02 | Approve full feature set versus reduced candidate scope; approve each deferral | Prevent historical APIs from expanding scope; retain Life Track/Focus discussion |
| O03 | Trial start event, repeat eligibility and existing-user migration | Define durable grant/expiry and deletion/re-registration treatment |
| O04 | Benefits, Free/trial limits, upload types/sizes, quotas and over-limit rights/grace | Determines user promise, capacity and storage bill |
| O05 | Supported browsers/devices, offline writes, multi-device conflicts and Focus timer lifecycle | Required for reliable saves and honest UX |
| O06 | Active-user definition, response-time percentiles/targets and error budgets | 10,000 users without workload targets is not a testable acceptance claim |
| O07 | Burst windows, steady/soak duration, mixed proportions and file/data distributions | Determines actual simultaneous demand and test spend |
| O08 | RTO/RPO, backup retention, file recovery and incident ownership | Defines clean recovery and acceptable data-loss boundary |
| O09 | Candidate hosting regions/tiers, pooling, upload transport, limiter and operational providers | Requires load reports and cost forecast before decision record |
| O10 | Budget accounting, tax/FX, reserve, one-off testing and spending stop conditions | Prevent base-fee arithmetic from masquerading as production feasibility |
| O11 | Registration verification methods, email responsibility, reminders/support channels | Security, identity bursts and delivery costs |
| O12 | What traction unlocks native apps, measured over what period | Avoid arbitrary native launch date or user-count threshold |
| O13 | Legacy AI/native compatibility and feature gating strategy | No-AI public beta must be enforced server-side without accidental legacy exposure |
| O14 | Academic grading, attendance, expense/streak/timezone semantics | Resolve PRD and candidate-feature gaps before acceptance tests |

## How to resolve a decision

Record founder-approved wording, date, owner, affected scope/PRD references, rationale, measured evidence, cost impact and reversibility. Distinguish discussion from approval. Amend the authoritative PRD/addendum before implementing newly proposed scope; keep conflicting history labeled as history. Unanswered questions stay open—do not convert an example, default, pricing allowance or code presence into consent.

This documentation-only task makes no application changes and requests no commit, push, merge, service activation or deployment.
