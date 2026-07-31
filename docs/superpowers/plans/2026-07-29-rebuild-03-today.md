# Rebuild 03 — The Today Screen (`/dashboard`)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Contracts mapping:** this plan file is the "**Plan 02 — Today**" of `docs/superpowers/plans/2026-07-29-rebuild-00-contracts.md` (§10.2). File ownership, shared-file law, and cross-plan obligations in that document are binding. Runs **after Plan 01 (Foundations & Shell) is merged**, in parallel with the other surface plans, rebased on Plan 01.

**Goal:** Merge `/dashboard`, `/planner`, and `/digest` into one scrollable Today timeline — verdict hero, inline-markable classes, inline-completable due tasks, catch-up strip, linked briefing — with `/planner` and `/digest` becoming redirects.

**Architecture:** The page becomes a thin assembly of four new self-contained section components under `src/components/dashboard/` (each owning its hooks and its four render states), plus the existing `CatchUp` mounted as-is. All mutations reuse the existing hooks (`useMarkAttendance`, `useMarkSession`, `useUpdateTask`), which already invalidate the full `["attendance", userId]` / `["tasks", userId]` query trees — no new mutation code. The dashboard's widget/customize system, the planner directory, and every dead metric on the old dashboard are deleted.

**Tech stack:** Next.js 14 App Router (client components under the `(dashboard)` group, `force-dynamic` from its layout), TanStack Query v5, framer-motion via `@/lib/motion` (Plan 01), shadcn/ui primitives, Tailwind 3.4 semantic tokens.

## Global constraints (from the spec + contracts — binding)

- **Prettier:** no semicolons, double quotes, 2-space indent, `trailingComma: es5`.
- **shadcn pinned to v2** (`npx shadcn@2 add <name>`) — this plan adds no new primitives.
- **No URL renames.** `/dashboard`, `/planner`, `/digest` all keep working (the latter two as redirects). Clerk env routing untouched; `(dashboard)` route group stays prefix-less and `force-dynamic`.
- **No new/changed API route, Prisma model, or migration.** `POST /api/attendance` semantics unchanged (no-slotId = earliest unmarked; `status: null` un-marks; CANCELLED voids). Lazy session materialization via `GET /api/attendance/summary` untouched.
- **Reduced-motion is a hard bar:** every framer usage goes through `useReducedMotion()` + `motionSafe()` from `@/lib/motion`; no new `@keyframes`; no inline `transition={{ duration: … }}` literals.
- **DEC-027:** never white text on the v2 orange (2.88:1). This plan introduces no orange-filled surfaces; status colors use the existing `safe/caution/critical` token classes.
- **Guarded-services convention:** hooks swallow 401/404/503 and (post-Plan 01) expose `degraded: boolean`; `degraded === true` renders `<ErrorCard>`, never an empty state. Four states everywhere: skeleton → error → empty → content.
- **Single `ConfirmDialogHost`** stays mounted in `(dashboard)/layout.tsx` — this plan does not touch it.
- **Attendance mutations invalidate the whole `["attendance", userId]` tree** — already true of `useMarkAttendance`/`useMarkSession` (`src/hooks/use-attendance.ts:144-145, 168-169`); this plan reuses them and adds no invalidation code.
- **Subject colors:** never render `subject.color` raw — always via `subjectColorVar()` / class maps from `@/lib/subject-colors` (Plan 01).
- **Radius scale (contracts §5.4):** new code writes the new scale — cards `rounded-xl`, controls `rounded-md`/`rounded-lg`; `rounded-2xl`/`rounded-3xl` are review-blocking.
- **Correctness bar:** `npm run lint` + `npx tsc --noEmit` (from `frontend/`) + `npm run build` clean. **There is no test suite in this repo** — targeted manual verification on the dev server replaces TDD.
- **Never `git add -A`** — parallel sessions share this working tree. Stage named files only.
- **Deletion law (contracts §10):** grep before every delete; a consumer outside this plan's file list means do NOT delete — record in `docs/project-space/rebuild-cross-plan-notes.md` instead.

## Files owned by this plan (contracts §10.2)

- Modify: `frontend/src/app/(dashboard)/dashboard/page.tsx`, `frontend/src/app/(dashboard)/planner/page.tsx`, `frontend/src/app/(dashboard)/digest/page.tsx`
- Create/modify/delete freely: everything under `frontend/src/components/dashboard/`
- Delete: `frontend/src/components/planner/` (entire dir)
- **Not ours** (consumed or left alone): `src/hooks/*` (Plan 01, read-only), `components/attendance/catch-up.tsx` (Plan 05 — mount only), `components/dashboard/study-heatmap.tsx` (Plan 04 moves it — we only stop rendering it), `src/lib/dashboard-widgets.ts`, `src/hooks/use-dashboard-layout.ts`, `src/app/api/dashboard-layout/route.ts` (orphaned by this plan, recorded, not deleted), `components/onboarding/finish-setup-invite.tsx` (Plan 06 creates; we mount).

## Cross-plan obligations touching this plan (contracts §10.9)

| Obligation | Direction |
| --- | --- |
| `id="today-classes"` anchor on the classes section | **We provide** (⌘K `mark-attendance` action jumps here) |
| `FinishSetupInvite` mounted on `/dashboard` | We consume (Plan 06 provides) — Task 7 |
| StudyHeatmap stops rendering from dashboard | We provide (Plan 04 then `git mv`s the file) |
| `openNewTask()` empty-state CTA | We consume (Plan 01 provides) |
| `?subject=` on `/attendance`, `/life?view=habits` | We emit links (Plan 05 handles them; until Plan 05 lands the links degrade — `?subject=` is ignored, `/life` 404s. Both plans merge before any deploy.) |

---

### Task 1: `VerdictHero` — the kept soul, now a self-contained section

**Files:**

- Create: `frontend/src/components/dashboard/verdict-hero.tsx`

**Interfaces:**

