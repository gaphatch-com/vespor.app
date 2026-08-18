"use client"

import { Flame } from "lucide-react"
import { Panel } from "@/components/control/panel"
import { HabitItem } from "@/features/habits/components/habit-item"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import type { Habit } from "@/features/habits/hooks/use-habits"
import { dateKey, isOutstandingOn } from "@/features/habits/habit-tracker"

export function HabitsView({
  habits,
  isLoading,
  today,
  onAddClick,
  onToggle,
  onEdit,
  onDelete,
  degraded = false,
  onRetry,
}: {
  habits: Habit[]
  isLoading: boolean
  today: Date
  onAddClick: () => void
  onToggle: (habit: Habit, date: string, done: boolean) => void
  onEdit: (habit: Habit) => void
  onDelete: (habit: Habit) => void
  /** Optional, added rather than replacing the controlled signature above:
   *  callers that have the Plan-01 degraded flag can get a real error state. */
  degraded?: boolean
  onRetry?: () => void
}) {
  if (isLoading) {
    return <PageSkeleton rows={3} />
  }

  if (degraded && onRetry) {
    return <ErrorCard onRetry={onRetry} />
  }

  if (habits.length === 0) {
    return (
      <EmptyState
        icon={Flame}
        title="Start your first habit"
        description="Daily, on specific days, or a few times a week — build streaks that fit your schedule."
        action={{ label: "Add habit", onClick: onAddClick }}
      />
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
