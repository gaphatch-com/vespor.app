# Rebuild 01 — Foundations & Shell (runs first, alone)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Contracts mapping:** this plan file is the "**Plan 01 — Foundations & Shell**" of `docs/superpowers/plans/2026-07-29-rebuild-00-contracts.md` (§10.1). That document is **binding law**. Where it pins a file's complete contents (§1 `motion.ts`, §2 `nav.ts`, §3.1 `degraded.ts`, §4 `async-states.tsx`, §5.3 `subject-colors.ts`, §6 `page-header.tsx`, §7.1 `command-actions.ts`, §9 `marketing.ts`), this plan **does not restate the code** — it says "create exactly as pinned" and adds only the steps and checks. Restating would let the two documents drift.

> **This plan is serial.** It merges to `main` **alone**, before any of Plans 02–07 start. Every other plan branches from merged Plan 01 and assumes its outputs exist. Do not run this in parallel with anything.

**Goal:** Build the foundations the other six plans consume — one motion vocabulary, one nav source of truth with five destinations, a degraded-data contract across all 19 read hooks, a four-state rendering kit, the subject-color and radius token systems, `PageHeader` v2, the ⌘K action registry, and a rebuilt app shell (fixed 5-item rail, derived bottom bar, no collapse state).

**Architecture:** Five new `lib/` modules and two new `components/shared/` modules become the vocabulary; the shell components are then rewritten to consume them. The shell loses all of its own state — `src/store/app-store.ts` existed only to hold `sidebarCollapsed`, so removing collapse mode removes the store, and Zustand stops being part of the shell entirely. `nav.ts` becomes the single array both the desktop rail and the mobile bottom bar derive from, which is what kills the current bug where `bottom-nav.tsx` hardcodes its own slot list. The 19-hook sweep is mechanical and identical per file, so it is one task with a per-file checklist rather than 19 tasks.

**Tech stack:** Next.js 14 App Router · TanStack Query v5 · framer-motion (behind `@/lib/motion` only) · shadcn/ui pinned to v2 · Tailwind 3.4 semantic tokens · lucide-react · sonner.

## Global constraints (binding — from the spec + contracts)

- **Prettier:** no semicolons, double quotes, 2-space indent, `trailingComma: es5`.
- **shadcn pinned to v2:** new primitives via `npx shadcn@2 add <name>` only (v3 assumes Tailwind 4).
- **No URL renames.** No route moves in this plan. `(dashboard)` stays prefix-less and `force-dynamic`. Clerk env routes untouched. `src/middleware.ts` is **Plan 07's** — do not touch it.
- **No API route, Prisma model, or migration change.** The subject-color migration is display-side only: `Subject.color` is validated `z.string().trim().max(30)` (`app/api/subjects/route.ts:46`, `[id]/route.ts:14`), so token keys are storable with zero API change and **no DB rows are rewritten**.
- **Guarded-services convention is preserved, not weakened.** Hooks still swallow 401/404/503 so the app builds and runs with zero service keys — the swallow now just travels with a `degraded` flag.
- **Reduced-motion is a hard bar:** every framer usage goes through `useReducedMotion()` + `motionSafe()`; every new CSS animation gets a `@media (prefers-reduced-motion: reduce)` block. No new `@keyframes` in this plan.
- **DEC-027:** never white text on the v2 orange (`#E87A45` is 2.88:1 against white). Orange fills pair with `--primary-foreground` (near-black).
- **Correctness bar:** `npm run lint` + `npx tsc --noEmit` (from `frontend/`) + `npm run build` clean. **There is no test suite in this repo** — that trio plus the manual checks in each task is the bar.
- **NEVER `git add -A`** — parallel sessions share this working tree. Stage named files only.
- **Deletion law (contracts §10):** before any delete, `grep -rn "<basename-or-symbol>" frontend/src`. A consumer outside this plan's file list means **do not delete** — leave the file and record it in `docs/project-space/rebuild-cross-plan-notes.md`. Never break the build for a cleanup.

### A note on how the shell tasks are written

Contracts pins the *end state* of the shell but not its current code, and the current shell files (`app-shell.tsx`, `sidebar.tsx`, `sidebar-nav.tsx`, `topbar.tsx`, `bottom-nav.tsx`, `page-transition.tsx`, `providers.tsx`, `command-palette.tsx`) are not reproduced in any contract. So those tasks specify **required end state + acceptance checks**, and instruct you to read the file first and rewrite it to meet them. They deliberately do **not** contain invented line numbers or diffs — if a step here disagrees with what you find in the file, the file wins on current-state facts and contracts wins on target-state facts.

## Files owned by this plan (contracts §10.1)

**Create:** `src/lib/motion.ts` · `src/lib/degraded.ts` · `src/lib/subject-colors.ts` · `src/lib/marketing.ts` · `src/lib/command-actions.ts` · `src/components/shared/async-states.tsx` · `src/components/shared/global-actions-host.tsx` · `src/components/ui/popover.tsx`, `switch.tsx`, `slider.tsx`, `calendar.tsx` (via `npx shadcn@2 add`) · `src/components/ui/date-picker.tsx`