- Consumes: `useAttendanceSummary(): { data: AttendanceSummary[] | undefined, isPending: boolean, isError: boolean, degraded: boolean, refetch: () => Promise<unknown> }` from `@/hooks/use-attendance` (post-Plan 01 shape; `AttendanceSummary` has `subjectId, subjectName, percentage, threshold, total, attended, state, canBunk, mustAttend, margin: string, …`). The `margin` field **is** `marginSentence()` output, computed server-side by `/api/attendance/summary` — the spec's "Gauge + marginSentence()" requirement is met through it, so the hero and the attendance page can never disagree.
- Consumes: `Gauge` from `@/components/control/gauge` (`value, hasData, caption, statusLabel, tone`), `LampTone` from `@/components/control/status-lamp`, `Panel` from `@/components/control/panel`, `ErrorCard` from `@/components/shared/async-states`.
- Produces: `export function VerdictHero(): JSX.Element` — no props.

**Steps:**

- [ ] Create `frontend/src/components/dashboard/verdict-hero.tsx` with exactly:

```tsx
"use client"

import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Panel } from "@/components/control/panel"
import { Gauge } from "@/components/control/gauge"
import { type LampTone } from "@/components/control/status-lamp"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/shared/async-states"
import { useAttendanceSummary } from "@/hooks/use-attendance"

/**
 * The verdict hero — the product's soul, kept. One gauge, the verdict in
 * words, and the margin sentence. Each summary row's `margin` field is
 * marginSentence() output computed server-side by /api/attendance/summary,
 * so this hero and the attendance page can never disagree.
 *
 * Rendering this section also materializes today's session rows (the summary
 * endpoint calls generateRecentSessions), which is what makes the inline
 * class marking below it land on real rows.
 */
export function VerdictHero() {
  const {
    data: summary,
    isPending,
    isError,
    degraded,
    refetch,
  } = useAttendanceSummary()

  if (isPending) {
    return (
      <Panel className="relative" bodyClassName="p-6 sm:p-8">
        <div className="grid items-center gap-8 md:grid-cols-[auto_1fr]">
          <Skeleton className="mx-auto h-[220px] w-[220px] rounded-full" />
          <div className="flex flex-col gap-2">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-72" />
            <Skeleton className="h-4 w-56" />
          </div>
        </div>
      </Panel>
    )
  }

  if (isError || degraded) {
    return (
      <ErrorCard
        onRetry={() => void refetch()}
        title="Couldn't load your attendance"
      />
    )
  }

  const rows = summary ?? []
  const withData = rows.filter((s) => s.total > 0)
  const hasData = withData.length > 0
  const totalClasses = withData.reduce((a, s) => a + s.total, 0)
  const totalAttended = withData.reduce((a, s) => a + s.attended, 0)
  const overallPct = totalClasses
    ? Math.round((totalAttended / totalClasses) * 100)
    : 0
  const atRisk = withData.filter((s) => s.state === "critical")
  const allSafe = hasData && atRisk.length === 0
  // "Tightest" only means something where a requirement exists — a subject
  // with no attendance rule has no margin to be close to.
  const tightest = withData
    .filter((s) => s.state !== "critical" && s.canBunk !== null)
    .sort((a, b) => (a.canBunk as number) - (b.canBunk as number))[0]
  const worst = [...atRisk].sort(
    (a, b) => (b.mustAttend ?? 0) - (a.mustAttend ?? 0)
  )[0]

  const tone: LampTone = !hasData ? "idle" : allSafe ? "safe" : "danger"
  const status = !hasData
    ? "No data yet"
    : allSafe
      ? "Safe to bunk"
      : "Attendance at risk"

  let title: string
  let body: string
  if (!hasData) {
    title = "No attendance logged yet"
    body =
      "Mark your first class below to unlock the bunk calculator and your safe-to-skip count."
  } else if (allSafe) {
    title = "You're safe to bunk"
    body = tightest
      ? `Tightest is ${tightest.subjectName} — you can skip ${tightest.canBunk} more and stay above ${tightest.threshold}%.`
      : "Every subject is above its attendance line."
  } else {
    title = "Attend more classes"
    body = worst
      ? `${atRisk.length} subject${atRisk.length > 1 ? "s" : ""} below the line — ${worst.subjectName} needs ${worst.mustAttend} more.`
      : "Some subjects are below their attendance line."
  }

  // The margin sentence for the subject that most deserves attention today.
  const focus = worst ?? tightest

  return (
    <Panel className="relative" bodyClassName="p-6 sm:p-8">
      <div
        aria-hidden
        className="ember-glow pointer-events-none absolute inset-0"
      />
      <div className="relative grid items-center gap-8 md:grid-cols-[auto_1fr]">
        <div className="mx-auto">
          <Gauge
            value={overallPct}
            hasData={hasData}
            caption="Overall attendance"
            statusLabel={status}
            tone={tone}
          />
        </div>
        <div className="min-w-0 text-center md:text-left">
          <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
            {title}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground md:mx-0">
            {body}
          </p>
          {focus ? (
            <p className="mt-2 font-mono text-xs text-muted-foreground">
              {focus.subjectName}: {focus.margin}
            </p>
          ) : null}
          {atRisk.length > 0 ? (
            <div className="mt-4 flex flex-wrap justify-center gap-1.5 md:justify-start">
              {atRisk.slice(0, 4).map((s) => (
                <Link
                  key={s.subjectId}
                  href={`/attendance?subject=${s.subjectId}`}
                  className="rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {s.subjectName} · attend {s.mustAttend} more
                </Link>
              ))}
            </div>
          ) : null}
          <Button asChild variant="secondary" size="sm" className="mt-5">
            <Link href="/attendance">
              Open attendance <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </div>
    </Panel>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean (the component is not yet mounted; that is fine, it type-checks standalone).
- [ ] Commit:

```
git add frontend/src/components/dashboard/verdict-hero.tsx
git commit -m "feat(today): self-contained verdict hero with gauge + margin sentence

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 2: `TodayClasses` — inline Present / Absent / Cancelled per class row

**Files:**

