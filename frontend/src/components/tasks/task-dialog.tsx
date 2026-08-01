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
import { DatePicker } from "@/components/ui/date-picker"
import { Panel } from "@/components/control/panel"
import {
  useCreateTask,
  useUpdateTask,
  type Task,
  type TaskPriority,
} from "@/hooks/use-tasks"
import { DegradedNote } from "@/components/shared/async-states"
import { useSubjects } from "@/hooks/use-subjects"

const PRIORITIES: TaskPriority[] = ["LOW", "MEDIUM", "HIGH"]
const PRIORITY_TONE: Record<TaskPriority, string> = {
  LOW: "--tertiary",
  MEDIUM: "--warning",
  HIGH: "--destructive",
}
const fieldClass =
  "w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"

function toDateInput(iso: string | null) {
  if (!iso) return ""
  return new Date(iso).toISOString().slice(0, 10)
}

/**
 * `dueAt` state stays the "YYYY-MM-DD" string it has always been, so the value
 * this dialog persists is byte-identical to before the DatePicker swap. These
 * two helpers only bridge to the picker's `Date`, and they read/write LOCAL
 * date parts — going through `toISOString()` here would highlight the wrong day
 * for anyone behind UTC.
 */
function parseDateInput(value: string): Date | undefined {
  if (!value) return undefined
  const [y, m, d] = value.split("-").map(Number)
  if (!y || !m || !d) return undefined
  return new Date(y, m - 1, d)
}

function formatDateInput(date: Date | undefined): string {
  if (!date) return ""
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, "0")
  const d = String(date.getDate()).padStart(2, "0")
  return `${y}-${m}-${d}`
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
  const {
    data: subjects,
    isError: subjectsError,
    degraded: subjectsDegraded,
    refetch: refetchSubjects,
  } = useSubjects()
  const subjectsFailed = subjectsError || subjectsDegraded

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

        <Panel bodyClassName="p-4">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="label-mono">Title</label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Submit assignment 2"
                autoFocus
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="label-mono">Details</label>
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
                <label className="label-mono" htmlFor="task-due-date">
                  Due date
                </label>
                {/* Nullable by design: clearing the picker clears the date. */}
                <DatePicker
                  id="task-due-date"
                  value={parseDateInput(dueAt)}
                  onChange={(d) => setDueAt(formatDateInput(d))}
                  placeholder="No due date"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label-mono">Subject</label>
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
                {subjectsFailed ? (
                  <DegradedNote onRetry={() => void refetchSubjects()}>
                    Couldn&apos;t load your subjects.
                  </DegradedNote>
                ) : null}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="label-mono">Priority</label>
              <div className="flex gap-2">
                {PRIORITIES.map((p) => {
                  const active = priority === p
                  const tone = PRIORITY_TONE[p]
                  return (
                    <Button
                      key={p}
                      type="button"
                      size="sm"
                      variant={active ? "default" : "secondary"}
                      onClick={() => setPriority(p)}
                      className="pressable text-xs"
                      style={
                        active
                          ? {
                              backgroundColor: `hsl(var(${tone}) / 0.12)`,
                              color: `hsl(var(${tone}))`,
                            }
                          : undefined
                      }
                    >
                      {p.charAt(0) + p.slice(1).toLowerCase()}
                    </Button>
                  )
                })}
              </div>
            </div>
          </div>
        </Panel>

        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={pending}
            className="pressable"
          >
            Cancel
          </Button>
          <Button onClick={onSubmit} disabled={pending} className="pressable">
            {pending ? "Saving…" : isEdit ? "Save" : "Add task"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
