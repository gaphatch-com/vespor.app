"use client"

import Link from "next/link"
import { CheckSquare } from "lucide-react"
import { toast } from "sonner"
import { Checkbox } from "@/components/ui/checkbox"
import { HubSection } from "@/features/study/components/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { openNewTask } from "@/components/shared/global-actions-host"
import { useTasks, useUpdateTask, type Task } from "@/features/tasks/hooks/use-tasks"

const MAX_ROWS = 5

/**
 * Actionable work only: incomplete, dated, and due on or before today.
 * Undated tasks have no urgency claim and live on /tasks.
 *
 * Boundaries are calendar days, not hour offsets — a task due 23:00 tonight is
 * "due today", not "overdue in 8 hours".
 */
function partition(tasks: Task[]) {
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  const endOfToday = new Date()
  endOfToday.setHours(23, 59, 59, 999)

  const overdue: Task[] = []
  const dueToday: Task[] = []

  for (const t of tasks) {
    if (t.completed || !t.dueAt) continue
    const due = new Date(t.dueAt)
    if (due < startOfToday) overdue.push(t)
    else if (due <= endOfToday) dueToday.push(t)
  }

  overdue.sort((a, b) => (a.dueAt ?? "").localeCompare(b.dueAt ?? ""))
  dueToday.sort((a, b) => (a.dueAt ?? "").localeCompare(b.dueAt ?? ""))
  return { overdue, dueToday }
}

function timeLabel(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  })
}

export function TasksSection() {
  const { data: tasks, isPending, isError, degraded, refetch } = useTasks()
  const update = useUpdateTask()

  const { overdue, dueToday } = partition(tasks ?? [])
  const actionable = [...overdue, ...dueToday]
  const rows = actionable.slice(0, MAX_ROWS)
  const more = actionable.length - rows.length
  const overdueIds = new Set(overdue.map((t) => t.id))

  async function complete(id: string) {
    try {
      await update.mutateAsync({ id, completed: true })
    } catch {
      toast.error("Couldn't update. Try again.")
    }
  }

  return (
    <HubSection title="Tasks" href="/tasks" linkLabel="All tasks">
      {isPending ? (
        <PageSkeleton rows={2} />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : actionable.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="Nothing due"
          description="No overdue or due-today work. Add what's next."
          action={{ label: "New task", onClick: () => openNewTask() }}
        />
      ) : (
        <div className="flex flex-col gap-1">
          <ul className="flex flex-col gap-1">
            {rows.map((t) => {
              const isOverdue = overdueIds.has(t.id)
              return (
                <li
                  key={t.id}
                  className="flex items-start gap-3 rounded-lg px-3 py-2"
                >
                  <Checkbox
                    checked={false}
                    onCheckedChange={() => void complete(t.id)}
                    aria-label={`Mark "${t.title}" complete`}
                    className="mt-0.5"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {t.title}
                    </span>
                    {/* Never colour-only: an overdue row says the word too. */}
                    <span
                      className={
                        isOverdue
                          ? "readout block text-xs font-medium text-critical"
                          : "readout block text-xs text-muted-foreground"
                      }
                    >
                      {isOverdue ? "Overdue · " : ""}
                      {t.dueAt ? timeLabel(t.dueAt) : ""}
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>
          {more > 0 ? (
            <Link
              href="/tasks"
              className="rounded-lg px-3 py-2 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              +{more} more
            </Link>
          ) : null}
        </div>
      )}
    </HubSection>
  )
}
