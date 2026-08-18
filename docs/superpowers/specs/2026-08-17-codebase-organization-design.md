# Codebase Organization Design — Vespor

**Date:** 2026-08-17 · **Status:** Approved · **Owner:** Nisham

## Goal

Reorganize the repo so that every future change is findable: features own their
code, shared code lives in named layers, and every doc answers exactly one
question. Purely structural — zero behavior change, verified by lint + build +
CI at every phase.

## Section 1 — Target layout

```
frontend/src/
  app/                          # STAYS (Next routing = URL map, incl. app/api/ — Next requires routes here)
  features/                     # NEW — one folder per feature, everything it owns inside
    attendance/  subjects/  notes/  files/  tasks/  timetable/  marks/
    habits/  expenses/  schedule/  ai/  community/  forum/  friends/
    library/  resume/  skills/  placements/  onboarding/  settings/  admin/
    dashboard/  life/  study/   # hub features — compose other features' sections
                                # (e.g. dashboard/today-classes renders attendance + marks data)
      components/               # feature UI
      hooks/                    # feature data hooks
      schemas.ts                # feature Zod payload schemas (used by app/api routes)
  lib/                          # CROSS-CUTTING only — used by 2+ features
    auth/        # api-auth, admin-auth, rate-limit, plan-gate
    ai/          # anthropic (DeepSeek client), ai-rate-limit, groq, stream-persona
    attendance/  # bunk-calculator, sessions — shared by attendance + dashboard + marks
    time/        # ist-time
    utils.ts     # cn()
  components/                   # SHARED only: ui/ (shadcn), layout/, shared/ (async-states), brand/
  hooks/                        # cross-cutting only: use-user, use-dashboard-layout, use-ai-usage
  store/  types/  styles/       # stay as-is
```

### Rules

1. **Feature folder owns its feature.** Components, hooks, and schemas for X
   live in `features/X/`. Import from `@/features/X/...`.
2. **`lib/` = shared across features only.** A file used by one feature moves
   into that feature. When a second feature needs it, move it to `lib/`.
3. **`app/` stays thin.** Pages import from features; `app/api/*` handlers stay
   Next-conventional and import feature logic — no business logic inside route
   files.
4. **Moves are `git mv` + import-path fixes only.** No rewrites, no behavior
   change. Build gate + deploy between phases.
5. **Components/ exists for shared UI only** — a component used by one feature
   belongs in that feature.

## Section 2 — Doc system

```
README.md                  # what Vespor is + how to run it (refresh)
docs/README.md             # THE index: every doc by the question it answers
  Scope & decisions        # Vespor_*_PRD*.md → BUILD_PLAN.md → project-space/{DECISIONS,BUGS,RISKS}.md
  Working today            # updates/todayworkupdate.md  (the ONLY daily log)
  History                  # workupdate.md (ledger) + docs/archive/
  Session trail            # HANDOFF.md (latest on top) + summarizechat.md (narratives)
  Process                  # CONTRIBUTING, SECURITY, MIGRATION_ADOPTION_PLAN, LAUNCH_READINESS
docs/archive/              # superseded plans (APP_REDESIGN_PLAN, DESIGN_AUDIT, CLERK_PRODUCTION_SETUP…)
CODEBASE_MAP.md            # code twin of docs/README.md: one line per folder
```

### Rules

1. **One question → one doc.** "What's live now?" = HANDOFF. "What happened
   today?" = updates/todayworkupdate. "Why?" = DECISIONS.
2. **Archive, never delete.** Stale plans move to `docs/archive/`.
3. **CODEBASE_MAP.md** lists every folder with: what it owns, its API routes,
   which hooks feed it. Updated when folders move — the map is the first file
   to read before any change.

## Section 3 — Phasing (incremental, each phase its own PR + deploy)

| Phase | Work | Risk |
|---|---|---|
| 0. Docs | `docs/README.md` index, archive stale docs, refresh `CODEBASE_MAP.md`, consolidate the daily-log pointers | none (docs only) |
| 1. `lib/` split | `git mv` 52 lib files into `lib/{auth,ai,attendance,time}` + import fixes | low (mechanical) |
| 2. Hooks split | data hooks → their feature folders; cross-cutting hooks stay in `hooks/` | low |
| 3. Components split | 190 components → `features/*/components`; only shared remain in `components/` | medium (largest) |
| 4. Lib tail | feature-scoped `lib/` files move into their features (schemas.ts extraction deferred — route files keep their Zod schemas; revisit if route files grow) | low |

**Constraints:** Next `app/` (incl. `app/api/`) never moves. Parallel sessions
share the tree — each phase is a short-lived branch merged quickly; no `git
add -A`. Every phase ends lint + build + CI green and a prod deploy.

**Done when:** a stranger can answer "where does feature X live?" from
`CODEBASE_MAP.md` alone, and adding a new feature = one new folder + one map
line.
