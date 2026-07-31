# Nine unowned surfaces — rebuild design

**Date:** 2026-07-31
**Parent spec:** `docs/superpowers/specs/2026-07-29-frontend-rebuild-design.md` ("Warm Editorial" v3)
**Contracts:** `docs/superpowers/plans/2026-07-29-rebuild-00-contracts.md`
**Running log:** `docs/project-space/rebuild-cross-plan-notes.md`

## 0. Why this spec exists

Three `merge: v2 feature batch` commits landed on `main` **after** the rebuild
spec, contracts, and plans 03–10 were authored. They brought nine dashboard
routes that no plan owns:

`/expenses` `/forum` `/friends` `/library` `/placements` `/resume` `/schedule`
`/shared-notes` `/skills`

Plans 01–10 are complete. These nine are the corpus' only remaining gap.

**Founder decisions, 2026-07-31:**

1. **All nine ship in Beta V1.** None appears in `docs/Vespor_PRD_BetaV1.md` —
   the PRD is what is stale, not the feature set. CLAUDE.md's "not in the PRD,
   not in Beta V1" rule is overridden here deliberately, and the PRD should be
   amended to match.
2. **Full visual rebuild each**, not a conformance pass — the same treatment
   plans 03–10 gave their surfaces.
3. **Four cluster plans**, split by nav destination, not one mega-plan.

**Timeline, stated plainly:** Beta V1 is 2026-08-01. This is roughly the size of
plans 03–10 combined.

**Execution order** (clusters are numbered in IA order but run in this one, so
the tail is the cheapest thing to cut if the date holds):

1. **Shared prerequisite** — the degraded envelope across all eleven hooks (§2).
   Every cluster's error state depends on it.
2. **Cluster 11 / Study** — smallest, and holds two of the three missing states.
3. **Cluster 12 / Life** — `/expenses` carries a live AI-quota defect (§5).
4. **Cluster 14 / Campus** — `/forum` and `/friends` are the surfaces that make
   a launch-day cohort feel populated.
5. **Cluster 13 / Career** — largest, and the least load-bearing on day one.

## 1. What is actually there (surveyed, not assumed)

All nine are real features, not husks: each has its own Prisma-backed API route
family, its own `use-*` hook, and each page already renders `PageHeader` +
`Panel`. `lib/nav.ts` wires all nine into the rail, the section labels, and ⌘K.

The API routes were audited during this survey and are **clean**: `serviceConfigured()`
guard, `getOrCreateCurrentUser()`, `checkRateLimit()` against a named tier, and
`.strict()` Zod on every body. The two routes whose handlers never mention
`userId` — `forum/[id]` and `study-groups/[id]` — scope their deletes with
`deleteMany({ where: { id, authorId: user.id } })` / `creatorId`, which is an
atomic ownership check, not a gap. **No route work is in scope.**

| Surface | Page lines | Hook(s) | What it is |
| --- | --- | --- | --- |
| `/expenses` | 484 | `use-expenses` | Spend log + charts + AI summary |
| `/forum` | 615 | `use-forum`, `use-study-groups` | Campus Q&A + study groups, two tabs |
| `/friends` | 226 | `use-friends`, `use-user` | Friend requests + streak leaderboard |
| `/library` | 174 | `use-library-items` | Physical library: borrowed + want-to-borrow |
| `/placements` | 96 | `use-internship-applications` | Internship/placement application tracker |
| `/resume` | 706 | `use-resume`, `use-skills`, `use-certifications` | Resume builder + PDF export |
| `/schedule` | 176 | `use-schedule`, `use-class-slots` | Generated study blocks between classes |
| `/shared-notes` (+`[id]`) | 148 | `use-shared-notes` | Notes classmates shared with you |
| `/skills` | 383 | `use-skills`, `use-certifications` | Skill chips + certification log |

## 2. Shared foundations — every surface, no exceptions

Drawn from parent spec §5–6, not invented here.

**Voice.** `.panel` is the only card treatment. Display headings larger and
tighter; exactly one Instrument Serif italic accent word per page title;
JetBrains Mono eyebrows; Bricolage tabular numerals on every stat. AuroraBackground
stays the only ambient element — no glow, grid, scanline, or particle.

**Motion.** Everything routes through `lib/motion.ts` (150/250/400 ms, one
curve). `cr-boot` comes off the six pages still carrying it (`friends`,
`library`, `placements`, `schedule`, `shared-notes`, `shared-notes/[id]`) and is
replaced by the standard page-enter. Dead `tick-corners` strings come out of
`expenses`, `forum`, `friends`, `skills`. `prefers-reduced-motion` is a hard bar
on every path.

**Four states — kill false empties.** Each surface renders skeleton → error card
("Couldn't load — Retry", driven by `degraded`) → designed true-empty with a real
CTA → content. Today `/library` and `/shared-notes` render **no error state at
all** and `/placements` renders **no empty state**, so a failed fetch reads to the
student as "you have nothing".

**The degraded envelope lands once, first.** None of the eleven hooks behind
these surfaces carries it — `use-expenses`, `use-forum`, `use-friends`,
`use-library-items`, `use-internship-applications`, `use-resume`, `use-schedule`,
`use-shared-notes`, `use-skills`, `use-certifications`, `use-study-groups`. They
are the whole remainder of Plan 01 Task 3's sweep (19 of 32 files). This is a
shared prerequisite task, not four copies inside four clusters.

**File splits.** `resume/page.tsx` (706) and `forum/page.tsx` (615) each hold
4–6 components inline. They split into `components/resume/*` and
`components/forum/*` so a page file describes a page.

