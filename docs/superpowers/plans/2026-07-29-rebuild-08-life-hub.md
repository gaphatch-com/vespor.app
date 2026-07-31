# Rebuild 08 — The Life Hub (`/life`), Tasks & Habits

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Contracts mapping:** this plan file is the "**Plan 05 — Life**" of `docs/superpowers/plans/2026-07-29-rebuild-00-contracts.md` (§8 `/life` hub convention + §10.5), **minus the Life sub-pages** (`/attendance`, `/marks`, `/timetable`), which `2026-07-29-rebuild-04-subjects-life.md` already owns. It is numbered 08 to avoid renumbering the existing corpus. Contracts is binding law.
>
> **Why this plan exists:** contracts §10.5 assigns the `/life` hub, `/tasks`, `components/tasks/`, and `components/habits/` to Plan 05, but the on-disk `05` is Study, and `04` covers only the Life *sub-pages*. Without this plan, `/life` — one of the five primary destinations `nav.ts` ships in Plan 01 — **404s**.

> **Branch point:** branches from merged Plan 01 (Foundations & Shell). Everything below assumes Plan 01 landed: hooks return `{ data, degraded }`, `PageHeader` v2 exists, `components/shared/async-states.tsx` exists, `lib/motion.ts` exists, `lib/subject-colors.ts` exists, `openNewTask()` exists, the radius scale is re-tokened (`rounded-xl` = 1rem), and `.cr-boot` has been **deleted** from `globals.css`.

**Goal:** Build `/life` as an overview-and-router for the student's operational life — tasks, habits, attendance, timetable, marks — and pull habits out of `/tasks` (where they are currently a hidden fourth view tab) into a first-class, linkable `/life?view=habits` section. Rebuild `/tasks` itself to the new vocabulary.

**Architecture:** Habits move by **extraction, not rewrite**. `components/habits/habits-view.tsx` is already a controlled presentational component (`habits`, `isLoading`, `today`, `onAddClick`, `onToggle`, `onEdit`, `onDelete`), and `lib/habit-tracker.ts` already owns every cadence rule — `isOutstandingOn`, `computeProgress`, `frequencyLabel`, `dateKey`. So the Habits section on `/life` mounts existing pieces and adds no arithmetic. The other four hub sections are new thin components under `components/life/`, each owning its own hook and its own four render states, so one failed hook never blanks the hub. Section components read hooks directly rather than importing from `components/attendance|marks|timetable/` — those directories belong to Plan 04, and staying out of them is what keeps the parallel window conflict-free.

**Tech stack:** Next.js 14 App Router (client components under `(dashboard)`, which is `force-dynamic` — `useSearchParams` needs no Suspense wrapper there) · TanStack Query v5 in the post-Plan-01 degraded shape · shadcn/ui primitives (`Button`, `Checkbox`) · Tailwind 3.4 semantic tokens · `lib/habit-tracker.ts` and `lib/bunk-calculator.ts` unchanged.

## Global constraints (binding)

