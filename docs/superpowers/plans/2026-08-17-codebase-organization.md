# Codebase Organization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reorganize the repo per the approved spec (`docs/superpowers/specs/2026-08-17-codebase-organization-design.md`): feature folders own their code, `lib/` holds only cross-cutting code, docs answer one question each — with zero behavior change.

**Architecture:** Mechanical moves only — `git mv` files, then rewrite import specifiers with `grep -rl | xargs sed`. No logic edits. Every task ends with the repo gate (lint + build), which is the correctness bar (no test suite exists — per CLAUDE.md, CI runs lint + tsc + prisma validate + build).

**Tech Stack:** Next.js 14 App Router, TypeScript, npm workspaces monorepo. Alias `@/*` → `frontend/src/*` (verify in `frontend/tsconfig.json` before relying on it).

## Global Constraints

- Working dir: `/Users/nishhaamm/Desktop/projects/vespor`. Run gates from repo root.
- **Never `git add -A`** — parallel sessions share this tree. Stage exact paths only.
- `frontend/src/app/**` (incl. `app/api/**`) NEVER moves. Routes stay Next-conventional.
- macOS `sed` needs `sed -i ''`.
- Gates per task: `npm run lint` (root) then `npm run build` (root; runs prisma generate + next build + type-check). Both must exit 0.
- Commit message convention: lowercase prefix, e.g. `refactor: ...` + the Co-Authored-By: Claude line.
- Branch per phase: `chore/org-<phase>` from latest `main`, merged via PR (squash) before the next phase starts.
- Prettier: no semicolons, double quotes — matches existing files.

---

### Task 0: Phase-0 docs — index, archive, map

**Files:**
- Create: `docs/README.md`
- Create: `docs/archive/.gitkeep`
- Create: `CODEBASE_MAP.md` (repo root)
- Modify: `README.md` (add one-line pointer to `docs/README.md`)
- Move: `docs/APP_REDESIGN_PLAN.md`, `docs/DESIGN_AUDIT_2026-07-28.md`, `docs/DESIGN_BRIEF.md`, `docs/CLERK_PRODUCTION_SETUP.md`, `docs/IOS_PARITY_REDESIGN_PLAN.md`, `docs/ONBOARDING.md` → `docs/archive/`

- [ ] **Step 1: Write `docs/README.md`**

Content — one line per doc, grouped by question:

```markdown
# Vespor docs — index

**The question → the doc.** If a doc stops being useful, archive it (never delete).

## What are we building, and what's in scope?
- `Vespor_PRD_BetaV1.md` — Beta V1 scope (authoritative)
- `Vespor_Sprint{1..5}_PRD.md` — per-sprint specs
- `project-space/DECISIONS.md` — every decision + why
- `project-space/RISKS.md`, `project-space/BUGS.md`, `project-space/FEATURES.md` — live trackers

## How do we build it?
- `BUILD_PLAN.md` — roadmap, agents, skills, service setup, risks
- `MIGRATION_ADOPTION_PLAN.md` — Prisma migrations are the only schema path
- `LAUNCH_READINESS.md` — the go/no-go runbook

## What happened today / recently?
- `../updates/todayworkupdate.md` — THE daily log (rotates at 00:00 IST)
- `../workupdate.md` — permanent ledger
- `../HANDOFF.md` — current prod state + session trail (latest on top)
- `../summarizechat.md` — narrative writeups

## Process for contributors
- `../CONTRIBUTING.md`, `../SECURITY.md`, `../AGENTS.md`
- `../CODEBASE_MAP.md` — where every folder lives and what it owns

## Archived (superseded, kept for history)
- `archive/` — old plans and audits
```

- [ ] **Step 2: Archive the six superseded docs**

Run:
```bash
git mv docs/APP_REDESIGN_PLAN.md docs/DESIGN_AUDIT_2026-07-28.md docs/DESIGN_BRIEF.md docs/CLERK_PRODUCTION_SETUP.md docs/IOS_PARITY_REDESIGN_PLAN.md docs/ONBOARDING.md docs/archive/
```

- [ ] **Step 3: Write `CODEBASE_MAP.md`** (one line per folder, exact):

