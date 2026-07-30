# Rebuild — cross-plan notes

Running log of decisions, deviations from the contracts document, and
obligations handed between plans. Every plan appends here rather than editing
another plan's files.

Contracts: `docs/superpowers/plans/2026-07-29-rebuild-00-contracts.md`

---

## Contracts is older than the code

Three `merge: v2 feature batch` commits landed on `main` **after** the spec,
contracts, and plans 03–07 were authored. The dashboard grew from 16 route
directories to 25. Every assumption contracts makes about the app's surface
count, nav, and file inventory predates those merges.

The nine routes that arrived: `/expenses`, `/forum`, `/friends`, `/library`,
`/placements`, `/resume`, `/schedule`, `/shared-notes`, `/skills`.

**No plan owns any of them.** They are reachable (see below) but none is
scheduled for rebuild. This is the largest open gap in the corpus.

---

## Deviations from contracts (Plan 01)

### 1. Six destinations, not five

Contracts §2 pins five (Today / Study / Subjects / Life / Library). Shipped
six — **Career** was added, because `/resume`, `/skills`, and `/placements`
had no home and contracts' `nav.ts` would have orphaned them entirely: no rail
entry, no bottom-bar slot, and not even a ⌘K "Go to" hit, since palette page
hits derive from `navItems` + `secondaryDestinations`.

Founder decision, 2026-07-30. The mapping:

| Destination | href | Absorbs |
| --- | --- | --- |
| Today | `/dashboard` | `/planner`, `/digest` |
| Study | `/study` | notes, files, ai, review, focus, toolbox, **shared-notes, library** |
| Subjects | `/subjects` | — |
| Life | `/life` | tasks, timetable, attendance, marks, **expenses, schedule** |
| Career | `/resume` | **skills, placements** |
| Campus | `/community` | **forum, friends** |

Library left primary nav in the same move, which incidentally resolves the
`/library` vs `/community` name collision without needing to rename a route.

### 2. Career has no hub page

Career's `href` is `/resume` — an existing page — rather than a `/career` hub.
Contracts' hub convention (§8) would want a hub, but that needs a page and a
plan. Landing on Resume is arbitrary but reachable. **Open:** either write a
`/career` hub plan or accept Resume as the landing surface.

### 3. Bottom bar: full-width, no raised centre

Contracts §2 specified a five-slot capsule with Today raised in the centre.
Six slots do not fit a centred pill at 360px (six × 56px exceeds the available
width), and six has no middle. So the bar is now full-width, edge-to-edge, six
equal `flex-1` slots, no raised slot.

**Consequence:** the raised "Ask Vespor" AI button is gone from mobile. AI is
reachable via Study and ⌘K, but it lost its most prominent mobile entry point.
Flagged as a possible product regression — worth a founder look.

### 4. `src/store/app-store.ts` NOT deleted

Contracts §10.1 lists it for deletion, "grep-verified zero consumers today".
That is no longer true: `components/admin/admin-sidebar.tsx` and
`admin-topbar.tsx` both use `sidebarOpen` / `setSidebarOpen` / `toggleSidebar`
for the admin panel's mobile sheet. The admin panel is outside every plan's
scope, so the deletion law applies — the file stays.

It was **trimmed** instead: `sidebarCollapsed`, `toggleSidebarCollapsed`, and
the entire `persist` middleware are gone (nothing called `.persist` once
`AppShell` stopped rehydrating). Three transient members remain, for admin.

### 5. `PageHeader` keeps `title: ReactNode` and a deprecated `action`

Contracts §6 pins `title: string` and renames `action` → `actions`. Shipping
that verbatim breaks every unmigrated call site at once, and Plan 01 Task 10
explicitly expected to leave those `tsc` errors outstanding — which contradicts
Task 15's "build clean" bar. A red build for the whole parallel window is not
acceptable this close to launch.

Shipped: `accent` and `actions` are new; `title` stays `ReactNode`; `action`
remains as a deprecated alias (`actions ?? action`). New code uses the new
props. **Obligation on Plans 02–10:** migrate your own call sites to
`actions` + a plain-string `title` + one `accent`, and do not add new `action`
usages.

---

## Pending obligations

| Item | Owner | Blocks |
| --- | --- | --- |
| `/study` hub page — Study destination 404s until it lands | Plan 05 (study) | Study tab |
| `/life` hub page — Life destination 404s until it lands | Plan 08 (life-hub) | Life tab |
| `#today-classes` anchor on Today's classes section | Plan 03 (today) | ⌘K `mark-attendance` |
| `/focus?autostart=1` starts a session on mount | Plan 05 (study) | ⌘K `start-focus` |
| `POST /api/notes` `{}` → `/notes/[id]` | Plan 05 (study) | ⌘K `new-note` |
| `?subject=` scoping on `/attendance` and `/marks` | Plan 04 | Life hub, subject hub |
| `FinishSetupInvite` component | Plan 06 | Plan 03 mounts it |
| A plan for the nine unowned surfaces | **unassigned** | their rebuild |

**Two of six primary destinations currently 404.** Plans 05 and 08 must both
land before any deploy.

## Plan 01 work still outstanding

- Task 3 — the 19-hook `degraded` sweep (not started)
- Task 11 — `GlobalActionsHost`, `lib/command-actions.ts`, and the palette's
  action registry (palette page-hits are done; actions are not)
- Task 13 — `npx shadcn@2 add popover switch slider calendar` + `DatePicker`
- Task 14 — `globals.css` pruning, sonner `richColors` removal, and the four
  grep-gated component deletions (`stat-card`, `verdict-badge`,
  `auth-not-configured`, `floating-particles`) — none verified or removed yet

---

## Fixed in passing

`main` could not build. Eight failures, all from the v2 feature merges, none
from rebuild work: a `Buffer`-as-`BodyInit` type error in
`api/resume/export/pdf`, six `react/no-unescaped-entities` errors, and one
unused variable. Fixed in `b055548`. Before that commit, `npm run build`
failed, which means **production could not be deployed**.