- **Prettier:** no semicolons, double quotes, 2-space indent, `trailingComma: es5`.
- **shadcn pinned to v2.** This plan adds no new primitives.
- **No URL renames.** `/tasks` keeps its URL. `/life` is new. New state is query params only (`?view=habits`). `(dashboard)` stays prefix-less + `force-dynamic`.
- **No API route, Prisma model, or migration change.** Every mutation this plan performs already exists: `PUT /api/tasks/[id]`, `POST|DELETE /api/habits/[id]/log/[date]`.
- **Hooks are frozen (contracts §10.8):** `src/hooks/*` is Plan 01's. Consume `{ data, degraded }`; never edit a hook.
- **Habit cadence logic is frozen.** Every "is this due today", streak, or cadence-label question goes through `lib/habit-tracker.ts`. Do not reimplement `isOutstandingOn` or recompute streaks inline — that file is the single source of truth, deliberately split out the way `bunk-calculator.ts` is for attendance.
- **Attendance counting is frozen.** The Attendance section reads `useAttendanceSummary` and renders what it returns. Never re-derive percentages: `PRESENT`/`LATE`/`EXCUSED` count as attended and total, `ABSENT` is total-only, `CANCELLED` counts toward neither, and **`status: null` (unmarked) counts toward neither** — unmarked is *unknown*, never an absence. `percentage` is `null`, not `0`, before any class has been held.
- **Reduced-motion bar:** any framer usage goes through `useReducedMotion()` + `motionSafe()` from `@/lib/motion`. No new `@keyframes`. No `v2-*`/`vespor-*`/`cr-boot`/`register-*` classes in rebuilt code — **remove `cr-boot` from `/tasks`**, since Plan 01 deletes the class.
- **DEC-027:** never white text on the v2 orange. Subject chips render tint-background + same-color text (`hsl(var(--subject-N) / 0.15)` + `hsl(var(--subject-N))`).
- **Subject colors:** never render `subject.color` raw — always via `subjectColorKey`/`subjectColorVar`/`SUBJECT_BG` from `@/lib/subject-colors`.
- **One card voice:** `.panel` (or `<Card>`), never hand-rolled `border bg-card shadow`. **Radius:** cards `rounded-xl` (1rem), inner tiles/controls `rounded-lg` (0.75rem); `rounded-2xl`/`rounded-3xl` are review-blocking.
- **Four-state rendering** on every data surface, in this order, no exceptions: `PageSkeleton` → `ErrorCard` (on `isError || degraded`) → `EmptyState` (with a real `action`) → content. `empty-state.tsx` and `confirm-dialog.tsx` are frozen — import, never edit.
- **Correctness bar:** `npm run lint` + `npx tsc --noEmit` (from `frontend/`) + `npm run build` clean. **No test suite exists** — the manual checks below are the functional bar.
- **NEVER `git add -A`** — parallel sessions share this working tree. Stage named files only.
- **Deletion law:** `grep -rn` before every delete; a consumer outside this plan's file list means do not delete — record it in `docs/project-space/rebuild-cross-plan-notes.md`.

## Files owned by this plan

**Create:** `frontend/src/app/(dashboard)/life/page.tsx` · `frontend/src/components/life/tasks-section.tsx`, `habits-section.tsx`, `attendance-section.tsx`, `timetable-section.tsx`, `marks-section.tsx`

**Modify:** `frontend/src/app/(dashboard)/tasks/page.tsx` · everything under `frontend/src/components/tasks/` (`task-board.tsx`, `task-calendar.tsx`, `task-dialog.tsx`, `task-item.tsx`) · everything under `frontend/src/components/habits/` (`habit-dialog.tsx`, `habit-item.tsx`, `habits-view.tsx`)

**Explicitly NOT ours — do not open:**

- `frontend/src/components/attendance/`, `marks/`, `timetable/` and `app/(dashboard)/attendance|marks|timetable/` → **Plan 04**. Our sections read the hooks; they import nothing from these directories.
- `frontend/src/hooks/*` → Plan 01, read-only.
- `frontend/src/lib/habit-tracker.ts`, `bunk-calculator.ts` → frozen domain logic, read-only.
- `frontend/src/components/shared/empty-state.tsx`, `confirm-dialog.tsx` → frozen.
- `frontend/src/lib/nav.ts` → Plan 01. `/life` and the `?view=habits` secondary destination already exist there; we satisfy them, we don't edit them.

## Cross-plan obligations (contracts §10.9)

| Obligation | Direction |
| --- | --- |
| `id="habits"` section + `?view=habits` handling on `/life` | **We provide** (consumed by `nav.ts` secondary destination from Plan 01, and by the `/tasks` habits link) |
| `?subject=<id>` scoping on `/attendance` and `/marks` | **We consume** — Plan 04 provides. Until Plan 04 lands, our links carry the param and the target ignores it. Harmless; both merge before any deploy. |
| `openNewTask()` as empty-state CTA | We consume (Plan 01 provides) |
| `TaskDialog` mountable by `GlobalActionsHost` | **We provide/preserve** — Plan 01 Task 11 mounts `TaskDialog` with `{open, onOpenChange, task}`. That signature is verified present today (`tasks/page.tsx:276-280`); **this plan must not change it.** If a rebuild needs a different shape, add props with defaults — never remove or rename these three. |

---

## Task 1: `/life` hub scaffold

**Files:**

