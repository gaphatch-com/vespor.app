# Rebuild 04 — Subject Hub & Life Sub-pages (spec §4)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Spec:** `docs/superpowers/specs/2026-07-29-frontend-rebuild-design.md` §4 · **Contracts:** `docs/superpowers/plans/2026-07-29-rebuild-00-contracts.md` (binding)
**Branch point:** branches from merged Plan 01 (Foundations & Shell). Everything below assumes Plan 01 has landed: hooks return `{ data, degraded }`, `PageHeader` v2 exists, `components/shared/async-states.tsx` exists, `lib/subject-colors.ts` exists, `global-actions-host.tsx` exists, radius scale re-tokened (`rounded-xl` = 1rem).

## Goal

Make one subject's full picture one destination — `/subjects/[id]` becomes a six-tab hub with editing in place — and un-dead-end the Life sub-pages: `?subject=` scoping on `/attendance` and `/marks`, clickable risk rows, a selector that survives >8 subjects, and a `/timetable` where today's classes are markable and the slot editor opens on the cell you tapped.

## Architecture

Two shared extractions carry the plan: the inline `SubjectCard` in `marks/page.tsx` becomes `components/marks/subject-marks-card.tsx`, and the mark-buttons/history/bunk-gauge two-column block in `attendance/page.tsx` becomes `components/attendance/subject-attendance-panel.tsx` — each then mounted by both its original page and the subject hub, so the hub duplicates zero mechanics. The hub page itself reads the subject from `useSubjects()` (list find-by-id) so every edit invalidation flows through the one existing query key, and tab state lives in the URL (`?tab=`) so cross-links from `/attendance` risk rows land on the right tab.

## Tech Stack

Next.js 14 App Router (client pages under `(dashboard)`, which is `force-dynamic` — `useSearchParams` needs no Suspense wrapper there) · TanStack Query hooks in the post-Plan-01 degraded shape · shadcn/ui (`Tabs`, `Select`, `Dialog`, `Button`, `Input`, `Skeleton`) · Tailwind 3.4 semantic tokens · existing attendance/marks domain components (`BunkCalculator`, `TickStrip`, `CarriedAttendance`, `CatchUp`, `MarkInput`, `AddAssessmentForm`, `FinalGradePicker`, `MarksColumns`, `ModulesSection`, `CheatSheetSection`, `ResourceLinksSection`) reused unchanged.

## Global Constraints (from spec §10 + contracts — verbatim rules)

- **Prettier:** no semicolons, double quotes, 2-space indent, `trailingComma: es5`. Every code block below is written that way; keep it that way.
- **shadcn pinned to v2:** any new primitive via `npx shadcn@2 add <name>` only (this plan needs none — `tabs` and `select` already exist).
- **No URL renames.** `/subjects/[id]`, `/attendance`, `/marks`, `/timetable` keep their URLs; new state is query params only (`?tab=`, `?subject=`). Clerk env routes untouched; `(dashboard)` stays prefix-less + `force-dynamic`.
- **No API route, Prisma model, or migration changes.** The `?subject=` scoping, subject-scoped upload, and slot-targeted marking all use what the APIs already accept (`POST /api/attendance` `slotId`; `POST /api/files` optional `subjectId` form field; `PUT /api/subjects/[id]`).
- **`POST /api/attendance` semantics unchanged:** no-slotId = earliest unmarked; `status: null` un-marks; `sessionStatus: "CANCELLED"` voids. Lazy session materialization untouched.
- **Attendance mutations invalidate the whole `["attendance", user?.id]` tree** — already true of the hooks; this plan only calls them.
- **Hooks are frozen (contracts §10.8):** `src/hooks/*` is Plan 01's; consume the `{ data, degraded }` shape, never edit. Where a hook can't express a need (subject-scoped upload), use a component-local `useMutation` with the same query key.
- **Reduced-motion bar:** no new `@keyframes`, no new framer usage in this plan (CSS `transition-colors`/`transition-shadow` utilities only, which the existing `.animate` reduced-motion override already covers). No `v2-*`/`vespor-*`/`cr-boot`/`register-*` classes in rebuilt code — `cr-boot` is removed from the pages this plan touches.
- **DEC-027:** never white text on the v2 orange. Subject-color chips render tint-background + same-color text (`hsl(var(--subject-N) / 0.15)` + `hsl(var(--subject-N))`), never white-on-color.
- **Subject colors:** no component renders `subject.color` raw — everything goes through `subjectColorKey`/`subjectColorVar`/`SUBJECT_BG` from `@/lib/subject-colors`. New writes store token keys.
- **One card voice:** `.panel` (via the existing `Panel` component or `<div className="panel rounded-xl">`); never hand-rolled `border bg-card shadow` combos. Radius scale: new code writes `rounded-xl` (1rem) for cards, `rounded-lg` (0.75rem) for inner tiles, never `rounded-2xl`/`rounded-3xl`.
- **Four-state rendering** on every data surface: `PageSkeleton` → `ErrorCard` (on `isError || degraded`) → `EmptyState` (with a real `action`) → content, in that order. `empty-state.tsx` and `confirm-dialog.tsx` are frozen — import, never edit.
- **Guarded-services convention survives:** everything renders without keys; degraded shows the error card, not a crash.
- **Single `ConfirmDialogHost`** stays mounted in the shell — this plan only calls `useConfirm()`.
- **Correctness bar:** `npm run lint` + `npx tsc --noEmit` (from `frontend/`) + `npm run build` clean. **There is NO test suite** — targeted manual verification steps below are the functional check.
- **NEVER `git add -A`** — parallel sessions share this working tree. Every commit stages named files only.

### Ownership notes (parallel-window safety)

- This plan owns: `app/(dashboard)/subjects/[id]/`, `app/(dashboard)/attendance/`, `app/(dashboard)/marks/`, `app/(dashboard)/timetable/`, `components/attendance/`, `components/marks/`, `components/timetable/`, and the new tab components in `components/subjects/`.
- **Not this plan's:** `app/(dashboard)/subjects/page.tsx` (list) and `components/subjects/subject-dialog.tsx` / `subject-card.tsx` — the sibling subjects-list plan converts the dialog to token keys. The Overview tab here writes token keys independently; `subjectColorKey` maps whatever either surface stored.
- Cross-plan obligations satisfied here (contracts §10.9): `?subject=` scoping on `/attendance` and `/marks` (consumed by Life hub + subject-hub cross-links) and `openNewSubject()` as empty-state CTA.
- `components/subjects/marks-section.tsx` is deleted here (Task 4) after a grep gate — its only consumer is the old subject detail page this plan replaces.

---

## Task 1: Extract `SubjectMarksCard` and rebuild `/marks` (`?subject=`, PageHeader v2, four states)

**Files:**

- Create: `frontend/src/components/marks/subject-marks-card.tsx`
- Modify: `frontend/src/app/(dashboard)/marks/page.tsx` (full rewrite — current file is 270 lines: lines 28–37 `TYPE_LABEL`, lines 39–195 an inline `SubjectCard` component, lines 197–270 the page)

**Interfaces:**

- Consumes (Plan 01): `PageHeader({ eyebrow?, title: string, accent?, subtitle?, actions? })` · `PageSkeleton({ rows?, className? })`, `ErrorCard({ onRetry, title?, body?, className? })`, `EmptyState` from `@/components/shared/async-states` · `openNewSubject(): void` from `@/components/shared/global-actions-host` · `useMarks()` / `useGradeScales()` returning `{ data, degraded, isPending, isError, refetch, ... }`.
- Produces: `SubjectMarksCard({ row, scaleId }: { row: SubjectMarksRow; scaleId: string | null }): JSX.Element` — the one marks-tree card, reused by Task 3's `SubjectMarksTab`.

**Steps:**

- [ ] Create `frontend/src/components/marks/subject-marks-card.tsx`. This is the inline `SubjectCard` from `marks/page.tsx` lines 28–195 moved verbatim (comments included), renamed, with its imports carried along:

