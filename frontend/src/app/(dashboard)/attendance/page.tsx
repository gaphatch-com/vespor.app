"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { CalendarCheck, Check, Clock, Trash2, X } from "lucide-react"
import { toast } from "sonner"
import { Skeleton } from "@/components/ui/skeleton"
import { Panel } from "@/components/control/panel"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
import { EmptyState } from "@/components/shared/empty-state"
import { BunkCalculator } from "@/components/attendance/bunk-calculator"
import { useSubjects } from "@/hooks/use-subjects"
import {
  useAttendance,
  useAttendanceSummary,
  useMarkAttendance,
  useDeleteAttendance,
  useSetThreshold,
  type AttendanceStatus,
} from "@/hooks/use-attendance"
import { cn } from "@/lib/utils"

const STATUS_META: Record<
  AttendanceStatus,
  { label: string; icon: typeof Check; className: string }
> = {
  PRESENT: {
    label: "Present",
    icon: Check,
    className: "border-tertiary/30 bg-tertiary/10 text-tertiary hover:bg-tertiary/20",
  },
  LATE: {
    label: "Late",
    icon: Clock,
    className: "border-warning/30 bg-warning/10 text-warning hover:bg-warning/20",
  },
  ABSENT: {
    label: "Absent",
    icon: X,
    className:
      "border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20",
  },
}

const RECORD_LAMP: Record<AttendanceStatus, LampTone> = {
  PRESENT: "safe",
  LATE: "warn",
  ABSENT: "danger",
}

export default function AttendancePage() {
  const router = useRouter()
  const { data: subjects } = useSubjects()
  const { data: summary } = useAttendanceSummary()
  const [picked, setPicked] = useState<string | null>(null)
  const activeId = picked ?? subjects?.[0]?.id ?? null

  const { data, isLoading } = useAttendance(activeId)
  const mark = useMarkAttendance()
  const del = useDeleteAttendance(activeId)
  const setThreshold = useSetThreshold()

  const records = data?.records ?? []
  const threshold = data?.threshold ?? 75
  const total = records.length
  const attended = records.filter((r) => r.status !== "ABSENT").length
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

  if (!subjects || subjects.length === 0) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-5">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            Attendance
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track classes and see how many you can safely skip.
          </p>
        </div>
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
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
          Attendance
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track classes and see how many you can safely skip.
        </p>
      </div>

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
          <div className="grid grid-cols-3 gap-2">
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
                  <span className="text-sm font-medium" style={{ color: "inherit" }}>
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
                      <StatusLamp
                        tone={RECORD_LAMP[r.status]}
                        label={STATUS_META[r.status].label}
                      />
                      <button
                        onClick={() => onDelete(r.id)}
                        aria-label="Delete record"
                        className="text-muted-foreground opacity-0 transition hover:text-destructive group-hover:opacity-100"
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
        </Panel>
      </div>

      {/* Every subject, quiet rows */}
      <Panel title="All subjects" bodyClassName="p-0">
        <ul className="divide-y divide-border">
          {subjects.map((s) => {
            const row = summary?.find((x) => x.subjectId === s.id)
            const hasRowData = Boolean(row && row.total > 0)
            const rowTone: LampTone = !hasRowData
              ? "idle"
              : row!.isSafe
                ? "safe"
                : "danger"
            const rowLabel = !hasRowData
              ? "No data"
              : row!.isSafe
                ? "Safe"
                : "At risk"
            return (
              <li
                key={s.id}
                className="flex items-center gap-3 px-4 py-2.5 transition-colors duration-150 hover:bg-muted/60"
              >
                <StatusLamp tone={rowTone} label={rowLabel} className="w-20 shrink-0" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                  {s.name}
                </span>
                <span
                  className="readout text-xs font-semibold"
                  style={{
                    color: hasRowData
                      ? row!.isSafe
                        ? "hsl(var(--tertiary))"
                        : "hsl(var(--destructive))"
                      : "hsl(var(--muted-foreground))",
                  }}
                >
                  {hasRowData ? `${Math.round(row!.percentage)}%` : "—"}
                </span>
              </li>
            )
          })}
        </ul>
      </Panel>
    </div>
  )
}
