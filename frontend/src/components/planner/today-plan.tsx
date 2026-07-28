"use client"

import Link from "next/link"
import {
  ArrowRight,
  CalendarCheck,
  CheckSquare,
  Clock,
  FileText,
  Layers,
  PartyPopper,
  type LucideIcon,
} from "lucide-react"
import { Panel } from "@/components/control/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { ListRow } from "@/components/shared/list-row"
import { useTasks } from "@/hooks/use-tasks"
import { useReviewQueue } from "@/hooks/use-review"
import { useAttendanceSummary } from "@/hooks/use-attendance"
import { useClassSlots, type DayOfWeek } from "@/hooks/use-class-slots"
import { useMarks } from "@/hooks/use-marks"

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

const DAY_KEYS: DayOfWeek[] = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]

/**
 * Today's plan — a client-derived prioritized worklist. No new API: it reads
 * the same hooks the Tasks, Timetable, Marks, Review and Attendance pages
 * already use and folds them into one ranked list. A planner that shows tasks
 * but not the classes and exams they compete with is not a plan of the day.
 */
export function TodayPlan() {
  const { data: tasks, isLoading: tasksLoading } = useTasks()
  const { data: reviewQueue, isLoading: reviewLoading } = useReviewQueue()
  const { data: summary, isLoading: attendanceLoading } = useAttendanceSummary()
  const { data: slots, isLoading: slotsLoading } = useClassSlots()
  const { data: marks, isLoading: marksLoading } = useMarks()

  const isLoading =
    tasksLoading ||
    reviewLoading ||
    attendanceLoading ||
    slotsLoading ||
    marksLoading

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
      rank: overdue ? 0 : 4,
    })
  }

  // Only subjects actually below their requirement, worst first. A subject
  // with no requirement has no recovery target and never belongs here.
  const atRisk = (summary ?? [])
    .filter((s) => s.state === "critical" && s.mustAttend !== null)
    .sort((a, b) => (b.mustAttend as number) - (a.mustAttend as number))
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

  // Assessments — an exam today outranks everything except work already late.
  for (const row of marks?.subjects ?? []) {
    for (const a of row.assessments) {
      const when = a.scheduledAt ?? a.dueAt
      if (!when) continue
      const days = daysUntil(when)
      if (days < 0 || days > 7) continue
      const today = days === 0
      items.push({
        id: `assessment-${a.id}`,
        icon: FileText,
        title: a.title,
        meta: today
          ? `${row.subject.name} · today`
          : `${row.subject.name} · in ${days} day${days === 1 ? "" : "s"}`,
        href: "/marks",
        urgent: today,
        rank: today ? 2 : 6,
      })
    }
  }

  // Today's classes, in the order they happen.
  const todayKey = DAY_KEYS[new Date().getDay()]
  // A 9am class is not actionable at 8pm — showing it inflates "N to clear"
  // and teaches the user the plan lies. HH:MM strings compare lexically.
  const nowHM = new Date().toTimeString().slice(0, 5)
  const todaysClasses = (slots ?? [])
    .filter((s) => s.day === todayKey && s.endTime > nowHM)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
  for (const c of todaysClasses) {
    items.push({
      id: `class-${c.id}`,
      icon: Clock,
      title: c.subject.name,
      meta: `${c.startTime}–${c.endTime}${c.room ? ` · ${c.room}` : ""}`,
      href: "/attendance",
      urgent: false,
      rank: 3,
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
      rank: 5,
    })
  }

  items.sort((a, b) => a.rank - b.rank)

  return (
    <Panel
      title="Today's plan"
      headerRight={
        <span className="text-xs font-medium text-muted-foreground">
          {items.length > 0 ? `${items.length} to clear` : "All clear"}
        </span>
      }
      bodyClassName="p-0"
    >
      {isLoading ? (
        <div className="flex flex-col gap-3 p-4">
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
                      item.urgent ? "font-medium text-destructive" : undefined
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
            No classes, exams, overdue tasks, at-risk subjects or reviews due
            right now.
          </p>
        </div>
      )}
    </Panel>
  )
}
