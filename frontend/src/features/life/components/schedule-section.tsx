"use client"

import { useRouter } from "next/navigation"
import { CalendarClock } from "lucide-react"
import { HubSection } from "@/features/study/components/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { useSchedule } from "@/features/schedule/hooks/use-schedule"

// Local calendar date, not `toISOString()`: for an IST student before 05:30
// the UTC date is still yesterday, and this card would show the wrong day.
function todayLocal() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

export function ScheduleSection() {
  const router = useRouter()
  const date = todayLocal()
  const { data: blocks, isPending, isError, degraded, refetch } = useSchedule(date)

  const next = [...(blocks ?? [])]
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
    .slice(0, 3)

  return (
    <HubSection
      title="Smart schedule"
      href="/schedule"
      linkLabel="Today's plan"
      headerRight={
        (blocks?.length ?? 0) > 0 ? (
          <span className="readout text-xs tabular-nums text-muted-foreground">
            {blocks?.length} block{blocks?.length === 1 ? "" : "s"}
          </span>
        ) : undefined
      }
    >
      {isPending ? (
        <PageSkeleton rows={2} />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : next.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No study blocks today"
          description="Generate a plan and the gaps between your classes fill with what's most overdue."
          action={{
            label: "Open schedule",
            onClick: () => router.push("/schedule"),
          }}
        />
      ) : (
        <ul className="flex flex-col gap-1">
          {next.map((b) => (
            <li
              key={b.id}
              className="flex items-center gap-3 rounded-lg px-3 py-2"
            >
              <span className="readout shrink-0 text-xs tabular-nums text-muted-foreground">
                {b.startTime}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                {b.label}
              </span>
              {b.subject ? (
                <span className="shrink-0 text-xs text-muted-foreground">
                  {b.subject.name}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </HubSection>
  )
}