- Create: `frontend/src/components/dashboard/today-classes.tsx`

**Interfaces:**

- Consumes: `useClassSlots(): { data: ClassSlot[] | undefined, isPending, isError, degraded, refetch }` (`ClassSlot = { id, day: DayOfWeek, startTime: "HH:MM", endTime: "HH:MM", room: string | null, subject: { id, name, color: string | null } }`); `useAttendance(subjectId: string | null)` returning `{ data: { records: AttendanceRecord[], threshold: number } | undefined, … }`; **`useMarkAttendance()`** — the existing mutation the `/attendance` page uses (`mutateAsync(input: { subjectId: string; status: AttendanceStatus | null; sessionStatus?: SessionStatus; date?: string; slotId?: string | null })`, invalidates the full `["attendance", user?.id]` tree on success — REUSED, not reimplemented).
- Consumes: `subjectColorVar(stored: string | null | undefined): string` from `@/lib/subject-colors` (Plan 01); `EmptyState`, `ErrorCard` from `@/components/shared/async-states`.
- Produces: `export function TodayClasses(): JSX.Element` — no props. Renders wrapper `<div id="today-classes" className="scroll-mt-24">` in **every** branch (⌘K `mark-attendance` jump target, contracts §10.9).

**Design notes (load-bearing):**

- Session rows are keyed by the **UTC calendar day** — `lib/sessions.ts` materializes with `utcDay()` and `POST /api/attendance` defaults its date to `new Date().toISOString().slice(0, 10)`. The row-matching key must therefore be the UTC date string, and the POST sends **no `date` field** so client and server can never pick different keys. (Which slots count as "today" stays keyed by local weekday — same behavior as the current dashboard.)
- `GET /api/attendance` returns full Prisma rows; the hook's `AttendanceRecord` type just doesn't declare `slotId`. Hooks are Plan 01's files (read-only), so we widen locally with `AttendanceRecord & { slotId?: string | null }` instead of editing the hook.
- Marking Present/Absent always sends `sessionStatus: "HELD"` — otherwise marking a previously-cancelled class would leave `sessionStatus: CANCELLED` on the row and `countSessions()` would count it toward neither side.
- Pressing the active state again un-marks (`status: null`, and `sessionStatus: "HELD"` to un-cancel) — unmarked is *unknown*, never an absence (DEC-030/031).
- A class marked Late/Excused elsewhere shows that state as text; the three inline buttons stay unpressed (they are not lies).

**Steps:**

- [ ] Create `frontend/src/components/dashboard/today-classes.tsx` with exactly:

