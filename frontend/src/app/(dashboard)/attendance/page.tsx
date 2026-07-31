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
