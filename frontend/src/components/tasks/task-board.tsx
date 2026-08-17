"use client"

import { useState } from "react"
import { Circle } from "lucide-react"
import type { Task, TaskPriority } from "@/features/tasks/hooks/use-tasks"

const COLUMNS: { key: TaskPriority; label: string; dot: string }[] = [
  { key: "HIGH", label: "High", dot: "bg-destructive" },
  { key: "MEDIUM", label: "Medium", dot: "bg-warning" },
  { key: "LOW", label: "Low", dot: "bg-tertiary" },
]

function dueLabel(iso: string | null) {
  if (!iso) return null
  const d = new Date(iso)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const due = new Date(d)
  due.setHours(0, 0, 0, 0)
  const overdue = due < today
  const isToday = due.getTime() === today.getTime()
  const label = isToday
    ? "Today"
    : d.toLocaleDateString(undefined, { month: "short", day: "numeric" })
  return { label, overdue }
}

export function TaskBoard({
  tasks,
  onToggle,
  onEdit,
  onMove,
}: {
  tasks: Task[]
  onToggle: (task: Task) => void
  onEdit: (task: Task) => void
  onMove: (task: Task, priority: TaskPriority) => void
}) {
  const [dragId, setDragId] = useState<string | null>(null)
  const [overCol, setOverCol] = useState<TaskPriority | null>(null)
  const open = tasks.filter((t) => !t.completed)

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {COLUMNS.map((col) => {
        const items = open.filter((t) => t.priority === col.key)
        const isOver = overCol === col.key
        return (
          <div
            key={col.key}
            onDragOver={(e) => {
              e.preventDefault()
              setOverCol(col.key)
            }}
            onDragLeave={() => setOverCol((c) => (c === col.key ? null : c))}
            onDrop={() => {
              const task = open.find((t) => t.id === dragId)
              if (task && task.priority !== col.key) onMove(task, col.key)
              setDragId(null)
              setOverCol(null)
            }}
            className="panel tick-corners relative flex flex-col gap-2 overflow-hidden rounded-md p-3 transition-colors"
            style={
              isOver
                ? {
                    borderColor: "hsl(var(--primary) / 0.6)",
                    boxShadow:
                      "0 0 0 1.5px hsl(var(--primary) / 0.5)",
                  }
                : undefined
            }
          >
            <div className="flex items-center gap-2 border-b border-border px-1 pb-2">
              <span
                className={`h-1.5 w-1.5 shrink-0 rounded-full ${col.dot}`}
              />
              <span className="label-mono flex-1">{col.label}</span>
              <span className="readout text-xs text-muted-foreground">
                {items.length}
              </span>
            </div>

            {items.map((task) => {
              const due = dueLabel(task.dueAt)
              const colIndex = COLUMNS.findIndex((c) => c.key === task.priority)
              return (
                <div
                  key={task.id}
                  draggable
                  onDragStart={() => setDragId(task.id)}
                  onDragEnd={() => setDragId(null)}
                  onClick={() => onEdit(task)}
                  // Changing a task's priority used to require a mouse drag,
                  // which meant keyboard and screen-reader users could not do
                  // it at all. Left/right move between columns; Enter edits.
                  tabIndex={0}
                  aria-label={`${task.title}. Priority ${col.label}. Press Enter to edit, left and right arrows to change priority.`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      onEdit(task)
                      return
                    }
                    const dir =
                      e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
                    if (!dir) return
                    const next = COLUMNS[colIndex + dir]
                    if (!next) return
                    e.preventDefault()
                    onMove(task, next.key)
                  }}
                  className={`pressable group cursor-grab rounded-md border border-border bg-card p-3 transition-colors hover:border-primary/40 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing ${
                    dragId === task.id ? "opacity-50" : ""
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        onToggle(task)
                      }}
                      aria-label="Mark complete"
                      className="mt-0.5 shrink-0 text-muted-foreground transition hover:text-primary"
                    >
                      <Circle className="h-4 w-4" />
                    </button>
                    <p className="text-sm font-medium text-foreground">
                      {task.title}
                    </p>
                  </div>
                  {due ? (
                    <p
                      className={`readout mt-2 pl-6 text-xs ${
                        due.overdue
                          ? "font-semibold text-destructive"
                          : "text-muted-foreground"
                      }`}
                    >
                      {due.label}
                    </p>
                  ) : null}
                </div>
              )
            })}

            {items.length === 0 ? (
              <p className="px-1 py-4 text-center text-xs text-muted-foreground">
                Drop tasks here
              </p>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
