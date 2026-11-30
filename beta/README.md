# Vespor public beta planning

Updated **2026-11-30**. Target: **early January 2027; exact date undecided**.

This folder is a planning proposal, not an implementation specification approved in full, a launch announcement, or evidence of production readiness. Only the founder requirements below are confirmed. Creating these documents does not authorize service purchases, a hosting migration, code changes, a merge, or deployment.

## Index

| Document | Purpose |
|---|---|
| [SCOPE.md](SCOPE.md) | Candidate features, recommended deferrals and PRD differences |
| [WEBSITE.md](WEBSITE.md) | Public site, authenticated student website and verified readiness gaps |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Observed stack and proposed operational architecture |
| [CAPACITY_AND_TESTING.md](CAPACITY_AND_TESTING.md) | 10,000-active-user and separate burst scenarios; acceptance evidence |
| [COSTS.md](COSTS.md) | Official price references, budget arithmetic and unknown costs |
| [TRIAL_AND_LIMITS.md](TRIAL_AND_LIMITS.md) | Confirmed trial promise; proposed entitlement and downgrade behavior |
| [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md) | Unchecked readiness, rollout and recovery gates |
| [DECISIONS.md](DECISIONS.md) | Confirmed decisions, recommendation register and open questions |

## Confirmed founder requirements

1. Target an early January 2027 public beta; exact date remains open.
2. Launch a mobile-friendly student website first, with desktop support too.
3. Release native iOS/Android apps after website traction; define traction before deciding that release.
4. Expect approximately 5,000 initial registered users.
5. Engineer and verify capacity for 10,000 simultaneously active users.
6. Separately test 10,000 simultaneous sign-ins, 10,000 saves, 10,000 file uploads, and a mixed workload.
7. Require responsive pages/actions, reliable saves without lost or duplicated data, available sign-in/uploads, and clean failure recovery.
8. Do not promise zero failures or claim capacity without evidence. Upload sizes, latency targets, burst duration and recovery objectives are undecided.
9. Registration is public.
10. No AI features in beta.
11. A 30-day Pro trial without a card, then Free. Trial benefits and plan limits are undecided.
12. Target operating budget ₹10,000–₹25,000/month, excluding marketing. Requested peak-capacity feasibility within that budget is not established.
13. Include **Life Track** and **Focus Mode** in scope discussions; their detailed acceptance criteria still need approval.

Source: the founder's documentation request on 2026-11-30. See [DECISIONS.md](DECISIONS.md) for stable decision IDs.

## Evidence labels and authority

- **Confirmed:** explicitly stated by the founder in this request.
- **Verified fact:** observed in current repository source or an official provider page; verification scope/date must be stated.
- **Recommendation:** a proposal requiring approval, even where supporting code exists.
- **Open:** not decided or not yet verified. No invented default is a commitment.

The [Beta V1 PRD](../docs/Vespor_PRD_BetaV1.md) and [Sprint 1–5 PRDs](../docs/README.md) remain the existing product scope authorities. The founder's explicit requirements here establish the planning direction where they conflict (for example no AI and web-first). Other differences are proposed amendments, not silent PRD rewrites. Before implementation, reconcile and approve a scoped addendum through [DECISIONS.md](DECISIONS.md). Teacher/institution functionality is not pulled into beta because models exist.

## Current planning status

**Planning only; scope, SLOs, limits, capacity and budget are not signed off.**

The [current project-status document](../docs/PROJECT_STATUS.md) describes the earlier landing-site stabilization. Its native-first/paused-app direction predates this founder request. Historical [build](../docs/BUILD_PLAN.md) and [execution](../docs/EXECUTION_PLAN.md) checkmarks are not current web-readiness evidence.

Source inspection on 2026-11-30 found that student web pages are absent and their old routes redirect to `/launching-soon`; web sign-up redirects to the waitlist. Read-only public HTTP checks confirmed `/subjects` ends at `/launching-soon` and `/sign-up` at `/waitlist`. The retained API and native code cannot substitute for a usable student website. See [WEBSITE.md](WEBSITE.md).

Unrelated security-audit edits already exist in the working tree. They were preserved, not installed, committed, deployed or certified by this documentation task. Source facts describe this working-tree snapshot, not necessarily deployed production. No 10,000-user workload was executed for these documents.

## Next planning sequence — recommended

Approve feature/deferral boundaries → resolve trial and limit rules → define measurable workload/SLO/recovery targets → benchmark a candidate architecture → measure cost → approve implementation and release gates. January is a target window; readiness must be demonstrated rather than inferred from the calendar.
