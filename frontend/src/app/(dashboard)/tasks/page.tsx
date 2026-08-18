"use client"

import { useState } from "react"
import Link from "next/link"
import { CalendarDays, CheckSquare, Columns3, Flame, List, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { TaskItem } from "@/features/tasks/components/task-item"
import { TaskDialog } from "@/features/tasks/components/task-dialog"
import { TaskBoard } from "@/features/tasks/components/task-board"
import { TaskCalendar } from "@/features/tasks/components/task-calendar"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import {
  useTasks,
  useUpdateTask,
  useDeleteTask,
  type Task,
  type TaskPriority,
} from "@/features/tasks/hooks/use-tasks"

type View = "list" | "board" | "calendar"

// Habits used to be a fourth tab here. They are a first-class section on the
// Life hub now — see the link below the toggle strip.
const VIEWS: { key: View; label: string; icon: typeof List }[] = [
  { key: "list", label: "List", icon: List },
  { key: "board", label: "Board", icon: Columns3 },
  { key: "calendar", label: "Calendar", icon: CalendarDays },
]

export default function TasksPage() {
  const { data: tasks, isPending, isError, degraded, refetch } = useTasks()
  const update = useUpdateTask()
  const del = useDeleteTask()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)
  const [view, setView] = useState<View>("list")

  function openCreate() {
    setEditing(null)
    setDialogOpen(true)
  }

  function openEdit(task: Task) {
    setEditing(task)
    setDialogOpen(true)
  }

  async function onToggle(task: Task) {
    try {
      await update.mutateAsync({ id: task.id, completed: !task.completed })
    } catch {
      toast.error("Couldn't update. Try again.")
    }
  }

  async function onDelete(task: Task) {
    try {
      await del.mutateAsync(task.id)
      toast.success("Task deleted")
    } catch {
      toast.error("Couldn't delete. Try again.")
    }
  }

  async function onMove(task: Task, priority: TaskPriority) {
    try {
      await update.mutateAsync({ id: task.id, priority })
    } catch {
      toast.error("Couldn't move. Try again.")
    }
  }

  const allTasks = tasks ?? []
  const open = allTasks.filter((t) => !t.completed)
  const done = allTasks.filter((t) => t.completed)

  return (
    <div
      className={`mx-auto flex flex-col gap-6 ${
        view === "list" ? "max-w-3xl" : "max-w-5xl"
      }`}
    >
      <PageHeader
        title="Tasks"
        accent="in order"
        subtitle={
          tasks
            ? `${open.length} open assignment${open.length === 1 ? "" : "s"}.`
            : "Assignments, deadlines, and to-dos."
        }
        actions={
          <Button onClick={openCreate} size="sm">
            <Plus className="h-4 w-4" />
            Add task
          </Button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="panel flex w-fit gap-1 rounded-lg p-1">
          {VIEWS.map((v) => {
            const Icon = v.icon
            const active = view === v.key
            return (
              <button
                key={v.key}
                onClick={() => setView(v.key)}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors duration-150 ${
                  active
                    ? "bg-primary/10 font-medium text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {v.label}
              </button>
            )
          })}
        </div>

        {/* Where the Habits tab used to be. Students who learned that tab must
            land somewhere real, not conclude the feature was removed. */}
        <Link
          href="/life?view=habits"
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Flame className="h-4 w-4" />
          Habits moved to Life
        </Link>
      </div>

      {isPending ? (
        <PageSkeleton rows={4} />
      ) : isError || degraded ? (
        // Without this branch a failed fetch rendered "Add your first deadline",
        // telling a student with 40 tasks that they had none.
        <ErrorCard onRetry={() => void refetch()} />
      ) : allTasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="Add your first deadline"
          description="Track assignments, deadlines, and to-dos in one queue."
          action={{ label: "Add task", onClick: openCreate }}
        />
      ) : view === "board" ? (
        <TaskBoard
          tasks={allTasks}
          onToggle={onToggle}
          onEdit={openEdit}
          onMove={onMove}
        />
      ) : view === "calendar" ? (
        <TaskCalendar tasks={allTasks} onEdit={openEdit} />
      ) : (
        <div className="flex flex-col gap-4">
          <Panel
            title="Open"
            headerRight={
              <span className="readout text-xs text-muted-foreground">
                {open.length}
              </span>
            }
            bodyClassName="flex flex-col gap-1 p-2 pt-3"
          >
            {open.length > 0 ? (
              open.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onToggle={() => onToggle(task)}
                  onEdit={() => openEdit(task)}
                  onDelete={() => onDelete(task)}
                />
              ))
            ) : (
              <p className="px-3 py-3 text-sm text-muted-foreground">
                All done — nice work.
              </p>
            )}
          </Panel>

          {done.length > 0 ? (
            <Panel
              title="Completed"
              headerRight={
                <span className="readout text-xs text-muted-foreground">
                  {done.length}
                </span>
              }
              bodyClassName="flex flex-col gap-1 p-2 pt-3"
            >
              {done.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onToggle={() => onToggle(task)}
                  onEdit={() => openEdit(task)}
                  onDelete={() => onDelete(task)}
                />
              ))}
            </Panel>
          ) : null}
        </div>
      )}

      <TaskDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        task={editing}
      />
    </div>
  )
}