```tsx
"use client"

import { type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { CalendarPlus } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState, ErrorCard } from "@/components/shared/async-states"
import {
  useAttendance,
  useMarkAttendance,
  type AttendanceRecord,
  type AttendanceStatus,
} from "@/hooks/use-attendance"
import {
  useClassSlots,
  type ClassSlot,
  type DayOfWeek,
} from "@/hooks/use-class-slots"
import { subjectColorVar } from "@/lib/subject-colors"
import { cn } from "@/lib/utils"

// JS getDay() order, so today's key is a direct index.
const DAY_KEYS: DayOfWeek[] = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]

/**
 * Sessions are keyed by the UTC calendar day: lib/sessions.ts materializes
 * with utcDay() and POST /api/attendance defaults to toISOString().slice(0,10).
 * Matching (and marking) must use the same key, or a mark would appear to
 * vanish. Which slots count as "today" stays local-weekday, as before.
 */
function sessionDateKey(): string {
  return new Date().toISOString().slice(0, 10)
}

/** GET /api/attendance returns full rows; the hook's type just doesn't declare
 *  slotId. Local widening — hooks are Plan 01's files, read-only. */
type SessionRecord = AttendanceRecord & { slotId?: string | null }

const BTN =
  "rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

function TodayClassRow({
  slot,
  dateKey,
}: {
  slot: ClassSlot
  dateKey: string
}) {
  // Deduped by React Query — two classes of one subject share one fetch.
  const { data } = useAttendance(slot.subject.id)
  const mark = useMarkAttendance()

  const records = (data?.records ?? []) as SessionRecord[]
  // Prefer the exact slot; fall back to a same-day row that carries no slotId
  // (e.g. created by the attendance page's manual mark button).
  const session =
    records.find(
      (r) => r.date.slice(0, 10) === dateKey && r.slotId === slot.id
    ) ??
    records.find(
      (r) =>
        r.date.slice(0, 10) === dateKey &&
        r.slotId == null &&
        r.startTime === slot.startTime
    )

  const marked: AttendanceStatus | "CANCELLED" | null =
    session?.sessionStatus === "CANCELLED"
      ? "CANCELLED"
      : (session?.status ?? null)

  async function onMark(next: "PRESENT" | "ABSENT" | "CANCELLED") {
    // Pressing the active state again un-marks — unknown, never an absence.
    const unmark = marked === next
    const body =
      next === "CANCELLED"
        ? {
            subjectId: slot.subject.id,
            slotId: slot.id,
            status: null,
            sessionStatus: unmark ? ("HELD" as const) : ("CANCELLED" as const),
          }
        : {
            subjectId: slot.subject.id,
            slotId: slot.id,
            status: unmark ? null : next,
            // Marking also revives a class that was cancelled earlier —
            // without HELD the row would stay void and count toward neither.
            sessionStatus: "HELD" as const,
          }
    try {
      await mark.mutateAsync(body)
    } catch {
      toast.error("Couldn't save that — try again")
    }
  }

  const cancelled = marked === "CANCELLED"

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
      <span
        aria-hidden
        className="h-9 w-1 shrink-0 rounded-full"
        style={{ background: subjectColorVar(slot.subject.color) }}
      />
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate text-sm font-medium text-foreground",
            cancelled && "text-muted-foreground line-through"
          )}
        >
          {slot.subject.name}
        </p>
        <p className="text-xs tabular-nums text-muted-foreground">
          {slot.startTime}–{slot.endTime}
          {slot.room ? ` · ${slot.room}` : ""}
          {marked === "LATE" ? " · marked late" : ""}
          {marked === "EXCUSED" ? " · marked excused" : ""}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          aria-pressed={marked === "PRESENT"}
          aria-label={`Mark ${slot.subject.name} present`}
          disabled={mark.isPending}
          onClick={() => void onMark("PRESENT")}
          className={cn(
            BTN,
            marked === "PRESENT"
              ? "border-safe/40 bg-safe/15 text-safe"
              : "border-border bg-card text-muted-foreground hover:border-safe/40 hover:text-safe"
          )}
        >
          Present
        </button>
        <button
          type="button"
          aria-pressed={marked === "ABSENT"}
          aria-label={`Mark ${slot.subject.name} absent`}
          disabled={mark.isPending}
          onClick={() => void onMark("ABSENT")}
          className={cn(
            BTN,
            marked === "ABSENT"
              ? "border-critical/40 bg-critical/15 text-critical"
              : "border-border bg-card text-muted-foreground hover:border-critical/40 hover:text-critical"
          )}
        >
          Absent
        </button>
        <button
          type="button"
          aria-pressed={cancelled}
          aria-label={`Mark ${slot.subject.name} cancelled`}
          disabled={mark.isPending}
          onClick={() => void onMark("CANCELLED")}
          className={cn(
            BTN,
            cancelled
              ? "border-border bg-muted text-foreground"
              : "border-border bg-card text-muted-foreground hover:text-foreground"
          )}
        >
          Cancelled
        </button>
      </div>
    </li>
  )
}

/** Wrapper renders in every branch — the ⌘K "Mark today's classes" action
 *  jumps to #today-classes (contracts §10.9). */
function Anchor({ children }: { children: ReactNode }) {
  return (
    <div id="today-classes" className="scroll-mt-24">
      {children}
    </div>
  )
}

export function TodayClasses() {
  const router = useRouter()
  const { data: slots, isPending, isError, degraded, refetch } = useClassSlots()

  if (isPending) {
    return (
      <Anchor>
        <Panel title="Today's classes" bodyClassName="p-4">
          <div className="flex flex-col gap-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-5/6" />
          </div>
        </Panel>
      </Anchor>
    )
  }

  if (isError || degraded) {
    return (
      <Anchor>
        <ErrorCard
          onRetry={() => void refetch()}
          title="Couldn't load today's classes"
        />
      </Anchor>
    )
  }

  if (!slots || slots.length === 0) {
    return (
      <Anchor>
        <EmptyState
          icon={CalendarPlus}
          title="No timetable yet"
          description="Add your weekly classes once — marking attendance then lives right here, one tap from open."
          action={{
            label: "Set up timetable",
            onClick: () => router.push("/timetable"),
          }}
        />
      </Anchor>
    )
  }

  const todayKey = DAY_KEYS[new Date().getDay()]
  const dateKey = sessionDateKey()
  const todays = slots
    .filter((s) => s.day === todayKey)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))

  return (
    <Anchor>
      <Panel
        title="Today's classes"
        headerRight={
          <Link
            href="/timetable"
            className="text-xs font-medium text-primary hover:underline"
          >
            Timetable
          </Link>
        }
        bodyClassName="p-0"
      >
        {todays.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">
            No classes today — a free day.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {todays.map((slot) => (
              <TodayClassRow key={slot.id} slot={slot} dateKey={dateKey} />
            ))}
          </ul>
        )}
      </Panel>
    </Anchor>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Commit:

```
git add frontend/src/components/dashboard/today-classes.tsx
git commit -m "feat(today): inline present/absent/cancelled marking on today's classes

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 3: `TodayTasks` — due today + overdue, ranked, inline checkbox

**Files:**

- Create: `frontend/src/components/dashboard/today-tasks.tsx`

**Interfaces:**

- Consumes: `useTasks(): { data: Task[] | undefined, isPending, isError, degraded, refetch }` and **`useUpdateTask()`** (`mutateAsync({ id: string, completed?: boolean, … })`, invalidates `["tasks", user?.id]`) from `@/hooks/use-tasks` — the exact mutation the `/tasks` page uses (`src/app/(dashboard)/tasks/page.tsx:102`), REUSED.
- Consumes: `openNewTask(): void` from `@/components/shared/global-actions-host` (Plan 01) as the empty-state CTA (contracts §10.9); `AnimatePresence`, `motion`, `useReducedMotion`, `listItem`, `motionSafe` from `@/lib/motion`; `Checkbox` from `@/components/ui/checkbox`.
- Produces: `export function TodayTasks(): JSX.Element` — no props.

**Design notes:** The ranking is the planner's (`components/planner/today-plan.tsx` `daysUntil()` + overdue-first), absorbed here verbatim — the dashboard's old any-horizon agenda was the bug. **Deliberate deviation from spec §3.3 "Row links to the item, not the list page":** no per-task URL exists (tasks edit in a dialog on `/tasks`; adding a route is a URL change, banned) — rows link to `/tasks`; the inline checkbox is the primary interaction. Recorded in Task 7's tracker note.

**Steps:**

- [ ] Create `frontend/src/components/dashboard/today-tasks.tsx` with exactly:

