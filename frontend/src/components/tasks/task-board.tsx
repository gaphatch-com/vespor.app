"use client"

import { useState } from "react"
import { Circle } from "lucide-react"
import type { Task, TaskPriority } from "@/hooks/use-tasks"

const COLUMNS: { key: TaskPriority; label: string; accent: string }[] = [
  { key: "HIGH", label: "High", accent: "bg-destructive" },
  { key: "MEDIUM", label: "Medium", accent: "bg-secondary" },
  { key: "LOW", label: "Low", accent: "bg-muted-foreground" },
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
            className={`flex flex-col gap-2 rounded-xl border bg-background/40 p-3 transition ${
              overCol === col.key ? "border-primary" : "border-border"
            }`}
          >
            <div className="flex items-center gap-2 px-1">
              <span className={`h-2 w-2 rounded-full ${col.accent}`} />
              <span className="text-sm font-medium text-foreground">
                {col.label}
              </span>
              <span className="text-xs text-muted-foreground">
                {items.length}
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
                  className={`group cursor-grab rounded-lg border border-border bg-surface p-3 active:cursor-grabbing ${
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
                      className={`mt-2 pl-6 text-xs ${
                        due.overdue
                          ? "font-medium text-destructive"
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