```tsx
"use client"

import { Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { useConfirm } from "@/components/shared/confirm-dialog"
import { AddAssessmentForm } from "@/components/marks/add-assessment-form"
import { FinalGradePicker } from "@/components/marks/final-grade-picker"
import { MarkInput } from "@/components/marks/mark-input"
import { MarksColumns } from "@/components/marks/marks-columns"
import {
  useDeleteAssessment,
  useGradeScales,
  useSaveResult,
  useUpdateAssessment,
  type AssessmentType,
  type SubjectMarksRow,
} from "@/hooks/use-marks"
import { scaleById } from "@/lib/grade-scales"
import { cn } from "@/lib/utils"

const TYPE_LABEL: Record<AssessmentType, string> = {
  ASSIGNMENT: "Assign",
  QUIZ: "Quiz",
  TEST: "Test",
  MIDTERM: "Mid",
  FINAL_EXAM: "Final",
  LAB: "Lab",
  PROJECT: "Project",
  PRESENTATION: "Talk",
}

/**
 * One subject's full marks tree: split columns, assessment rows with
 * blur-save MarkInput, the add form, and the final-grade picker. Mounted by
 * /marks (grid of all subjects) AND the subject hub's Marks tab — one
 * implementation, two homes.
 */
export function SubjectMarksCard({
  row,
  scaleId,
}: {
  row: SubjectMarksRow
  scaleId: string | null
}) {
  const { data: scales } = useGradeScales()
  const update = useUpdateAssessment()
  const remove = useDeleteAssessment()
  const confirm = useConfirm()
  const saveResult = useSaveResult()

  const scale = scales ? scaleById(scales, scaleId) : undefined
  const excluded = row.result?.countsTowardGpa === false

  return (
    <Panel
      title={row.subject.name}
      headerRight={
        <span className="text-xs text-muted-foreground">
          {[
            row.subject.code,
            row.subject.creditHours != null
              ? `${row.subject.creditHours} credits`
              : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      }
      bodyClassName="flex flex-col gap-3"
      className={cn(excluded && "opacity-70")}
    >
      {row.splitEnabled ? (
        <MarksColumns
          internal={row.internal}
          external={row.external}
          totalMarks={row.totalMarks}
          totalMax={row.totalMax}
          totalPercent={row.totalPercent}
        />
      ) : null}

      {row.assessments.length > 0 ? (
        <ul className="flex flex-col">
          {row.assessments.map((a) => (
            <li
              key={a.id}
              className="group flex items-center gap-2.5 border-b border-border py-2 last:border-b-0"
            >
              {/* A one-pixel spine, not a colour badge: internal and external
                  need to be distinguishable at a glance without adding a
                  second colour language to the page. */}
              <span
                aria-hidden
                className={cn(
                  "h-8 w-px shrink-0",
                  a.category === "EXTERNAL" ? "bg-foreground" : "bg-border"
                )}
              />
              <span className="w-14 shrink-0 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {TYPE_LABEL[a.type]}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                {a.title}
                {row.splitEnabled ? (
                  <span className="ml-1.5 text-[10px] uppercase text-muted-foreground">
                    {a.category === "EXTERNAL" ? "ext" : "int"}
                  </span>
                ) : null}
              </span>
              <MarkInput
                label={`Marks for ${a.title}`}
                initial={a.marksObtained}
                max={a.maxMarks}
                onSave={async (value) => {
                  await update.mutateAsync({ id: a.id, marksObtained: value })
                }}
              />
              <button
                onClick={async () => {
                  // A mark is real academic data — never one accidental hover-
                  // click away from gone. Same confirm idiom as timetable.
                  if (
                    !(await confirm({
                      title: "Delete assessment?",
                      description: `"${a.title}" and its mark will be removed. This can't be undone.`,
                      destructive: true,
                    }))
                  )
                    return
                  try {
                    await remove.mutateAsync(a.id)
                  } catch {
                    toast.error("Could not delete that")
                  }
                }}
                aria-label={`Delete ${a.title}`}
                className="shrink-0 text-muted-foreground transition hover:text-destructive focus:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 sm:opacity-0"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <AddAssessmentForm
        subjectId={row.subject.id}
        splitEnabled={row.splitEnabled}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        {scale ? (
          <FinalGradePicker
            scale={scale}
            gradeLetter={row.result?.gradeLetter ?? null}
            basisPercent={row.basisPercent}
            onSave={async (letter, value) => {
              await saveResult.mutateAsync({
                subjectId: row.subject.id,
                gradeLetter: letter,
                gradeValue: value,
                scaleId: scale.id,
              })
            }}
          />
        ) : (
          <Skeleton className="h-8 w-48" />
        )}

        {/* Pass/fail, audited and transferred subjects have a grade but must
            not move the average. */}
        {row.result ? (
          <button
            onClick={async () => {
              try {
                await saveResult.mutateAsync({
                  subjectId: row.subject.id,
                  gradeLetter: row.result?.gradeLetter ?? null,
                  gradeValue: row.result?.gradeValue ?? null,
                  countsTowardGpa: excluded,
                })
              } catch {
                toast.error("Could not change that")
              }
            }}
            className="rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {excluded ? "Excluded from CGPA" : "Counts toward CGPA"}
          </button>
        ) : null}
      </div>
    </Panel>
  )
}
```

- [ ] Rewrite `frontend/src/app/(dashboard)/marks/page.tsx` in full (Write, replacing all 270 lines). The current default export (lines 197–270) starts `export default function MarksPage() { const router = useRouter(); const { data, isLoading } = useMarks() ...` and renders `PageHeader` with the old `action` prop and `data.subjects.map((row) => <SubjectCard ...>)`. New file:

```tsx
"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { GraduationCap } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { openNewSubject } from "@/components/shared/global-actions-host"
import { ImportMarks } from "@/components/marks/import-marks"
import { SubjectMarksCard } from "@/components/marks/subject-marks-card"
import { useGradeScales, useMarks } from "@/hooks/use-marks"
import { scaleById } from "@/lib/grade-scales"

export default function MarksPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { data, isPending, isError, degraded, refetch } = useMarks()
  const { data: scales } = useGradeScales()

  const scale = scales && scales.length > 0 ? scales[0] : undefined
  // A result carries the scale it was graded on, so a student who switches
  // scales mid-degree does not silently rewrite their past terms.
  const activeScaleId =
    data?.subjects.find((s) => s.result?.scaleId)?.result?.scaleId ??
    scale?.id ??
    null

  if (isPending) {
    return <PageSkeleton className="mx-auto max-w-5xl" />
  }

  if (isError || degraded) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-5">
        <PageHeader
          eyebrow="Life"
          title="Marks"
          subtitle="Assessments, final grades and your CGPA."
        />
        <ErrorCard onRetry={() => void refetch()} />
      </div>
    )
  }

  if (!data || data.subjects.length === 0) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-5">
        <PageHeader
          eyebrow="Life"
          title="Marks"
          subtitle="Assessments, final grades and your CGPA."
        />
        <EmptyState
          icon={GraduationCap}
          title="No subjects yet"
          description="Add a subject first, then record its marks here."
          action={{ label: "Add a subject", onClick: () => openNewSubject() }}
        />
      </div>
    )
  }

  // ?subject= lands cross-links scoped (subject hub, Life hub, risk rows).
  // An id that isn't ours simply falls through to the full grid.
  const subjectParam = searchParams.get("subject")
  const scopedRow = subjectParam
    ? data.subjects.find((r) => r.subject.id === subjectParam)
    : undefined
  const rows = scopedRow ? [scopedRow] : data.subjects

  const scaleName = scales
    ? (scaleById(scales, activeScaleId)?.name ?? "No scale")
    : "…"

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Life"
        title="Marks"
        subtitle={`${scaleName} scale · ${data.gradedCredits} credits graded`}
        actions={
          <div className="flex items-center gap-3">
            <ImportMarks />
            <div className="text-right">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                CGPA
              </p>
              <p className="font-display text-2xl font-semibold tabular-nums text-foreground">
                {data.cgpa?.toFixed(2) ?? "—"}
              </p>
            </div>
          </div>
        }
      />

      {scopedRow ? (
        <div className="panel flex items-center justify-between gap-3 rounded-lg px-4 py-2.5">
          <p className="text-sm text-muted-foreground">
            Showing{" "}
            <span className="font-medium text-foreground">
              {scopedRow.subject.name}
            </span>{" "}
            only
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.replace("/marks", { scroll: false })}
          >
            Show all subjects
          </Button>
        </div>
      ) : null}

      <div className={scopedRow ? "grid gap-4" : "grid gap-4 xl:grid-cols-2"}>
        {rows.map((row) => (
          <SubjectMarksCard
            key={row.subject.id}
            row={row}
            scaleId={activeScaleId}
          />
        ))}
      </div>
    </div>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Manual verification (dev server `npm run dev`, signed-in dev session with the demo/seeded account): open `http://localhost:3000/marks` — grid renders as before, CGPA in the header right slot, mark a value in a `MarkInput` and see it save on blur. Then open `http://localhost:3000/marks?subject=<any subject id from the page's data>` — only that subject's card renders, with the "Showing … only / Show all subjects" strip; clicking "Show all subjects" clears the param.
- [ ] Commit:

```bash
git add frontend/src/components/marks/subject-marks-card.tssrc 2>/dev/null; git add frontend/src/components/marks/subject-marks-card.tsx "frontend/src/app/(dashboard)/marks/page.tsx"
git commit -m "feat(marks): extract SubjectMarksCard, add ?subject= scoping + PageHeader v2

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

(The first `git add` line's typo-guard is a no-op; the second stages the two real files. Never `git add -A`.)

---

## Task 2: Extract `SubjectAttendancePanel` and rebuild `/attendance` (`?subject=`, scalable selector, clickable risk rows)

**Files:**

- Create: `frontend/src/components/attendance/subject-attendance-panel.tsx`
- Modify: `frontend/src/app/(dashboard)/attendance/page.tsx` (full rewrite — current file is 390 lines; lines 35–70 `STATUS_META`/`RECORD_LAMP`, line 76 `const [picked, setPicked] = useState<string | null>(null)` + line 77 `const activeId = picked ?? subjects?.[0]?.id ?? null` are the always-defaults-to-first bug; lines 169–184 the chip selector; lines 186–321 the two-column mark/bunk block; lines 324–387 the all-subjects rows)

**Interfaces:**

- Consumes: `useAttendance(subjectId: string | null)`, `useAttendanceSummary()`, `useMarkAttendance()`, `useDeleteAttendance(subjectId: string | null)`, `useSetThreshold()` (degraded shape) · `countSessions(records, carried): { attended: number; total: number }`, `summarize(attended, total, threshold): AttendanceSummary`, `marginSentence(s: AttendanceSummary): string` from `@/lib/bunk-calculator` · `Select/SelectTrigger/SelectValue/SelectContent/SelectItem` from `@/components/ui/select` · `openNewSubject()`.
- Produces: `SubjectAttendancePanel({ subjectId, subjectName }: { subjectId: string; subjectName: string }): JSX.Element` — reused by the subject hub's Attendance tab (Task 4).

**Steps:**

- [ ] Create `frontend/src/components/attendance/subject-attendance-panel.tsx` — the mark buttons + history + bunk gauge + threshold + tick strip + carried block, moved from the page (comments preserved), scoped to one required `subjectId`:

```tsx
"use client"

import { Check, Clock, ShieldCheck, Trash2, X } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
import { BunkCalculator } from "@/components/attendance/bunk-calculator"
import { CarriedAttendance } from "@/components/attendance/carried-attendance"
import { TickStrip } from "@/components/attendance/tick-strip"
import {
  useAttendance,
  useAttendanceSummary,
  useDeleteAttendance,
  useMarkAttendance,
  useSetThreshold,
  type AttendanceStatus,
} from "@/hooks/use-attendance"
import { countSessions, marginSentence, summarize } from "@/lib/bunk-calculator"
import { cn } from "@/lib/utils"

const STATUS_META: Record<
  AttendanceStatus,
  { label: string; icon: typeof Check; className: string }
> = {
  PRESENT: {
    label: "Present",
    icon: Check,
    className: "border-safe/30 bg-safe/10 text-safe hover:bg-safe/20",
  },
  LATE: {
    label: "Late",
    icon: Clock,
    className:
      "border-caution/30 bg-caution/10 text-caution hover:bg-caution/20",
  },
  ABSENT: {
    label: "Absent",
    icon: X,
    className:
      "border-critical/30 bg-critical/10 text-critical hover:bg-critical/20",
  },
  // Counts as attended: an authorised absence is not the student's fault, and
  // most institutions do not hold it against the requirement.
  EXCUSED: {
    label: "Excused",
    icon: ShieldCheck,
    className: "border-safe/30 bg-safe/10 text-safe hover:bg-safe/20",
  },
}

const RECORD_LAMP: Record<AttendanceStatus, LampTone> = {
  PRESENT: "safe",
  LATE: "warn",
  ABSENT: "danger",
  EXCUSED: "safe",
}

/**
 * Everything one subject's attendance needs in one block: mark buttons,
 * history, the bunk gauge, threshold slider, tick strip and carried classes.
 * Mounted by /attendance (behind the subject selector) AND by the subject
 * hub's Attendance tab — one implementation, two homes.
 */
