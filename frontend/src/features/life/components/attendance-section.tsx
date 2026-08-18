"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { CalendarCheck } from "lucide-react"
import { HubSection } from "@/features/study/components/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import {
  useAttendanceSummary,
  type AttendanceState,
  type AttendanceSummary,
} from "@/features/attendance/hooks/use-attendance"
import { cn } from "@/lib/utils"

const MAX_ROWS = 4

// Worst-first: the row that needs action is the row at the top.
const RISK_ORDER: Record<AttendanceState, number> = {
  critical: 0,
  caution: 1,
  safe: 2,
  none: 3,
}

const STATE_TEXT: Record<AttendanceState, string> = {
  critical: "text-critical",
  caution: "text-caution",
  safe: "text-safe",
  none: "text-muted-foreground",
}

export function AttendanceSection() {
  const router = useRouter()
  const { data, isPending, isError, degraded, refetch } = useAttendanceSummary()

  // Percentages, bands, and the margin sentence all arrive computed — this
  // section renders them and never re-derives attendance (DEC-030/031).
  const rows: AttendanceSummary[] = [...(data ?? [])].sort(
    (a, b) => RISK_ORDER[a.state] - RISK_ORDER[b.state]
  )
  const shown = rows.slice(0, MAX_ROWS)
  const more = rows.length - shown.length

  return (
    <HubSection title="Attendance" href="/attendance" linkLabel="All subjects">
      {isPending ? (
        <PageSkeleton rows={2} />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No attendance yet"
          description="Add subjects and a timetable, then mark classes as they happen."
          action={{
            label: "Open attendance",
            onClick: () => router.push("/attendance"),
          }}
        />
      ) : (
        <div className="flex flex-col gap-1">
          <ul className="flex flex-col gap-1">
            {shown.map((s) => (
              <li key={s.subjectId}>
                <Link
                  href={`/attendance?subject=${s.subjectId}`}
                  className="flex items-center gap-3 rounded-lg px-3 py-2 transition-colors duration-150 hover:bg-muted/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {s.subjectName}
                    </span>
                    {/* The words ARE the accessible form of the colour — the
                        band is never shipped on its own. */}
                    <span
                      className={cn("block text-xs", STATE_TEXT[s.state])}
                    >
                      {s.margin}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "readout shrink-0 text-sm font-semibold",
                      STATE_TEXT[s.state]
                    )}
                  >
                    {/* null ≠ 0: before any class is held there is no
                        percentage, and 0% would read as failing on day one. */}
                    {s.percentage === null
                      ? "No classes yet"
                      : `${Math.round(s.percentage)}%`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {more > 0 ? (
            <Link
              href="/attendance"
              className="rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              +{more} more
            </Link>
          ) : null}
        </div>
      )}
    </HubSection>
  )
}
