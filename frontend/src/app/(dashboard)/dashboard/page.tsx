"use client"

import Link from "next/link"
import {
  ArrowRight,
  CalendarCheck,
  MessageSquare,
  FileText,
  BookOpen,
} from "lucide-react"
import { Panel } from "@/components/control/panel"
import { Gauge } from "@/components/control/gauge"
import { StatusLamp, type LampTone } from "@/components/control/status-lamp"
import { TiltCard } from "@/components/control/tilt-card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { MasteryRing } from "@/components/shared/mastery-ring"
import { StudyHeatmap } from "@/components/dashboard/study-heatmap"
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

  // ── Readouts ────────────────────────────────────────────────────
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
    { label: "SUBJECTS", value: subjects ? String(subjectList.length) : "—" },
    { label: "OPEN TASKS", value: tasks ? String(openTasks.length) : "—" },
    { label: "STREAK", value: user ? `${streak}d` : "—" },
    { label: "AVG MASTERY", value: subjectList.length ? `${avgMastery}%` : "—" },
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

  const verdictTone: LampTone = !hasData ? "idle" : allSafe ? "safe" : "danger"
  const verdictStatus = !hasData ? "NO DATA" : allSafe ? "SAFE TO BUNK" : "ATTEND"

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
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      {/* Boot header */}
      <div className="cr-boot flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-mono text-primary">VESPOR // CONTROL</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">
            {greeting}
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <StatusLamp tone="live" label="LIVE" />
          <Button asChild size="sm" className="pressable">
            <Link href="/attendance">
              <CalendarCheck className="h-4 w-4" /> Mark attendance
            </Link>
          </Button>
        </div>
      </div>

      {/* Readout strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tallies.map((t, i) => (
          <div
            key={t.label}
            className="cr-boot panel tick-corners rounded-md px-4 py-3"
            style={{ animationDelay: `${0.05 * i + 0.1}s` }}
          >
            <p className="label-mono">{t.label}</p>
            <p className="readout mt-1 font-display text-2xl font-bold text-foreground">
              {t.value}
            </p>
          </div>
        ))}
      </div>

      {/* Verdict hero — the signature instrument */}
      <TiltCard max={4} className="cr-boot" >
        <Panel
          title="ATTENDANCE // BUNK VERDICT"
          scan
          headerRight={<StatusLamp tone={verdictTone} label={verdictStatus} />}
          bodyClassName="p-5 sm:p-6"
        >
          <div className="grid items-center gap-6 md:grid-cols-[auto_1fr]">
            <div className="mx-auto grid-field">
              {attendanceLoading ? (
                <Skeleton className="h-[240px] w-[240px] rounded-full" />
              ) : (
                <Gauge
                  value={overallPct}
                  hasData={hasData}
                  caption="OVERALL"
                  tone={verdictTone}
                />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
                {verdictTitle}
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                {verdictBody}
              </p>
              {atRisk.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {atRisk.slice(0, 4).map((s) => (
                    <span
                      key={s.subjectId}
                      className="label-mono rounded border border-destructive/40 bg-destructive/10 px-2 py-1"
                      style={{ color: "hsl(var(--destructive))" }}
                    >
                      {s.subjectName} +{s.mustAttend}
                    </span>
                  ))}
                </div>
              ) : null}
              <Button
                asChild
                variant="secondary"
                size="sm"
                className="pressable mt-5"
              >
                <Link href="/attendance">
                  OPEN ATTENDANCE <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </Panel>
      </TiltCard>

      {/* Agenda + roll call */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title="TODAY // AGENDA"
          className="lg:col-span-2"
          headerRight={
            <Link href="/tasks" className="label-mono hover:text-primary">
              ALL TASKS →
            </Link>
          }
          bodyClassName="p-0"
        >
          {agenda.length > 0 ? (
            <ul className="divide-y divide-border">
              {agenda.map((task, i) => {
                const due = dueLabel(task.dueAt!)
                const subj = task.subjectId
                  ? subjectById.get(task.subjectId)
                  : null
                return (
                  <li
                    key={task.id}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
                  >
                    <span className="readout text-xs text-muted-foreground">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">
                        {task.title}
                      </span>
                      {subj ? (
                        <span className="label-mono">{subj.name}</span>
                      ) : null}
                    </span>
                    <span
                      className={
                        due.overdue
                          ? "readout text-xs text-destructive"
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
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">
              Nothing due. Add a task to see it on your agenda.
            </p>
          )}
        </Panel>

        <Panel
          title="ROLL CALL"
          headerRight={
            <Link href="/subjects" className="label-mono hover:text-primary">
              ALL →
            </Link>
          }
          bodyClassName="p-0"
        >
          {subjectsLoading ? (
            <div className="flex flex-col gap-3 p-4">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-5/6" />
              <Skeleton className="h-8 w-2/3" />
            </div>
          ) : rollCall.length > 0 ? (
            <ul className="divide-y divide-border">
              {rollCall.map((subject) => {
                const att = summaryBySubject.get(subject.id)
                const mastery = Math.round(subject.masteryScore)
                return (
                  <li
                    key={subject.id}
                    className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-muted/40"
                  >
                    <MasteryRing
                      percent={mastery}
                      color={subject.color ?? "hsl(var(--primary))"}
                      size={28}
                    />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                      {subject.name}
                    </span>
                    {att && att.total > 0 ? (
                      <span
                        className="readout text-xs font-semibold"
                        style={{
                          color: att.isSafe
                            ? "hsl(var(--tertiary))"
                            : "hsl(var(--destructive))",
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
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">
              Add subjects to build your roll call.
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
            hint: "AI STUDY COPILOT",
          },
          {
            href: "/notes",
            icon: FileText,
            label: "New note",
            hint: "JOT SOMETHING DOWN",
          },
          {
            href: "/subjects",
            icon: BookOpen,
            label: "Add subject",
            hint: "ORGANIZE A COURSE",
          },
        ].map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className="panel pressable group flex items-center gap-3 rounded-md px-4 py-3.5 transition-colors hover:border-primary/50"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded bg-primary/10 text-primary">
              <a.icon className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">
                {a.label}
              </span>
              <span className="label-mono">{a.hint}</span>
            </span>
            <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
      </div>
    </div>
  )
}
