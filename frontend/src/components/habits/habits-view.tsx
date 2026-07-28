"use client"

import { Flame, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Panel } from "@/components/control/panel"
import { HabitItem } from "@/components/habits/habit-item"
import type { Habit } from "@/hooks/use-habits"
import { dateKey, isOutstandingOn } from "@/lib/habit-tracker"

export function HabitsView({
  habits,
  isLoading,
  today,
  onAddClick,
  onToggle,
  onEdit,
  onDelete,
}: {
  habits: Habit[]
  isLoading: boolean
  today: Date
  onAddClick: () => void
  onToggle: (habit: Habit, date: string, done: boolean) => void
  onEdit: (habit: Habit) => void
  onDelete: (habit: Habit) => void
}) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-14 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (habits.length === 0) {
    return (
      <div className="panel flex flex-col items-center gap-3 rounded-xl px-6 py-14 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/[0.08] text-primary">
          <Flame className="h-6 w-6" />
        </span>
        <h3 className="font-display text-lg font-semibold text-foreground">
          Start your first habit
        </h3>
        <p className="max-w-sm text-sm text-muted-foreground">
          Daily, on specific days, or a few times a week — build streaks that
          fit your schedule.
        </p>
        <Button onClick={onAddClick} className="mt-2">
          <Plus className="h-4 w-4" />
          Add habit
        </Button>
      </div>
    )
  }

  const outstandingCount = habits.filter((h) =>
    isOutstandingOn(h, today, new Set(h.logDates))
  ).length
  const todayKey = dateKey(today)

  return (
    <Panel
      title="Habits"
      headerRight={
        <span className="readout text-xs text-muted-foreground">
          {outstandingCount} left today
        </span>
      }
      bodyClassName="flex flex-col gap-1 p-2 pt-3"
    >
      {habits.map((habit) => (
        <HabitItem
          key={habit.id}
          habit={habit}
          today={today}
          onToggle={(done) => onToggle(habit, todayKey, done)}
          onEdit={() => onEdit(habit)}
          onDelete={() => onDelete(habit)}
        />
      ))}
    </Panel>
  )
}
