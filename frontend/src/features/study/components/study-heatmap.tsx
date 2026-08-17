"use client"

import { useMemo } from "react"
import { Panel } from "@/components/control/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/shared/async-states"
import {
  useStudySessions,
  dateKey,
  type StudyDay,
} from "@/features/study/hooks/use-study-sessions"
import { cn } from "@/lib/utils"

const WEEKS = 15
const DAYS_PER_WEEK = 7

// Sequential ramp (minutes → intensity) in the brand ember orange — one hue,
// low to high heat, so intensity is the only variable. Empty day falls back
// to the neutral `muted` token rather than a 6th ramp step.
const BUCKET_CLASSES = [
  "bg-muted", // 0 min — no activity
  "bg-[hsl(20,55%,90%)] dark:bg-[hsl(18,40%,17%)]", // 1–15 min
  "bg-[hsl(18,62%,78%)] dark:bg-[hsl(16,52%,27%)]", // 16–30 min
  "bg-[hsl(16,66%,64%)] dark:bg-[hsl(15,60%,38%)]", // 31–60 min
  "bg-[hsl(15,68%,54%)] dark:bg-[hsl(14,68%,48%)]", // 61–120 min
  "bg-[hsl(14,68%,46%)] dark:bg-[hsl(16,78%,58%)]", // 120+ min
]

const WEEKDAY_LABELS = ["Mon", "", "Wed", "", "Fri", "", ""]

function bucketFor(minutes: number) {
  if (minutes <= 0) return 0
  if (minutes <= 15) return 1
  if (minutes <= 30) return 2
  if (minutes <= 60) return 3
  if (minutes <= 120) return 4
  return 5
}

type DayCell = {
  date: Date
  key: string
  minutes: number
  bucket: number
  isFuture: boolean
}

type Column = {
  key: string
  monthLabel: string | null
  days: DayCell[]
}

function buildGrid(sessions: StudyDay[]): {
  columns: Column[]
  totalMinutes: number
} {
  const byDate = new Map(sessions.map((s) => [s.date, s.minutes]))

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  // Mon=0 … Sun=6, so the grid's weeks start on Monday.
  const dayIdx = (today.getDay() + 6) % 7
  const currentMonday = new Date(today)
  currentMonday.setDate(today.getDate() - dayIdx)
  const gridStart = new Date(currentMonday)
  gridStart.setDate(currentMonday.getDate() - (WEEKS - 1) * DAYS_PER_WEEK)

  let prevMonth = -1
  let totalMinutes = 0
  const columns: Column[] = []

  for (let c = 0; c < WEEKS; c++) {
    const days: DayCell[] = []
    let monthLabel: string | null = null

    for (let r = 0; r < DAYS_PER_WEEK; r++) {
      const date = new Date(gridStart)
      date.setDate(gridStart.getDate() + c * DAYS_PER_WEEK + r)
      const key = dateKey(date)
      const isFuture = date.getTime() > today.getTime()
      const minutes = isFuture ? 0 : (byDate.get(key) ?? 0)
      if (!isFuture) totalMinutes += minutes

      if (r === 0) {
        const month = date.getMonth()
        if (month !== prevMonth) {
          monthLabel = date.toLocaleDateString(undefined, { month: "short" })
          prevMonth = month
        }
      }

      days.push({ date, key, minutes, bucket: bucketFor(minutes), isFuture })
    }

    columns.push({ key: dateKey(days[0].date), monthLabel, days })
  }

  return { columns, totalMinutes }
}

function Cell({ day }: { day: DayCell }) {
  if (day.isFuture) {
    return <div className="h-3 w-3 shrink-0" aria-hidden />
  }

  const label = day.date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })
  const tooltip = `${label} · ${day.minutes} min`

  return (
    <div className="group relative">
      <div
        className={cn(
          "h-3 w-3 shrink-0 rounded-[3px] transition-transform duration-150 group-hover:scale-110",
          BUCKET_CLASSES[day.bucket]
        )}
        title={tooltip}
      />
      <div
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-2 py-1 text-[11px] font-medium text-background opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100"
      >
        {tooltip}
      </div>
    </div>
  )
}

/**
 * Self-contained GitHub-style study heatmap — 15 weeks (105 days) of daily
 * study minutes, sequential single-hue encoding per the dataviz skill. Fetches
 * its own data; drop it in anywhere with no props.
 */
export function StudyHeatmap() {
  const { data, isLoading, isError, degraded, refetch } = useStudySessions()

  const { columns, totalMinutes } = useMemo(() => buildGrid(data ?? []), [data])

  if (isLoading) {
    return (
      <Panel title="Study activity" bodyClassName="p-4 sm:p-5">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="mt-4 h-24 w-full" />
      </Panel>
    )
  }

  // An all-empty grid reads as "you studied nothing for 105 days" — the most
  // discouraging thing this app can say, and untrue when the fetch just failed.
  if (isError || degraded) {
    return (
      <Panel title="Study activity" bodyClassName="p-4 sm:p-5">
        <ErrorCard
          onRetry={() => void refetch()}
          title="Couldn't load your study activity"
          body="Your sessions are safe — this is a problem on our side."
        />
      </Panel>
    )
  }

  return (
    <Panel
      title="Study activity"
      headerRight={
        <span className="readout text-xs text-muted-foreground">
          {totalMinutes} min in 15 weeks
        </span>
      }
      bodyClassName="p-4 sm:p-5"
    >
      <div className="overflow-x-auto">
        <div className="flex w-fit gap-[3px]">
          <div className="flex flex-col justify-between gap-[3px] pt-[15px] pr-1">
            {WEEKDAY_LABELS.map((label, i) => (
              <span
                key={i}
                className="h-3 text-[10px] leading-3 text-muted-foreground"
              >
                {label}
              </span>
            ))}
          </div>

          <div className="flex flex-col gap-[3px]">
            <div className="flex gap-[3px]">
              {columns.map((col) => (
                <div
                  key={col.key}
                  className="w-3 shrink-0 text-[9px] leading-3 text-muted-foreground"
                >
                  {col.monthLabel}
                </div>
              ))}
            </div>
            <div className="flex gap-[3px]">
              {columns.map((col) => (
                <div key={col.key} className="flex flex-col gap-[3px]">
                  {col.days.map((day) => (
                    <Cell key={day.key} day={day} />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
        <span>Less</span>
        {BUCKET_CLASSES.map((cls, i) => (
          <div key={i} className={cn("h-3 w-3 rounded-[3px]", cls)} />
        ))}
        <span>More</span>
      </div>
    </Panel>
  )
}
