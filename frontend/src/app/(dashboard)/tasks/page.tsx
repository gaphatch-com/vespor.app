"use client"

import { useState } from "react"
import { CalendarDays, CheckSquare, Columns3, List, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { TaskItem } from "@/components/tasks/task-item"
import { TaskDialog } from "@/components/tasks/task-dialog"
import { TaskBoard } from "@/components/tasks/task-board"
import { TaskCalendar } from "@/components/tasks/task-calendar"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import {
  useTasks,
  useUpdateTask,
  useDeleteTask,
  type Task,
  type TaskPriority,
} from "@/hooks/use-tasks"

type View = "list" | "board" | "calendar"

const VIEWS: { key: View; label: string; icon: typeof List }[] = [
  { key: "list", label: "List", icon: List },
  { key: "board", label: "Board", icon: Columns3 },
  { key: "calendar", label: "Calendar", icon: CalendarDays },
]

export default function TasksPage() {
  const { data: tasks, isLoading } = useTasks()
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
      className={`mx-auto flex flex-col gap-5 ${
        view === "list" ? "max-w-3xl" : "max-w-5xl"
      }`}
    >
      {/* Boot header */}
      <div className="cr-boot flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-mono text-primary">VESPOR // PLANNER</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">
            Tasks
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Assignments, deadlines, and to-dos.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <StatusLamp
            tone={open.length > 0 ? "warn" : "safe"}
            label={tasks ? `${open.length} OPEN` : "LOADING"}
          />
          <Button onClick={openCreate} className="pressable">
            <Plus className="h-4 w-4" />
            Add task
          </Button>
        </div>
      </div>

      {/* View switcher */}
      <div className="panel tick-corners flex w-fit gap-1 rounded-md p-1">
        {VIEWS.map((v) => {
          const Icon = v.icon
          const active = view === v.key
          return (
            <button
              key={v.key}
              onClick={() => setView(v.key)}
              className={`pressable flex items-center gap-1.5 rounded px-3 py-1.5 text-sm transition-colors ${
                active
                  ? "bg-primary/15 font-medium text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="font-mono text-[11px] font-medium uppercase tracking-wide">
                {v.label}
              </span>
            </button>
          )
        })}
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-md" />
          ))}
        </div>
      ) : allTasks.length > 0 ? (
        view === "board" ? (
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
              title="OPEN"
              headerRight={
                <span className="readout text-xs text-muted-foreground">
                  {String(open.length).padStart(2, "0")}
                </span>
              }
              bodyClassName="flex flex-col gap-2 p-3"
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
                <p className="px-1 py-3 text-sm text-muted-foreground">
                  All done — nice. 🎉
                </p>
              )}
            </Panel>

            {done.length > 0 ? (
              <Panel
                title="COMPLETED"
                headerRight={
                  <span className="readout text-xs text-muted-foreground">
                    {String(done.length).padStart(2, "0")}
                  </span>
                }
                bodyClassName="flex flex-col gap-2 p-3"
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
        )
      ) : (
        <div className="panel tick-corners grid-field cr-boot flex flex-col items-center gap-3 rounded-md px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <CheckSquare className="h-6 w-6" />
          </span>
          <p className="label-mono">NO TASKS YET</p>
          <h3 className="font-display text-lg font-bold text-foreground">
            Add your first deadline
          </h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            Track assignments, deadlines, and to-dos in one queue.
          </p>
          <Button onClick={openCreate} className="pressable mt-2">
            <Plus className="h-4 w-4" />
            Add task
          </Button>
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
