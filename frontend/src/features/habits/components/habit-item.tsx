"use client"

import { Check, Circle, Flame, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Habit } from "@/features/habits/hooks/use-habits"
import {
  computeProgress,
  dateKey,
  frequencyLabel,
  isScheduledOn,
  startOfWeek,
} from "@/features/habits/habit-tracker"

export function HabitItem({
  habit,
  today,
  onToggle,
  onEdit,
  onDelete,
}: {
  habit: Habit
  today: Date
  onToggle: (done: boolean) => void
  onEdit: () => void
  onDelete: () => void
}) {
  const loggedDateKeys = new Set(habit.logDates)
  const progress = computeProgress(habit, loggedDateKeys, today)
  const weekStart = startOfWeek(today)
  const todayKey = dateKey(today)

  const days = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(weekStart)
    d.setDate(d.getDate() + i)
    const key = dateKey(d)
    return {
      key,
      scheduled: isScheduledOn(habit, d),
      done: loggedDateKeys.has(key),
      isToday: key === todayKey,
      isFuture: d.getTime() > today.getTime(),
    }
  })

  return (
    <div className="group flex items-center gap-3 border-b border-border px-1 py-2.5 transition-colors last:border-b-0 hover:bg-muted/30">
      <button
        onClick={() => onToggle(!progress.doneToday)}
        aria-label={
          progress.doneToday ? "Mark not done today" : "Mark done today"
        }
        className="pressable shrink-0 text-muted-foreground transition hover:text-primary"
      >
        {progress.doneToday ? (
          <Check className="h-5 w-5 text-tertiary" />
        ) : (
          <Circle className="h-5 w-5" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">
          {habit.icon ? `${habit.icon} ` : ""}
          {habit.title}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {frequencyLabel(habit)}
          {habit.frequencyType === "TIMES_PER_WEEK"
            ? ` · ${progress.weeklyCount}/${progress.weeklyTarget} this week`
            : ""}
        </p>
      </div>

      <div
        className="hidden shrink-0 items-center gap-1 sm:flex"
        aria-hidden="true"
      >
        {days.map((d) => (
          <span
            key={d.key}
            title={d.key}
            className={`h-2 w-2 rounded-full ${
              !d.scheduled || d.isFuture
                ? "bg-muted"
                : d.done
                  ? "bg-tertiary"
                  : d.isToday
                    ? "bg-primary/40"
                    : "bg-destructive/30"
            }`}
          />
        ))}
      </div>

      {progress.streak.current > 0 ? (
        <span className="readout flex shrink-0 items-center gap-1 rounded-full bg-warning/10 px-2 py-0.5 text-[11px] font-medium text-warning">
          <Flame className="h-3 w-3" />
          {progress.streak.current}
        </span>
      ) : null}

      <div className="flex shrink-0 gap-1 transition group-focus-within:opacity-100 group-hover:opacity-100 sm:opacity-0">
        <Button
          variant="ghost"
          size="icon"
          onClick={onEdit}
          aria-label="Edit habit"
          className="pressable"
        >
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          aria-label="Delete habit"
          className="pressable"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