**Modify:** `src/lib/nav.ts` · `src/app/globals.css` · `tailwind.config.ts` · `src/app/(dashboard)/layout.tsx` · `src/components/layout/app-shell.tsx`, `sidebar.tsx`, `sidebar-nav.tsx`, `topbar.tsx`, `bottom-nav.tsx`, `page-header.tsx`, `page-transition.tsx`, `providers.tsx` · `src/components/ui/sonner.tsx`, `card.tsx` · `src/components/shared/command-palette.tsx` · **all 19 files in `src/hooks/`**

**Delete:** `src/store/app-store.ts` · `src/components/shared/stat-card.tsx` · `src/components/shared/verdict-badge.tsx` · `src/components/shared/auth-not-configured.tsx` · `src/components/auth/floating-particles.tsx` (each grep-gated — see Task 14)

**Frozen — this plan must not restyle or edit:** `src/components/shared/empty-state.tsx`, `confirm-dialog.tsx`, `src/components/layout/aurora-background.tsx`, `theme-toggle.tsx`, `theme-color-meta.tsx`, `user-menu.tsx`, `analytics-provider.tsx`, `pwa-register.tsx`.

**Explicitly not ours:** `src/middleware.ts` (Plan 07) · `site-header.tsx`, `site-footer.tsx` (Plan 07) · every `app/(dashboard)/*/page.tsx` surface (Plans 02–07) · `src/components/dashboard/`, `subjects/`, `tasks/`, `habits/`, `attendance/`, `marks/`, `timetable/`, `notes/`, `files/`, `ai/`, `community/`, `onboarding/`, `landing/` (Plans 02–07).

## Cross-plan obligations this plan provides (contracts §10.9)

| Obligation | Consumer |
| --- | --- |
| `lib/motion.ts` vocabulary + CSS motion vars | all plans |
| `nav.ts` v2 (5 destinations, `activePrimary`/`activeDestination`) | shell (here), ⌘K (here) |
| `degraded` on all 19 read hooks | all surface plans |
| `PageSkeleton` / `ErrorCard` / re-exported `EmptyState` | all surface plans |
| `lib/subject-colors.ts` (`subjectColorKey`/`subjectColorVar`/`SUBJECT_BG`/`SUBJECT_TEXT`) | Plans 02, 03, 04, 05 |
| Radius scale (`rounded-xl` = 1rem) + `.panel`-voiced shadcn `Card` | all plans |
| `PageHeader` v2 (`{eyebrow, title, accent, subtitle, actions}`) | all surface plans |
| `openNewTask()` / `openNewSubject()` | Plans 02, 03, 05 |
| `getPrimaryCta()` + `LAUNCH_DATE` | Plan 07 |
| ⌘K `mark-attendance` expects `id="today-classes"` | Plan 02 provides |
| ⌘K `start-focus` expects `/focus?autostart=1` | Plan 04 provides |
| ⌘K `new-note` expects `POST /api/notes` `{}` → `/notes/[id]` | Plan 04 provides |

---

## Task 1: `lib/motion.ts` + CSS motion vars

**Files:**

- Create: `frontend/src/lib/motion.ts`
- Modify: `frontend/src/app/globals.css` (`:root` only)

**Steps:**

- [ ] Create `src/lib/motion.ts` with **exactly** the contents pinned in contracts §1 (re-exports of `useReducedMotion`/`AnimatePresence`/`motion`; `DUR`; `EASE`; `EASE_CSS`; `tFast`/`tBase`/`tSlow`; `pageEnter`/`listItem`/`listStagger`/`presence`; `motionSafe`).
- [ ] Add the four motion vars to `:root` in `globals.css`, exactly as pinned in contracts §5.1's first block: `--dur-fast: 150ms`, `--dur-base: 250ms`, `--dur-slow: 400ms`, `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`. Put them at the top of `:root` under a `/* Motion tokens — lib/motion.ts mirrors these. */` comment. Do **not** duplicate them into `.dark` (durations are not themed).
- [ ] `npx tsc --noEmit` clean.

**Verification:**

- [ ] `grep -rn "framer-motion" frontend/src --include=*.tsx --include=*.ts | grep -v "src/lib/motion.ts"` — every remaining hit is a file this plan has not rewritten yet. Record the list; by end of plan, every file **this plan owns** imports from `@/lib/motion` instead. Files owned by Plans 02–07 keep their direct imports until those plans land.
- [ ] `EASE` and `EASE_CSS` describe the same curve — confirm the numbers match by eye (`[0.22, 1, 0.36, 1]` vs `cubic-bezier(0.22, 1, 0.36, 1)`).

---

## Task 2: `lib/degraded.ts`

**Files:**

- Create: `frontend/src/lib/degraded.ts`

**Steps:**