**Out of scope, by contract:** every API route, every Zod schema, every Prisma
model, every `lib/` calculation. Presentation only.

## 3. The IA gap the clusters must close

`lib/nav.ts` declares that Study absorbs `/shared-notes` + `/library`, Life
absorbs `/expenses` + `/schedule`, Career is `/resume` + `/skills` +
`/placements`, and Campus is `/community` + `/forum` + `/friends`.

**The hub pages do not honour any of it.** `/study` links neither shared-notes
nor library; `/life` links neither expenses nor schedule; `/community` links
neither forum nor friends; `/resume` links `/skills` but not `/placements`. A
student reaching a destination cannot see the surfaces that destination claims.
Every cluster plan closes its own half of this — a `HubSection` entry per
absorbed surface, using the shared component from `components/study/`.

`/resume` line 640 also navigates with `window.location.href = "/skills"`, a full
document reload inside an SPA. It becomes a router push.

## 4. Cluster 11 — Study: `/library`, `/shared-notes`, `/shared-notes/[id]`

The two "notes and books that are not yours" surfaces. Smallest cluster (322
lines), and the one carrying both missing error states — highest correctness
value per line.

- `/library` — borrowed vs want-to-borrow, currently two `Panel`s and a dialog.
  Rebuilt to the panel voice with due-date urgency legible at a glance (a book
  due tomorrow should not look like one due in a month). Reuses the attendance
  band vocabulary (`safe`/`caution`/`critical` tokens) rather than inventing a
  colour language.
- `/shared-notes` — a list with an empty state and nothing else. Gains skeleton,
  error, and a designed empty that points at `/notes` and at study groups (the
  two ways a note arrives).
- `/shared-notes/[id]` — the read view. Gains the same states plus a back
  affordance to the list.
- `/study` hub gains both as `HubSection` entries.

## 5. Cluster 12 — Life: `/expenses`, `/schedule`

- `/expenses` (484) — five inline components (`AddExpenseForm`,
  `SpendOverTimeChart`, `CategoryPie`, `AiSummaryCard`, `RecentExpenses`). The
  charts move onto the `--chart-1..6` tokens the parent spec maps into
  `tailwind.config`, so Recharts stops carrying its own palette. `AiSummaryCard`
  must render the 429 `upgradeRequired` payload as an upgrade CTA (parent spec
  §6) — today an AI-quota rejection is silently dropped on this surface.
  Components extract to `components/expenses/*`.
- `/schedule` (176) — generated study blocks per day. Rebuilt to the panel voice
  with the generate action given a real pending state, and the empty state
  distinguishing "no classes on this day" from "nothing generated yet" — today
  both read the same.
- `/life` hub gains both as `HubSection` entries.

## 6. Cluster 13 — Career: `/resume`, `/skills`, `/placements`

The largest cluster (1,185 lines) and the one destination with no hub page —
`/resume` **is** the Career landing, per Plan 01 deviation 2.

- `/resume` (706) — `ProfileForm`, `EducationSection`, `ExperienceSection`,
  `ProjectsSection`, `SkillsSummary` all split into `components/resume/*`. The
  page becomes composition plus the export action. PDF export gains a pending
  state and an error path (it is a network call that today has neither).
- `/skills` (383) — `SkillChip`, `SkillsPanel`, `AddCertForm`, `CertRow`,
  `CertificationsPanel` extract to `components/skills/*`; chips move onto the
  motion tokens and drop `tick-corners`.
- `/placements` (96) — the thinnest surface and the only one with no empty state
  at all. Gains all four states and an application-stage progression that reads
  as a pipeline rather than a flat list.
- Because Career has no hub, `/resume` carries the cross-links: `/skills` (fixed
  to a router push) **and** `/placements`, which is currently unreachable from
  its own destination's landing page.

## 7. Cluster 14 — Campus: `/forum`, `/friends`

- `/forum` (615) — two tabs (Q&A, Groups) holding six inline components
  (`AskQuestionForm`, `PostSheet`, `PostRow`, `CreateGroupForm`,
  `GroupChatSheet`, `GroupRow`). All extract to `components/forum/*`. Sheets move
  onto the framer presence spec. Vote and accept actions get optimistic states
  with rollback on failure.
- `/friends` (226) — request inbox + streak leaderboard. The leaderboard is the
  one genuinely competitive surface in the product; it gets tabular numerals,
  the student's own row pinned and marked, and a designed empty that explains how
  a friend is added.
- `/community` hub gains both as `HubSection` entries.

## 8. Verification bar

There is no test suite in this repo. The bar per cluster is what CI enforces
plus what only a browser can prove:

1. `npm run lint` clean, `npx tsc --noEmit` clean, `npm run build` clean.
2. Grep gates: no `cr-boot`, no `tick-corners`, no `v2-*`, no `window.location.href`
   navigation in any rebuilt file.
3. Every rebuilt surface renders all four states — verified by driving the dev
   server, including at least one **forced-failure** pass (server stopped or route
   returning 503) to prove the error card appears where an empty state used to.
4. Every absorbed surface reachable from its destination's hub in one click.

## 9. Explicitly out of scope

- API routes, Zod schemas, Prisma models, `lib/` calculations — untouched.
- The `components/control/*` decoration props (Panel ticks/scan, StatusLamp
  pulse) named in parent spec §5.4's delete list. Owned by no plan; still
  post-rebuild sweep work.
- `admin/(panel)`'s `.v2-landing` wrapper — deliberately dark, no plan owns it.
- Amending `docs/Vespor_PRD_BetaV1.md` to cover the nine features. Needed, but it
  is a docs task, not this rebuild.
