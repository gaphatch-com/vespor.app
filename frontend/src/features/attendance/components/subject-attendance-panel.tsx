"use client"

import { Check, Clock, ShieldCheck, Trash2, X } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/shared/async-states"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
import { BunkCalculator } from "@/features/attendance/components/bunk-calculator"
import { CarriedAttendance } from "@/features/attendance/components/carried-attendance"
import { TickStrip } from "@/features/attendance/components/tick-strip"
import {
  useAttendance,
  useAttendanceSummary,
  useDeleteAttendance,
  useMarkAttendance,
  useSetThreshold,
  type AttendanceStatus,
} from "@/features/attendance/hooks/use-attendance"
import { countSessions, marginSentence, summarize } from "@/lib/attendance/bunk-calculator"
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
  const { data, isPending, isError, degraded, refetch } = useAttendance(subjectId)
  const { data: summary } = useAttendanceSummary()
  const mark = useMarkAttendance()
  const del = useDeleteAttendance()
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
          ) : isError || degraded ? (
            // The gauge above is computed from these same records. If they
            // failed to load, "No classes marked yet" understates attendance
            // and the bunk verdict beside it is advice built on nothing.
            <ErrorCard
              onRetry={() => void refetch()}
              title="Couldn't load attendance"
              body="Your records are safe — this is a problem on our side."
            />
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
                      className="text-muted-foreground transition hover:text-destructive focus-visible:opacity-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 sm:opacity-0"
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
