"use client"

import Link from "next/link"
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  MessageSquare,
  FileText,
  BookOpen,
} from "lucide-react"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { Gauge } from "@/components/control/gauge"
import { type LampTone } from "@/components/control/status-lamp"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { MasteryRing } from "@/components/shared/mastery-ring"
import { StudyHeatmap } from "@/components/dashboard/study-heatmap"
import { useSubjects } from "@/hooks/use-subjects"
import { useTasks } from "@/hooks/use-tasks"
import { useUser } from "@/hooks/use-user"
import { useAttendanceSummary } from "@/hooks/use-attendance"
import { useClassSlots, type DayOfWeek } from "@/hooks/use-class-slots"

// JS getDay() order, so today's key is a direct index.
const DAY_KEYS: DayOfWeek[] = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]

function dueLabel(iso: string): { text: string; overdue: boolean } {
  const due = new Date(iso)
  const now = new Date()
  const days = Math.round((due.getTime() - now.getTime()) / 86_400_000)
  if (days < 0) return { text: `${Math.abs(days)}d overdue`, overdue: true }
  if (days === 0) return { text: "Due today", overdue: false }
  if (days === 1) return { text: "Due tomorrow", overdue: false }
  return { text: `In ${days} days`, overdue: false }
}

export default function DashboardPage() {
  const { data: user } = useUser()
  const { data: subjects, isLoading: subjectsLoading } = useSubjects()
  const { data: tasks, isLoading: tasksLoading } = useTasks()
  const { data: summary, isLoading: attendanceLoading } = useAttendanceSummary()
  const { data: slots, isLoading: slotsLoading } = useClassSlots()

  const subjectList = subjects ?? []
  const subjectById = new Map(subjectList.map((s) => [s.id, s]))

  // ── Stats ───────────────────────────────────────────────────────
  const allTasks = tasks ?? []
  const openTasks = allTasks.filter((t) => !t.completed)
  const avgMastery = subjectList.length
    ? Math.round(
        subjectList.reduce((sum, s) => sum + (s.masteryScore ?? 0), 0) /
          subjectList.length
      )
    : 0
  const streak = user?.streak ?? 0

  // Each stat deep-links to the surface it summarizes — a number you cannot
  // act on is trivia, not a dashboard.
  const stats = [
    {
      label: "Subjects",
      value: subjects ? String(subjectList.length) : "—",
      href: "/subjects",
    },
    {
      label: "Open tasks",
      value: tasks ? String(openTasks.length) : "—",
      href: "/tasks",
    },
    { label: "Day streak", value: user ? String(streak) : "—", href: "/focus" },
    {
      label: "Avg. mastery",
      value: subjectList.length ? `${avgMastery}%` : "—",
      href: "/subjects",
    },
  ]

  // ── The verdict (signature) ─────────────────────────────────────
  const rows = summary ?? []
  const withData = rows.filter((s) => s.total > 0)
  const hasData = withData.length > 0
  const totalClasses = withData.reduce((a, s) => a + s.total, 0)
  const totalAttended = withData.reduce((a, s) => a + s.attended, 0)
  const overallPct = totalClasses
    ? Math.round((totalAttended / totalClasses) * 100)
    : 0
  const atRisk = withData.filter((s) => s.state === "critical")
  const allSafe = hasData && atRisk.length === 0
  // "Tightest" only means something where a requirement exists — a subject with
  // no attendance rule has no margin to be close to.
  const tightest = withData
    .filter((s) => s.state !== "critical" && s.canBunk !== null)
    .sort((a, b) => (a.canBunk as number) - (b.canBunk as number))[0]
  const worst = [...atRisk].sort(
    (a, b) => (b.mustAttend ?? 0) - (a.mustAttend ?? 0)
  )[0]

  const verdictTone: LampTone = !hasData ? "idle" : allSafe ? "safe" : "danger"
  const verdictStatus = !hasData
    ? "No data yet"
    : allSafe
      ? "Safe to bunk"
      : "Attendance at risk"

  let verdictTitle: string
  let verdictBody: string
  if (!hasData) {
    verdictTitle = "No attendance logged yet"
    verdictBody =
      "Mark your first class to unlock the bunk calculator and your safe-to-skip count."
  } else if (allSafe) {
    verdictTitle = "You're safe to bunk"
    verdictBody = tightest
      ? `Tightest is ${tightest.subjectName} — you can skip ${tightest.canBunk} more and stay above ${tightest.threshold}%.`
      : "Every subject is above its attendance line."
  } else {
    verdictTitle = "Attend more classes"
    verdictBody = worst
      ? `${atRisk.length} subject${atRisk.length > 1 ? "s" : ""} below the line — ${worst.subjectName} needs ${worst.mustAttend} more.`
      : "Some subjects are below their attendance line."
  }

  // ── Today's agenda ──────────────────────────────────────────────
  const agenda = [...openTasks]
    .filter((t) => t.dueAt)
    .sort((a, b) => new Date(a.dueAt!).getTime() - new Date(b.dueAt!).getTime())
    .slice(0, 5)

  // ── Today's classes ─────────────────────────────────────────────
  const todayKey = DAY_KEYS[new Date().getDay()]
  const todaysClasses = (slots ?? [])
    .filter((s) => s.day === todayKey)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))

  const topSubjects = subjectList.slice(0, 6)
  const summaryBySubject = new Map(rows.map((s) => [s.subjectId, s]))

  const greeting = user?.name
    ? `Good to see you, ${user.name.split(" ")[0]}`
    : "Good to see you"

  return (
    <div className="cr-boot mx-auto flex max-w-5xl flex-col gap-6">
      {/* Header — the eyebrow is today's date: the dashboard is "today", so
          say which today, and the greeting stops needing to. */}
      <PageHeader
        eyebrow={new Date().toLocaleDateString("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
        })}
        title={greeting}
        subtitle="Here's where your semester stands today."
        action={
          <Button asChild size="sm">
            <Link href="/attendance">
              <CalendarCheck className="h-4 w-4" /> Mark attendance
            </Link>
          </Button>
        }
      />

      {/* Stats — tiles are links; a number you cannot act on is trivia. */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="panel rounded-xl px-4 py-3.5 transition-colors duration-150 hover:border-primary/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <p className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted-foreground/80">
              {s.label}
            </p>
            <p className="readout mt-1 font-display text-2xl font-semibold tracking-tight text-foreground">
              {s.value}
            </p>
          </Link>
        ))}
      </div>

      {/* Verdict — the one hero */}
      <Panel className="relative" bodyClassName="p-6 sm:p-8">
        <div
          aria-hidden
          className="ember-glow pointer-events-none absolute inset-0"
        />
        {attendanceLoading ? (
          /* One skeleton for the WHOLE hero: skeletoning only the gauge left
             the copy column rendering the empty-state text during load — a
             false "No attendance logged yet" flash on every visit. */
          <div className="relative grid items-center gap-8 md:grid-cols-[auto_1fr]">
            <Skeleton className="mx-auto h-[220px] w-[220px] rounded-full" />
            <div className="flex flex-col items-center gap-2 md:items-start">
              <Skeleton className="h-6 w-56" />
              <Skeleton className="h-4 w-72" />
              <Skeleton className="mt-3 h-8 w-40" />
            </div>
          </div>
        ) : (
          <div className="relative grid items-center gap-8 md:grid-cols-[auto_1fr]">
            <div className="mx-auto">
              <Gauge
                value={overallPct}
                hasData={hasData}
                caption="Overall attendance"
                statusLabel={verdictStatus}
                tone={verdictTone}
              />
            </div>
            <div className="min-w-0 text-center md:text-left">
              <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
                {verdictTitle}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground md:mx-0">
                {verdictBody}
              </p>
              {atRisk.length > 0 ? (
                <div className="mt-4 flex flex-wrap justify-center gap-1.5 md:justify-start">
                  {atRisk.slice(0, 4).map((s) => (
                    <span
                      key={s.subjectId}
                      className="rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive"
                    >
                      {s.subjectName} · attend {s.mustAttend} more
                    </span>
                  ))}
                </div>
              ) : null}
              <Button asChild variant="secondary" size="sm" className="mt-5">
                <Link href="/attendance">
                  Open attendance <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        )}
      </Panel>

      {/* Today's classes — the schedule the agenda below competes with */}
      <Panel
        title="Today's classes"
        headerRight={
          <Link
            href="/timetable"
            className="text-xs font-medium text-primary hover:underline"
          >
            Timetable
          </Link>
        }
        bodyClassName="p-2 pt-3"
      >
        {slotsLoading ? (
          <div className="flex flex-col gap-3 p-3">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-2/3" />
          </div>
        ) : todaysClasses.length > 0 ? (
          <ul>
            {todaysClasses.map((c) => (
              <li
                key={c.id}
                className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150 hover:bg-muted/60"
              >
                {/* Appending "1a" only works on hex — on the hsl() fallback it
                    produced invalid CSS and a transparent tile. Branch instead. */}
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md"
                  style={
                    c.subject.color
                      ? {
                          backgroundColor: `${c.subject.color}1a`,
                          color: c.subject.color,
                        }
                      : {
                          backgroundColor: "hsl(var(--primary) / 0.1)",
                          color: "hsl(var(--primary))",
                        }
                  }
                >
                  <Clock className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-foreground">
                    {c.subject.name}
                  </span>
                  {c.room ? (
                    <span className="text-xs text-muted-foreground">
                      {c.room}
                    </span>
                  ) : null}
                </span>
                <span className="readout text-xs text-muted-foreground">
                  {c.startTime}–{c.endTime}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-3 py-8 text-center text-sm text-muted-foreground">
            No classes today. Add your timetable to see them here.
          </p>
        )}
      </Panel>

      {/* Agenda + subjects */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title="Today's agenda"
          className="lg:col-span-2"
          headerRight={
            <Link
              href="/tasks"
              className="text-xs font-medium text-primary hover:underline"
            >
              All tasks
            </Link>
          }
          bodyClassName="p-2 pt-3"
        >
          {tasksLoading ? (
            <div className="flex flex-col gap-2 p-3">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-5/6" />
              <Skeleton className="h-9 w-2/3" />
            </div>
          ) : agenda.length > 0 ? (
            <ul>
              {agenda.map((task) => {
                const due = dueLabel(task.dueAt!)
                const subj = task.subjectId
                  ? subjectById.get(task.subjectId)
                  : null
                return (
                  <li
                    key={task.id}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors duration-150 hover:bg-muted/60"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {task.title}
                      </span>
                      {subj ? (
                        <span className="text-xs text-muted-foreground">
                          {subj.name}
                        </span>
                      ) : null}
                    </span>
                    <span
                      className={
                        due.overdue
                          ? "readout text-xs font-medium text-destructive"
                          : "readout text-xs text-muted-foreground"
                      }
                    >
                      {due.text}
                    </span>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="px-3 py-10 text-center text-sm text-muted-foreground">
              Nothing due. Add a task to see it here.
            </p>
          )}
        </Panel>

        <Panel
          title="Subjects"
          headerRight={
            <Link
              href="/subjects"
              className="text-xs font-medium text-primary hover:underline"
            >
              All
            </Link>
          }
          bodyClassName="p-2 pt-3"
        >
          {subjectsLoading ? (
            <div className="flex flex-col gap-3 p-3">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-5/6" />
              <Skeleton className="h-8 w-2/3" />
            </div>
          ) : topSubjects.length > 0 ? (
            <ul>
              {/* Two different metrics sit on one row — say which is which. */}
              <li className="px-3 pb-1 text-xs text-muted-foreground">
                Ring shows mastery · number shows attendance
              </li>
              {topSubjects.map((subject) => {
                const att = summaryBySubject.get(subject.id)
                const mastery = Math.round(subject.masteryScore)
                return (
                  <li
                    key={subject.id}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 transition-colors duration-150 hover:bg-muted/60"
                  >
                    <span
                      title={`Mastery ${mastery}%`}
                      className="flex shrink-0"
                    >
                      <MasteryRing
                        percent={mastery}
                        color={subject.color ?? "hsl(var(--primary))"}
                        size={26}
                      />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                      {subject.name}
                    </span>
                    {att && att.percentage !== null ? (
                      <span
                        className="readout text-xs font-medium"
                        title={att.margin}
                        style={{
                          color:
                            att.state === "critical"
                              ? "hsl(var(--critical))"
                              : att.state === "caution"
                                ? "hsl(var(--caution))"
                                : att.state === "safe"
                                  ? "hsl(var(--safe))"
                                  : "hsl(var(--muted-foreground))",
                        }}
                      >
                        {Math.round(att.percentage)}%
                      </span>
                    ) : (
                      <span className="readout text-xs text-muted-foreground">
                        —
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="px-3 py-10 text-center text-sm text-muted-foreground">
              Add subjects to see them here.
            </p>
          )}
        </Panel>
      </div>

      {/* Study activity */}
      <StudyHeatmap />

      {/* Quick actions */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            href: "/ai/chat",
            icon: MessageSquare,
            label: "Ask Vespor",
            hint: "Your AI study copilot",
          },
          {
            href: "/notes",
            icon: FileText,
            label: "New note",
            hint: "Jot something down",
          },
          {
            href: "/subjects",
            icon: BookOpen,
            label: "Add subject",
            hint: "Organize a course",
          },
        ].map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className="panel group flex items-center gap-3 rounded-xl px-4 py-3.5 transition-all duration-150 hover:-translate-y-px hover:border-primary/30"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
              <a.icon className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-foreground">
                {a.label}
              </span>
              <span className="block text-xs text-muted-foreground">
                {a.hint}
              </span>
            </span>
            <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground/60 transition-transform duration-150 group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>
    </div>
  )
}