export function SubjectAttendancePanel({
  subjectId,
  subjectName,
}: {
  subjectId: string
  subjectName: string
}) {
  const { data, isPending } = useAttendance(subjectId)
  const { data: summary } = useAttendanceSummary()
  const mark = useMarkAttendance()
  const del = useDeleteAttendance(subjectId)
  const setThreshold = useSetThreshold()

  const records = data?.records ?? []
  const threshold = data?.threshold ?? 75
  const activeRow = summary?.find((x) => x.subjectId === subjectId)
  // Cancelled and unmarked classes are excluded here, not treated as absences
  // — see the counting rules in lib/bunk-calculator.ts. Classes carried over
  // from before the student joined are added on, exactly as the summary
  // endpoint does it, so this gauge and the dashboard cannot disagree.
  const { attended, total } = countSessions(records, {
    attended: activeRow?.carriedAttended ?? 0,
    total: activeRow?.carriedTotal ?? 0,
  })
  const activeSummary = summarize(attended, total, threshold)

  async function onMark(status: AttendanceStatus) {
    try {
      await mark.mutateAsync({ subjectId, status })
      toast.success(`Marked ${STATUS_META[status].label.toLowerCase()}`)
    } catch {
      toast.error("Couldn't save. Try again.")
    }
  }

  async function onDelete(id: string) {
    try {
      await del.mutateAsync(id)
    } catch {
      toast.error("Couldn't delete. Try again.")
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
      {/* Left: mark + history */}
      <Panel
        title="Mark today's class"
        headerRight={
          <span className="text-xs font-medium text-muted-foreground">
            {subjectName}
          </span>
        }
        bodyClassName="flex flex-col gap-4"
      >
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(Object.keys(STATUS_META) as AttendanceStatus[]).map((status) => {
            const meta = STATUS_META[status]
            return (
              <button
                key={status}
                type="button"
                onClick={() => onMark(status)}
                disabled={mark.isPending}
                className={cn(
                  "flex flex-col items-center gap-1.5 rounded-md border py-5 transition-colors disabled:opacity-50",
                  meta.className
                )}
              >
                <meta.icon className="h-5 w-5" />
                <span
                  className="text-sm font-medium"
                  style={{ color: "inherit" }}
                >
                  {meta.label}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-col gap-2 border-t border-border pt-4">
          <p className="text-xs font-medium text-muted-foreground">History</p>
          {isPending ? (
            <Skeleton className="h-24 w-full rounded-md" />
          ) : records.length > 0 ? (
            <div className="flex max-h-64 flex-col gap-1.5 overflow-y-auto">
              {records.map((r) => (
                <div
                  key={r.id}
                  className="group flex items-center justify-between rounded-md border border-border px-3 py-2"
                >
                  <span className="readout text-xs text-muted-foreground">
                    {new Date(r.date).toLocaleDateString(undefined, {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                  <div className="flex items-center gap-2">
                    {/* Three distinct states, not two: cancelled means the
                        class never happened, unmarked means we don't know. */}
                    <StatusLamp
                      tone={
                        r.sessionStatus === "CANCELLED"
                          ? "idle"
                          : r.status === null
                            ? "idle"
                            : RECORD_LAMP[r.status]
                      }
                      label={
                        r.sessionStatus === "CANCELLED"
                          ? "Cancelled"
                          : r.status === null
                            ? "Unmarked"
                            : STATUS_META[r.status].label
                      }
                    />
                    <button
                      onClick={() => onDelete(r.id)}
                      aria-label="Delete record"
                      className="text-muted-foreground transition hover:text-destructive focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 sm:opacity-0"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No classes marked yet.
            </p>
          )}
        </div>
      </Panel>

      {/* Right: bunk verdict — the flagship gauge */}
      <Panel title="Can you bunk?" bodyClassName="p-5 sm:p-6">
        <BunkCalculator
          attended={attended}
          total={total}
          threshold={threshold}
          onThresholdCommit={(value) =>
            setThreshold.mutate({ subjectId, minThreshold: value })
          }
        />
        {/* The same fact twice more: once spatially, once in words. Colour
            alone is invisible to a screen reader and ambiguous otherwise. */}
        <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
          <TickStrip summary={activeSummary} />
          <p
            className={cn(
              "text-xs",
              activeSummary.state === "critical"
                ? "text-critical"
                : activeSummary.state === "caution"
                  ? "text-caution"
                  : "text-muted-foreground"
            )}
          >
            {marginSentence(activeSummary)}
          </p>
        </div>
        <CarriedAttendance
          subjectId={subjectId}
          subjectName={subjectName}
          attended={activeRow?.carriedAttended ?? 0}
          total={activeRow?.carriedTotal ?? 0}
        />
      </Panel>
    </div>
  )
}
```

- [ ] Rewrite `frontend/src/app/(dashboard)/attendance/page.tsx` in full. The URL is now the single source of the selected subject (kills line 76's `picked` state); ≤8 subjects render chips, more render a `Select`; the all-subjects rows become links to the subject hub's Attendance tab:

```tsx
"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { CalendarCheck, ChevronRight } from "lucide-react"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { openNewSubject } from "@/components/shared/global-actions-host"
import { CatchUp } from "@/components/attendance/catch-up"
import { SubjectAttendancePanel } from "@/components/attendance/subject-attendance-panel"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useAttendanceSummary } from "@/hooks/use-attendance"
import { useSubjects } from "@/hooks/use-subjects"
import { cn } from "@/lib/utils"

// Past this many subjects a chip row stops scanning and starts wrapping into
// soup — switch to a searchable select instead.
const CHIP_LIMIT = 8

export default function AttendancePage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const {
    data: subjects,
    isPending,
    isError,
    degraded,
    refetch,
  } = useSubjects()
  const summaryQuery = useAttendanceSummary()
  const summary = summaryQuery.data

  // The URL is the one source of the selection, so cross-links land scoped
  // and refresh/back keep the same subject (the old useState defaulted every
  // visit to the first subject).
  const subjectParam = searchParams.get("subject")
  const paramValid = Boolean(
    subjectParam && subjects?.some((s) => s.id === subjectParam)
  )
  const activeId = paramValid
    ? (subjectParam as string)
    : (subjects?.[0]?.id ?? null)
  const activeSubject = subjects?.find((s) => s.id === activeId)

  function selectSubject(id: string) {
    router.replace(`/attendance?subject=${id}`, { scroll: false })
  }

  if (isPending) {
    // A fetch in flight is not "no subjects" — flashing the empty state at
    // every returning user teaches them the page lies.
    return <PageSkeleton className="mx-auto max-w-5xl" />
  }

  if (isError || degraded) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-5">
        <PageHeader
          eyebrow="Life"
          title="Attendance"
          subtitle="Track classes and see how many you can safely skip."
        />
        <ErrorCard onRetry={() => void refetch()} />
      </div>
    )
  }

  if (!subjects || subjects.length === 0) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-5">
        <PageHeader
          eyebrow="Life"
          title="Attendance"
          subtitle="Track classes and see how many you can safely skip."
        />
        <EmptyState
          icon={CalendarCheck}
          title="No subjects yet"
          description="Add a subject first, then track its attendance here."
          action={{ label: "Add a subject", onClick: () => openNewSubject() }}
        />
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Life"
        title="Attendance"
        subtitle="Track classes and see how many you can safely skip."
      />

      {/* Unanswered classes first — they make every number below less true. */}
      <CatchUp />

      {/* Subject selector — chips while they scan, a select once they don't. */}
      {subjects.length > CHIP_LIMIT ? (
        <Select value={activeId ?? undefined} onValueChange={selectSubject}>
          <SelectTrigger className="w-full sm:w-72" aria-label="Pick a subject">
            <SelectValue placeholder="Pick a subject" />
          </SelectTrigger>
          <SelectContent>
            {subjects.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <div className="flex flex-wrap gap-2">
          {subjects.map((s) => (
            <button
              key={s.id}
              onClick={() => selectSubject(s.id)}
              aria-pressed={s.id === activeId}
              className={cn(
                "rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
                s.id === activeId
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
              )}
            >
              {s.name}
            </button>
          ))}
        </div>
      )}

      {activeId && activeSubject ? (
        <SubjectAttendancePanel
          subjectId={activeId}
          subjectName={activeSubject.name}
        />
      ) : null}

      {/* Every subject, quiet rows — each one a door to that subject's hub. */}
      <Panel title="All subjects" bodyClassName="p-0">
        {summaryQuery.isError || summaryQuery.degraded ? (
          <div className="p-4">
            <ErrorCard onRetry={() => void summaryQuery.refetch()} />
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {subjects.map((s) => {
              const row = summary?.find((x) => x.subjectId === s.id)
              // Three states, and "no data" is one of them: a fresh subject is
              // not at risk, it is simply unknown.
              const state = row?.state ?? "none"
              const rowTone: LampTone =
                state === "critical"
                  ? "danger"
                  : state === "caution"
                    ? "warn"
                    : state === "safe"
                      ? "safe"
                      : "idle"
              const rowLabel =
                state === "critical"
                  ? "At risk"
                  : state === "caution"
                    ? "Tight"
                    : state === "safe"
                      ? "Safe"
                      : "No data"
              const tint =
                state === "critical"
                  ? "hsl(var(--critical))"
                  : state === "caution"
                    ? "hsl(var(--caution))"
                    : state === "safe"
                      ? "hsl(var(--safe))"
                      : "hsl(var(--muted-foreground))"
              return (
                <li key={s.id}>
                  <Link
                    href={`/subjects/${s.id}?tab=attendance`}
                    className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <StatusLamp
                      tone={rowTone}
                      label={rowLabel}
                      className="w-20 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {s.name}
                      </span>
                      {row ? (
                        <span className="block truncate text-xs text-muted-foreground">
                          {row.margin}
                        </span>
                      ) : null}
                    </div>
                    <span
                      className="readout text-xs font-semibold"
                      style={{ color: tint }}
                    >
                      {row?.percentage === null || row === undefined
                        ? "—"
                        : `${Math.round(row.percentage)}%`}
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
    </div>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Manual verification: open `http://localhost:3000/attendance` — chips render (demo account has ≤8 subjects), first subject shown by default; click a different chip and confirm the URL becomes `/attendance?subject=<id>` and the panel switches; refresh and confirm the same subject is still selected. Mark "Present" and see the toast + history row. Click a row in "All subjects" — it navigates to `/subjects/<id>?tab=attendance` (the tab lands correctly after Task 4; for now the old detail page renders, which is expected mid-plan). If the account has >8 subjects, confirm the `Select` renders instead of chips.
- [ ] Commit:

```bash
git add frontend/src/components/attendance/subject-attendance-panel.tsx "frontend/src/app/(dashboard)/attendance/page.tsx"
git commit -m "feat(attendance): URL-scoped subject selection, scalable selector, linkable risk rows

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

## Task 3: Subject hub tab components (Overview, Marks, Notes, Files)

**Files:**

- Create: `frontend/src/components/subjects/subject-overview-tab.tsx`
- Create: `frontend/src/components/subjects/subject-marks-tab.tsx`
- Create: `frontend/src/components/subjects/subject-notes-tab.tsx`
- Create: `frontend/src/components/subjects/subject-files-tab.tsx`

**Interfaces:**

- Consumes: `useUpdateSubject()` (`mutateAsync({ id, name, code?, color?, creditHours? })`) · `useAttendanceSummary()` · `useMarks()` / `useGradeScales()` · `useNotes()` / `useCreateNote()` (`mutateAsync({ title?, subjectId? }) => Promise<Note>`) · `useFiles()` / `downloadFile(id)` / `formatBytes(bytes)` · `subjectColorKey(stored): SubjectColorKey`, `SUBJECT_COLOR_KEYS`, `SUBJECT_BG` from `@/lib/subject-colors` · `SubjectMarksCard` (Task 1) · async-states kit.
- Produces:
  - `SubjectOverviewTab({ subject }: { subject: Subject }): JSX.Element`
  - `SubjectMarksTab({ subjectId }: { subjectId: string }): JSX.Element`
  - `SubjectNotesTab({ subjectId }: { subjectId: string }): JSX.Element`
  - `SubjectFilesTab({ subjectId }: { subjectId: string }): JSX.Element`

**Steps:**

- [ ] Create `frontend/src/components/subjects/subject-overview-tab.tsx` — headline stats + the identity/credits/color editing ported from `subject-dialog.tsx` (its hex `COLORS` array becomes the token swatches; new writes store the token key per contracts §5.3). No mastery UI — `masteryScore` has no write path (spec §9):

```tsx
"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useUpdateSubject, type Subject } from "@/hooks/use-subjects"
import { useAttendanceSummary } from "@/hooks/use-attendance"
import { useMarks } from "@/hooks/use-marks"
import {
  SUBJECT_BG,
  SUBJECT_COLOR_KEYS,
  subjectColorKey,
  type SubjectColorKey,
} from "@/lib/subject-colors"
import { cn } from "@/lib/utils"

/**
 * The subject's front page: headline numbers plus identity editing in place.
 * This is SubjectDialog's form ported out of the modal — same fields, same
 * mutation — except color now stores a token key, never hex (contracts §5.3).
 */
export function SubjectOverviewTab({ subject }: { subject: Subject }) {
  const update = useUpdateSubject()
  const { data: summary } = useAttendanceSummary()
  const { data: marks } = useMarks()

  const [name, setName] = useState(subject.name)
  const [code, setCode] = useState(subject.code ?? "")
  const [creditHours, setCreditHours] = useState(
    subject.creditHours != null ? String(subject.creditHours) : ""
  )
  const [color, setColor] = useState<SubjectColorKey>(
    subjectColorKey(subject.color)
  )

  // Re-sync when a save lands — the subjects query refetch hands us fresh
  // props, and stale drafts must not shadow what the server now holds.
  useEffect(() => {
    setName(subject.name)
    setCode(subject.code ?? "")
    setCreditHours(
      subject.creditHours != null ? String(subject.creditHours) : ""
    )
    setColor(subjectColorKey(subject.color))
  }, [subject])

  const parsedCredits = creditHours ? Number(creditHours) : null
  const creditsValid =
    parsedCredits === null ||
    (Number.isFinite(parsedCredits) && parsedCredits >= 0)
  const dirty =
    name.trim() !== subject.name ||
    (code.trim() || null) !== subject.code ||
    parsedCredits !== subject.creditHours ||
    color !== subjectColorKey(subject.color)

  async function onSave() {
    if (!name.trim()) {
      toast.error("Subject name is required")
      return
    }
    if (!creditsValid) {
      toast.error("Credit hours must be a non-negative number")
      return
    }
    try {
      await update.mutateAsync({
        id: subject.id,
        name: name.trim(),
        code: code.trim() || null,
        color,
        creditHours: parsedCredits,
      })
      toast.success("Subject updated")
    } catch {
      toast.error("Couldn't save. Try again.")
    }
  }

  const attRow = summary?.find((r) => r.subjectId === subject.id)
  const marksRow = marks?.subjects.find((r) => r.subject.id === subject.id)
  const graded =
    marksRow?.assessments.filter((a) => a.marksObtained !== null).length ?? 0

  return (
    <div className="flex flex-col gap-4">
      {/* Headline stats — real numbers only, words beside every colour. */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Panel bodyClassName="p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Attendance
          </p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-foreground">
            {attRow?.percentage != null
              ? `${Math.round(attRow.percentage)}%`
              : "—"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {attRow?.margin ?? "No classes counted yet."}
          </p>
        </Panel>
        <Panel bodyClassName="p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Final grade
          </p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-foreground">
            {marksRow?.result?.gradeLetter ?? "—"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {graded} of {marksRow?.assessments.length ?? 0} assessments graded
          </p>
        </Panel>
        <Panel bodyClassName="p-4">
          <p className="text-xs font-medium text-muted-foreground">Credits</p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-foreground">
            {subject.creditHours ?? "—"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Frozen into GPA at grade entry.
          </p>
        </Panel>
      </div>

      {/* Identity — the dialog's form, living where the subject lives. */}
      <Panel title="Identity" bodyClassName="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="subject-name"
            className="text-xs font-medium text-muted-foreground"
          >
            Name
          </label>
          <Input
            id="subject-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Data Structures"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="subject-code"
              className="text-xs font-medium text-muted-foreground"
            >
              Code
            </label>
            <Input
              id="subject-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="CS201"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="subject-credits"
              className="text-xs font-medium text-muted-foreground"
            >
              Credit hours
            </label>
            <Input
              id="subject-credits"
              type="number"
              min="0"
              value={creditHours}
              onChange={(e) => setCreditHours(e.target.value)}
              placeholder="4"
              className="readout"
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            Color
          </span>
          <div className="flex flex-wrap gap-2.5">
            {SUBJECT_COLOR_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setColor(key)}
                aria-label={`Choose color ${key}`}
                aria-pressed={color === key}
                className={cn(
                  "h-7 w-7 rounded-full transition-shadow",
                  SUBJECT_BG[key],
                  color === key &&
                    "ring-2 ring-ring ring-offset-2 ring-offset-card"
                )}
              />
            ))}
          </div>
        </div>
        <div className="flex justify-end border-t border-border pt-3">
          <Button
            size="sm"
            onClick={onSave}
            disabled={!dirty || update.isPending}
          >
            {update.isPending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </Panel>
    </div>
  )
}
```

- [ ] Create `frontend/src/components/subjects/subject-marks-tab.tsx` — the full marks tree for one subject via Task 1's card (replaces the read-only `marks-section.tsx`):

```tsx
"use client"

import { useRouter } from "next/navigation"
import { GraduationCap } from "lucide-react"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { SubjectMarksCard } from "@/components/marks/subject-marks-card"
import { useGradeScales, useMarks } from "@/hooks/use-marks"

export function SubjectMarksTab({ subjectId }: { subjectId: string }) {
  const router = useRouter()
  const { data, isPending, isError, degraded, refetch } = useMarks()
  const { data: scales } = useGradeScales()

  if (isPending) return <PageSkeleton rows={2} />
  if (isError || degraded) {
    return <ErrorCard onRetry={() => void refetch()} />
  }

  const row = data?.subjects.find((r) => r.subject.id === subjectId)
  if (!row) {
    // /api/marks returns a row per subject, so this is a defensive branch —
    // reachable only if the subject was created after the marks fetch.
    return (
      <EmptyState
        icon={GraduationCap}
        title="No marks yet"
        description="Refresh, or record marks from the Marks page."
        action={{
          label: "Open Marks",
          onClick: () => router.push(`/marks?subject=${subjectId}`),
        }}
      />
    )
  }

  // A result carries the scale it was graded on (see /marks) — fall back to
  // the first available scale for a not-yet-graded subject.
  const activeScaleId =
    row.result?.scaleId ??
    (scales && scales.length > 0 ? scales[0].id : null)

  return <SubjectMarksCard row={row} scaleId={activeScaleId} />
}
```

- [ ] Create `frontend/src/components/subjects/subject-notes-tab.tsx` — filtered list + create-in-context (`useCreateNote` already accepts `subjectId`; the new note opens in the editor immediately):

```tsx
"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { FileText, Plus } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Button } from "@/components/ui/button"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { useCreateNote, useNotes } from "@/hooks/use-notes"

export function SubjectNotesTab({ subjectId }: { subjectId: string }) {
  const router = useRouter()
  const { data: notes, isPending, isError, degraded, refetch } = useNotes()
  const create = useCreateNote()

  async function onCreate() {
    try {
      const note = await create.mutateAsync({ subjectId })
      router.push(`/notes/${note.id}`)
    } catch {
      toast.error("Couldn't create a note. Try again.")
    }
  }

  if (isPending) return <PageSkeleton rows={2} />
  if (isError || degraded) {
    return <ErrorCard onRetry={() => void refetch()} />
  }

  const list = (notes ?? []).filter((n) => n.subjectId === subjectId)

  if (list.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No notes for this subject"
        description="Notes you start here are filed under this subject automatically."
        action={{ label: "New note", onClick: () => void onCreate() }}
      />
    )
  }

  return (
    <Panel
      title="Notes"
      headerRight={
        <Button
          size="sm"
          onClick={() => void onCreate()}
          disabled={create.isPending}
        >
          <Plus className="h-4 w-4" />
          New note
        </Button>
      }
      bodyClassName="p-2 pt-3"
    >
      <ul>
        {list.map((n) => (
          <li key={n.id}>
            <Link
              href={`/notes/${n.id}`}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <FileText className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 truncate">{n.title}</span>
              <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                {new Date(n.updatedAt).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
```

- [ ] Create `frontend/src/components/subjects/subject-files-tab.tsx` — filtered list + subject-scoped upload. The shared `useUploadFile` never sends `subjectId` and hooks are frozen (contracts §10.8), so the scoped mutation is component-local against the same query key; the API already reads the optional `subjectId` form field (`app/api/files/route.ts:83-86`) — zero API change:

```tsx
"use client"

import { useRef } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { Download, File as FileIcon, FolderOpen, Upload } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Button } from "@/components/ui/button"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { downloadFile, formatBytes, useFiles } from "@/hooks/use-files"

/**
 * Upload scoped to this subject. `useUploadFile` (frozen, contracts §10.8)
 * never sends subjectId, so this mutation lives here — same endpoint, same
 * query-key invalidation, plus the optional `subjectId` form field the API
 * already accepts (app/api/files/route.ts:83-86).
 */
function useUploadSubjectFile(subjectId: string) {
  const qc = useQueryClient()
  const { user } = useUser()
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData()
      form.append("file", file)
      form.append("subjectId", subjectId)
      const res = await fetch("/api/files", { method: "POST", body: form })
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string }
        throw new Error(j.error || "Upload failed")
      }
      return res.json()
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["files", user?.id] }),
  })
}

export function SubjectFilesTab({ subjectId }: { subjectId: string }) {
  const { data, isPending, isError, degraded, refetch } = useFiles()
  const upload = useUploadSubjectFile(subjectId)
  const inputRef = useRef<HTMLInputElement>(null)

  async function onPick(fileList: FileList | null) {
    const file = fileList?.[0]
    if (!file) return
    try {
      await upload.mutateAsync(file)
      toast.success("File uploaded")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed")
    } finally {
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  if (isPending) return <PageSkeleton rows={2} />
  if (isError || degraded) {
    return <ErrorCard onRetry={() => void refetch()} />
  }

  const list = (data?.files ?? []).filter((f) => f.subjectId === subjectId)

  const picker = (
    <input
      ref={inputRef}
      type="file"
      className="sr-only"
      aria-label="Upload a file to this subject"
      onChange={(e) => void onPick(e.target.files)}
    />
  )

  if (list.length === 0) {
    return (
      <>
        {picker}
        <EmptyState
          icon={FolderOpen}
          title="No files for this subject"
          description="Uploads land here filed under this subject automatically."
          action={{
            label: upload.isPending ? "Uploading…" : "Upload a file",
            onClick: () => inputRef.current?.click(),
          }}
        />
      </>
    )
  }

  return (
    <Panel
      title="Files"
      headerRight={
        <Button
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={upload.isPending}
        >
          <Upload className="h-4 w-4" />
          {upload.isPending ? "Uploading…" : "Upload"}
        </Button>
      }
      bodyClassName="p-2 pt-3"
    >
      {picker}
      <ul>
        {list.map((f) => (
          <li
            key={f.id}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-foreground"
          >
            <FileIcon className="h-3.5 w-3.5 shrink-0 text-tertiary" />
            <span className="min-w-0 flex-1 truncate">{f.name}</span>
            <span className="readout shrink-0 text-xs text-muted-foreground">
              {formatBytes(f.size)}
            </span>
            <button
              type="button"
              onClick={() =>
                void downloadFile(f.id).catch(() =>
                  toast.error("Could not get link")
                )
              }
              aria-label={`Download ${f.name}`}
              className="shrink-0 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Download className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean (the four components are created but not yet mounted; unused files compile fine).
- [ ] Manual verification: none yet — these mount in Task 4. Confirm only that the dev server still hot-reloads without errors.
- [ ] Commit:

```bash
git add frontend/src/components/subjects/subject-overview-tab.tsx frontend/src/components/subjects/subject-marks-tab.tsx frontend/src/components/subjects/subject-notes-tab.tsx frontend/src/components/subjects/subject-files-tab.tsx
git commit -m "feat(subjects): hub tab components — overview editing, marks tree, notes/files create-in-context

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

## Task 4: Rebuild `/subjects/[id]` as the six-tab hub; delete `marks-section.tsx`

**Files:**

- Modify: `frontend/src/app/(dashboard)/subjects/[id]/page.tsx` (full rewrite — current file is 277 lines: a `cr-boot` column of stacked Panels with a mastery `Gauge` at lines 79–121, a page-local `useQuery<Subject | null>({ queryKey: ["subject", id], ... })` at lines 37–44, and an attendance link-out Panel at lines 266–274)
- Delete: `frontend/src/components/subjects/marks-section.tsx` (54 lines, read-only summary — superseded by `SubjectMarksTab`)

**Interfaces:**

- Consumes: everything from Tasks 2–3 plus `ModulesSection({ subjectId })`, `CheatSheetSection({ subjectId })`, `ResourceLinksSection({ subjectId })` (existing, unchanged) · `Tabs/TabsList/TabsTrigger/TabsContent` from `@/components/ui/tabs` · `subjectColorKey`.
- Produces: the `?tab=` deep-link contract — `/subjects/[id]?tab=overview|attendance|marks|notes|files|modules` — consumed by `/attendance` risk rows (Task 2) and available to the Life hub plan.

**Steps:**

- [ ] Rewrite `frontend/src/app/(dashboard)/subjects/[id]/page.tsx` in full. The page-local `["subject", id]` query dies — the hub reads from `useSubjects()` (find by id) so `useUpdateSubject`'s invalidation refreshes the header and Overview automatically, and `degraded` comes for free. The mastery Gauge (lines 79–121, `masteryScore`/`masteryTone`/`masteryStatus`) is removed, not redesigned — no write path (spec §9). `cr-boot` (line 86) is dropped:

```tsx
"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/control/panel"
import { ErrorCard, PageSkeleton } from "@/components/shared/async-states"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import { SubjectOverviewTab } from "@/components/subjects/subject-overview-tab"
import { SubjectAttendancePanel } from "@/components/attendance/subject-attendance-panel"
import { SubjectMarksTab } from "@/components/subjects/subject-marks-tab"
import { SubjectNotesTab } from "@/components/subjects/subject-notes-tab"
import { SubjectFilesTab } from "@/components/subjects/subject-files-tab"
import { ModulesSection } from "@/components/subjects/modules-section"
import { CheatSheetSection } from "@/components/subjects/cheat-sheet-section"
import { ResourceLinksSection } from "@/components/subjects/resource-links-section"
import { useSubjects } from "@/hooks/use-subjects"
import { subjectColorKey } from "@/lib/subject-colors"

const TAB_VALUES = [
  "overview",
  "attendance",
  "marks",
  "notes",
  "files",
  "modules",
] as const
type TabValue = (typeof TAB_VALUES)[number]

const TAB_LABEL: Record<TabValue, string> = {
  overview: "Overview",
  attendance: "Attendance",
  marks: "Marks",
  notes: "Notes",
  files: "Files",
  modules: "Modules",
}

export default function SubjectDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const { id } = params
  const router = useRouter()
  const searchParams = useSearchParams()
  const {
    data: subjects,
    isPending,
    isError,
    degraded,
    refetch,
  } = useSubjects()

  // The tab lives in the URL so /attendance risk rows, the Life hub, and ⌘K
  // can land on exactly the right pane — and back/refresh keep it.
  const tabParam = searchParams.get("tab")
  const tab: TabValue = (TAB_VALUES as readonly string[]).includes(
    tabParam ?? ""
  )
    ? (tabParam as TabValue)
    : "overview"

  function onTabChange(next: string) {
    router.replace(
      next === "overview" ? `/subjects/${id}` : `/subjects/${id}?tab=${next}`,
      { scroll: false }
    )
  }

  if (isPending) {
    return <PageSkeleton className="mx-auto max-w-4xl" />
  }

  if (isError || degraded) {
    return (
      <div className="mx-auto max-w-4xl">
        <ErrorCard onRetry={() => void refetch()} />
      </div>
    )
  }

  // The list only ever contains the signed-in user's subjects, so a missing
  // id covers both "doesn't exist" and "not yours" — same as the old 404.
  const subject = subjects?.find((s) => s.id === id)
  if (!subject) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-3 py-16 text-center">
        <p className="text-sm text-muted-foreground">
          Subject not found, or you don&apos;t have access to it.
        </p>
        <Button asChild variant="secondary">
          <Link href="/subjects">
            <ArrowLeft className="h-4 w-4" /> Back to subjects
          </Link>
        </Button>
      </div>
    )
  }

  const colorKey = subjectColorKey(subject.color)

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5">
      <Button asChild variant="ghost" size="sm" className="self-start">
        <Link href="/subjects">
          <ArrowLeft className="h-4 w-4" /> Subjects
        </Link>
      </Button>

      {/* Identity header — tinted chip, never white-on-color (DEC-027). */}
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-lg font-semibold"
          style={{
            backgroundColor: `hsl(var(--${colorKey}) / 0.15)`,
            color: `hsl(var(--${colorKey}))`,
          }}
        >
          {subject.name.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h1 className="truncate font-display text-3xl font-semibold tracking-tight text-foreground">
            {subject.name}
          </h1>
          <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            {subject.code || "No code"}
            {subject.creditHours != null
              ? ` · ${subject.creditHours} credits`
              : ""}
          </p>
        </div>
      </div>

      <Tabs value={tab} onValueChange={onTabChange}>
        <div className="overflow-x-auto">
          <TabsList className="w-max">
            {TAB_VALUES.map((v) => (
              <TabsTrigger key={v} value={v}>
                {TAB_LABEL[v]}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="overview" className="mt-4">
          <SubjectOverviewTab subject={subject} />
        </TabsContent>

        <TabsContent value="attendance" className="mt-4">
          <SubjectAttendancePanel
            subjectId={subject.id}
            subjectName={subject.name}
          />
        </TabsContent>

        <TabsContent value="marks" className="mt-4">
          <SubjectMarksTab subjectId={subject.id} />
        </TabsContent>

        <TabsContent value="notes" className="mt-4">
          <SubjectNotesTab subjectId={subject.id} />
        </TabsContent>

        <TabsContent value="files" className="mt-4">
          <SubjectFilesTab subjectId={subject.id} />
        </TabsContent>

        {/* Modules keeps its whole course-content family together: modules,
            cheat sheet, resource links — all existing CRUD, untouched. */}
        <TabsContent value="modules" className="mt-4">
          <div className="flex flex-col gap-4">
            <Panel title="Modules">
              <ModulesSection subjectId={subject.id} />
            </Panel>
            <Panel title="Cheat sheet">
              <CheatSheetSection subjectId={subject.id} />
            </Panel>
            <Panel title="Resource links">
              <ResourceLinksSection subjectId={subject.id} />
            </Panel>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
```

- [ ] Deletion gate for `marks-section.tsx` — run:

```bash
grep -rn "marks-section\|MarksSection" frontend/src --include="*.tsx" --include="*.ts"
```

Expected: only `frontend/src/components/subjects/marks-section.tsx` itself (its one consumer was the old `subjects/[id]/page.tsx`, rewritten above). If any other consumer appears, do NOT delete — leave the file and note it in the PR body.

- [ ] If the grep is clean: `git rm frontend/src/components/subjects/marks-section.tsx`
- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Manual verification: open `http://localhost:3000/subjects`, click a subject.
  - Overview: three stat tiles show real numbers (or "—" + words); edit the name, pick a different color swatch, Save — toast fires, header + list page reflect the change on next visit; the stored color is now a `subject-N` key (visible in the network PUT body).
  - `http://localhost:3000/subjects/<id>?tab=attendance` lands on the Attendance tab: mark Present, watch history append and the gauge move; threshold slider commits; carried-attendance saves.
  - Marks tab: enter a mark in a `MarkInput`, blur — saves; delete an assessment — confirm dialog appears.
  - Notes tab: "New note" navigates into `/notes/<newId>`; the note lists under this subject afterward.
  - Files tab: upload a small file — it appears with size; download button opens the signed URL.
  - Modules tab: modules, cheat sheet, and resource links all render and CRUD as before.
  - Keyboard: arrow keys move between tab triggers (Radix default), Enter/Space activates.
- [ ] Commit:

```bash
git add "frontend/src/app/(dashboard)/subjects/[id]/page.tsx"
git commit -m "feat(subjects): rebuild /subjects/[id] as six-tab hub with ?tab= deep links

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

(`git rm` already staged the deletion; it rides this commit.)

---

## Task 5: `/timetable` — today highlight, per-class mark buttons, tapped-cell slot defaults, token colors

**Files:**

- Create: `frontend/src/components/timetable/slot-mark-buttons.tsx`
- Modify: `frontend/src/components/timetable/class-slot-dialog.tsx` (add `defaultStart`/`defaultEnd` — surgical edits below)
- Modify: `frontend/src/components/timetable/class-slot-block.tsx` (full rewrite — 64 lines; currently inlines raw hex via `` backgroundColor: `${color}1a` ``)
- Modify: `frontend/src/app/(dashboard)/timetable/page.tsx` (full rewrite — 152 lines)

**Interfaces:**

- Consumes: `useMarkAttendance()` (`mutateAsync({ subjectId, status, sessionStatus?, date?, slotId? })` — `POST /api/attendance` body validated by `MarkBody` in `app/api/attendance/route.ts:60-72`; semantics unchanged) · `useClassSlots()` degraded shape · `subjectColorKey`.
- Produces: `SlotMarkButtons({ slot }: { slot: ClassSlot }): JSX.Element` · `ClassSlotDialog` gains `defaultStart?: string` and `defaultEnd?: string` props (backward-compatible — all existing call sites pass neither).

**Steps:**

- [ ] Create `frontend/src/components/timetable/slot-mark-buttons.tsx`:

```tsx
"use client"

import { useState } from "react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import {
  useMarkAttendance,
  type AttendanceStatus,
} from "@/hooks/use-attendance"
import type { ClassSlot } from "@/hooks/use-class-slots"

type MarkChoice = AttendanceStatus | "CANCELLED"

const CHOICES: { key: MarkChoice; label: string; className: string }[] = [
  {
    key: "PRESENT",
    label: "Present",
    className: "border-safe/30 bg-safe/10 text-safe hover:bg-safe/20",
  },
  {
    key: "ABSENT",
    label: "Absent",
    className:
      "border-critical/30 bg-critical/10 text-critical hover:bg-critical/20",
  },
  {
    key: "CANCELLED",
    label: "Cancelled",
    className:
      "border-border bg-transparent text-muted-foreground hover:bg-muted/60",
  },
]

/**
 * Inline mark buttons for one of today's classes. Server semantics unchanged
 * (POST /api/attendance): `slotId` names this exact class, `status: null` +
 * `sessionStatus: "CANCELLED"` voids it, and marking again corrects the
 * earlier answer. Local `marked` state shows this visit's answer; the Today
 * screen and /attendance remain the full-state surfaces.
 */
export function SlotMarkButtons({ slot }: { slot: ClassSlot }) {
  const mark = useMarkAttendance()
  const [marked, setMarked] = useState<MarkChoice | null>(null)

  async function run(choice: MarkChoice) {
    try {
      await mark.mutateAsync(
        choice === "CANCELLED"
          ? {
              subjectId: slot.subject.id,
              slotId: slot.id,
              status: null,
              sessionStatus: "CANCELLED",
            }
          : { subjectId: slot.subject.id, slotId: slot.id, status: choice }
      )
      setMarked(choice)
      toast.success(
        choice === "CANCELLED" ? "Class cancelled" : `Marked ${choice.toLowerCase()}`
      )
    } catch {
      toast.error("Couldn't save. Try again.")
    }
  }

  return (
    <div
      role="group"
      aria-label={`Mark today's ${slot.subject.name} class`}
      className="flex flex-wrap gap-1"
    >
      {CHOICES.map((c) => (
        <button
          key={c.key}
          type="button"
          disabled={mark.isPending}
          onClick={() => run(c.key)}
          aria-pressed={marked === c.key}
          className={cn(
            "rounded-md border px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
            c.className,
            marked === c.key && "ring-1 ring-current"
          )}
        >
          {c.label}
        </button>
      ))}
    </div>
  )
}
```

- [ ] Edit `frontend/src/components/timetable/class-slot-dialog.tsx` — props. Old (lines 34–44):

```tsx
export function ClassSlotDialog({
  open,
  onOpenChange,
  slot,
  defaultDay,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  slot?: ClassSlot | null
  defaultDay?: DayOfWeek
}) {
```

New:

```tsx
export function ClassSlotDialog({
  open,
  onOpenChange,
  slot,
  defaultDay,
  defaultStart,
  defaultEnd,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  slot?: ClassSlot | null
  defaultDay?: DayOfWeek
  /** Prefill for create mode — the tapped cell's times, not always 09:00. */
  defaultStart?: string
  defaultEnd?: string
}) {
```

- [ ] Edit `frontend/src/components/timetable/class-slot-dialog.tsx` — reset effect. Old (lines 56–64):

```tsx
  useEffect(() => {
    if (open) {
      setSubjectId(slot?.subject.id ?? "")
      setDay(slot?.day ?? defaultDay ?? "MON")
      setStartTime(slot?.startTime ?? "09:00")
      setEndTime(slot?.endTime ?? "10:00")
      setRoom(slot?.room ?? "")
    }
  }, [open, slot, defaultDay])
```

New:

```tsx
  useEffect(() => {
    if (open) {
      setSubjectId(slot?.subject.id ?? "")
      setDay(slot?.day ?? defaultDay ?? "MON")
      setStartTime(slot?.startTime ?? defaultStart ?? "09:00")
      setEndTime(slot?.endTime ?? defaultEnd ?? "10:00")
      setRoom(slot?.room ?? "")
    }
  }, [open, slot, defaultDay, defaultStart, defaultEnd])
```

- [ ] Rewrite `frontend/src/components/timetable/class-slot-block.tsx` in full — the raw-hex inline style (old lines 20–23: `` const style = color ? { backgroundColor: `${color}1a`, borderLeftColor: color } : undefined ``) goes through the token shim; `subjectColorKey` always answers, so the no-color fallback class dies too:

```tsx
"use client"

import { Pencil, Trash2 } from "lucide-react"
import { subjectColorKey } from "@/lib/subject-colors"
import type { ClassSlot } from "@/hooks/use-class-slots"

/**
 * A single scheduled class — tinted by its subject's token pair, with a
 * visible name label (never color-alone) plus a mono time readout and room.
 * `subjectColorKey` maps whatever the DB holds (legacy hex, token key, null)
 * to a token, so no raw hex ever reaches an inline style (contracts §5.3).
 */
export function ClassSlotBlock({
  slot,
  onEdit,
  onDelete,
}: {
  slot: ClassSlot
  onEdit: () => void
  onDelete: () => void
}) {
  const key = subjectColorKey(slot.subject.color)

  return (
    <div
      className="group relative rounded-md border-l-[3px] bg-card px-2.5 py-2 pressable"
      style={{
        backgroundColor: `hsl(var(--${key}) / 0.1)`,
        borderLeftColor: `hsl(var(--${key}))`,
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {slot.subject.name}
          </p>
          <p className="readout text-xs text-muted-foreground">
            {slot.startTime}–{slot.endTime}
            {slot.room ? ` · ${slot.room}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <button
            type="button"
            onClick={onEdit}
            aria-label="Edit class"
            className="rounded p-1 text-muted-foreground hover:bg-background/60 hover:text-foreground"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label="Delete class"
            className="rounded p-1 text-muted-foreground hover:bg-background/60 hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
```

- [ ] Rewrite `frontend/src/app/(dashboard)/timetable/page.tsx` in full — today column highlighted + markable, per-day add buttons prefill the dialog, four states, PageHeader v2:

```tsx
"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { CalendarCheck, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { EmptyState, ErrorCard } from "@/components/shared/async-states"
import { useConfirm } from "@/components/shared/confirm-dialog"
import { ClassSlotDialog } from "@/components/timetable/class-slot-dialog"
import { ClassSlotBlock } from "@/components/timetable/class-slot-block"
import { SlotMarkButtons } from "@/components/timetable/slot-mark-buttons"
import {
  useClassSlots,
  useDeleteClassSlot,
  type ClassSlot,
  type DayOfWeek,
} from "@/hooks/use-class-slots"

const DAY_COLUMNS: { value: DayOfWeek; label: string }[] = [
  { value: "MON", label: "Mon" },
  { value: "TUE", label: "Tue" },
  { value: "WED", label: "Wed" },
  { value: "THU", label: "Thu" },
  { value: "FRI", label: "Fri" },
  { value: "SAT", label: "Sat" },
]

// new Date().getDay(): 0 = Sunday.
const JS_DAY_TO_DOW: DayOfWeek[] = [
  "SUN",
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
]

function addHour(time: string): string {
  const [h, m] = time.split(":").map(Number)
  return `${String(Math.min(h + 1, 23)).padStart(2, "0")}:${String(m).padStart(
    2,
    "0"
  )}`
}

export default function TimetablePage() {
  const {
    data: slots,
    isPending,
    isError,
    degraded,
    refetch,
  } = useClassSlots()
  const del = useDeleteClassSlot()
  const confirm = useConfirm()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<ClassSlot | null>(null)
  const [defaults, setDefaults] = useState<{
    day: DayOfWeek
    start: string
    end: string
  } | null>(null)

  // Resolved after mount so a server clock in another timezone can never
  // disagree with the browser about which column is today (no hydration
  // mismatch); the highlight appears one paint later, which is fine.
  const [todayDow, setTodayDow] = useState<DayOfWeek | null>(null)
  useEffect(() => {
    setTodayDow(JS_DAY_TO_DOW[new Date().getDay()])
  }, [])

  function openCreate() {
    setEditing(null)
    setDefaults(null)
    setDialogOpen(true)
  }

  function openCreateAt(day: DayOfWeek, start: string) {
    setEditing(null)
    setDefaults({ day, start, end: addHour(start) })
    setDialogOpen(true)
  }

  function openEdit(slot: ClassSlot) {
    setEditing(slot)
    setDefaults(null)
    setDialogOpen(true)
  }

  async function onDelete(slot: ClassSlot) {
    const ok = await confirm({
      title: "Delete this class?",
      description: `${slot.subject.name} will be removed from your timetable.`,
      confirmLabel: "Delete",
      destructive: true,
    })
    if (!ok) return
    try {
      await del.mutateAsync(slot.id)
      toast.success("Class removed")
    } catch {
      toast.error("Couldn't delete. Try again.")
    }
  }

  const allSlots = slots ?? []

  // Sunday is saveable (dialog + onboarding both offer it) but the grid was
  // MON–SAT — a Sunday class silently never rendered. Show the column only
  // when it has classes, so a normal 6-day week keeps its shape.
  const dayColumns = allSlots.some((s) => s.day === "SUN")
    ? [...DAY_COLUMNS, { value: "SUN" as DayOfWeek, label: "Sun" }]
    : DAY_COLUMNS

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Life"
        title="Timetable"
        subtitle="Your weekly class schedule."
        actions={
          <Button onClick={openCreate} size="sm">
            <Plus className="h-4 w-4" />
            Add class
          </Button>
        }
      />

      {isPending ? (
        <div
          className={cn(
            "grid grid-cols-1 gap-3",
            dayColumns.length === 7 ? "sm:grid-cols-7" : "sm:grid-cols-6"
          )}
        >
          {dayColumns.map((d) => (
            <Skeleton key={d.value} className="h-40 w-full rounded-lg" />
          ))}
        </div>
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : allSlots.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No classes yet"
          description="Add your weekly class schedule to see it laid out here."
          action={{ label: "Add class", onClick: openCreate }}
        />
      ) : (
        <Panel bodyClassName="p-3">
          <div
            className={cn(
              "grid grid-cols-1 gap-3",
              dayColumns.length === 7 ? "sm:grid-cols-7" : "sm:grid-cols-6"
            )}
          >
            {dayColumns.map((d) => {
              const daySlots = allSlots
                .filter((s) => s.day === d.value)
                .sort((a, b) => a.startTime.localeCompare(b.startTime))
              const isToday = d.value === todayDow
              const nextStart =
                daySlots.length > 0
                  ? daySlots[daySlots.length - 1].endTime
                  : "09:00"
              return (
                <div key={d.value} className="flex flex-col gap-2">
                  <span
                    className={cn(
                      "text-center text-xs font-medium",
                      isToday
                        ? "font-semibold text-primary"
                        : "text-muted-foreground"
                    )}
                  >
                    {d.label}
                    {isToday ? " · Today" : ""}
                  </span>
                  <div
                    className={cn(
                      "flex flex-col gap-2 rounded-lg border border-dashed border-border p-2 sm:min-h-[10rem]",
                      isToday &&
                        "border-solid border-primary/50 bg-primary/[0.04]"
                    )}
                  >
                    {daySlots.length === 0 ? (
                      <p className="px-1 py-3 text-center text-xs text-muted-foreground">
                        No classes
                      </p>
                    ) : (
                      daySlots.map((slot) => (
                        <div key={slot.id} className="flex flex-col gap-1.5">
                          <ClassSlotBlock
                            slot={slot}
                            onEdit={() => openEdit(slot)}
                            onDelete={() => onDelete(slot)}
                          />
                          {isToday ? <SlotMarkButtons slot={slot} /> : null}
                        </div>
                      ))
                    )}
                    <button
                      type="button"
                      onClick={() => openCreateAt(d.value, nextStart)}
                      className="mt-auto rounded-md border border-dashed border-border px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      + Add {d.label}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </Panel>
      )}

      <ClassSlotDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        slot={editing}
        defaultDay={defaults?.day}
        defaultStart={defaults?.start}
        defaultEnd={defaults?.end}
      />
    </div>
  )
}
```

- [ ] Run: `npx tsc --noEmit` (from `frontend/`) — expected clean.
- [ ] Manual verification: open `http://localhost:3000/timetable`.
  - Today's column shows "· Today", a solid primary-tinted border, and Present/Absent/Cancelled buttons under each of its classes; other columns show none.
  - Click "Present" on one of today's classes — success toast; open `/attendance?subject=<that subject>` and confirm the record for today exists (whole `["attendance", user?.id]` tree invalidated).
  - Click "+ Add Thu" — the dialog opens with Thursday selected and start = that column's last class end (or 09:00 when empty), end = +1h.
  - Slot blocks are tinted by the token palette in BOTH light and dark themes (toggle the theme; legacy-hex subjects map to the nearest token).
- [ ] Commit:

```bash
git add frontend/src/components/timetable/slot-mark-buttons.tsx frontend/src/components/timetable/class-slot-dialog.tsx frontend/src/components/timetable/class-slot-block.tsx "frontend/src/app/(dashboard)/timetable/page.tsx"
git commit -m "feat(timetable): today-column mark buttons, today highlight, tapped-cell slot defaults, token colors

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V"
```

---

## Task 6: Full gate — lint, types, build, end-to-end walkthrough

**Files:** none (verification only; fixes stay within this plan's file list above).

**Interfaces:** n/a.

**Steps:**

- [ ] Run from repo root: `npm run lint` — expected clean (no unused imports left behind by the rewrites; fix any within this plan's files only).
- [ ] Run from `frontend/`: `npx tsc --noEmit` — expected clean.
- [ ] Run from repo root: `npm run build` — expected clean (this also runs `prisma generate`; `(dashboard)` stays `force-dynamic`, so the `useSearchParams` usages cannot trip the CSR-bailout prerender error).
- [ ] Manual walkthrough on `npm run dev` (the spec §11 success criteria this plan owns):
  - One subject's full picture = 1 destination: `/subjects/<id>` shows Overview/Attendance/Marks/Notes/Files/Modules without leaving the page.
  - `/attendance` risk row → subject Attendance tab in 1 click; `/attendance?subject=<id>` and `/marks?subject=<id>` land scoped after refresh.
  - `/timetable`: today's classes markable in ≤1 tap on the page; slot editor opens on the tapped cell's day/time.
  - Reduced motion: enable OS reduce-motion; no new animation plays (this plan added none — only CSS color/shadow transitions).
  - Keyboard: tab triggers, chips, mark buttons, and swatches all reachable and operable; every icon-only button has an `aria-label`.
  - Kill the API (sign out, or run without service keys): every rebuilt surface shows the Retry error card — zero false empties.
- [ ] Record in the PR body (not in tracker files — parallel sessions own those):
  - `SubjectMarksCard` + `SubjectAttendancePanel` are now shared by `/marks`+hub and `/attendance`+hub respectively.
  - Subject-scoped upload uses a component-local mutation because `src/hooks/*` is frozen (contracts §10.8); fold into `use-files.ts` post-rebuild.
  - `marks-section.tsx` deleted (grep-verified); `subject-dialog.tsx`/`subjects/page.tsx` untouched — token-key conversion of the dialog remains with the subjects-list plan.
- [ ] Final commit if any lint/type fixes were needed, staging only the specific files touched (never `git add -A`), message `fix(rebuild-04): lint/type cleanups from full gate` with the same trailer:

```text
Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_01RBjiZ4we68a4NSW3E7U59V
```

---

## Deliberately deferred (with reasons)

1. **`/marks` dead internal/external branch deletion** (spec §10.5 wording “delete the dead internal/external branch”): `MarksColumns`/`splitEnabled` render from real data (`internalMaxMarks`/`externalMaxMarks`) and this plan's mandate doesn't name the deletion — carried verbatim into `SubjectMarksCard`; flagged for the Life-hub plan owner to rule on.
2. **Past-date attendance marking via date-picker** (spec §5.4): belongs to the Today screen (Plan 02) with Plan 01's `date-picker.tsx`; the hub's Attendance tab keeps today-marking + `CatchUp` on `/attendance`.
3. **`subjects/page.tsx` + `subject-dialog.tsx` token-key writes**: owned by the subjects-list plan; `subjectColorKey` makes both storage formats render correctly regardless of landing order.
