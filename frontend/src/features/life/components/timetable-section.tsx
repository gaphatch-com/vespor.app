"use client"

import { useRouter } from "next/navigation"
import { CalendarDays } from "lucide-react"
import { HubSection } from "@/features/study/components/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { useClassSlots } from "@/features/timetable/hooks/use-class-slots"
import { dayOfWeekFor } from "@/features/habits/habit-tracker"
import { SUBJECT_BG, subjectColorKey } from "@/lib/subject-colors"
import { cn } from "@/lib/utils"

export function TimetableSection() {
  const router = useRouter()
  const { data, isPending, isError, degraded, refetch } = useClassSlots()

  // dayOfWeekFor() owns the weekday convention (Monday-first, MON…SUN). A
  // hand-rolled getDay() is how Sunday ends up misaligned.
  const today = dayOfWeekFor(new Date())
  const slots = [...(data ?? [])]
    .filter((s) => s.day === today)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))

  return (
    <HubSection title="Today's classes" href="/timetable" linkLabel="Timetable">
      {isPending ? (
        <PageSkeleton rows={2} />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : slots.length === 0 ? (
        // A free day is a real answer, not a failure.
        <EmptyState
          icon={CalendarDays}
          title="No classes today"
          description="Nothing scheduled. Your timetable decides this."
          action={{
            label: "Open timetable",
            onClick: () => router.push("/timetable"),
          }}
        />
      ) : (
        <ul className="flex flex-col gap-1">
          {slots.map((s) => {
            const key = subjectColorKey(s.subject.color)
            return (
              <li
                key={s.id}
                className="flex items-center gap-3 rounded-lg px-3 py-2"
              >
                <span className="readout w-14 shrink-0 text-xs text-muted-foreground">
                  {s.startTime}
                </span>
                {/* Tint background + same-colour text — never white on the
                    subject fill (DEC-027). */}
                <span
                  className={cn(
                    "h-6 w-1 shrink-0 rounded-full opacity-70",
                    SUBJECT_BG[key]
                  )}
                />
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                  {s.subject.name}
                </span>
                {s.room ? (
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {s.room}
                  </span>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </HubSection>
  )
}
