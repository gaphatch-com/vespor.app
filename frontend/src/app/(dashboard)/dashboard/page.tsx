"use client"

import { useState, type ReactNode } from "react"
import { CalendarCheck, Settings2 } from "lucide-react"
import Link from "next/link"
import { PageHeader } from "@/components/layout/page-header"
import { type LampTone } from "@/components/control/status-lamp"
import { Button } from "@/components/ui/button"
import { StudyHeatmap } from "@/components/dashboard/study-heatmap"
import { StatsWidget } from "@/components/dashboard/widgets/stats-widget"
import { VerdictWidget } from "@/components/dashboard/widgets/verdict-widget"
import { TodaysClassesWidget } from "@/components/dashboard/widgets/todays-classes-widget"
import { AgendaWidget } from "@/components/dashboard/widgets/agenda-widget"
import { SubjectsWidget } from "@/components/dashboard/widgets/subjects-widget"
import { QuickActionsWidget } from "@/components/dashboard/widgets/quick-actions-widget"
import { CustomizeDashboardDialog } from "@/components/dashboard/customize-dialog"
import { useSubjects } from "@/hooks/use-subjects"
import { useTasks } from "@/hooks/use-tasks"
import { useUser } from "@/hooks/use-user"
import { useAttendanceSummary } from "@/hooks/use-attendance"
import { useClassSlots, type DayOfWeek } from "@/hooks/use-class-slots"
import { useDashboardLayout } from "@/hooks/use-dashboard-layout"
import { DEFAULT_LAYOUT, type DashboardWidgetKey } from "@/lib/dashboard-widgets"

// JS getDay() order, so today's key is a direct index.
const DAY_KEYS: DayOfWeek[] = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]

export default function DashboardPage() {
  const { data: user } = useUser()
  const { data: subjects, isLoading: subjectsLoading } = useSubjects()
  const { data: tasks, isLoading: tasksLoading } = useTasks()
  const { data: summary, isLoading: attendanceLoading } = useAttendanceSummary()
  const { data: slots, isLoading: slotsLoading } = useClassSlots()
  const { data: layout } = useDashboardLayout()
  const [customizeOpen, setCustomizeOpen] = useState(false)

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

  // Every section lives behind its widget key so the saved layout can
  // reorder/hide it without the page needing to know how each one renders.
  const widgetMap: Record<DashboardWidgetKey, ReactNode> = {
    stats: <StatsWidget stats={stats} />,
    verdict: (
      <VerdictWidget
        loading={attendanceLoading}
        overallPct={overallPct}
        hasData={hasData}
        verdictStatus={verdictStatus}
        verdictTone={verdictTone}
        verdictTitle={verdictTitle}
        verdictBody={verdictBody}
        atRisk={atRisk}
      />
    ),
    "todays-classes": (
      <TodaysClassesWidget loading={slotsLoading} classes={todaysClasses} />
    ),
    agenda: <AgendaWidget agenda={agenda} subjectById={subjectById} />,
    subjects: (
      <SubjectsWidget
        loading={subjectsLoading}
        subjects={topSubjects}
        summaryBySubject={summaryBySubject}
      />
    ),
    "study-heatmap": <StudyHeatmap />,
    "quick-actions": <QuickActionsWidget />,
  }

  const activeLayout = layout ?? DEFAULT_LAYOUT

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
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCustomizeOpen(true)}
            >
              <Settings2 className="h-4 w-4" />
              Customize
            </Button>
            <Button asChild size="sm">
              <Link href="/attendance">
                <CalendarCheck className="h-4 w-4" /> Mark attendance
              </Link>
            </Button>
          </div>
        }
      />

      {activeLayout
        .filter((w) => w.visible)
        .map((w) => (
          <div key={w.key}>{widgetMap[w.key]}</div>
        ))}

      <CustomizeDashboardDialog
        open={customizeOpen}
        onOpenChange={setCustomizeOpen}
        layout={activeLayout}
      />
    </div>
  )
}
