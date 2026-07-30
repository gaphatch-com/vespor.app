"use client"

import { useMemo, useState } from "react"
import { Flame } from "lucide-react"
import { toast } from "sonner"
import { Checkbox } from "@/components/ui/checkbox"
import { HubSection } from "@/components/study/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { HabitDialog } from "@/components/habits/habit-dialog"
import { useHabits, useToggleHabitLog, type Habit } from "@/hooks/use-habits"
import {
  computeProgress,
  dateKey,
  frequencyLabel,
  type HabitProgress,
} from "@/lib/habit-tracker"

type Row = { habit: Habit; progress: HabitProgress }

export function HabitsSection() {
  const { data, isPending, isError, degraded, refetch } = useHabits()
  const toggle = useToggleHabitLog()
  const [dialogOpen, setDialogOpen] = useState(false)

  // One `today` per render pass, so every row agrees on the date even if the
  // render straddles midnight.
  const today = useMemo(() => new Date(), [])
  const todayKey = dateKey(today)

  // Cadence, streaks, and "is this due today" all come from habit-tracker.ts.
  // Nothing here filters logDates or counts a streak by hand.
  const rows: Row[] = (data ?? [])
    .filter((h) => !h.archived)
    .map((h) => ({
      habit: h,
      progress: computeProgress(h, new Set(h.logDates), today),
    }))
    .filter((r) => r.progress.outstandingToday || r.progress.doneToday)

  async function onToggle(habit: Habit, done: boolean) {
    try {
      // Local date key, never an ISO timestamp: a student toggling at 00:30 IST
      // must log today local, not yesterday UTC.
      await toggle.mutateAsync({ habitId: habit.id, date: todayKey, done })
    } catch {
      toast.error("Couldn't update. Try again.")
    }
  }

  return (
    <>
      {/* id="habits" is a cross-plan anchor: nav.ts's secondary destination and
          /tasks' habits link both point at /life?view=habits. It sits on a
          wrapper because HubSection takes no id — scroll-mt clears the topbar. */}
      <div id="habits" className="flex scroll-mt-24">
        <HubSection
          title="Habits"
          href="/life?view=habits"
          linkLabel="Focus here"
          className="w-full"
        >
          {isPending ? (
            <PageSkeleton rows={2} />
          ) : isError || degraded ? (
            <ErrorCard onRetry={() => void refetch()} />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={Flame}
              title="No habits today"
              description="Build a streak — revision, sleep, gym, whatever sticks."
              action={{ label: "New habit", onClick: () => setDialogOpen(true) }}
            />
          ) : (
            <ul className="flex flex-col gap-1">
              {rows.map(({ habit, progress }) => (
                <li
                  key={habit.id}
                  className="flex items-start gap-3 rounded-lg px-3 py-2"
                >
                  <Checkbox
                    checked={progress.doneToday}
                    onCheckedChange={(checked) =>
                      void onToggle(habit, checked === true)
                    }
                    aria-label={`Mark "${habit.title}" done today`}
                    className="mt-0.5"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {habit.title}
                    </span>
                    <span className="readout block text-xs text-muted-foreground">
                      {frequencyLabel(habit)}
                      {progress.streak.current > 0
                        ? ` · ${progress.streak.current}-day streak`
                        : ""}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </HubSection>
      </div>
      {/* Mounted here, not globally: contracts §7.2's event registry has no
          openNewHabit(), and this plan may not invent one. */}
      <HabitDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </>
  )
}