- Create: `frontend/src/app/(dashboard)/life/page.tsx`

**Structural law (contracts §8 — all six rules apply to this page):**

1. `PageHeader` v2 with `eyebrow`, `title`, exactly one `accent` word, `subtitle`.
2. Sections are `.panel rounded-xl` cards in `grid gap-4 md:grid-cols-2`; a section may span `md:col-span-2`.
3. **Every section header links to its full page** with a chevron affordance — the hub never traps the student.
4. Four states **per section**, independently (`PageSkeleton rows={2}` → `ErrorCard` → `EmptyState` → content).
5. The hooks whitelist is exhaustive. A hub section may not call any other hook or endpoint.
6. Sub-pages keep their URLs; the hub deep-links into them.

**Section order and hook whitelist (contracts §8, verbatim — do not add sections or hooks):**

| Section | Hooks allowed | Links to |
| --- | --- | --- |
| Tasks (due today + overdue, inline checkbox) | `useTasks`, `useUpdateTask` (checkbox only) | `/tasks` |
| Habits (today's toggles) | `useHabits`, `useToggleHabitLog` | `/life?view=habits` |
| Attendance (per-subject % rows, state-colored, margin words) | `useAttendanceSummary` | `/attendance?subject=<id>` |
| Timetable (today's classes strip) | `useClassSlots` | `/timetable` |
| Marks (CGPA headline + current-term line) | `useMarks` | `/marks` |

**Steps:**

- [ ] Create the page as a `"use client"` component. It renders `PageHeader` then the section grid, and **owns no data hooks itself** — every hook lives in its section component, which is what makes the sections fail independently.
- [ ] `PageHeader` copy: `eyebrow="Life"`, `title="Your week, "`, `accent="in order"`, subtitle one plain line. Keep the accent to one or two words (contracts §6) and never add a second `serif-accent` on the page.
- [ ] Read `?view=habits` with `useSearchParams()`. When present, scroll the Habits section into view on mount: `document.getElementById("habits")?.scrollIntoView({ block: "start" })`. Guard the scroll behind `useReducedMotion()` — pass `behavior: "smooth"` only when motion is allowed, `"auto"` otherwise.
- [ ] Run the scroll in a `useEffect` keyed on the param, **after** first paint, and no-op when the element is missing (the Habits section may still be in its skeleton state on first tick — re-run the effect when it mounts, or accept a one-frame miss and scroll on the section's own mount).
- [ ] The `?view=habits` contract is **scroll-to/expand, not a route switch.** All five sections stay rendered; the param only changes what is in view. Do not conditionally render only Habits.

**Verification:**

- [ ] `/life` renders all five sections on desktop in a 2-column grid, single column on mobile.
- [ ] `/life?view=habits` lands with the Habits section in view.
- [ ] With OS reduce-motion on, that scroll is instant, not animated.
- [ ] Every section header is a link that navigates to its full page.
- [ ] Breaking one hook (temporarily point its fetch at a 500) blanks **only** that section, which shows `ErrorCard` with a working Retry; the other four still render.

---

## Task 2: `TasksSection` — due today + overdue, inline checkbox

**Files:**

- Create: `frontend/src/components/life/tasks-section.tsx`

**Interfaces:**

```tsx
export function TasksSection() // no props — owns its hooks
```

**Steps:**

- [ ] Consume `useTasks()` in the post-Plan-01 shape: `const { data: tasks, isPending, isError, degraded, refetch } = useTasks()`.
- [ ] Four states in order: `PageSkeleton rows={2}` → `ErrorCard onRetry={() => void refetch()}` on `isError || degraded` → `EmptyState` → content.
- [ ] `EmptyState` uses `icon={CheckSquare}`, and its `action` calls **`openNewTask()`** from `@/components/shared/global-actions-host` — not a local dialog. This section mounts no dialog.
- [ ] Filter to what is actually actionable: incomplete tasks (`!t.completed`) that are **overdue or due today**. Everything else belongs on `/tasks`.
- [ ] **Compare by calendar day, not by hour offset.** A task due 23:00 today is "due today", not "in 8 hours" and not overdue. Build the boundary as local midnight: `const endOfToday = new Date(); endOfToday.setHours(23, 59, 59, 999)`. Overdue = `dueAt < startOfToday`. Tasks with `dueAt === null` are **excluded** from this section — undated work has no urgency claim.
- [ ] Sort overdue first (oldest first), then due-today (earliest first). Show at most 5 rows plus a "+N more" line linking to `/tasks`.
- [ ] Overdue rows are marked with the `critical` token; due-today rows are neutral. **Never color-only** — an overdue row also carries the word "Overdue", because color alone is invisible to a screen reader (the same constraint `marginSentence()` exists for on attendance).
- [ ] Inline checkbox calls `useUpdateTask().mutateAsync({ id, completed: true })`. On failure, `toast.error("Couldn't update. Try again.")` — match the existing copy in `tasks/page.tsx:104`.
- [ ] The checkbox is the **only** mutation allowed in this section (contracts §8 whitelist). No edit, no delete, no priority change here.
- [ ] Subject chips, if shown, go through `SUBJECT_BG`/`subjectColorVar` — never `task.subjectId` mapped to a raw hex.

**Verification:**

- [ ] A task due later today appears; a task due next week does not.
- [ ] A task with `dueAt: null` never appears.
- [ ] A task due yesterday appears above today's, labelled "Overdue" in words.
- [ ] Ticking a row removes it from the section and the count updates on `/tasks` too (shared `["tasks", userId]` key invalidates both).
- [ ] With no actionable tasks but tasks existing elsewhere, the section shows an empty state, **not** an error.

---

## Task 3: `HabitsSection` — today's toggles, `id="habits"`

**Files:**

- Create: `frontend/src/components/life/habits-section.tsx`
- Modify: `frontend/src/components/habits/habits-view.tsx`, `habit-item.tsx` (new vocabulary only — see Task 8)

**Steps:**

- [ ] Render the section wrapper with **`id="habits"`** — this anchor is a cross-plan obligation (Plan 01's `nav.ts` secondary destination points at `/life?view=habits`, and Task 7's `/tasks` link does too). Without the id, both links land on `/life` and silently do nothing.
- [ ] Consume `useHabits()` (degraded shape) and `useToggleHabitLog()`.
- [ ] Four states in order. `EmptyState` `icon={Flame}`, action = open the habit-create dialog (this section **does** mount `HabitDialog`, because there is no global `openNewHabit()` in the contracts §7.2 event registry and **this plan must not invent one**).
- [ ] Compute today's state **only** through `lib/habit-tracker.ts`: build `new Set(habit.logDates)` and call `computeProgress(habit, logged, today)` (or `isOutstandingOn` where only the boolean is needed). Do not filter `logDates` by hand or recompute streaks inline.
- [ ] Show today's habits with a toggle each, plus streak from `progress.streak.current` and cadence from `frequencyLabel(habit)`.
- [ ] A habit that is not scheduled today (a `WEEKDAYS` habit on a day it was never due) is **not** shown as missed. `isOutstandingOn` already returns `false` for it — trust that and don't add a second rule.
- [ ] `useToggleHabitLog` is already optimistic (`onMutate` flips `logDates`, `onError` rolls back, `onSettled` invalidates — `use-habits.ts:98-141`). So the toggle needs **no** local optimistic state; the only job here is surfacing failure with `toast.error("Couldn't update. Try again.")`.
- [ ] Pass the date as the local `dateKey(today)` string — the API path is `/api/habits/[id]/log/[date]` and the hook expects that exact format. Never send an ISO timestamp or a UTC-shifted date; a student toggling at 00:30 IST must log *today* local, not yesterday UTC.

**Verification:**

- [ ] `/life?view=habits` scrolls here and the section is fully interactive.
- [ ] Toggling a habit flips instantly (optimistic), and the streak number updates after settle.
- [ ] Toggling with the network offline reverts the pill and shows the error toast.
- [ ] A `WEEKDAYS` habit set to Mon/Wed/Fri does not appear on a Tuesday.
- [ ] A `TIMES_PER_WEEK` habit that has met its quota stops showing as outstanding for the rest of that week.
- [ ] Toggling just after local midnight writes the new day's date, not the previous one.

---

## Task 4: `AttendanceSection` — per-subject rows with margin words

**Files:**

- Create: `frontend/src/components/life/attendance-section.tsx`

**Steps:**

- [ ] Read `useAttendanceSummary()` first — inspect exactly what it returns before writing the row (it is Plan 01's file, read-only, and its post-sweep shape is `{ data, degraded }`).
- [ ] Four states in order. `EmptyState` `icon={CalendarCheck}` with an action linking to `/attendance`.
- [ ] One row per subject: name, percentage, and the **margin sentence in words**. The band colors (`safe` / `caution` / `critical`) come from `summarize()`; the words come from `marginSentence()`. Render both — the sentence is not decoration, it is the accessible form of the color, and shipping the color without it is a defect.
- [ ] **`percentage === null` renders "No classes yet", not "0%".** Before any class has been held there is no percentage, and showing 0% tells a student they are failing attendance on day one.
- [ ] Sort most-at-risk first (`critical`, then `caution`, then `safe`), so the row that needs action is the row at the top.
- [ ] Each row links to `/attendance?subject=<id>` — the deep link Plan 04 provides. Rows are clickable, not dead text (a risk number you cannot act on is trivia).
- [ ] Show at most 4 rows plus "+N more" linking to `/attendance`.
- [ ] Do **not** import `TickStrip`, `BunkCalculator`, `CarriedAttendance`, or anything else from `components/attendance/` — that directory is Plan 04's. This section renders its own compact rows.

**Verification:**

- [ ] A subject with no classes held shows "No classes yet" and no percentage.
- [ ] A subject below its requirement is `critical`-colored **and** says so in words.
- [ ] Rows are ordered worst-first.
- [ ] Clicking a row lands on `/attendance` with `?subject=` set (target behavior arrives with Plan 04).
- [ ] Screen reader with color vision disabled: the risk is still fully communicated by text alone.

---

## Task 5: `TimetableSection` — today's classes strip

**Files:**

- Create: `frontend/src/components/life/timetable-section.tsx`

**Steps:**

- [ ] Read `useClassSlots()` and inspect its shape before writing.
- [ ] Four states. `EmptyState` `icon={CalendarDays}`, action links to `/timetable`.
- [ ] Filter to **today's** slots using the same weekday convention the domain uses — `dayOfWeekFor(new Date())` from `lib/habit-tracker.ts` returns the `MON…SUN` enum value and is already rotated so Monday is index 0. Reuse it rather than writing a `getDay()` expression; a hand-rolled `getDay()` is exactly how Sunday ends up misaligned (a bug this repo has already fixed once).
- [ ] Render a compact chronological strip: time, subject name (subject-colored chip via `SUBJECT_BG`), room if present.
- [ ] Sort by start time. If no classes today, the empty state says so plainly ("No classes today") — that is a real answer, not a failure.
- [ ] **Marking is not in this section.** Contracts §8 whitelists `useClassSlots` only, with no mutation. Inline marking lives on Today (`/dashboard`, Plan 02) and `/timetable` (Plan 04). This section is read-only and links out.

**Verification:**

- [ ] Today's classes appear in time order; tomorrow's do not.
- [ ] On a day with no scheduled classes, the empty state reads "No classes today" rather than an error.
- [ ] **Check a Sunday explicitly** — set the system clock to a Sunday and confirm Sunday slots appear. This is the known-fragile case.
- [ ] Subject chips use tinted background + same-color text, never white-on-orange.

---

## Task 6: `MarksSection` — CGPA headline

**Files:**

- Create: `frontend/src/components/life/marks-section.tsx`

**Steps:**

- [ ] Read `useMarks()` and inspect its shape before writing.
- [ ] Four states. `EmptyState` `icon={GraduationCap}` with an action linking to `/marks`.
- [ ] Render the CGPA as the headline number (`.readout` class for tabular figures) plus one line for the current term.
- [ ] **CGPA comes from published `SubjectResult` rows only.** Never derive it from `Assessment` rows — moderation and curves mean the published grade routinely differs from the arithmetic. If the hook does not expose a computed CGPA, link to `/marks` and show the term line only; **do not compute one here.**
- [ ] A subject's total stays `null` until *both* internal and external are graded — render `null` totals as "—", never as 0.
- [ ] Do not import from `components/marks/` (Plan 04's directory).

**Verification:**

- [ ] With no published results, the section shows an empty state, not "0.00 CGPA".
- [ ] A partially graded subject shows "—" for its total.
- [ ] The number is tabular-aligned (`.readout`) and does not shift width as it animates or updates.

---

## Task 7: Rebuild `/tasks` — habits leave, four states arrive

**Files:**

- Modify: `frontend/src/app/(dashboard)/tasks/page.tsx` (current file is 289 lines: `VIEWS` at 39-44, the page component 46-289, a hand-rolled empty state at 259-273, a hand-rolled skeleton at 192-196)

**Steps:**

- [ ] **Remove the `habits` view entirely.** Delete `"habits"` from the `View` union and from `VIEWS`, delete the `isHabits` branching, and delete the `HabitsView`/`HabitDialog` mounts and their state (`habitDialogOpen`, `editingHabit`, `habits`, `habitsLoading`, `toggleHabit`, `deleteHabit`, `openHabitCreate`, `openHabitEdit`, `onToggleHabit`, `onDeleteHabit`). `/tasks` becomes **list · board · calendar**.
- [ ] Add a link where the Habits tab used to be, pointing at **`/life?view=habits`** — students who learned the old tab must land somewhere real, not discover the feature vanished. A quiet text link with the `Flame` icon is enough.
- [ ] Migrate `PageHeader` to v2: `title` is now a plain `string`, `action` → **`actions`**, and add one `accent`. The current call passes a conditional subtitle built from `isHabits` — collapse that to the tasks-only branch.
- [ ] **Remove `cr-boot`** from the root `className` (line 135). Plan 01 deletes that class from `globals.css`; leaving it is a dead class and a review-blocking offense.
- [ ] Convert to the degraded shape: `const { data: tasks, isPending, isError, degraded, refetch } = useTasks()`. Note `isLoading` → **`isPending`** (TanStack v5 naming) and that `degraded` is new.
- [ ] Replace the hand-rolled skeleton (192-196) with `PageSkeleton`, and the hand-rolled empty state (259-273) with `EmptyState` — the latter is a near-exact match for `EmptyState`'s `"ticket"` variant already, so this is a swap, not a redesign. Its action calls `openNewTask()` or the local `openCreate()`; prefer the local one here, since this page already mounts `TaskDialog`.
- [ ] Add the missing error state: on `isError || degraded`, render `ErrorCard`. The current page has **no** error path at all — a failed fetch renders the "Add your first deadline" empty state, which tells a student with 40 tasks that they have none. That is the specific bug the degraded contract exists to kill.
- [ ] Enforce the four-state order: skeleton → error → empty → content. The current nesting checks loading, then content-length, then empty; insert error between loading and empty.
- [ ] Apply the radius rule: the view-toggle strip and panels move to the new scale — cards `rounded-xl` (1rem), the toggle strip and its buttons `rounded-lg`/`rounded-md`. No `rounded-2xl`/`rounded-3xl`.
- [ ] **Do not change `TaskDialog`'s `{open, onOpenChange, task}` signature** — Plan 01's `GlobalActionsHost` mounts it with exactly those props.
- [ ] Keep the `useUpdateTask`/`useDeleteTask` call sites and their toast copy as-is. Mutations are not this plan's to redesign.

**Verification:**

- [ ] `/tasks` shows three views; no Habits tab.
- [ ] The Habits link navigates to `/life?view=habits` and lands on the section.
- [ ] Simulating a 503 from `/api/tasks` shows `ErrorCard` with a working Retry — **not** an empty state.
- [ ] With zero tasks, the empty state shows and its CTA opens the dialog.
- [ ] Board and calendar views still work; drag/move still persists priority.
- [ ] `grep -n "cr-boot\|isHabits\|HabitsView" frontend/src/app/\(dashboard\)/tasks/page.tsx` returns nothing.

---

## Task 8: Migrate `components/tasks/` and `components/habits/` to the new vocabulary

**Files:**

- Modify: `frontend/src/components/tasks/task-item.tsx`, `task-board.tsx`, `task-calendar.tsx`, `task-dialog.tsx`
- Modify: `frontend/src/components/habits/habits-view.tsx`, `habit-item.tsx`, `habit-dialog.tsx`

**Steps (apply to each file):**

- [ ] Radius rewrite per contracts §5.4: cards → `rounded-xl` (1rem), inner tiles/controls → `rounded-lg`/`rounded-md`. No `rounded-2xl`/`rounded-3xl` survives.
- [ ] Card voice: `.panel` or `<Card>` only — replace any hand-rolled `border bg-card shadow` combination.
- [ ] Subject colors through `@/lib/subject-colors` only. Any raw hex or `style={{ background: subject.color }}` becomes `subjectColorVar()`.
- [ ] Any framer usage imports from `@/lib/motion` and passes through `motionSafe(useReducedMotion(), …)`. Any list add/remove animation uses `listItem` + `listStagger`; no inline `transition={{ duration: … }}` literals.
- [ ] Remove any `v2-*`, `vespor-*`, `cr-boot`, or `register-*` class.
- [ ] `habits-view.tsx` keeps its controlled-component signature (`habits`, `isLoading`, `today`, `onAddClick`, `onToggle`, `onEdit`, `onDelete`) so both `/life` and any future caller can mount it. If it needs the degraded flag, **add** an optional prop; do not change the existing ones.
- [ ] `habits-view.tsx` currently owns its own loading and empty states (per the comment at `tasks/page.tsx:180-181`). Convert those to `PageSkeleton`/`EmptyState` from `async-states.tsx` rather than keeping bespoke ones.
- [ ] `task-dialog.tsx` and `habit-dialog.tsx`: keep `{open, onOpenChange, task|habit}` intact. Restyle inside only.
- [ ] Consider `DatePicker` from `components/ui/date-picker.tsx` (Plan 01 Task 13) for `task-dialog.tsx`'s `dueAt` field, replacing any raw `<input type="date">`. Only if it is a clean swap — a broken date field is worse than a plain one, and `dueAt` is nullable so "no date" must stay expressible.

**Verification:**

- [ ] `grep -rn "rounded-2xl\|rounded-3xl\|cr-boot\|v2-\|vespor-" frontend/src/components/tasks frontend/src/components/habits` returns nothing.
- [ ] `grep -rn "from \"framer-motion\"" frontend/src/components/tasks frontend/src/components/habits` returns nothing (all via `@/lib/motion`).
- [ ] Every dialog opens, saves, and closes; a task with no due date still saves.
- [ ] Reduce-motion on: no animation in board drag, list changes, or dialog presence.

---

## Task 9: Final gate

**Steps:**

- [ ] `npm run lint` clean.
- [ ] `npx tsc --noEmit` from `frontend/` clean.
- [ ] `npm run build` clean.
- [ ] Walk the dev server signed in: `/life`, `/life?view=habits`, `/tasks` (all three views).
- [ ] Confirm the five `/life` sections each render, each link out, and each degrade independently.
- [ ] Confirm the Life destination in the rail and the bottom bar both light on `/life` (Plan 01's `activePrimary` — this is the first time that route resolves to a real page).
- [ ] Toggle light/dark on `/life` and `/tasks` — no raw-color regressions.
- [ ] Toggle OS reduce-motion — no animation on either page, and the `?view=habits` scroll is instant.
- [ ] Resize to mobile — the hub is single-column, sections are thumb-reachable, and the bottom bar does not overlap the last section (`.safe-bottom` + adequate bottom padding on the page).
- [ ] Record in `docs/project-space/rebuild-cross-plan-notes.md`: that `?subject=` links are emitted here and consumed by Plan 04, and any hook whose real shape differed from what this plan assumed.
- [ ] Stage **named files only** and commit.

---

## Open question for the founder (not a blocker for this plan)

Habits now live on `/life`, but `nav.ts`'s secondary destination for them is `/life?view=habits` — a query string, which contracts §2 notes "never match a pathname", so it is **palette-only** and never lights a rail item. That is correct as specified. Worth confirming you want habits discoverable only via ⌘K, the Life hub itself, and the `/tasks` link — not as its own destination. If habits deserve top-level standing later, it needs a real route (`/life/habits`), which is a `nav.ts` change and therefore Plan 01's file, not this one.
