"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Task } from "@/hooks/use-tasks"

const PRIORITY_DOT: Record<Task["priority"], string> = {
  HIGH: "bg-destructive",
  MEDIUM: "bg-warning",
  LOW: "bg-tertiary",
}
const WEEKDAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"]

function ymd(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
}

export function TaskCalendar({
  tasks,
  onEdit,
}: {
  tasks: Task[]
  onEdit: (task: Task) => void
}) {
  const [month, setMonth] = useState(() => {
    const d = new Date()
    return new Date(d.getFullYear(), d.getMonth(), 1)
  })

  // Bucket tasks with a due date by day-key.
  const byDay = new Map<string, Task[]>()
  for (const t of tasks) {
    if (!t.dueAt) continue
    const key = ymd(new Date(t.dueAt))
    const arr = byDay.get(key) ?? []
    arr.push(t)
    byDay.set(key, arr)
  }
  const unscheduled = tasks.filter((t) => !t.dueAt && !t.completed)

  const first = new Date(month.getFullYear(), month.getMonth(), 1)
  const startOffset = first.getDay()
  const daysInMonth = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0
  ).getDate()
  const todayKey = ymd(new Date())

  const cells: (Date | null)[] = []
  for (let i = 0; i < startOffset; i++) cells.push(null)
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(new Date(month.getFullYear(), month.getMonth(), day))
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Month nav */}
      <div className="panel tick-corners flex items-center justify-between rounded-md px-4 py-2.5">
        <div>
          <p className="label-mono">MONTH VIEW</p>
          <h2 className="font-display text-lg font-bold text-foreground">
            {month.toLocaleDateString(undefined, {
              month: "long",
              year: "numeric",
            })}
          </h2>
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Previous month"
            className="pressable"
            onClick={() =>
              setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))
            }
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Next month"
            className="pressable"
            onClick={() =>
              setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))
            }
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {WEEKDAYS.map((w) => (
          <div key={w} className="label-mono pb-1 text-center">
            {w}
          </div>
        ))}
        {cells.map((date, i) => {
          if (!date) return <div key={`e${i}`} className="min-h-20" />
          const key = ymd(date)
          const dayTasks = byDay.get(key) ?? []
          const isToday = key === todayKey
          return (
            <div
              key={key}
              className={`flex min-h-20 flex-col gap-1 rounded-md border p-1.5 transition-colors ${
                isToday
                  ? "glow-primary border-primary bg-primary/5"
                  : "border-border bg-card/40"
              }`}
            >
              <span
                className={`readout text-xs ${
                  isToday ? "font-bold text-primary" : "text-muted-foreground"
                }`}
              >
                {String(date.getDate()).padStart(2, "0")}
              </span>
              {dayTasks.slice(0, 3).map((t) => (
                <button
                  key={t.id}
                  onClick={() => onEdit(t)}
                  title={t.title}
                  className={`pressable flex items-center gap-1 truncate rounded px-1 py-0.5 text-left text-[11px] ${
                    t.completed
                      ? "text-muted-foreground line-through"
                      : "text-foreground hover:bg-muted"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${PRIORITY_DOT[t.priority]}`}
                  />
                  <span className="truncate">{t.title}</span>
                </button>
              ))}
              {dayTasks.length > 3 ? (
                <span className="readout px-1 text-[10px] text-muted-foreground">
                  +{dayTasks.length - 3}
                </span>
              ) : null}
            </div>
          )
        })}
      </div>

      {/* Unscheduled */}
      {unscheduled.length > 0 ? (
        <div className="panel tick-corners flex flex-col gap-2 rounded-md p-3">
          <p className="label-mono">
            NO DUE DATE — {String(unscheduled.length).padStart(2, "0")}
          </p>
          <div className="flex flex-wrap gap-2">
            {unscheduled.map((t) => (
              <button
                key={t.id}
                onClick={() => onEdit(t)}
                className="pressable flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-xs text-foreground hover:border-primary/40"
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${PRIORITY_DOT[t.priority]}`}
                />
                {t.title}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