```tsx
"use client"

import Link from "next/link"
import { ArrowRight, CheckSquare } from "lucide-react"
import { toast } from "sonner"
import {
  AnimatePresence,
  listItem,
  motion,
  motionSafe,
  useReducedMotion,
} from "@/lib/motion"
import { Panel } from "@/components/control/panel"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState, ErrorCard } from "@/components/shared/async-states"
import { openNewTask } from "@/components/shared/global-actions-host"
import { useTasks, useUpdateTask, type Task } from "@/hooks/use-tasks"
import { cn } from "@/lib/utils"

// Calendar-day difference (not a rounded hours delta) so a task due later
// today counts as "due today" and one due tomorrow morning isn't pulled in.
// Absorbed from the retired planner (today-plan.tsx) — its ranking wins.
function daysUntil(iso: string): number {
  const due = new Date(iso)
  const now = new Date()
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate())
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((dueDay.getTime() - today.getTime()) / 86_400_000)
}

export function TodayTasks() {
  const { data: tasks, isPending, isError, degraded, refetch } = useTasks()
  const update = useUpdateTask()
  const reduce = useReducedMotion()

  if (isPending) {
    return (
      <Panel title="Due today" bodyClassName="p-4">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-2/3" />
        </div>
      </Panel>
    )
  }

  if (isError || degraded) {
    return (
      <ErrorCard
        onRetry={() => void refetch()}
        title="Couldn't load your tasks"
      />
    )
  }

  // Overdue first (oldest first), then due today — dueAt ascending is that.
  const ranked = (tasks ?? [])
    .filter((t) => !t.completed && t.dueAt && daysUntil(t.dueAt) <= 0)
    .sort(
      (a, b) => new Date(a.dueAt as string).getTime() - new Date(b.dueAt as string).getTime()
    )

  async function onComplete(task: Task) {
    try {
      await update.mutateAsync({ id: task.id, completed: true })
    } catch {
      toast.error("Couldn't update. Try again.")
    }
  }

  if (ranked.length === 0) {
    return (
      <EmptyState
        icon={CheckSquare}
        title="Nothing due today"
        description="Tasks due today or overdue land here. Everything else waits on the Tasks page until its day comes."
        action={{ label: "New task", onClick: () => openNewTask() }}
      />
    )
  }

  return (
    <Panel
      title="Due today"
      headerRight={
        <Link
          href="/tasks"
          className="text-xs font-medium text-primary hover:underline"
        >
          All tasks
        </Link>
      }
      bodyClassName="p-0"
    >
      <ul>
        <AnimatePresence initial={false}>
          {ranked.map((task) => {
            const days = daysUntil(task.dueAt as string)
            const overdue = days < 0
            return (
              <motion.li
                key={task.id}
                {...motionSafe(reduce, {
                  layout: true,
                  variants: listItem,
                  initial: "initial",
                  animate: "animate",
                  exit: "exit",
                })}
                className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0"
              >
                <Checkbox
                  aria-label={`Complete ${task.title}`}
                  checked={false}
                  disabled={update.isPending}
                  onCheckedChange={() => void onComplete(task)}
                />
                {/* No per-task URL exists (dialog-edited on /tasks) — the row
                    body opens the list; the checkbox is the primary action. */}
                <Link
                  href="/tasks"
                  className="min-w-0 flex-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="block truncate text-sm font-medium text-foreground">
                    {task.title}
                  </span>
                  <span
                    className={cn(
                      "block text-xs",
                      overdue
                        ? "font-medium text-critical"
                        : "text-muted-foreground"
                    )}
                  >
                    {overdue ? `${Math.abs(days)}d overdue` : "Due today"}
                  </span>
                </Link>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
    </Panel>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Commit:

```
git add frontend/src/components/dashboard/today-tasks.tsx
git commit -m "feat(today): ranked due/overdue tasks with inline complete checkbox

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 4: `Briefing` — the digest, ported into the timeline, every row linked

**Files:**

- Create: `frontend/src/components/dashboard/briefing.tsx`

**Interfaces:**

- Consumes: `useDigest(): { data: Digest | null | undefined, isPending, isError, degraded, refetch }` and `useNotificationPrefs(): { data: NotificationPrefs | null | undefined }` from `@/hooks/use-digest`. `Digest` (from `@/lib/digest`): `{ date, headline, isEmpty, classes: {time, subject, room}[], tasks: {title, subject, dueAt, overdue}[], warnings: {subject, percentage, required, sentence, state}[], exams: {title, subject, inDays}[], undoneHabits: {title, icon, cadence}[], unmarkedCount }`.
- Produces: `export function Briefing(): JSX.Element` — no props.

**Design notes:** This ports what `src/app/(dashboard)/digest/page.tsx` renders (Clear / Today / Attendance / Coming up / Due soon / Habits panels + the unmarked line), collapsed into one `Panel` with subsections, every row now a link to its target: classes → `#today-classes` (the actionable list above), warnings → `/attendance` (the digest payload carries no `subjectId` — `?subject=` scoping is impossible without an API change, deliberately deferred), exams → `/marks`, tasks → `/tasks`, habits → `/life?view=habits` (Plan 05 target), unmarked → `#catch-up`. The delivery-prefs line links to `/settings` (DigestPrefs UI already lives there).

**Steps:**

- [ ] Create `frontend/src/components/dashboard/briefing.tsx` with exactly:

