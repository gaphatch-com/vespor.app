"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  CalendarCheck,
  Check,
  Clock,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { Skeleton } from "@/components/ui/skeleton"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
import { EmptyState } from "@/components/shared/empty-state"
import { BunkCalculator } from "@/components/attendance/bunk-calculator"
import { CarriedAttendance } from "@/components/attendance/carried-attendance"
import { CatchUp } from "@/components/attendance/catch-up"
import { TickStrip } from "@/components/attendance/tick-strip"
import { useSubjects } from "@/hooks/use-subjects"
import {
  useAttendance,
  useAttendanceSummary,
  useMarkAttendance,
  useDeleteAttendance,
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

export default function AttendancePage() {
  const router = useRouter()
  const { data: subjects, isLoading: subjectsLoading } = useSubjects()
  const { data: summary } = useAttendanceSummary()
  const [picked, setPicked] = useState<string | null>(null)
  const activeId = picked ?? subjects?.[0]?.id ?? null

  const { data, isLoading } = useAttendance(activeId)
  const mark = useMarkAttendance()
  const del = useDeleteAttendance(activeId)
  const setThreshold = useSetThreshold()

  const records = data?.records ?? []
  const threshold = data?.threshold ?? 75
  const activeRow = summary?.find((x) => x.subjectId === activeId)
  // Cancelled and unmarked classes are excluded here, not treated as absences
  // — see the counting rules in lib/bunk-calculator.ts. Classes carried over
  // from before the student joined are added on, exactly as the summary
  // endpoint does it, so this gauge and the dashboard cannot disagree.
  const { attended, total } = countSessions(records, {
    attended: activeRow?.carriedAttended ?? 0,
    total: activeRow?.carriedTotal ?? 0,
  })
  const activeSummary = summarize(attended, total, threshold)
  const activeSubject = subjects?.find((s) => s.id === activeId)

  async function onMark(status: AttendanceStatus) {
    if (!activeId) return
    try {
      await mark.mutateAsync({ subjectId: activeId, status })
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

  if (subjectsLoading) {
    // A fetch in flight is not "no subjects" — flashing the empty state at
    // every returning user teaches them the page lies.
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <PageHeader
          title="Attendance"
          subtitle="Track classes and see how many you can safely skip."
        />
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-28 rounded-md" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <Skeleton className="h-72 w-full rounded-xl" />
          <Skeleton className="h-72 w-full rounded-xl" />
        </div>
      </div>
    )
  }

  if (!subjects || subjects.length === 0) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-5">
        <PageHeader
          title="Attendance"
          subtitle="Track classes and see how many you can safely skip."
        />
        <EmptyState
          icon={CalendarCheck}
          title="No subjects yet"
          description="Add a subject first, then track its attendance here."
          action={{
            label: "Add a subject",
            onClick: () => router.push("/subjects"),
          }}
        />
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        title="Attendance"
        subtitle="Track classes and see how many you can safely skip."
      />

      {/* Unanswered classes first — they make every number below less true. */}
      <CatchUp />

      {/* Subject selector */}
      <div className="flex flex-wrap gap-2">
        {subjects.map((s) => (
          <button
            key={s.id}
            onClick={() => setPicked(s.id)}
            className={cn(
              "rounded-md border px-3 py-1.5 text-sm font-medium transition-colors duration-150",
              s.id === activeId
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
            )}
          >
            {s.name}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        {/* Left: mark + history */}
        <Panel
          title="Mark today's class"
          headerRight={
            activeSubject ? (
              <span className="text-xs font-medium text-muted-foreground">
                {activeSubject.name}
              </span>
            ) : undefined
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
                    "flex flex-col items-center gap-1.5 rounded-md border py-5 transition-colors duration-150 disabled:opacity-50",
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
            {isLoading ? (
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
              activeId &&
              setThreshold.mutate({
                subjectId: activeId,
                minThreshold: value,
              })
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
          {activeId && activeSubject ? (
            <CarriedAttendance
              subjectId={activeId}
              subjectName={activeSubject.name}
              attended={activeRow?.carriedAttended ?? 0}
              total={activeRow?.carriedTotal ?? 0}
            />
          ) : null}
        </Panel>
      </div>

      {/* Every subject, quiet rows */}
      <Panel title="All subjects" bodyClassName="p-0">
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
              <li
                key={s.id}
                className="flex items-center gap-3 px-4 py-2.5 transition-colors duration-150 hover:bg-muted/60"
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
              </li>
            )
          })}
        </ul>
      </Panel>
    </div>
  )
}