- [ ] Create the file with **exactly** the contents pinned in contracts §3.1 — `Degradable<T>` and `fetchDegradable<T>(url, fallback, init?)`.
- [ ] Confirm the status list is exactly `401 | 404 | 503` and that any other non-2xx **throws** (that is TanStack's `isError` path, and it must stay distinguishable from `degraded`).
- [ ] `npx tsc --noEmit` clean.

---

## Task 3: The 19-hook degraded sweep

**Files (all under `frontend/src/hooks/`):** `use-ai.ts` · `use-attendance.ts` · `use-class-slots.ts` · `use-community.ts` · `use-digest.ts` · `use-files.ts` · `use-formulas.ts` · `use-habits.ts` · `use-marks.ts` · `use-modules.ts` · `use-notes.ts` · `use-review.ts` · `use-study-sessions.ts` · `use-subjects.ts` · `use-tasks.ts` · `use-telegram.ts` · `use-user.ts` · `use-whatsapp.ts` · `use-dashboard-layout.ts`

> Contracts §3.6 names 19 hook *files*; several export more than one read hook (`use-attendance.ts` → `useAttendance`, `useAttendanceSummary`, `useUnmarkedSessions`; `use-digest.ts` → `useDigest`, `useNotificationPrefs`; `use-marks.ts` → `useMarks`, `useGradeScales`; `use-notes.ts` → `useNotes`, `useNote`). **Every read hook converts, not just one per file.**

**The pattern** (contracts §3.2, worked on `use-tasks.ts`): replace the hand-rolled `fetch` + status-swallow with `fetchDegradable`, then spread the query result and override `data` / add `degraded`:

```ts
return {
  ...query,
  data: query.data?.data,
  degraded: query.data?.degraded ?? false,
}
```

**Binding rules while sweeping (contracts §3):**

- [ ] **Query keys do not change** — they keep embedding the Clerk `user?.id` exactly as today. Only the cached value's shape changes, which is invisible outside the hook.
- [ ] `data`'s external type is unchanged (`T | undefined`). Call sites keep reading `data`, `isPending`, `isError`, `refetch` with no edit.
- [ ] **Mutation hooks are untouched** — every `useMutation`, every `invalidateQueries` key, verbatim. `useMarkAttendance`/`useMarkSession` still invalidate the whole `["attendance", user?.id]` tree.
- [ ] `staleTime` / `gcTime` / `enabled` are preserved **verbatim per hook** — do not normalize them.
- [ ] **`use-user.ts` special case:** `fetchCurrentUser` returns `{ data: null, degraded: true }` on 401/404/503. A signed-out visitor must still read as `data === null`, and **only shell-level gates** may interpret `useUser().degraded` — a signed-out visitor is not an error and must never render `ErrorCard`.

**Steps:**

- [ ] Work the files in the order listed. For each: read it, convert every read hook in it, leave mutations alone, `npx tsc --noEmit`.
- [ ] Tick each file only after `tsc` is clean with it converted.
- [ ] After all files: `grep -rn "res.status === 401" frontend/src/hooks` returns **only** hits inside `use-user.ts`'s special case (if it keeps an explicit check) — everything else routes through `fetchDegradable`.

**Verification:**

- [ ] `npx tsc --noEmit` clean across the repo — this is the real check, because every call site in the app consumes these hooks and a shape mistake surfaces here.
- [ ] `npm run build` clean.
- [ ] Spot-check three consumers that this plan does **not** own (any `app/(dashboard)/*/page.tsx`) and confirm they still compile untouched. If a consumer breaks, the hook's `data` override is wrong — fix the hook, do not edit the consumer (it belongs to another plan).

---

## Task 4: `components/shared/async-states.tsx`

**Files:**

- Create: `frontend/src/components/shared/async-states.tsx`

**Steps:**

- [ ] Create the file with **exactly** the contents pinned in contracts §4 — `PageSkeleton({rows = 4, className})`, `ErrorCard({onRetry, title?, body?, className?})`, and the re-export of `EmptyState` + `EmptyStateProps` from `@/components/shared/empty-state`.
- [ ] Confirm `empty-state.tsx` itself is **not edited** (frozen, dozens of call sites).
- [ ] Confirm `PageSkeleton` carries `role="status"`, `aria-label="Loading"`, and an `sr-only` "Loading…" — the skeleton is the loading announcement for screen readers.
- [ ] Confirm `ErrorCard` always renders a Retry button; there is no no-retry variant.
- [ ] `npx tsc --noEmit` clean.

**Verification:**

- [ ] Render both in a scratch page (or Storybook-free: temporarily mount in any owned surface, then revert) in light **and** dark, confirm `.panel` reads correctly in both and the caution icon uses `text-caution`.

---

## Task 5: Token additions — subject palette, chart/subject scales, radius `xl`

**Files:**

- Modify: `frontend/src/app/globals.css` (`:root` + `.dark`)
- Modify: `frontend/tailwind.config.ts`

**Steps:**

- [ ] Add the six `--subject-1..6` pairs to `:root` exactly as pinned in contracts §5.1 (light values are the exact HSL conversions of the six hex currently hardcoded in `subject-dialog.tsx`).
- [ ] Add the six lifted `--subject-1..6` values to `.dark` exactly as pinned in §5.1.
- [ ] Leave `--chart-1..6` **unchanged** in both modes — they are the data-viz palette; subjects now have their own.
- [ ] Add the `chart` and `subject` color scales to `theme.extend.colors` in `tailwind.config.ts` exactly as pinned in §5.2 (yields `bg-subject-1`, `text-chart-3`, `bg-subject-4/10`).
- [ ] Change `theme.extend.borderRadius` to the four-key form pinned in §5.4 — **adding `xl: "calc(var(--radius) + 0.25rem)"`** above the existing `lg`/`md`/`sm`. With `--radius: 0.75rem`, `rounded-xl` now renders 1rem, the exact size `rounded-2xl` used to.
- [ ] `npm run build` (Tailwind must regenerate; a malformed color scale fails here, not in `tsc`).

**Verification:**

- [ ] In devtools, an element with `bg-subject-3` resolves to `hsl(152 39% 40%)` in light and `hsl(152 40% 52%)` in dark.
- [ ] An element with `rounded-xl` computes `border-radius: 16px`.
- [ ] `rounded-2xl` still works (Tailwind's default scale is extended, not replaced) — it is now a **lint-by-review** offense in rebuilt code, not a build error.

---

## Task 6: `lib/subject-colors.ts`

**Files:**

- Create: `frontend/src/lib/subject-colors.ts`

**Steps:**

- [ ] Create the file with **exactly** the contents pinned in contracts §5.3 — `SubjectColorKey`, `SUBJECT_COLOR_KEYS`, the `LEGACY_HEX` map, `subjectColorKey()`, `subjectColorVar()`, `SUBJECT_BG`, `SUBJECT_TEXT`.
- [ ] Confirm `subjectColorKey` is total: token key passes through, legacy hex maps (case-insensitively), `null`/`undefined`/garbage all fall back to `"subject-1"`. It must never throw and never return `undefined`.
- [ ] Confirm the static class maps exist and are exhaustive — Tailwind's scanner cannot see computed class names, so consumers must never build `` `bg-${key}` `` template literals.
- [ ] `npx tsc --noEmit` clean.

**Verification:**

- [ ] `subjectColorKey("#c4501f")` → `"subject-1"` (lowercase hex must map — the function upper-cases before lookup).
- [ ] `subjectColorKey("subject-4")` → `"subject-4"`.
- [ ] `subjectColorKey(null)` → `"subject-1"`.
- [ ] No DB write happens anywhere in this task — this is display-side only.

---

## Task 7: One card voice — shadcn `Card` re-token + radius rewrite in owned files

**Files:**

- Modify: `frontend/src/components/ui/card.tsx`
- Modify: every file **this plan owns** that contains `rounded-2xl` or `rounded-3xl`

**Steps:**

- [ ] Rewrite only the base `Card` div in `card.tsx` to `cn("panel rounded-xl text-card-foreground", className)`, exactly as pinned in contracts §5.5. Leave `CardHeader`/`CardTitle`/`CardDescription`/`CardContent`/`CardFooter` untouched.
- [ ] Leave `.panel` in `globals.css` exactly as it is — it is already the canonical card and this task makes `Card` match it, not the other way round.
- [ ] Apply the §5.4 rewrite table to the files this plan owns only: `rounded-xl` → `rounded-lg`, `rounded-2xl` → `rounded-xl`, `rounded-3xl` → `rounded-xl`; `rounded-full`/`md`/`sm`/`lg` unchanged. **Rendered sizes are unchanged by this rewrite** — it is a rename onto the new scale, not a visual change.
- [ ] Do **not** touch `rounded-*` in files owned by Plans 02–07; each plan applies the table to its own files.

**Verification:**

- [ ] A `<Card>` and a `<div className="panel rounded-xl">` are pixel-identical in light and dark (same bg, same hairline border, same warm shadow, same dark inset highlight).
- [ ] `grep -rn "rounded-2xl\|rounded-3xl" <this plan's owned files>` returns nothing.
- [ ] `grep -rn "border bg-card" frontend/src/components/layout frontend/src/components/shared frontend/src/components/ui` — no hand-rolled card combos remain in owned files.

---

## Task 8: `nav.ts` v2 — five destinations

**Files:**

- Modify: `frontend/src/lib/nav.ts` (full rewrite)

**Steps:**

- [ ] Replace the file with **exactly** the contents pinned in contracts §2 — `NavItem`, `navItems` (Today/Study/Subjects/Life/Library), `secondaryDestinations` (13 items), `longestMatch`, `activePrimary`, `activeDestination`.
- [ ] Confirm `NavGroup` and `navGroupOrder` are **deleted** (five flat items need no grouping).
- [ ] Confirm Settings appears **only** in `secondaryDestinations` (`section: "Account"`) — it leaves primary nav and is reachable via the user menu and ⌘K.
- [ ] `grep -rn "navGroupOrder\|NavGroup" frontend/src` — every hit must be in a file this plan rewrites (the shell). If a hit lands in a Plan 02–07 file, that plan is consuming a symbol that is about to vanish: record it in `docs/project-space/rebuild-cross-plan-notes.md` and keep going (their rebase resolves it).
- [ ] `npx tsc --noEmit` clean.

**Verification (`longestMatch` semantics — get these right, the whole shell depends on them):**

- [ ] `activePrimary("/dashboard")` → Today.
- [ ] `activePrimary("/planner")` → Today (via `match`), and `/digest` likewise.
- [ ] `activePrimary("/notes/abc123")` → Study (prefix match on `/notes`).
- [ ] `activePrimary("/subjects/xyz")` → Subjects.
- [ ] `activePrimary("/settings")` → `null` (Settings is not a primary destination — the rail lights nothing, which is correct).
- [ ] `activeDestination("/settings")` → Settings.
- [ ] `activeDestination("/ai/chat")` → **Ask Vespor**, not AI Tools — this is the longest-prefix rule earning its keep. If you get AI Tools, `longestMatch` is comparing wrong.
- [ ] `activePrimary("/notesomething")` → `null`, **not** Study — the guard is `pathname === prefix || pathname.startsWith(prefix + "/")`, so a partial word must not match.

---

## Task 9: The shell — rail, bottom bar, topbar, `AppShell`, layout

**Files:**

- Modify: `frontend/src/components/layout/sidebar.tsx`, `sidebar-nav.tsx`, `topbar.tsx`, `bottom-nav.tsx`, `app-shell.tsx`
- Modify: `frontend/src/app/(dashboard)/layout.tsx`
- Delete: `frontend/src/store/app-store.ts` (grep-gated, Task 14)

> Read each file before rewriting. The steps below are **required end state**, not diffs.

**Required end state — desktop rail (`sidebar.tsx` + `sidebar-nav.tsx`):**

- [ ] Renders `navItems` in array order — Today, Study, Subjects, Life, Library.
- [ ] Icons **and** labels always visible. **Collapse mode is gone**: no `sidebarCollapsed`, no ⌘B handler, no icon-tile variant, no collapsed tooltips.
- [ ] The mobile hamburger and the slide-over `Sheet` nav are **gone** — mobile navigates via the bottom bar (below).
- [ ] Active state derives from `activePrimary(pathname)` and nothing else. No page-local active logic anywhere in the shell.
- [ ] `sidebar-nav.tsx` is a flat list rendered from `navItems`; it does not know about groups.

**Required end state — mobile bottom bar (`bottom-nav.tsx`):**

- [ ] Renders the same five items, derived as `[navItems[1], navItems[2], navItems[0], navItems[3], navItems[4]]` → **Study · Subjects · Today (center, raised slot) · Life · Library**.
- [ ] **No hardcoded slot array.** This is the specific bug being killed: the current capsule hardcodes its own list, so nav changes silently desync between rail and bottom bar. If you find yourself typing a label string in this file, stop.
- [ ] Active state = `activePrimary(pathname)`, same as the rail.
- [ ] Keeps `.glass` + `.warm-shadow-lg` + `.safe-bottom` (notch safety).

**Required end state — topbar (`topbar.tsx`):**

- [ ] No hamburger (nothing to open).
- [ ] Section label = `activeDestination(pathname)?.label ?? "Vespor"`.
- [ ] Keeps `.glass` + `.safe-top`, `ThemeToggle`, `UserMenu` (all frozen components — mount, don't restyle).
- [ ] Settings is reachable from `UserMenu` — verify the link is present there, since Settings left the rail (contracts §10.1 flags `user-menu.tsx` frozen *because* it must keep that link).

**Required end state — `app-shell.tsx` + `(dashboard)/layout.tsx`:**

- [ ] `AppShell` reads no store and holds no nav state.
- [ ] `GlobalActionsHost` (Task 11) is mounted **once**, beside the existing `ConfirmDialogHost` and `CommandPalette`.
- [ ] `(dashboard)/layout.tsx` keeps `force-dynamic` and keeps `ConfirmDialogHost` mounted exactly once — do not move or duplicate it.
- [ ] No import of `@/store/app-store` remains anywhere.

**Steps:**

- [ ] Rewrite the five layout files to the end state above.
- [ ] `grep -rn "app-store\|sidebarCollapsed" frontend/src` → no hits outside the file being deleted.
- [ ] `grep -rn "Sheet" frontend/src/components/layout` → no nav sheet remains (other `Sheet` uses elsewhere in the app are fine).
- [ ] `npx tsc --noEmit` + `npm run build` clean.

**Verification (real browser, dev server):**

- [ ] Desktop ≥1024px: rail shows five labelled destinations; no collapse control exists; ⌘B does nothing.
- [ ] Mobile <768px: bottom bar shows five items with **Today centered and raised**; no hamburger anywhere.
- [ ] Navigate `/dashboard` → `/notes/[id]` → `/subjects/[id]` → `/settings`: the lit rail item is Today, Study, Subjects, **nothing** respectively; the topbar label reads Today, Notes, Subjects, Settings.
- [ ] Rail order and bottom-bar order both change if you reorder `navItems` — confirm by temporarily swapping two entries, checking both surfaces, then reverting. This proves neither surface hardcodes a list.

---

## Task 10: `PageHeader` v2 and `PageTransition`

**Files:**

- Modify: `frontend/src/components/layout/page-header.tsx` (rewrite in place)
- Modify: `frontend/src/components/layout/page-transition.tsx`

**Steps:**

- [ ] Rewrite `page-header.tsx` with **exactly** the contents pinned in contracts §6 — props `{eyebrow, title: string, accent, subtitle, actions}`, mono uppercase eyebrow at `tracking-[0.14em]`, `font-display text-3xl` title, one `<em className="serif-accent">` accent, quiet subtitle, right-aligned actions.
- [ ] Note the breaking changes for every consuming page: `title` is now `string` (was `ReactNode`), `action` → `actions`, `accent` is new. **Do not fix the call sites in pages you don't own** — `tsc` will flag them, and each surface plan updates its own. Record the failing list in `docs/project-space/rebuild-cross-plan-notes.md`.
- [ ] Serif accents live **only** in `PageHeader`. Pages never wrap their own `<em className="serif-accent">` in body copy.
- [ ] Rewrite `page-transition.tsx` to use `pageEnter` from `@/lib/motion` — enter-only, no exit wait (an exit animation on route change adds perceived latency to every navigation, which is why it is banned).
- [ ] Confirm `page-transition.tsx` early-returns children when `useReducedMotion()` is truthy.

**Verification:**

- [ ] `tsc` errors after this task are **only** `PageHeader` call-site mismatches in Plan 02–07 files. Any error inside `components/layout/` or `components/shared/` is this plan's to fix.
- [ ] With OS "reduce motion" on, route changes have no fade/translate at all.
- [ ] With it off, a route change fades up 4px over 150ms.

---

## Task 11: ⌘K action registry, `GlobalActionsHost`, palette integration

**Files:**

- Create: `frontend/src/components/shared/global-actions-host.tsx`
- Create: `frontend/src/lib/command-actions.ts`
- Modify: `frontend/src/components/shared/command-palette.tsx`

> Order matters: `command-actions.ts` imports the openers from `global-actions-host.tsx`, so create the host first.

**Steps — `global-actions-host.tsx`:**

- [ ] A `"use client"` component mounted once in `AppShell`. It holds `open` state for `TaskDialog` and `SubjectDialog` and flips them on two CustomEvents.
- [ ] Export the constants and dispatch helpers named in contracts §7.2: `NEW_TASK_EVENT` = `"vespor:action:new-task"` / `openNewTask()`, and `NEW_SUBJECT_EVENT` = `"vespor:action:new-subject"` / `openNewSubject()`.
- [ ] Event names follow the naming law `vespor:action:<verb>-<noun>`. **Do not invent an unlisted event name** — contracts §7.2's table is the complete registry, present and future.
- [ ] `TaskDialog` and `SubjectDialog` are owned by Plans 05 and 03 respectively. Mount them by their **current** import paths and props; if a current signature makes that impossible, mount a minimal host now and record the gap in `docs/project-space/rebuild-cross-plan-notes.md` for those plans to wire. Do not edit the dialogs.

**Steps — `lib/command-actions.ts`:**

- [ ] Create with **exactly** the contents pinned in contracts §7.1 — `CommandActionContext`, `CommandAction`, and the static five-action `commandActions` array (`mark-attendance`, `new-task`, `new-note`, `start-focus`, `add-subject`).
- [ ] It is a **static registry**. There is no runtime `register()` API; new actions are added to this array and only here.
- [ ] Note the three cross-plan dependencies these actions carry: `#today-classes` (Plan 02), `/focus?autostart=1` (Plan 04), `POST /api/notes` `{}` → `/notes/[id]` (Plan 04). Until those land, the actions navigate to a page that ignores the anchor/param — acceptable during the parallel window, and all plans merge before any deploy.

**Steps — `command-palette.tsx` (contracts §7.3):**

- [ ] Add `"action"` to the `Hit` union; icon comes from the action, kind label is `"Action"`.
- [ ] **Empty query:** render all five actions in registry order. This **replaces** the current "Type at least two characters" resting state.
- [ ] **Non-empty query:** `results = [...actionHits, ...pageHits, ...serverHits]`. Actions filter case-insensitively on `label` + `keywords`, capped at 5. Page hits derive from `[...navItems, ...secondaryDestinations]`, subtitle = `item.section ?? "Destination"`, capped at 4.
- [ ] Running an action: **close the palette and clear the query first**, then `void action.run({ router, queryClient })` with `queryClient` from `useQueryClient()`. Closing first matters — `new-note` navigates, and a palette still open over a route change looks like a hang.
- [ ] Keep the existing keyboard model (arrows / Enter / scroll-into-view) and the debounced-aborted `/api/search` fetch **exactly** as they are. Keep `OPEN_EVENT` / `openCommandPalette()` — extended, not replaced.
- [ ] Do **not** add `cmdk`. The palette stays hand-rolled on the Dialog primitive.

**Verification:**

- [ ] ⌘K with an empty query lists exactly five actions.
- [ ] Typing `bunk` surfaces "Mark today's classes" (keyword match, not label match) — this proves `keywords` is searched.
- [ ] Typing `att` surfaces both the attendance **action** and the Attendance **destination**, actions first.
- [ ] Typing `digest` surfaces **nothing** named Briefing/Digest as a destination — there is no digest destination in `nav.ts`, which is how the old name mismatch dies.
- [ ] "New task" opens `TaskDialog` from any page in the app.
- [ ] "New note" creates a note and lands on `/notes/[id]` with the palette already closed.

---

## Task 12: `lib/marketing.ts`

**Files:**

- Create: `frontend/src/lib/marketing.ts`

**Steps:**

- [ ] Create with **exactly** the contents pinned in contracts §9 — `LAUNCH_DATE`, `WAITLIST_MODE`, `PrimaryCta`, `getPrimaryCta()`.
- [ ] `WAITLIST_MODE` must remain a **static** `process.env.NEXT_PUBLIC_WAITLIST_MODE !== "false"` property access. `NEXT_PUBLIC_` vars are inlined at build time, so `process.env[dynamic]` would silently evaluate to `undefined` and flip the gate open. Never index it dynamically.
- [ ] This plan **creates** the module and stops. Plan 07 does the consuming (replacing hardcoded CTAs on 12 public pages and the local `waitlistMode` in `site-header.tsx`, and pointing both countdown components at `LAUNCH_DATE`). Do not edit any public page here.
- [ ] `npx tsc --noEmit` clean.

**Verification:**

- [ ] With `NEXT_PUBLIC_WAITLIST_MODE` unset, `getPrimaryCta()` → `{label: "Join the waitlist", href: "/waitlist"}` (waitlist is ON unless the var is exactly `"false"` — fail-closed is deliberate this close to launch).
- [ ] With it set to `"false"`, → `{label: "Get started free", href: "/sign-up"}`.

---

## Task 13: New shadcn primitives + `DatePicker`

**Files:**

- Create: `frontend/src/components/ui/popover.tsx`, `switch.tsx`, `slider.tsx`, `calendar.tsx`
- Create: `frontend/src/components/ui/date-picker.tsx`

**Steps:**

- [ ] `npx shadcn@2 add popover switch slider calendar` from `frontend/`. **v2 only** — v3 assumes Tailwind 4 and will emit incompatible output.
- [ ] `calendar` pulls `react-day-picker` (and `date-fns`) as new dependencies. Confirm the install and that `package-lock.json`'s diff contains only those additions and their transitive deps.
- [ ] Verify each generated file uses the semantic tokens (`bg-popover`, `text-muted-foreground`, `bg-primary`) and not raw colors. shadcn v2 output is token-based by default; if any raw hex or `slate-*`/`zinc-*` class appears, retoken it.
- [ ] Build `date-picker.tsx` as a composition of `Popover` + `Calendar` + `Button` — a trigger showing the formatted date (or a placeholder), a calendar in the popover, controlled via `value: Date | undefined` and `onChange: (d: Date | undefined) => void`.
- [ ] `DatePicker` must respect DEC-027: the selected day is an orange fill, so its text uses `--primary-foreground` (near-black), never white.
- [ ] `npm run build` clean.

**Verification:**

- [ ] Each primitive renders correctly in light **and** dark.
- [ ] `Switch` and `Slider` are keyboard-operable (Tab to focus, Space/arrows to change) and show a visible focus ring.
- [ ] `DatePicker` opens on click **and** on Enter/Space; Escape closes it and returns focus to the trigger.
- [ ] Selected-day contrast passes AA against the orange fill.

---

## Task 14: `globals.css` pruning, sonner re-token, grep-gated deletions

**Files:**

- Modify: `frontend/src/app/globals.css`
- Modify: `frontend/src/components/ui/sonner.tsx`, `frontend/src/components/layout/providers.tsx`
- Delete: `frontend/src/store/app-store.ts`, `frontend/src/components/shared/stat-card.tsx`, `verdict-badge.tsx`, `auth-not-configured.tsx`, `frontend/src/components/auth/floating-particles.tsx`

**Steps — `globals.css` (contracts §5.6):**

- [ ] **Keep verbatim:** the `:root`/`.dark` token blocks (plus Tasks 1 and 5 additions), `.glass`, `.safe-top`/`.safe-bottom`, `html { overflow-x: clip }`, `.panel`, `.ember-glow`, `.warm-shadow`/`.warm-shadow-lg`, `.pressable`, `.readout`, `.label-mono`, `.serif-accent`, the `.vespor-notch` block, the `.note-editor-content` block, the `.animate-in`/`.animate-out` reduced-motion override, the `input[type="range"].vespor-range` thumbs, and the whole `.v2-landing` scoped block (the admin panel keeps that skin).
- [ ] **Delete** (grep-verify zero consumers first, after this plan's own sweep): `.tilt-hover`, `.text-gradient`, `.cr-boot`/`.cr-lamp`/`.cr-scan`/`.cr-flicker`, and the neutralized no-ops `.tick-corners`, `.glow-primary`, `.text-glow`, `.scanlines`, `.grid-field`.
- [ ] **Leave in place** — do not touch, even though they look dead: every `v2-*`, `vespor-*` (float/drift/particle/ticket/stamp/flap/marquee/glow), `register-*`, and notebook/admit-card motif class. They are still referenced by not-yet-rebuilt marketing/auth/waitlist/admin surfaces during the parallel window. A follow-up sweep removes whatever is orphaned once all seven plans land.
- [ ] Add no new `@keyframes` in this plan.

**Steps — sonner:**

- [ ] Drop `richColors` where `<Toaster>` is rendered (`providers.tsx`), so toasts join the token system instead of shipping their own palette.
- [ ] Confirm `ui/sonner.tsx` maps toast classes onto semantic tokens and stays theme-aware via `next-themes`.

**Steps — deletions (deletion law applies to every one):**

- [ ] For each of the five files: `grep -rn "<basename-or-exported-symbol>" frontend/src`. Zero consumers outside this plan's own file list → delete. Any consumer outside it → **do not delete**, leave the file, record it in `docs/project-space/rebuild-cross-plan-notes.md`.
- [ ] `app-store.ts` should be consumer-free once Task 9 lands (its only state was `sidebarCollapsed`). If anything else turns out to read it, that is a finding — stop and record it rather than deleting.
- [ ] `stat-card.tsx`, `verdict-badge.tsx`, `auth-not-configured.tsx`, `floating-particles.tsx` were grep-verified consumer-free when contracts was written; **re-verify now**, since the codebase moved.
- [ ] `npm run build` clean after each deletion.

---

## Task 15: Final gate

**Steps:**

- [ ] `npm run lint` clean.
- [ ] `npx tsc --noEmit` from `frontend/` — the **only** acceptable remaining errors are `PageHeader` call-site mismatches in files owned by Plans 02–07. Everything else is this plan's to fix. List them explicitly in the commit body so each surface plan knows its inbox.
- [ ] `npm run build` clean.
- [ ] `npm run sync:schema` **not** needed — this plan changes no Prisma schema.
- [ ] Walk the dev server signed in: `/dashboard`, `/notes`, `/subjects`, `/attendance`, `/settings`. Every page still renders (possibly with an unstyled or partly-broken header — that is expected and is the next plans' work). **Nothing 500s, nothing blanks.**
- [ ] Toggle light/dark on three pages — no raw-color regressions.
- [ ] Toggle OS reduce-motion — no animation anywhere in the shell.
- [ ] Resize desktop → mobile — rail gives way to the bottom bar with Today centered; no hamburger at any width.
- [ ] Write `docs/project-space/rebuild-cross-plan-notes.md` if it does not exist, containing: the `PageHeader` call-site inbox per plan, any file this plan declined to delete and why, and any `TaskDialog`/`SubjectDialog` wiring gap from Task 11.
- [ ] Commit staging **named files only** (never `git add -A` — parallel sessions share this tree), then merge to `main` before any of Plans 02–07 begin.

---

## Known gaps in the plan corpus (not this plan's work — flagged for the founder)

Reconciling contracts §10 against the plan files that exist on disk surfaced three unassigned areas. Recording them here so they are not discovered mid-parallel-window:

1. **No design-system plan exists.** The original decomposition had a separate `02-design-system`; contracts instead folds all token/primitive work into Plan 01 (§5, §10.1). This plan absorbs it. **No gap — resolved by contracts.**
2. **The `/subjects` list slice is unowned.** `04-subjects-life.md` explicitly disclaims `app/(dashboard)/subjects/page.tsx`, `components/subjects/subject-dialog.tsx`, and `subject-card.tsx`, deferring them to a "sibling subjects-list plan" that was never written. Contracts §10.3 assigns them to Plan 03 (Subjects). **A plan for that slice is still needed** — including the `subject-dialog.tsx` conversion from the six hardcoded hex to token keys.
3. **The `/life` hub, `/tasks`, `components/tasks/`, and `components/habits/` are unowned.** Contracts §8 + §10.5 assign them to Plan 05 (Life), but the on-disk `05` is Study. `04-subjects-life.md` covers only the Life *sub-pages* (`/attendance`, `/marks`, `/timetable`). **The `/life` hub page itself — the fourth of five primary destinations — has no plan.** `nav.ts` ships a `/life` route in Task 8, so until that plan is written and landed, the Life destination 404s.
