# Vespor — Project Space

**The founder's operational cockpit.** One folder that tracks everything about the work: features, tasks, bugs, changes, per-area status, feedback, and a running work log. Open this folder and you know instantly what's done, what's broken, what's next.

_Started: 2026-07-04 · Keep this updated as work happens._

> This is the **living tracking layer**. It complements — doesn't replace:
>
> - **Scope authority** → `../Vespor_PRD_BetaV1.md` + the Sprint PRDs (what we're allowed to build)
> - **Big-picture map** → [`master-overview.md`](./master-overview.md) (status, stack, services, roadmap in one snapshot)
> - **Milestone tracker** → `../EXECUTION_PLAN.md`
> - **Sumayya's ops templates** → `../team/sumayya/` (her Google-Sheet guides; this hub is the in-repo record)

---

## The files

| File | What it holds | Update when… |
|---|---|---|
| [`master-overview.md`](./master-overview.md) | The whole project in one page — status, stack, services/keys, roadmap, doc catalog | Anything big changes |
| [`ROADMAP.md`](./ROADMAP.md) | Timeline — phases, milestones, what ships when | Plans/dates shift |
| [`FEATURES.md`](./FEATURES.md) | Every feature: requested → planned → built → shipped, with dates + PRs | A feature is requested, started, or ships |
| [`TASKS.md`](./TASKS.md) | Task board (Done / Doing / To-do / Blocked) by milestone | A task starts, moves, or finishes |
| [`BUGS.md`](./BUGS.md) | Bug log (Open / Fixed) with ID, severity, area, fix ref | A bug appears **or** gets fixed |
| [`CHANGELOG.md`](./CHANGELOG.md) | What shipped, chronological, by date + PR | Anything merges to `main` |
| [`WORKLOG.md`](./WORKLOG.md) | Dated journal of work sessions (the update / work log) | End of a work session |
| [`DECISIONS.md`](./DECISIONS.md) | Decision log (ADR) — key choices + the **why** | A notable product/tech decision is made |
| [`RISKS.md`](./RISKS.md) | Risk register — likelihood, impact, mitigation | A risk appears or its status changes |
| [`LAUNCH_CHECKLIST.md`](./LAUNCH_CHECKLIST.md) | Go/no-go gates for MVP + Beta | Approaching a milestone |
| [`WIREFRAMES.md`](./WIREFRAMES.md) | Text/ASCII layouts + screen inventory of the app | A screen's layout changes |
| [`FEEDBACK.md`](./FEEDBACK.md) | User/tester feedback: source, type, theme, action | Any feedback comes in |
| [`GLOSSARY.md`](./GLOSSARY.md) | Shared vocabulary (stream, mode, bunk calc, guarded…) | A new term needs defining |
| [`areas/frontend.md`](./areas/frontend.md) | Frontend: built / changed / to-do | Frontend work happens |
| [`areas/backend.md`](./areas/backend.md) | Backend (API routes, libs) | Backend work happens |
| [`areas/database.md`](./areas/database.md) | Database (schema, Prisma, RLS) | Schema/DB work happens |
| [`areas/ai.md`](./areas/ai.md) | AI (routes, provider, prompts) | AI work happens |
| [`areas/mobile.md`](./areas/mobile.md) | Mobile (native SwiftUI iOS + Compose Android) | Mobile work happens |

---

## How to update (the rules)

- **A bug shows up** → add a row to [`BUGS.md`](./BUGS.md) with the next `BUG-###` ID and status `🆕 Open`.
- **A bug gets fixed** → flip its status to `✅ Fixed`, add the fix date + PR #.
- **A feature is requested/planned/started/ships** → add or update its row in [`FEATURES.md`](./FEATURES.md).
- **A task moves** → update [`TASKS.md`](./TASKS.md).
- **Something merges to `main`** → add a line to [`CHANGELOG.md`](./CHANGELOG.md).
- **End of a work session** → add a dated entry to [`WORKLOG.md`](./WORKLOG.md).
- **Feedback arrives** → log it in [`FEEDBACK.md`](./FEEDBACK.md).
- Touching a specific area? Update the matching [`areas/`](./areas/) file's **Changed** and **To-do** sections.

## Legends (used across all files)

- **Task / feature status:** ⬜ To do · 🔄 Doing · 👀 Review · ✅ Done · ⛔ Blocked
- **Bug status:** 🆕 Open · 🔧 In progress · ✅ Fixed · ↩️ Reopened
- **Bug severity:** 🔴 Blocker · 🟠 Major · 🟡 Minor
- **IDs:** bugs `BUG-001…`, features `FEAT-001…`. Dates absolute (`YYYY-MM-DD`).
- **PR refs:** link the GitHub PR number (`#43`) wherever an entry maps to code.

---

**Milestones:** MVP → **2026-07-06** · Beta V1 → **2026-08-01**.
**Live:** https://vespor-in.vercel.app (primary; `vespor-phi-opal.vercel.app` also serves)
