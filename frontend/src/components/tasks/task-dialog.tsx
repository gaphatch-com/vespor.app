"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NotchCard } from "@/components/ui/notch-card"
import {
  useCreateTask,
  useUpdateTask,
  type Task,
  type TaskPriority,
} from "@/hooks/use-tasks"
import { useSubjects } from "@/hooks/use-subjects"

const PRIORITIES: TaskPriority[] = ["LOW", "MEDIUM", "HIGH"]
const fieldClass =
  "w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"

function toDateInput(iso: string | null) {
  if (!iso) return ""
  return new Date(iso).toISOString().slice(0, 10)
}

export function TaskDialog({
  open,
  onOpenChange,
  task,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  task?: Task | null
}) {
  const isEdit = Boolean(task)
  const create = useCreateTask()
  const update = useUpdateTask()
  const { data: subjects } = useSubjects()

  const [title, setTitle] = useState("")
  const [details, setDetails] = useState("")
  const [dueAt, setDueAt] = useState("")
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM")
  const [subjectId, setSubjectId] = useState("")

  useEffect(() => {
    if (open) {
      setTitle(task?.title ?? "")
      setDetails(task?.details ?? "")
      setDueAt(toDateInput(task?.dueAt ?? null))
      setPriority(task?.priority ?? "MEDIUM")
      setSubjectId(task?.subjectId ?? "")
    }
  }, [open, task])

  const pending = create.isPending || update.isPending

  async function onSubmit() {
    if (!title.trim()) {
      toast.error("Task title is required")
      return
    }
    const input = {
      title: title.trim(),
      details: details.trim() || null,
      dueAt: dueAt ? new Date(dueAt).toISOString() : null,
      priority,
      subjectId: subjectId || null,
    }
    try {
      if (isEdit && task) {
        await update.mutateAsync({ id: task.id, ...input })
        toast.success("Task updated")
      } else {
        await create.mutateAsync(input)
        toast.success("Task added")
      }
      onOpenChange(false)
    } catch {
      toast.error("Something went wrong. Please try again.")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit task" : "Add task"}</DialogTitle>
        </DialogHeader>

        <NotchCard size="sm" className="bg-surface p-4 shadow-none">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">
                Title
              </label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Submit assignment 2"
                autoFocus
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">
                Details
              </label>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Optional notes…"
                rows={2}
                className={fieldClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">
                  Due date
                </label>
                <input
                  type="date"
                  value={dueAt}
                  onChange={(e) => setDueAt(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-foreground">
                  Subject
                </label>
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className={fieldClass}
                >
                  <option value="">No subject</option>
                  {(subjects ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-medium text-foreground">
                Priority
              </label>
              <div className="flex gap-2">
                {PRIORITIES.map((p) => (
                  <Button
                    key={p}
                    type="button"
                    size="sm"
                    variant={priority === p ? "default" : "secondary"}
                    onClick={() => setPriority(p)}
                  >
                    {p.charAt(0) + p.slice(1).toLowerCase()}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </NotchCard>

        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button onClick={onSubmit} disabled={pending}>
            {pending ? "Saving…" : isEdit ? "Save" : "Add task"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
