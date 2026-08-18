"use client"

import { useMemo, useState } from "react"
import { Flame } from "lucide-react"
import { toast } from "sonner"
import { HubSection } from "@/features/study/components/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { HabitDialog } from "@/features/habits/components/habit-dialog"
import { HabitItem } from "@/features/habits/components/habit-item"
import {
  useDeleteHabit,
  useHabits,
  useToggleHabitLog,
  type Habit,
} from "@/features/habits/hooks/use-habits"
import { computeProgress, dateKey } from "@/features/habits/habit-tracker"

/**
 * Habits on the Life hub. Two densities, per contracts §8's "scrolls to /
 * expands" wording:
 *
 *   default        — today's habits only, the hub overview
 *   ?view=habits   — every active habit, which is the editable habits surface
 *                    now that the old /tasks tab is gone
 */
export function HabitsSection({ expanded = false }: { expanded?: boolean }) {
  const { data, isPending, isError, degraded, refetch } = useHabits()
  const toggle = useToggleHabitLog()
  const del = useDeleteHabit()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Habit | null>(null)

  // One `today` per render pass, so every row agrees on the date even if the
  // render straddles midnight.
  const today = useMemo(() => new Date(), [])
  const todayKey = dateKey(today)

  const active = (data ?? []).filter((h) => !h.archived)
  // Cadence and streaks come from habit-tracker.ts — nothing here filters
  // logDates or counts a streak by hand.
  const rows = expanded
    ? active
    : active.filter((h) => {
        const p = computeProgress(h, new Set(h.logDates), today)
        return p.outstandingToday || p.doneToday
      })

  function openCreate() {
    setEditing(null)
    setDialogOpen(true)
  }

  function openEdit(habit: Habit) {
    setEditing(habit)
    setDialogOpen(true)
  }

  // The toggle is optimistic in the hook, so the rollback has already happened
  // by the time we land in catch — the only job here is surfacing the failure.
  async function onToggle(habit: Habit, done: boolean) {
    try {
      // Local date key, never an ISO timestamp: a student toggling at 00:30 IST
      // must log today local, not yesterday UTC.
      await toggle.mutateAsync({ habitId: habit.id, date: todayKey, done })
    } catch {
      toast.error("Couldn't update. Try again.")
    }
  }

  async function onDelete(habit: Habit) {
    try {
      await del.mutateAsync(habit.id)
      toast.success("Habit deleted")
    } catch {
      toast.error("Couldn't delete. Try again.")
    }
  }

  return (
    <>
      {/* id="habits" is a cross-plan anchor: nav.ts's secondary destination and
          /tasks' habits link both point at /life?view=habits. It sits on a
          wrapper because HubSection takes no id — scroll-mt clears the topbar. */}
      <div
        id="habits"
        className={`flex scroll-mt-24 ${expanded ? "md:col-span-2" : ""}`}
      >
        <HubSection
          title={expanded ? "All habits" : "Habits"}
          href={expanded ? "/life" : "/life?view=habits"}
          linkLabel={expanded ? "Back to overview" : "All habits"}
          className="w-full"
          headerRight={
            rows.length > 0 ? (
              <span className="readout text-xs text-muted-foreground">
                {rows.length}
              </span>
            ) : undefined
          }
        >
          {isPending ? (
            <PageSkeleton rows={2} />
          ) : isError || degraded ? (
            <ErrorCard onRetry={() => void refetch()} />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={Flame}
              title={expanded ? "Start your first habit" : "No habits today"}
              description={
                expanded
                  ? "Daily, on specific days, or a few times a week — build streaks that fit your schedule."
                  : "Nothing due today. Build a streak — revision, sleep, gym, whatever sticks."
              }
              action={{ label: "New habit", onClick: openCreate }}
            />
          ) : (
            <div className="flex flex-col">
              {rows.map((habit) => (
                <HabitItem
                  key={habit.id}
                  habit={habit}
                  today={today}
                  onToggle={(done) => void onToggle(habit, done)}
                  onEdit={() => openEdit(habit)}
                  onDelete={() => void onDelete(habit)}
                />
              ))}
            </div>
          )}
        </HubSection>
      </div>
      {/* Mounted here, not globally: contracts §7.2's event registry has no
          openNewHabit(), and this plan may not invent one. */}
      <HabitDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        habit={editing}
      />
    </>
  )
}
