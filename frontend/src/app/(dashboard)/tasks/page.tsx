"use client"

import { useState } from "react"
import { CheckSquare, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { TaskItem } from "@/components/tasks/task-item"
import { TaskDialog } from "@/components/tasks/task-dialog"
import {
  useTasks,
  useUpdateTask,
  useDeleteTask,
  type Task,
} from "@/hooks/use-tasks"

export default function TasksPage() {
  const { data: tasks, isLoading } = useTasks()
  const update = useUpdateTask()
  const del = useDeleteTask()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Task | null>(null)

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

  const open = (tasks ?? []).filter((t) => !t.completed)
  const done = (tasks ?? []).filter((t) => t.completed)

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
            Tasks
          </h1>
          <p className="text-sm text-muted-foreground">
            Assignments, deadlines, and to-dos.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add task
        </Button>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : tasks && tasks.length > 0 ? (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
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
              <p className="text-sm text-muted-foreground">
                All done — nice. 🎉
              </p>
            )}
          </div>

          {done.length > 0 ? (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Completed ({done.length})
              </p>
              {done.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onToggle={() => onToggle(task)}
                  onEdit={() => openEdit(task)}
                  onDelete={() => onDelete(task)}
                />
              ))}
            </div>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <CheckSquare className="h-6 w-6 text-muted-foreground" />
          </span>
          <div>
            <p className="font-medium text-foreground">No tasks yet</p>
            <p className="text-sm text-muted-foreground">
              Add your first deadline or to-do.
            </p>
          </div>
          <Button onClick={openCreate}>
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
