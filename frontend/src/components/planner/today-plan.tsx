"use client"

import Link from "next/link"
import {
  ArrowRight,
  CalendarCheck,
  CheckSquare,
  Layers,
  PartyPopper,
  type LucideIcon,
} from "lucide-react"
import { NotchCard } from "@/components/ui/notch-card"
import { Skeleton } from "@/components/ui/skeleton"
import { ListRow } from "@/components/shared/list-row"
import { useTasks } from "@/hooks/use-tasks"
import { useReviewQueue } from "@/hooks/use-review"
import { useAttendanceSummary } from "@/hooks/use-attendance"

type PlanItem = {
  id: string
  icon: LucideIcon
  title: string
  meta: string
  href: string
  urgent: boolean
  /** Sort group — lower sorts first. */
  rank: number
}

// Calendar-day difference (not a rounded hours delta) so a task due later
// today counts as "due today" and one due tomorrow morning isn't pulled in.
function daysUntil(iso: string): number {
  const due = new Date(iso)
  const now = new Date()
  const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate())
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((dueDay.getTime() - today.getTime()) / 86_400_000)
}

/**
 * Today's plan — a client-derived prioritized worklist. No new API: it reads
 * the same hooks the Tasks, Review, and Attendance pages already use and
 * folds them into one ranked list — overdue tasks and at-risk attendance
 * first, then tasks due today, then the SRS review queue.
 */
export function TodayPlan() {
  const { data: tasks, isLoading: tasksLoading } = useTasks()
  const { data: reviewQueue, isLoading: reviewLoading } = useReviewQueue()
  const { data: summary, isLoading: attendanceLoading } =
    useAttendanceSummary()

  const isLoading = tasksLoading || reviewLoading || attendanceLoading

  const items: PlanItem[] = []

  for (const task of tasks ?? []) {
    if (task.completed || !task.dueAt) continue
    const days = daysUntil(task.dueAt)
    if (days > 0) continue
    const overdue = days < 0
    items.push({
      id: `task-${task.id}`,
      icon: CheckSquare,
      title: task.title,
      meta: overdue ? `${Math.abs(days)}d overdue` : "Due today",
      href: "/tasks",
      urgent: overdue,
      rank: overdue ? 0 : 2,
    })
  }

  const atRisk = (summary ?? [])
    .filter((s) => s.total > 0 && !s.isSafe)
    .sort((a, b) => b.mustAttend - a.mustAttend)
  for (const s of atRisk) {
    items.push({
      id: `attendance-${s.subjectId}`,
      icon: CalendarCheck,
      title: `Attend ${s.subjectName}`,
      meta: `Needs ${s.mustAttend} more class${s.mustAttend === 1 ? "" : "es"} to clear ${s.threshold}%`,
      href: "/attendance",
      urgent: true,
      rank: 1,
    })
  }

  const reviewCount = reviewQueue?.length ?? 0
  if (reviewCount > 0) {
    items.push({
      id: "review-queue",
      icon: Layers,
      title: `Review ${reviewCount} due flashcard${reviewCount === 1 ? "" : "s"}`,
      meta: "Spaced repetition due today",
      href: "/review",
      urgent: false,
      rank: 3,
    })
  }

  items.sort((a, b) => a.rank - b.rank)

  return (
    <NotchCard className="warm-shadow p-5">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-secondary">
          Today&apos;s plan
        </h2>
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
          {items.length > 0 ? `${items.length} to clear` : "Clear"}
        </span>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3 pt-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-5/6" />
          <Skeleton className="h-10 w-2/3" />
        </div>
      ) : items.length > 0 ? (
        <div>
          {items.map((item, i) => (
            <Link key={item.id} href={item.href} className="block">
              <ListRow
                index={i + 1}
                leading={
                  <span
                    className={
                      item.urgent
                        ? "flex h-8 w-8 items-center justify-center rounded-md bg-destructive/10 text-destructive"
                        : "flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary"
                    }
                  >
                    <item.icon className="h-4 w-4" />
                  </span>
                }
                title={item.title}
                meta={
                  <span
                    className={
                      item.urgent
                        ? "font-medium text-destructive"
                        : undefined
                    }
                  >
                    {item.meta}
                  </span>
                }
                trailing={
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                }
              />
            </Link>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <PartyPopper className="h-6 w-6 text-tertiary" />
          <p className="text-sm font-medium text-foreground">All clear</p>
          <p className="max-w-xs text-xs text-muted-foreground">
            No overdue tasks, at-risk subjects, or reviews due right now.
          </p>
        </div>
      )}
    </NotchCard>
  )
}
