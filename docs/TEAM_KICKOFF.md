# Vespor — Team Kickoff

**Read this first. ~10 minutes to understand what we're building, why, and your part in it.**
For the Vespor team · A Gaphatch venture (Tuenx Technologies Pvt. Ltd.)
> ⚠️ **STALE ON THE ROSTER (flagged 2026-07-28, RISK-19).** This document describes a four-person team with per-area swim lanes. Vespor is built by **two full-stack developers — Nisham and Affan — working together across the whole codebase, with no per-area owners** (DEC-039). Treat any ownership table, assignment or "your area" framing below as historical. The current roster is in [`project-space/master-overview.md`](./project-space/master-overview.md); everything else here (product context, process, sprint structure) still applies.


> This is the one doc to get you oriented. Deeper docs are linked at the end. If you read nothing else, read sections 1–4 and 6.

---

## 1. The problem we're solving

Students don't have an *academic* problem — they have a **chaos** problem.

Right now a college student's life is scattered across 6+ apps and a dozen WhatsApp groups: notes in Drive, slides screenshotted to the gallery, deadlines in their head, attendance counted on paper, and the notes they need buried in a class group that scrolled away. To study, they first waste 20 minutes just *finding their stuff*.

**That wasted effort — the stitching-together — is the real enemy of learning.** Every existing tool fixes one slice (Notion = notes, Drive = files, Quizlet = flashcards) and leaves the student to be the glue.

## 2. What Vespor is

**The academic second brain** — one organized, intelligent home for a student's entire academic life:

- **Organize** — subjects, notes, files in one place
- **Plan** — tasks & deadlines on a dashboard
- **Attend smarter** — attendance tracking + a **bunk calculator** ("can I skip tomorrow?")
- **Study with AI** — flashcards, quizzes, explanations generated from *your own notes*
- **Community** — a verified, college-specific library of peer notes & past papers
- **WhatsApp bot** — save notes, ask AI, check attendance, all from chat

**Free** tier builds the daily habit; **Student Pro (₹99/mo)** unlocks unlimited AI, the WhatsApp bot, and more. India-first.

## 3. Why this wins (the moat)

Four things **no competitor bundles together**:
1. **Bunk calculator** — the viral, uniquely-student hook
2. **AI on your *own* material** — not a blank chatbot; it knows your notes
3. **WhatsApp-native** — meets students where they already are
4. **College community** — real network effects, campus by campus

Build any one alone and it's copyable. Together, they're the moat.

## 4. Why us, why now

- **We are the user** — we live this pain every day; we're on the campuses we'll launch on.
- **The timing is right** — AI is finally cheap enough to generate study material from notes; UPI makes ₹99/month viable; WhatsApp opened bot access.
- **We're studio-backed** — Vespor is the first venture of **Gaphatch**, our validation-first studio (a digital sub-company of Tuenx Technologies). That means funding, a real process, and shared resources — not a weekend side project. See [`Gaphatch.md`](./Gaphatch.md).

## 5. Who we are & who owns what

| Person | Role | Owns |
|---|---|---|
| **Mohammad Nisham** | Founder, CEO & Lead Full-Stack Developer | Idea, product, strategy, full-stack dev + tech lead (frontend, backend, database, AI, cloud/infra) |
| **Affan** | Developer | Frontend & backend |
| **Sumayya Hilal** | Operations & Quality Lead | Testing, tracking, docs, community content, emails & support |

Developers cover the full stack — UI, backend, data, AI, cloud — under the founder's technical lead, with a dedicated operations & quality owner keeping it all organized.

**See how your piece drives the product:**
- **Frontend/backend (Affan):** the screens and flows students touch every day — the product *is* the experience you build.
- **Backend/database/AI/cloud (Nisham):** the 45-table schema powers attendance + the **bunk calculator** and keeps every student's data correct and private (row-level security); AI-on-your-own-notes is the **paid hook** — the thing students pay for.
- **Operations & quality (Sumayya):** keeps us organized and catches what's broken — testing, the bug log, project tracking, and the **community content** that fills the library at launch. The team ships faster because someone owns this.

## 6. How we work

- **Stack (locked):** Next.js 14 · Supabase (Postgres + pgvector) · Prisma · Clerk · Claude + OpenAI · Stripe + Razorpay · WhatsApp Cloud API · Vercel. Full guide → [`TEAM_OVERVIEW.md`](./TEAM_OVERVIEW.md) and [`../AGENTS.md`](../AGENTS.md).
- **Source of truth:** the PRD. *If it's not in the PRD, it's not in Beta V1.* → [`Vespor_PRD_BetaV1.md`](./Vespor_PRD_BetaV1.md) + the sprint PRDs.
- **Cadence:** sprint-based (Jira `SCHOLV1`).
- **Quality:** keep the build green (lint + build + types pass); never commit secrets; follow the design tokens (don't hardcode hex).
- **Studio process:** Vespor runs through Gaphatch's validation → build → PMF stages.

## 7. Timeline

```
MVP  ──▶ July 6, 2026     (8 screens + live AI + billing)
Beta ──▶ August 1, 2026   (+ community, Razorpay, WhatsApp bot, monitoring)
```

## 8. The one-sentence version

> Vespor is the academic second brain — one home for everything a student studies, made useful by AI and a peer community, reachable even from WhatsApp — and we're the team that lives the problem and ships fast.

---

## Read next (in order)
1. [`WHY_SCHOLR.md`](./WHY_SCHOLR.md) — the problem & why we exist (the "care" doc)
2. [`PRODUCT_BRIEF.md`](./PRODUCT_BRIEF.md) — what Vespor is, in full
3. [`TEAM_OVERVIEW.md`](./TEAM_OVERVIEW.md) — stack, structure, conventions (most relevant for building)
4. Bigger picture: [`MARKET_ANALYSIS.md`](./MARKET_ANALYSIS.md) · [`GO_TO_MARKET.md`](./GO_TO_MARKET.md) · [`Gaphatch.md`](./Gaphatch.md)
5. The spec: [`Vespor_PRD_BetaV1.md`](./Vespor_PRD_BetaV1.md) + sprint PRDs

Questions? Ask in the team channel — and if something here is unclear, that's a doc bug; tell us so we fix it.

---

*Vespor · Team Kickoff · a Gaphatch venture · Tuenx Technologies Pvt. Ltd.*
