"use client"

import { useState } from "react"
import { Circle } from "lucide-react"
import type { Task, TaskPriority } from "@/hooks/use-tasks"

const COLUMNS: { key: TaskPriority; label: string; dot: string }[] = [
  { key: "HIGH", label: "HIGH", dot: "bg-destructive" },
  { key: "MEDIUM", label: "MEDIUM", dot: "bg-warning" },
  { key: "LOW", label: "LOW", dot: "bg-tertiary" },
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
    ? "TODAY"
    : d
        .toLocaleDateString(undefined, { month: "short", day: "numeric" })
        .toUpperCase()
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
                      "inset 0 1px 0 hsl(0 0% 100% / 0.05), 0 0 0 1px hsl(var(--primary) / 0.4), 0 0 20px -2px hsl(var(--primary) / 0.5)",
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
                {String(items.length).padStart(2, "0")}
              </span>
            </div>

            {items.map((task) => {
              const due = dueLabel(task.dueAt)
              return (
                <div
                  key={task.id}
                  draggable
                  onDragStart={() => setDragId(task.id)}
                  onDragEnd={() => setDragId(null)}
                  onClick={() => onEdit(task)}
                  className={`pressable group cursor-grab rounded-md border border-border bg-card p-3 transition-colors hover:border-primary/40 active:cursor-grabbing ${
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
              <p className="label-mono px-1 py-4 text-center">
                DROP TASKS HERE
              </p>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
