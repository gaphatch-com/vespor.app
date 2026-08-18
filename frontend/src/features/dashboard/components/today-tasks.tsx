"use client"

import Link from "next/link"
import { ArrowRight, CheckSquare } from "lucide-react"
import { toast } from "sonner"
import {
  AnimatePresence,
  listItem,
  motion,
  motionSafe,
  useReducedMotion,
} from "@/lib/motion/motion"
import { Panel } from "@/components/control/panel"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState, ErrorCard } from "@/components/shared/async-states"
import { openNewTask } from "@/components/shared/global-actions-host"
import { useTasks, useUpdateTask, type Task } from "@/features/tasks/hooks/use-tasks"
import { cn } from "@/lib/utils"
import { daysUntil as istDaysUntil } from "@/lib/time/ist-time"

// Calendar-day difference (not a rounded hours delta) so a task due later
// today counts as "due today" and one due tomorrow morning isn't pulled in.
// Absorbed from the retired planner (today-plan.tsx) — its ranking wins.
// Day arithmetic runs through lib/ist-time.ts: Vercel SSRs in UTC while
// browsers run IST, and the two "todays" disagreed at the boundary
// (hydration error #425).
function daysUntil(iso: string): number {
  return istDaysUntil(iso)
}

export function TodayTasks() {
  const { data: tasks, isPending, isError, degraded, refetch } = useTasks()
  const update = useUpdateTask()
  const reduce = useReducedMotion()

  if (isPending) {
    return (
      <Panel title="Tasks" bodyClassName="p-4">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-2/3" />
        </div>
      </Panel>
    )
  }

  if (isError || degraded) {
    return (
      <ErrorCard
        onRetry={() => void refetch()}
        title="Couldn't load your tasks"
      />
    )
  }

  // Overdue first (oldest first), then due today — dueAt ascending is that.
  const ranked = (tasks ?? [])
    .filter((t) => !t.completed && t.dueAt && daysUntil(t.dueAt) <= 0)
    .sort(
      (a, b) =>
        new Date(a.dueAt as string).getTime() -
        new Date(b.dueAt as string).getTime()
    )

  async function onComplete(task: Task) {
    try {
      await update.mutateAsync({ id: task.id, completed: true })
    } catch {
      toast.error("Couldn't update. Try again.")
    }
  }

  if (ranked.length === 0) {
    return (
      <EmptyState
        icon={CheckSquare}
        title="Nothing due today"
        description="Tasks due today or overdue land here. Everything else waits on the Tasks page until its day comes."
        action={{ label: "New task", onClick: () => openNewTask() }}
      />
    )
  }

  return (
    <Panel
      title="Tasks"
      headerRight={
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {ranked.length} due
          </span>
          <Link
            href="/tasks"
            className="text-xs font-medium text-primary hover:underline"
          >
            All tasks
          </Link>
        </div>
      }
      bodyClassName="p-0"
    >
      <ul>
        <AnimatePresence initial={false}>
          {ranked.map((task) => {
            const days = daysUntil(task.dueAt as string)
            const overdue = days < 0
            return (
              <motion.li
                key={task.id}
                {...motionSafe(reduce, {
                  layout: true,
                  variants: listItem,
                  initial: "initial",
                  animate: "animate",
                  exit: "exit",
                })}
                className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0"
              >
                <Checkbox
                  aria-label={`Complete ${task.title}`}
                  checked={false}
                  disabled={update.isPending}
                  onCheckedChange={() => void onComplete(task)}
                />
                {/* No per-task URL exists (dialog-edited on /tasks) — the row
                    body opens the list; the checkbox is the primary action. */}
                <Link
                  href="/tasks"
                  className="min-w-0 flex-1 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="block truncate text-sm font-medium text-foreground">
                    {task.title}
                  </span>
                  <span
                    className={cn(
                      "block text-xs",
                      overdue
                        ? "font-medium text-critical"
                        : "text-muted-foreground"
                    )}
                  >
                    {overdue ? `${Math.abs(days)}d overdue` : "Due today"}
                  </span>
                </Link>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              </motion.li>
            )
          })}
        </AnimatePresence>
      </ul>
    </Panel>
  )
}
