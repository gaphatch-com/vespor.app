# Vespor — Team Work Plan & Task Assignments

**How we divide the work, who owns what, and how we run it together.**
For the Vespor team · A Gaphatch venture (Tuenx Technologies Pvt. Ltd.)
> ⚠️ **STALE ON THE ROSTER (flagged 2026-07-28, RISK-19).** This document describes a four-person team with per-area swim lanes. Vespor is built by **two full-stack developers — Nisham and Affan — working together across the whole codebase, with no per-area owners** (DEC-039). Treat any ownership table, assignment or "your area" framing below as historical. The current roster is in [`project-space/master-overview.md`](./project-space/master-overview.md); everything else here (product context, process, sprint structure) still applies.


> New to assigning work? Read §1–§3 first (the *how*), then §4 for concrete tasks. The detailed feature specs live in the sprint PRDs ([`Vespor_Sprint1_PRD.md`](./Vespor_Sprint1_PRD.md) … `Sprint5`) and the milestone plan in [`EXECUTION_PLAN.md`](./EXECUTION_PLAN.md). This doc maps those to *people*.

---

## 1. How to divide work (the simple version)

There are two ways to split work. **We use both:**

1. **By layer / ownership area ("swim lanes")** — each person owns a part of the stack, so two people rarely touch the same file. This is our default.
2. **By feature slice** — a feature (e.g. "attendance") needs frontend + backend + maybe AI. We split that one feature into per-layer tasks and each owner takes their slice.

**Golden rule for working together without colliding:** for any feature that spans layers, **agree the API contract first** (what data the backend returns, what shape) — *then* frontend and backend build in parallel and meet in the middle. This is the #1 thing that lets a small team move fast without stepping on each other.

---

## 2. Who owns what (swim lanes)

| Person | Lane | Owns |
|---|---|---|
| **Nisham** — Founder & Lead Full-Stack Dev | Architecture & integration (works across all areas) | Scope/PRD, architecture calls, **code review (all PRs)**, billing, landing page, backend, database, AI features, cloud/infra, the hardest cross-cutting pieces, unblocking everyone |
| **Affan** — Frontend & Backend | "What students see" | UI for dashboard, subjects, notes editor, attendance, study tools; app shell; onboarding; can take backend routes too |
| **Sumayya** — Operations & Quality | "Keep it organized & working" | Testing/QA & bug log, board & progress tracking, docs/notes, community-content seeding, emails & user support (no-code) |

> These are *primary* lanes, not walls. People help across lanes — but the owner is accountable for that area being done and working.

---

## 3. How we run it (the workflow)

Keep it lightweight — we're a 3-person team.

- **One board** — use the existing **Jira `SCHOLV1`** (or GitHub Issues). Every task is a card: *title · owner · status (To do / Doing / Review / Done) · due date.*
- **Branch + PR per task** — never push straight to `main`. Open a Pull Request; **Nisham reviews and merges.** Keep the build green (lint + build + types must pass).
- **Daily standup (10 min, can be async in WhatsApp)** — each person posts: *yesterday / today / blocked on?* The "blocked on" line is the most important — surface it fast.
- **Weekly demo + plan (Friday)** — show what works, pick next week's tasks together.
- **Definition of Done** (a task isn't "done" until): it works on real data · matches the PRD's acceptance criteria · build is green · PR reviewed & merged · no secrets committed.

---

## 4. Task assignments — MVP (→ July 6)

The MVP is built in phases **M0 → M7** (see [`EXECUTION_PLAN.md`](./EXECUTION_PLAN.md)). Foundation (scaffold, schema, auth — D1–D3) is already done. Here's who drives each phase:

| Phase | What | Primary owner | Helpers |
|---|---|---|---|
| **M0 — Unblock** | Supabase project, run migrations + RLS + storage + seed, Vercel deploy, wire keys | **Nisham** (cloud/infra, schema, Clerk/keys) | — |
| **M1 — Onboarding + shell** | Onboarding wizard → DB, sidebar/topbar, app layout | **Affan** (UI) | Nisham (onboarding API) |
| **M2 — Dashboard + subjects** | Dashboard (streak, cards, chart), subject library CRUD + detail | **Affan** (UI) + **Nisham** (APIs) | — |
| **M3 — Notes + files + tasks** | TipTap notes, file upload, task tracker | **Affan** (UI) + **Nisham** (APIs/storage) | — |
| **M4 — Attendance + bunk calc ⭐** | Attendance marking, ring chart, "safe to bunk?" logic | **Nisham** (bunk logic + API) + **Affan** (UI) | — |
| **M5 — AI study tools ⭐** | Claude flashcards + quiz; deck/flip UI; rate limiting | **Nisham** (AI/API) + **Affan** (UI) | — |
| **M6 — Billing** | Stripe subscription, webhook, free→Pro gating | **Nisham** (lead) | — |
| **M7 — Landing + QA** | Landing page, mobile pass, seed demo, deploy | **Nisham** + **Affan** | all (QA) |

**Reading the table:** where two owners share a phase, that's a *feature slice* — agree the API contract first (§1), then build in parallel.

---

## 5. First week — concrete starting tasks

So everyone can start immediately (this assumes M0 keys are coming):

- **Nisham:** create the Supabase project → run `db:migrate` (45 tables + pgvector) → apply `rls.sql` + `storage.sql` → `db:seed` → verify in Studio → set up Vercel deploy *(unblocks everyone — do this first)*; confirm keys (Supabase + Clerk), verify auth end-to-end once M0 lands; review `prisma/schema.prisma`; draft the API routes for **subjects** (list/create/update/delete) and the **bunk-calculator** function (`src/lib/bunk-calculator.ts`) per Sprint 3 spec; set up the board and review PRs.
- **Affan:** build the **subject library UI** (list, cards, create/edit dialog, color picker) against mock data first, then wire to Nisham's API when ready. Polish the onboarding wizard.
- **Sumayya:** set up the Bug Log, Progress Tracker, and Community Content folder; get board + support-inbox access; do a first test pass of sign-up/onboarding and log anything odd; start gathering community notes/papers for 1–2 colleges.

---

## 6. How to assign a *new* task (repeatable recipe)

When something new comes up, do this:

1. **Find it in the PRD** (or decide it's in scope — if it's not in the PRD, pause and check).
2. **Ask which layer(s) it touches** → frontend? backend? AI? infra?
3. **Assign to that lane's owner.** If it spans layers, **split it** into per-layer sub-tasks (e.g. "Quiz: backend endpoint → Nisham; quiz UI → Affan").
4. **Write a small card:** *title · what done looks like (acceptance criteria) · owner · due date.*
5. **Drop it on the board**, mention the owner, set a due date.
6. **Keep tasks small** — if it'll take more than ~2 days, split it further.

> Tip as a first-time lead: your job isn't to do everything — it's to make sure **every task has one clear owner, one clear "done," and no one is silently blocked.** Run the standup, clear blockers, review PRs. That's the job.

---

## 7. Avoiding the common beginner traps

- **Two people editing the same file** → use swim lanes + small PRs; pull `main` often.
- **"I'm blocked but didn't say"** → the daily standup's *blocked* line exists for this. Say it same-day.
- **Frontend waiting on backend** → frontend builds against mock data first using the agreed API shape; swaps in the real call later.
- **Scope creep** → if it's not in the PRD, it waits. Protect the July 6 / Aug 1 dates.
- **Big-bang merges** → merge small and often; a 2,000-line PR is a review nightmare.

---

*Vespor · Team Work Plan · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