```markdown
# CODEBASE_MAP — where things live

Read this before touching code. Feature code lives in `frontend/src/features/<feature>/`;
shared code in `lib/` or `components/`. `app/` is Next routing ONLY (never add logic there).

| Folder | Owns | Notes |
|---|---|---|
| `frontend/src/app/` | routes + API handlers | Next convention; `app/api/*` validates + delegates |
| `frontend/src/features/*` | per-feature components/hooks/schemas | see spec §1 |
| `frontend/src/lib/auth` | api-auth, admin-auth, rate-limit, plan-gate, bridge-auth | every API route starts here |
| `frontend/src/lib/ai` | DeepSeek client (anthropic.ts), ai-rate-limit, groq, stream-persona | one swappable AI client |
| `frontend/src/lib/attendance` | bunk-calculator, sessions | the ONLY attendance counting code |
| `frontend/src/lib/time` | ist-time | all day-dependent UI goes through this |
| `frontend/src/lib/payments` | stripe, razorpay | guarded no-ops until keys exist |
| `frontend/src/lib/notifications` | digest, digest-render, email, notify | one payload, three renders |
| `frontend/src/lib/integrations` | telegram, whatsapp, supabase, supabase-server, analytics | guarded services |
| `frontend/src/lib/utils.ts` | cn() | |
| `frontend/src/components/ui` | shadcn primitives | add with `npx shadcn@2 add` |
| `frontend/src/components/layout` | shell: sidebar, topbar, providers | |
| `frontend/src/components/shared` | async-states, hub-section, stream-picker | |
| `frontend/src/store` `types` | Zustand store, shared types | |
| `database/` | Prisma schema + migrations | schema edits → `npm run db:migrate` → `npm run sync:schema` |
```

- [ ] **Step 4: Pointer in README.md** — add after the title: `Docs index: [docs/README.md](docs/README.md) · Code map: [CODEBASE_MAP.md](CODEBASE_MAP.md)`.

- [ ] **Step 5: Gate + commit**
```bash
git add docs/README.md docs/archive CODEBASE_MAP.md README.md
git commit -m "docs: index + archive + codebase map (org phase 0)"
```
Push branch `chore/org-0-docs`, open PR, merge (squash).

---

### Task 1: `lib/` — cross-cutting subfolders

**Files:** move 52 `frontend/src/lib/*` files into 7 subfolders; 24 files are feature-scoped and stay in place for Task 4 (do NOT move them here).

Cross-cutting moves (exact):

```bash
cd frontend/src/lib
mkdir -p auth ai attendance time payments notifications integrations motion
git mv api-auth.ts admin-auth.ts rate-limit.ts plan-gate.ts bridge-auth.ts auth/
git mv anthropic.ts ai-rate-limit.ts groq.ts stream-persona.ts ai/
git mv bunk-calculator.ts sessions.ts attendance/
git mv ist-time.ts time/
git mv stripe.ts razorpay.ts payments/
git mv digest.ts digest-render.ts email.ts notify.ts notifications/
git mv telegram.ts telegram-bot.ts whatsapp.ts whatsapp-bot.ts supabase.ts supabase-server.ts analytics.ts clerk-appearance.ts integrations/
git mv motion.ts motion/
```

Wait — `anthropic.ts` does not exist in the listing (CLAUDE.md names it, the actual file is `ai.ts` — the DeepSeek client). Move `ai.ts` to `ai/` and rename to `ai/client.ts` (the historical name is dead; imports update in the same step).

- [ ] **Step 1: Perform the moves** (command above, with `ai.ts` → `ai/client.ts` via `git mv ai.ts ai/client.ts`).

- [ ] **Step 2: Rewrite imports** — exact pattern, one sed per moved file:

```bash
for f in api-auth admin-auth rate-limit plan-gate bridge-auth; do
  grep -rl "@lib/$f" frontend/src | xargs sed -i '' "s#@/lib/$f#@/lib/auth/$f#g"
done
for f in ai-rate-limit groq stream-persona; do
  grep -rl "@lib/$f" frontend/src | xargs sed -i '' "s#@/lib/$f#@/lib/ai/$f#g"
done
grep -rl "@lib/ai\"" frontend/src | xargs sed -i '' "s#@/lib/ai\"#@/lib/ai/client\"#g"
for f in bunk-calculator sessions; do
  grep -rl "@lib/$f" frontend/src | xargs sed -i '' "s#@/lib/$f#@/lib/attendance/$f#g"
done
for f in ist-time; do
  grep -rl "@lib/$f" frontend/src | xargs sed -i '' "s#@/lib/$f#@/lib/time/$f#g"
done
for f in stripe razorpay; do
  grep -rl "@lib/$f" frontend/src | xargs sed -i '' "s#@/lib/$f#@/lib/payments/$f#g"
done
for f in digest digest-render email notify; do
  grep -rl "@lib/$f" frontend/src | xargs sed -i '' "s#@/lib/$f#@/lib/notifications/$f#g"
done
for f in telegram telegram-bot whatsapp whatsapp-bot supabase supabase-server analytics clerk-appearance; do
  grep -rl "@lib/$f" frontend/src | xargs sed -i '' "s#@/lib/$f#@/lib/integrations/$f#g"
done
grep -rl "@lib/motion" frontend/src | xargs sed -i '' "s#@/lib/motion#@/lib/motion/motion#g"
```

Also fix any bare-string imports `from "@/lib"` — search first: `grep -rn '@lib"' frontend/src | head`; if hits exist, update them to the new path manually.

- [ ] **Step 3: Verify no stale references** — expect zero output:
```bash
grep -rn "@/lib/api-auth\"\|@/lib/bunk-calculator\"\|@/lib/ist-time\"\|@/lib/ai\"" frontend/src
```

- [ ] **Step 4: Gate + commit**
```bash
npm run lint && npm run build
git add frontend/src/lib frontend/src
git commit -m "refactor: split lib/ into domain subfolders (org phase 1)"
```
Push `chore/org-1-lib`, PR, merge.

---

### Task 2: Hooks — feature hooks move home

**Files:** move 29 feature-scoped hooks out of `frontend/src/hooks/` into `frontend/src/features/*/hooks/`; 3 stay (cross-cutting): `use-user.ts`, `use-dashboard-layout.ts`, `use-ai.ts` (usage badge spans ai + layout).

Exact moves (each `mkdir -p` then `git mv`):

```bash
cd frontend/src
mkdir -p features/attendance/hooks features/subjects/hooks features/notes/hooks features/files/hooks features/tasks/hooks features/timetable/hooks features/marks/hooks features/habits/hooks features/expenses/hooks features/schedule/hooks features/community/hooks features/forum/hooks features/friends/hooks features/library/hooks features/resume/hooks features/skills/hooks features/placements/hooks features/onboarding/hooks features/settings/hooks features/dashboard/hooks
git mv hooks/use-attendance.ts features/attendance/hooks/
git mv hooks/use-subjects.ts features/subjects/hooks/
git mv hooks/use-notes.ts hooks/use-note-shares.ts hooks/use-shared-notes.ts features/notes/hooks/
git mv hooks/use-files.ts hooks/use-resource-links.ts features/files/hooks/
git mv hooks/use-tasks.ts features/tasks/hooks/
git mv hooks/use-class-slots.ts features/timetable/hooks/
git mv hooks/use-marks.ts features/marks/hooks/
git mv hooks/use-habits.ts features/habits/hooks/
git mv hooks/use-expenses.ts features/expenses/hooks/
git mv hooks/use-schedule.ts features/schedule/hooks/
git mv hooks/use-community.ts features/community/hooks/
git mv hooks/use-forum.ts features/forum/hooks/
git mv hooks/use-friends.ts features/friends/hooks/
git mv hooks/use-library-items.ts features/library/hooks/
git mv hooks/use-resume.ts features/resume/hooks/
git mv hooks/use-skills.ts hooks/use-certifications.ts features/skills/hooks/
git mv hooks/use-internship-applications.ts features/placements/hooks/
git mv hooks/use-modules.ts features/subjects/hooks/
git mv hooks/use-formulas.ts features/notes/hooks/
git mv hooks/use-review.ts features/ai/hooks/
git mv hooks/use-study-groups.ts features/forum/hooks/
git mv hooks/use-study-sessions.ts features/study/hooks/
git mv hooks/use-digest.ts hooks/use-telegram.ts hooks/use-whatsapp.ts features/settings/hooks/
```

- [ ] **Step 2: Rewrite imports** — for each moved hook name `f`:
```bash
# pattern per hook, e.g.:
grep -rl "@/hooks/use-attendance" frontend/src | xargs sed -i '' "s#@/hooks/use-attendance#@/features/attendance/hooks/use-attendance#g"
# ... repeat for every moved hook with its new path
```

- [ ] **Step 3: No stale refs** — `grep -rn "@/hooks/" frontend/src` must list ONLY `use-user`, `use-dashboard-layout`, `use-ai`.

- [ ] **Step 4: Gate + commit** (as Task 1, branch `chore/org-2-hooks`).

---

### Task 3: Components — features own their UI

**Files:** move 138 feature components from `frontend/src/components/*/` into `features/*/components/`. Keep in `components/`: `ui/` (26), `layout/` (17), `shared/` (12), `brand/` (1), `control/` (5), `auth/` (2 — shared auth UI), `landing/` (8 — move to `features/marketing/components/`), `legal/` (1 → keep shared), `launching-soon/` (1 → shared).

Mapping (dir → feature):
`admin`→admin · `ai`+`flashcards`+`quiz`→ai · `attendance`→attendance · `campus`+`community`→community · `dashboard`→dashboard · `expenses`→expenses · `forum`→forum · `habits`→habits · `library`→library · `life`→life · `marks`→marks · `notes`+`shared-notes`→notes · `onboarding`→onboarding · `placements`→placements · `resume`→resume · `schedule`→schedule · `settings`→settings · `skills`→skills · `study`→study · `subjects`→subjects · `tasks`→tasks · `timetable`→timetable · `toolbox`→study

- [ ] **Step 1: Move each dir** — one `git mv frontend/src/components/X frontend/src/features/<feature>/components` per mapping row (mkdir first).
- [ ] **Step 2: Rewrite imports** — per moved dir:
```bash
grep -rl "@/components/attendance" frontend/src | xargs sed -i '' "s#@/components/attendance#@/features/attendance/components#g"
# ... per dir
```
- [ ] **Step 3: No stale refs** — `grep -rn "@/components/\(attendance\|dashboard\|marks\|tasks\|subjects\|notes\|ai\|life\|study\)" frontend/src` → empty.
- [ ] **Step 4: Gate + commit** — branch `chore/org-3-components`. This is the largest task; if build errors appear, fix import typos only — never behavior.

---

### Task 4: Feature-scoped lib files move home + schemas

**Files:** move these from `lib/` into features: `certifications.ts`→skills · `library-items.ts`→library · `expenses.ts`→expenses · `habit-tracker.ts`→habits · `marks.ts`+`grade-scales.ts`+`csv.ts`+`import-marks.ts`+`marks-import-server.ts`→marks · `srs.ts`→ai · `schedule-optimizer.ts`→schedule · `streak-compare.ts`→friends · `nav.ts`+`dashboard-widgets.ts`+`command-actions.ts`+`field.ts`+`ranking.ts`+`degraded.ts`+`subject-colors.ts`+`marketing.ts`+`resume-pdf.tsx`+`prisma.ts`+`utils.ts`+`admin-nav.ts`+`admin-stats.ts` stay in `lib/` (cross-cutting or already correct). `admin-nav.ts`+`admin-stats.ts` → `lib/auth/` (admin surface). `resume-pdf.tsx` → `features/resume/`. `marketing.ts` → `features/marketing/`.

- [ ] **Step 1: Moves** (same pattern as Task 1)
- [ ] **Step 2: Import rewrites** (same sed pattern)
- [ ] **Step 3: Gate + commit** — branch `chore/org-4-lib-tail`.

---

### Task 5: Map refresh + close-out

**Files:** modify `CODEBASE_MAP.md`, `docs/README.md`, `CLAUDE.md` (update the "Repo structure" + "Key files" lines to the new paths), `AGENTS.md` if it names paths.

- [ ] **Step 1: Update CODEBASE_MAP.md** — add every `features/*` row (one per feature: owns, API routes it reads, hooks inside).
- [ ] **Step 2: Update CLAUDE.md** — rewrite the "Repo structure" section to the new layout; update key-file paths (`frontend/src/lib/auth/api-auth.ts` etc.). Keep the rest untouched.
- [ ] **Step 3: Gate + commit** — branch `chore/org-5-docs-closeout`, PR, merge, `vercel deploy --prod`.

**Done when:** `grep -rn "@/hooks/use-attendance" frontend/src` and its siblings all return nothing, `CODEBASE_MAP.md` covers every folder, and lint + build + CI are green on main.
