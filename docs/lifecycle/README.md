# Scholr — Lifecycle Documentation

The complete document set for Scholr, organized by product lifecycle phase. Read this index first; each phase folder holds substantial working documents for that stage.

**Product:** Scholr — the academic second brain for college students (India-first, global ambition).
**Model:** Free + Student Pro (₹99/mo).
**Milestones:** MVP — **Jul 6, 2026** · Beta V1 — **Aug 3, 2026**.
**Live:** https://frontend-ashen-nu-40.vercel.app

> These lifecycle docs are the narrative "why / what / how / after" layer. The canonical scope is still `docs/Scholr_PRD_BetaV1.md` + the Sprint PRDs; the canonical build tracker is `docs/BUILD_PLAN.md` and `docs/EXECUTION_PLAN.md`. Where a lifecycle doc and a PRD disagree, the PRD wins on scope and this index links back to it.

---

## The five phases

| # | Phase | When | Purpose |
|---|-------|------|---------|
| 1 | **Before building** | Discovery & definition | Prove the problem is real and define exactly what to build. |
| 2 | **After building** | Engineering complete | Document the system as-built so it can be run, extended, and audited. |
| 3 | **Before launching** | Pre-launch readiness | Confirm the product, the market motion, and the legals are ready to ship. |
| 4 | **During launching** | Launch execution | Run launch day, watch the system, respond to incidents. |
| 5 | **After launching** | Post-launch | Learn from real usage, fix, and plan the next iteration. |

---

## 1 — Before building (`01-before-building/`)

| Document | What it answers |
|----------|-----------------|
| [PROBLEM_STATEMENT.md](01-before-building/PROBLEM_STATEMENT.md) | What pain are we solving, for whom, and why now? |
| [VISION_AND_GOALS.md](01-before-building/VISION_AND_GOALS.md) | Where is this going, and how will we know we succeeded? |
| [PERSONAS_AND_JOURNEYS.md](01-before-building/PERSONAS_AND_JOURNEYS.md) | Who are the users and what do their days look like? |
| [REQUIREMENTS_SPEC.md](01-before-building/REQUIREMENTS_SPEC.md) | What exactly must the product do (functional + non-functional)? |
| [ARCHITECTURE_DESIGN.md](01-before-building/ARCHITECTURE_DESIGN.md) | How will we build it? Stack, structure, key decisions. |

## 2 — After building (`02-after-building/`)

| Document | What it answers |
|----------|-----------------|
| [ARCHITECTURE_AS_BUILT.md](02-after-building/ARCHITECTURE_AS_BUILT.md) | What did we actually build and how do the pieces connect? |
| [API_REFERENCE.md](02-after-building/API_REFERENCE.md) | What endpoints exist and how do you call them? |
| [DATA_MODEL.md](02-after-building/DATA_MODEL.md) | What does the database look like and how is it protected? |
| [TESTING_QA_PLAN.md](02-after-building/TESTING_QA_PLAN.md) | How do we know it works? |
| [SECURITY_PRIVACY.md](02-after-building/SECURITY_PRIVACY.md) | How is user data kept safe and compliant? |

## 3 — Before launching (`03-before-launch/`)

| Document | What it answers |
|----------|-----------------|
| [LAUNCH_READINESS_CHECKLIST.md](03-before-launch/LAUNCH_READINESS_CHECKLIST.md) | Are we actually ready to ship? |
| [RELEASE_DEPLOYMENT_PLAN.md](03-before-launch/RELEASE_DEPLOYMENT_PLAN.md) | How does code get to production safely? |
| [GTM_LAUNCH_PLAN.md](03-before-launch/GTM_LAUNCH_PLAN.md) | How do the first users find out and sign up? |
| [LEGAL_COMPLIANCE.md](03-before-launch/LEGAL_COMPLIANCE.md) | What legal/privacy obligations must be met first? |

## 4 — During launching (`04-during-launch/`)

| Document | What it answers |
|----------|-----------------|
| [LAUNCH_DAY_RUNBOOK.md](04-during-launch/LAUNCH_DAY_RUNBOOK.md) | Exactly what happens, hour by hour, on launch day? |
| [INCIDENT_RESPONSE_ROLLBACK.md](04-during-launch/INCIDENT_RESPONSE_ROLLBACK.md) | What do we do when something breaks? |
| [LAUNCH_COMMS_PLAN.md](04-during-launch/LAUNCH_COMMS_PLAN.md) | What do we say, where, and when? |

## 5 — After launching (`05-after-launch/`)

| Document | What it answers |
|----------|-----------------|
| [POST_LAUNCH_RETRO.md](05-after-launch/POST_LAUNCH_RETRO.md) | What went well, what didn't, what do we change? |
| [METRICS_AND_KPIS.md](05-after-launch/METRICS_AND_KPIS.md) | Is the product working, in numbers? |
| [POST_LAUNCH_ROADMAP.md](05-after-launch/POST_LAUNCH_ROADMAP.md) | What do we build next? |
| [FEEDBACK_AND_SUPPORT.md](05-after-launch/FEEDBACK_AND_SUPPORT.md) | How do we listen to and support users? |

---

_Last updated: 2026-07-02. Maintainer: keep this index in sync as documents are added._
