"use client"

import Link from "next/link"
import {
  ArrowRight,
  CalendarCheck,
  MessageSquare,
  FileText,
  BookOpen,
} from "lucide-react"
import { NotchCard } from "@/components/ui/notch-card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { RegisterHeader } from "@/components/register/register-header"
import { LedgerRow } from "@/components/register/ledger-row"
import { VerdictStamp } from "@/components/register/verdict"
import { StatProgress } from "@/components/shared/stat-progress"
import { useSubjects } from "@/hooks/use-subjects"
import { useTasks } from "@/hooks/use-tasks"
import { useUser } from "@/hooks/use-user"
import { useAttendanceSummary } from "@/hooks/use-attendance"

function dueLabel(iso: string): { text: string; overdue: boolean } {
  const due = new Date(iso)
  const now = new Date()
  const days = Math.round((due.getTime() - now.getTime()) / 86_400_000)
  if (days < 0) return { text: `${Math.abs(days)}d overdue`, overdue: true }
  if (days === 0) return { text: "due today", overdue: false }
  if (days === 1) return { text: "due tomorrow", overdue: false }
  return { text: `in ${days}d`, overdue: false }
}

export default function DashboardPage() {
  const { data: user } = useUser()
  const { data: subjects, isLoading: subjectsLoading } = useSubjects()
  const { data: tasks } = useTasks()
  const { data: summary, isLoading: attendanceLoading } = useAttendanceSummary()

  const subjectList = subjects ?? []
  const subjectById = new Map(subjectList.map((s) => [s.id, s]))

  // ── Ledger tallies ──────────────────────────────────────────────
  const allTasks = tasks ?? []
  const openTasks = allTasks.filter((t) => !t.completed)
  const avgMastery = subjectList.length
    ? Math.round(
        subjectList.reduce((sum, s) => sum + (s.masteryScore ?? 0), 0) /
          subjectList.length
      )
    : 0
  const streak = user?.streak ?? 0

  const tallies = [
    { label: "Subjects", value: subjects ? String(subjectList.length) : "—" },
    { label: "Open tasks", value: tasks ? String(openTasks.length) : "—" },
    { label: "Streak", value: user ? `${streak}d` : "—" },
    { label: "Avg. mastery", value: subjectList.length ? `${avgMastery}%` : "—" },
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
  const atRisk = withData.filter((s) => !s.isSafe)
  const allSafe = hasData && atRisk.length === 0
  const tightest = withData
    .filter((s) => s.isSafe)
    .sort((a, b) => a.canBunk - b.canBunk)[0]
  const worst = [...atRisk].sort((a, b) => b.mustAttend - a.mustAttend)[0]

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

  const rollCall = subjectList.slice(0, 6)
  const summaryBySubject = new Map(rows.map((s) => [s.subjectId, s]))

  const greeting = user?.name ? `Hi, ${user.name.split(" ")[0]}` : "Welcome back"

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <RegisterHeader
        eyebrow="Term register · Overview"
        title={greeting}
        action={
          <Button asChild size="sm">
            <Link href="/attendance">
              <CalendarCheck className="h-4 w-4" /> Mark attendance
            </Link>
          </Button>
        }
      />

      {/* Ledger tally strip */}
      <div className="grid grid-cols-2 divide-border overflow-hidden rounded-xl border border-border bg-card sm:grid-cols-4 sm:divide-x">
        {tallies.map((t) => (
          <div key={t.label} className="px-4 py-3.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
              {t.label}
            </p>
            <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-foreground">
              {t.value}
            </p>
          </div>
        ))}
      </div>

      {/* Verdict hero — the signature */}
      <NotchCard className="relative overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-y-0 left-0 w-1.5 bg-gradient-to-b from-primary via-secondary to-primary"
        />
        <div className="flex flex-col gap-5 py-6 pl-7 pr-6 sm:flex-row sm:items-center sm:gap-8 sm:pl-8">
          {/* Overall % */}
          <div className="flex items-center gap-4 sm:flex-col sm:items-start sm:gap-1">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                Overall
              </p>
              {attendanceLoading ? (
                <Skeleton className="mt-1 h-11 w-24" />
              ) : (
                <p className="register-tick-in font-display text-5xl font-extrabold tabular-nums leading-none text-foreground">
                  {hasData ? `${overallPct}%` : "—"}
                </p>
              )}
            </div>
            <VerdictStamp safe={allSafe} hasData={hasData} className="sm:mt-1" />
          </div>

          <div className="hidden h-16 w-px bg-border sm:block" />

          {/* Verdict copy */}
          <div className="min-w-0 flex-1">
            <p className="font-display text-xl font-bold tracking-tight text-foreground">
              {verdictTitle}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{verdictBody}</p>
          </div>

          <Button asChild variant="secondary" size="sm" className="shrink-0 self-start sm:self-center">
            <Link href="/attendance">
              Open attendance <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </NotchCard>

      {/* Agenda + roll call */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Today's agenda */}
        <NotchCard className="p-5 lg:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-secondary">
              Today&apos;s agenda
            </h2>
            <Link
              href="/tasks"
              className="text-xs font-medium text-primary hover:underline"
            >
              All tasks
            </Link>
          </div>
          {agenda.length > 0 ? (
            <div>
              {agenda.map((task, i) => {
                const due = dueLabel(task.dueAt!)
                const subj = task.subjectId
                  ? subjectById.get(task.subjectId)
                  : null
                return (
                  <LedgerRow
                    key={task.id}
                    index={i + 1}
                    title={task.title}
                    meta={subj?.name}
                    trailing={
                      <span
                        className={
                          due.overdue
                            ? "font-mono text-xs text-destructive"
                            : "font-mono text-xs text-muted-foreground"
                        }
                      >
                        {due.text}
                      </span>
                    }
                  />
                )
              })}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nothing due. Add a task to see it on your agenda.
            </p>
          )}
        </NotchCard>

        {/* Roll call — subjects */}
        <NotchCard className="p-5">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] text-secondary">
              Roll call
            </h2>
            <Link
              href="/subjects"
              className="text-xs font-medium text-primary hover:underline"
            >
              All
            </Link>
          </div>
          {subjectsLoading ? (
            <div className="flex flex-col gap-3 pt-2">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-5/6" />
              <Skeleton className="h-8 w-2/3" />
            </div>
          ) : rollCall.length > 0 ? (
            <div>
              {rollCall.map((subject) => {
                const att = summaryBySubject.get(subject.id)
                const mastery = Math.round(subject.masteryScore)
                return (
                  <LedgerRow
                    key={subject.id}
                    leading={
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-md text-[11px] font-bold"
                        style={{
                          backgroundColor: `${subject.color ?? "#C97254"}22`,
                          color: subject.color ?? "#C97254",
                        }}
                      >
                        {subject.name.slice(0, 2).toUpperCase()}
                      </span>
                    }
                    title={subject.name}
                    meta={
                      <span className="flex items-center gap-1.5">
                        <StatProgress
                          value={mastery}
                          color={subject.color ?? "#C97254"}
                          className="h-1 w-16"
                        />
                        {mastery}% mastery
                      </span>
                    }
                    trailing={
                      att && att.total > 0 ? (
                        <span
                          className={
                            att.isSafe
                              ? "font-mono text-xs font-semibold text-tertiary"
                              : "font-mono text-xs font-semibold text-destructive"
                          }
                        >
                          {Math.round(att.percentage)}%
                        </span>
                      ) : (
                        <span className="font-mono text-xs text-muted-foreground">
                          —
                        </span>
                      )
                    }
                  />
                )
              })}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Add subjects to build your roll call.
            </p>
          )}
        </NotchCard>
      </div>

      {/* Quick actions */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            href: "/ai/chat",
            icon: MessageSquare,
            label: "Ask Vespor",
            hint: "AI study copilot",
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
            className="group flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3.5 transition-colors hover:border-primary/40"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <a.icon className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">
                {a.label}
              </span>
              <span className="block text-xs text-muted-foreground">
                {a.hint}
              </span>
            </span>
            <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>
    </div>
  )
}
