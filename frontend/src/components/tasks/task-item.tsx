"use client"

import { Check, Circle, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { Task } from "@/hooks/use-tasks"

const PRIORITY_TAG: Record<
  Task["priority"],
  { label: string; className: string }
> = {
  HIGH: {
    label: "HIGH",
    className: "border-destructive/40 bg-destructive/10 text-destructive",
  },
  MEDIUM: {
    label: "MED",
    className: "border-warning/40 bg-warning/10 text-warning",
  },
  LOW: {
    label: "LOW",
    className: "border-tertiary/40 bg-tertiary/10 text-tertiary",
  },
}

function formatDue(iso: string | null) {
  if (!iso) return null
  const d = new Date(iso)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const due = new Date(d)
  due.setHours(0, 0, 0, 0)
  const label = d
    .toLocaleDateString(undefined, { month: "short", day: "numeric" })
    .toUpperCase()
  const overdue = due < today
  const isToday = due.getTime() === today.getTime()
  return { label: isToday ? "TODAY" : label, overdue }
}

export function TaskItem({
  task,
  onToggle,
  onEdit,
  onDelete,
}: {
  task: Task
  onToggle: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const due = formatDue(task.dueAt)
  const tag = PRIORITY_TAG[task.priority]

  return (
    <div className="group flex items-center gap-3 border-b border-border px-1 py-2.5 transition-colors last:border-b-0 hover:bg-muted/30">
      <button
        onClick={onToggle}
        aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
        className="pressable shrink-0 text-muted-foreground transition hover:text-primary"
      >
        {task.completed ? (
          <Check className="h-5 w-5 text-tertiary" />
        ) : (
          <Circle className="h-5 w-5" />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <p
          className={`truncate text-sm font-medium ${
            task.completed
              ? "text-muted-foreground line-through"
              : "text-foreground"
          }`}
        >
          {task.title}
        </p>
        {task.details ? (
          <p className="truncate text-xs text-muted-foreground">
            {task.details}
          </p>
        ) : null}
      </div>

      {due ? (
        <span
          className={`readout shrink-0 text-xs ${
            due.overdue && !task.completed
              ? "font-semibold text-destructive"
              : "text-muted-foreground"
          }`}
        >
          {due.label}
        </span>
      ) : null}

      <span
        className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest ${tag.className}`}
      >
        {tag.label}
      </span>

      <div className="flex shrink-0 gap-1 opacity-0 transition group-hover:opacity-100">
        <Button
          variant="ghost"
          size="icon"
          onClick={onEdit}
          aria-label="Edit task"
          className="pressable"
        >
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={onDelete}
          aria-label="Delete task"
          className="pressable"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