```tsx
"use client"

import Link from "next/link"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/shared/async-states"
import { useDigest, useNotificationPrefs } from "@/hooks/use-digest"
import { cn } from "@/lib/utils"

// The in-app briefing, ported from the retired /digest page. It reads the
// same payload the cron sends, so this section is a faithful copy of what
// landed in the student's inbox — with every row now linking to its target.

function dueLabel(iso: string, overdue: boolean): string {
  if (overdue) return "overdue"
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  })
}

function SectionLabel({ children }: { children: string }) {
  return (
    <p className="px-5 pb-1 pt-3 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground/80">
      {children}
    </p>
  )
}

const ROW =
  "flex items-center gap-3 px-5 py-2.5 transition-colors duration-150 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

export function Briefing() {
  const { data: digest, isPending, isError, degraded, refetch } = useDigest()
  const { data: prefs } = useNotificationPrefs()

  if (isPending) {
    return (
      <Panel title="Briefing" bodyClassName="p-4">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-5 w-64" />
          <Skeleton className="h-24 w-full" />
        </div>
      </Panel>
    )
  }

  if (isError || degraded || !digest) {
    return (
      <ErrorCard
        onRetry={() => void refetch()}
        title="Couldn't load your briefing"
      />
    )
  }

  return (
    <Panel
      title="Briefing"
      headerRight={
        <Link
          href="/settings"
          className="text-xs font-medium text-primary hover:underline"
        >
          {prefs?.digestEnabled
            ? `Sent daily at ${prefs.digestTime}`
            : "Daily send is off"}
        </Link>
      }
      bodyClassName="px-0 pb-2 pt-1"
    >
      <p className="px-5 pb-1 text-sm font-medium text-foreground">
        {digest.headline}
      </p>

      {digest.isEmpty ? (
        // The same verdict the cron reaches: nothing worth interrupting
        // anybody for. Saying so beats four empty lists.
        <p className="px-5 py-3 text-sm text-muted-foreground">
          No classes, nothing due, no attendance warnings. We wouldn&rsquo;t
          have emailed you about this either.
        </p>
      ) : null}

      {digest.classes.length > 0 ? (
        <>
          <SectionLabel>Today</SectionLabel>
          <ul className="divide-y divide-border border-t border-border">
            {digest.classes.map((c, i) => (
              <li key={i}>
                <a href="#today-classes" className={ROW}>
                  <span className="w-14 shrink-0 text-xs tabular-nums text-muted-foreground">
                    {c.time ?? "—"}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                    {c.subject}
                  </span>
                  {c.room ? (
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {c.room}
                    </span>
                  ) : null}
                </a>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {digest.warnings.length > 0 ? (
        <>
          <SectionLabel>Attendance</SectionLabel>
          <ul className="divide-y divide-border border-t border-border">
            {digest.warnings.map((w, i) => (
              <li key={i}>
                <Link
                  href="/attendance"
                  className={cn(ROW, "flex-col items-start gap-0.5")}
                >
                  <span className="text-sm font-medium text-foreground">
                    {w.subject}
                    {w.percentage !== null ? (
                      <span className="ml-2 text-xs tabular-nums text-muted-foreground">
                        {Math.round(w.percentage)}%
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      "text-xs",
                      w.state === "critical" ? "text-critical" : "text-caution"
                    )}
                  >
                    {w.sentence}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {digest.exams.length > 0 ? (
        <>
          <SectionLabel>Coming up</SectionLabel>
          <ul className="divide-y divide-border border-t border-border">
            {digest.exams.map((e, i) => (
              <li key={i}>
                <Link href="/marks" className={ROW}>
                  <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                    {e.subject} · {e.title}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    in {e.inDays} day{e.inDays === 1 ? "" : "s"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {digest.tasks.length > 0 ? (
        <>
          <SectionLabel>Due soon</SectionLabel>
          <ul className="divide-y divide-border border-t border-border">
            {digest.tasks.map((t, i) => (
              <li key={i}>
                <Link href="/tasks" className={ROW}>
                  <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                    {t.title}
                    {t.subject ? (
                      <span className="ml-2 text-xs text-muted-foreground">
                        {t.subject}
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 text-xs tabular-nums",
                      t.overdue ? "text-critical" : "text-muted-foreground"
                    )}
                  >
                    {dueLabel(t.dueAt, t.overdue)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {digest.undoneHabits.length > 0 ? (
        <>
          <SectionLabel>Habits</SectionLabel>
          <ul className="divide-y divide-border border-t border-border">
            {digest.undoneHabits.map((h, i) => (
              <li key={i}>
                <Link href="/life?view=habits" className={ROW}>
                  <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                    {h.icon ? <span className="mr-2">{h.icon}</span> : null}
                    {h.title}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {h.cadence}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {digest.unmarkedCount > 0 ? (
        <p className="px-5 pb-2 pt-3 text-xs text-muted-foreground">
          {digest.unmarkedCount} class
          {digest.unmarkedCount === 1 ? "" : "es"} still unmarked — they
          aren&rsquo;t counted in your attendance until you say.{" "}
          <a
            href="#catch-up"
            className="text-primary underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Catch up
          </a>
        </p>
      ) : null}
    </Panel>
  )
}
```

- [ ] Remove the unused `toast` import (it is not used in this file — the briefing has no mutations): delete the line `import { toast } from "sonner"`.
- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean; `npm run lint` — expected clean (no unused imports).
- [ ] Commit:

```
git add frontend/src/components/dashboard/briefing.tsx
git commit -m "feat(today): briefing section ported from /digest with every row linked

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 5: Assemble the Today timeline — rebuild `dashboard/page.tsx`, delete the widget system

**Files:**

- Modify: `frontend/src/app/(dashboard)/dashboard/page.tsx` (full rewrite — 213 lines → ~50)
- Delete: `frontend/src/components/dashboard/widgets/` (all 6: `stats-widget.tsx`, `verdict-widget.tsx`, `todays-classes-widget.tsx`, `agenda-widget.tsx`, `subjects-widget.tsx`, `quick-actions-widget.tsx`), `frontend/src/components/dashboard/customize-dialog.tsx`, `frontend/src/components/dashboard/activity-chart.tsx`
- **Not deleted** (recorded as orphans in Task 7): `components/dashboard/study-heatmap.tsx` (Plan 04 `git mv`s it to `components/study/`), `src/hooks/use-dashboard-layout.ts` + `src/lib/dashboard-widgets.ts` + `src/app/api/dashboard-layout/route.ts` (hooks are Plan 01's; API changes are banned).

**Interfaces:**

- Consumes: `VerdictHero`, `TodayClasses`, `TodayTasks`, `Briefing` (Tasks 1–4); `CatchUp(): JSX.Element | null` from `@/components/attendance/catch-up` (existing, self-silencing when nothing is unmarked — mounted unchanged); `PageHeader` **v2** from `@/components/layout/page-header` (Plan 01: `{ eyebrow?: string; title: string; accent?: string; subtitle?: string; actions?: ReactNode }` — note `title` is now `string` and the old `action` prop is gone); `useUser()` from `@/hooks/use-user`.
- Produces: `default export DashboardPage(): JSX.Element` — the Today timeline, order fixed by spec §3: hero → classes → tasks → catch-up → briefing.

**Removed from Today (all deliberate, spec §3 + §9):** "Day streak" tile (`User.streak` has zero write paths — fake metric), "Avg. mastery" stat (`masteryScore` has no write path), stats row, agenda widget (any-horizon list was the bug — Task 3's ranking replaces it), subjects widget, quick-actions widget (⌘K actions replace it), StudyHeatmap render (moves to Study hub, Plan 04), the whole customize/layout persistence feature (a fixed timeline has nothing to reorder).

**Steps:**

- [ ] Rewrite `frontend/src/app/(dashboard)/dashboard/page.tsx`. Current load-bearing state being replaced (verbatim, from the current file): the imports of `StudyHeatmap`, six `widgets/*` components, `CustomizeDashboardDialog`, `useDashboardLayout`, `DEFAULT_LAYOUT`; the stats array with `{ label: "Day streak", value: user ? String(streak) : "—", href: "/focus" }` and `avgMastery`; the `widgetMap: Record<DashboardWidgetKey, ReactNode>` render loop; and the `cr-boot` wrapper class. All of it goes. Full new contents:

```tsx
"use client"

import { PageHeader } from "@/components/layout/page-header"
import { VerdictHero } from "@/components/dashboard/verdict-hero"
import { TodayClasses } from "@/components/dashboard/today-classes"
import { TodayTasks } from "@/components/dashboard/today-tasks"
import { Briefing } from "@/components/dashboard/briefing"
import { CatchUp } from "@/components/attendance/catch-up"
import { useUser } from "@/hooks/use-user"

// The Today screen — dashboard, planner and digest merged into one scrollable
// timeline (spec §3). Order is fixed: verdict → today's classes (inline
// marking) → due tasks (inline complete) → catch-up → briefing. Every section
// owns its hooks and its four states, so one failed fetch never blanks the
// page. Rendering the verdict materializes today's session rows (the summary
// endpoint backfills lazily), which is what the class rows mark against.

function daypart(): string {
  const h = new Date().getHours()
  if (h < 12) return "morning"
  if (h < 17) return "afternoon"
  return "evening"
}

export default function DashboardPage() {
  const { data: user } = useUser()
  const first = user?.name?.split(" ")[0]

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        eyebrow={new Date().toLocaleDateString("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
        })}
        title={`Good ${daypart()}`}
        accent={first}
        subtitle="Everything that needs you today, in one pass."
      />

      <VerdictHero />
      <TodayClasses />
      <TodayTasks />

      {/* Unanswered past classes — they make every number above less true.
          Self-silencing when there is nothing to answer. The briefing's
          "Catch up" link lands on this anchor. */}
      <div id="catch-up" className="scroll-mt-24">
        <CatchUp />
      </div>

      <Briefing />
    </div>
  )
}
```

- [ ] Grep-verify each pending delete has no consumer left outside this plan's files (deletion law):

```
cd /Users/nishhaamm/Desktop/projects/vespor/frontend
grep -rn "widgets/stats-widget\|widgets/verdict-widget\|widgets/todays-classes-widget\|widgets/agenda-widget\|widgets/subjects-widget\|widgets/quick-actions-widget\|customize-dialog\|CustomizeDashboardDialog\|activity-chart\|ActivityChart" src
```

Expected: zero hits (the rewritten `dashboard/page.tsx` no longer imports any). If any hit appears outside `components/dashboard/`, STOP — do not delete that file; record it in the Task 7 tracker note instead.

- [ ] Delete the widget system:

```
git rm frontend/src/components/dashboard/widgets/stats-widget.tsx \
       frontend/src/components/dashboard/widgets/verdict-widget.tsx \
       frontend/src/components/dashboard/widgets/todays-classes-widget.tsx \
       frontend/src/components/dashboard/widgets/agenda-widget.tsx \
       frontend/src/components/dashboard/widgets/subjects-widget.tsx \
       frontend/src/components/dashboard/widgets/quick-actions-widget.tsx \
       frontend/src/components/dashboard/customize-dialog.tsx \
       frontend/src/components/dashboard/activity-chart.tsx
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Manual verification (dev server: `npm run dev` from repo root; sign in with an `ADMIN_EMAILS` account — middleware 307s other signed-in users to `/launching-soon`):
  - Open `http://localhost:3000/dashboard` — see, top to bottom: date eyebrow + "Good …" header with the first name in serif italic, gauge hero with a margin sentence line, "Today's classes" with Present/Absent/Cancelled buttons per row, "Due today", catch-up strip (if any unmarked), "Briefing".
  - Click **Present** on a class → button fills green (`text-safe` tint), gauge/verdict update without a reload (the `["attendance", userId]` tree invalidates). Click **Present** again → row returns to unmarked. Click **Cancelled** → row struck through.
  - Tick a task checkbox → row animates out; with OS reduced-motion on, it disappears instantly.
  - No streak tile, no mastery %, no Customize button, no heatmap anywhere on the page.
- [ ] Commit:

```
git add frontend/src/app/\(dashboard\)/dashboard/page.tsx
git commit -m "feat(today): assemble the Today timeline; retire the widget/customize system

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

(The `git rm`s above are already staged; they ride in this commit.)

---

### Task 6: `/planner` and `/digest` become redirects; delete `components/planner/`

**Files:**

- Modify: `frontend/src/app/(dashboard)/planner/page.tsx` (full rewrite, 19 lines → 8)
- Modify: `frontend/src/app/(dashboard)/digest/page.tsx` (full rewrite, 204 lines → 8)
- Delete: `frontend/src/components/planner/today-plan.tsx`, `frontend/src/components/planner/weakness-radar.tsx` (entire dir; `weakness-radar` dies unreplaced — `masteryScore` has no write path, spec §9)

**Interfaces:**

- Consumes: `redirect` from `next/navigation`.
- Produces: two server-component pages that immediately `redirect("/dashboard")`. URLs keep working (no rename); `nav.ts` already lists `/planner` + `/digest` under Today's `match` (Plan 01), so the rail state stays correct during the transition.

**Steps:**

- [ ] Rewrite `frontend/src/app/(dashboard)/planner/page.tsx` — replacing the current client component (which renders `<TodayPlan />` and `<WeaknessRadar />` from `@/components/planner/*`) with exactly:

```tsx
import { redirect } from "next/navigation"

// /planner merged into Today (spec §2.1). Its due-today/overdue ranking now
// lives in components/dashboard/today-tasks.tsx; WeaknessRadar died with the
// dead masteryScore metric (spec §9). URL kept — this is a redirect, not a
// rename.
export default function PlannerPage() {
  redirect("/dashboard")
}
```

- [ ] Rewrite `frontend/src/app/(dashboard)/digest/page.tsx` — replacing the current client component (which renders the `useDigest()` panels now ported to `components/dashboard/briefing.tsx`) with exactly:

```tsx
import { redirect } from "next/navigation"

// /digest merged into Today (spec §2.1). The in-app briefing renders as the
// Briefing section of /dashboard (components/dashboard/briefing.tsx); the
// email/text/push renders in lib/digest-render.ts are untouched. Delivery
// prefs live in Settings. URL kept — this is a redirect, not a rename.
export default function DigestPage() {
  redirect("/dashboard")
}
```

- [ ] Grep-verify the planner components have no remaining consumers:

```
cd /Users/nishhaamm/Desktop/projects/vespor/frontend
grep -rn "components/planner\|TodayPlan\|WeaknessRadar" src
```

Expected: zero hits (the planner page rewrite above removed the only two). If a hit appears outside this plan's files, STOP and record instead of deleting.

- [ ] Delete the directory:

```
git rm frontend/src/components/planner/today-plan.tsx frontend/src/components/planner/weakness-radar.tsx
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Manual verification: open `http://localhost:3000/planner` → lands on `/dashboard`; open `http://localhost:3000/digest` → lands on `/dashboard`. Rail highlights **Today** on both.
- [ ] Commit:

```
git add frontend/src/app/\(dashboard\)/planner/page.tsx frontend/src/app/\(dashboard\)/digest/page.tsx
git commit -m "feat(today): redirect /planner and /digest into /dashboard; drop planner components

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

### Task 7: Cross-plan hookup (`FinishSetupInvite`), tracker notes, final gate

**Files:**

- Modify: `frontend/src/app/(dashboard)/dashboard/page.tsx` (add the invite mount — conditional on Plan 06 having landed)
- Create-or-append: `docs/project-space/rebuild-cross-plan-notes.md` (the contracts §10 tracker)

**Interfaces:**

- Consumes: `FinishSetupInvite(): JSX.Element | null` from `@/components/onboarding/finish-setup-invite` (Plan 06) — self-detecting (zero subjects + no semester → full-screen invite into `/onboarding`; renders `null` for provisioned accounts), so the mount is unconditional JSX.

**Steps:**

- [ ] Check whether Plan 06's component exists yet: `ls frontend/src/components/onboarding/finish-setup-invite.tsx`. **If it does not exist, skip the next two steps** (do NOT stub it — the file is Plan 06's) and record the pending mount in the tracker note below; the mount then happens as a one-line follow-up when Plan 06 merges.
- [ ] (Only if the file exists) In `frontend/src/app/(dashboard)/dashboard/page.tsx`, add the import — old:

```tsx
import { CatchUp } from "@/components/attendance/catch-up"
import { useUser } from "@/hooks/use-user"
```

new:

```tsx
import { CatchUp } from "@/components/attendance/catch-up"
import { FinishSetupInvite } from "@/components/onboarding/finish-setup-invite"
import { useUser } from "@/hooks/use-user"
```

- [ ] (Only if the file exists) Mount it first in the timeline — old:

```tsx
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
```

new:

```tsx
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      {/* Abandoned onboarding → full-screen invite back in (Plan 06's
          component; renders null once the account is provisioned). */}
      <FinishSetupInvite />
      <PageHeader
```

- [ ] Append this plan's cross-plan record to `docs/project-space/rebuild-cross-plan-notes.md` (create the file with a `# Rebuild cross-plan notes` heading if missing):

```md
## Plan 02/Today (file: 2026-07-29-rebuild-03-today.md) — landed <date>

- PROVIDED: `id="today-classes"` anchor on /dashboard (⌘K mark-attendance target) and `id="catch-up"` anchor (briefing link target).
- ORPHANED, not deleted (outside this plan's ownership): `src/hooks/use-dashboard-layout.ts`, `src/lib/dashboard-widgets.ts`, `src/app/api/dashboard-layout/route.ts` (customize feature retired; API deletions banned), `src/components/dashboard/study-heatmap.tsx` (Plan 04 moves it to components/study/ — dashboard no longer renders it).
- EMITTED forward links that need Plan 05: `/attendance?subject=<id>` (hero at-risk chips; param ignored until Plan 05), `/life?view=habits` (briefing habit rows; 404s until Plan 05 — both plans must merge before deploy).
- DEFERRED (spec §3.3 "row links to the item"): task rows link to /tasks — no per-task URL exists and adding one is a URL/API change, banned. Checkbox is the primary interaction.
- DEFERRED: briefing attendance warnings link to /attendance unscoped — the Digest payload carries no subjectId (API change banned).
- PENDING (if Plan 06 had not merged): mount `<FinishSetupInvite />` at the top of dashboard/page.tsx — one-line follow-up.
```

- [ ] Final gate, from repo root: `npm run lint` && `cd frontend && npx tsc --noEmit && cd ..` && `npm run build` — all expected clean.
- [ ] Manual verification: reload `http://localhost:3000/dashboard` — page renders end-to-end; with dev keys removed (or signed out), sections render `ErrorCard`s with Retry, never designed-empty lies; keyboard-Tab reaches every mark button, checkbox, and link in order.
- [ ] Commit:

```
git add frontend/src/app/\(dashboard\)/dashboard/page.tsx docs/project-space/rebuild-cross-plan-notes.md
git commit -m "feat(today): mount finish-setup invite and record cross-plan notes

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

(If the invite was skipped, drop `page.tsx` from the `git add` and adjust the message to `docs(today): record cross-plan notes for the Today rebuild`.)
