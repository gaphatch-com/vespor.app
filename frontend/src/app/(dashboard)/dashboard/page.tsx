"use client"

import { BookOpen, CheckSquare, Flame, Target } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ActivityChart } from "@/components/dashboard/activity-chart"
import { StatRing } from "@/components/dashboard/stat-ring"
import { useSubjects } from "@/hooks/use-subjects"
import { useTasks } from "@/hooks/use-tasks"
import { useUser } from "@/hooks/use-user"

export default function DashboardPage() {
  const { data: user } = useUser()
  const { data: subjects, isLoading } = useSubjects()
  const { data: tasks } = useTasks()

  const allTasks = tasks ?? []
  const doneTasks = allTasks.filter((t) => t.completed).length
  const tasksPct =
    allTasks.length > 0 ? Math.round((doneTasks / allTasks.length) * 100) : 0

  const subjectList = subjects ?? []
  const avgMastery =
    subjectList.length > 0
      ? Math.round(
          subjectList.reduce((sum, s) => sum + (s.masteryScore ?? 0), 0) /
            subjectList.length
        )
      : 0

  const streak = user?.streak ?? 0

  const rings = [
    {
      label: "Tasks done",
      percent: tasksPct,
      display: allTasks.length ? `${doneTasks}/${allTasks.length}` : "—",
      icon: CheckSquare,
      color: "hsl(var(--primary))",
    },
    {
      label: "Avg. mastery",
      percent: avgMastery,
      display: subjectList.length ? `${avgMastery}%` : "—",
      icon: Target,
      color: "hsl(var(--tertiary))",
    },
    {
      label: "Study streak",
      percent: Math.min(100, (streak / 30) * 100),
      display: user ? `${streak}d` : "—",
      icon: Flame,
      color: "hsl(var(--secondary))",
    },
    {
      label: "Subjects",
      percent: Math.min(100, (subjectList.length / 8) * 100),
      display: subjects ? String(subjectList.length) : "—",
      icon: BookOpen,
      color: "hsl(268 72% 66%)",
    },
  ]

  const topSubjects = subjectList.slice(0, 5)

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div>
        <h1 className="font-serif-accent text-3xl italic tracking-tight text-foreground">
          {user?.name ? `Welcome back, ${user.name}` : "Welcome back"}
        </h1>
        <p className="text-sm text-muted-foreground">
          Here&apos;s your study overview.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {rings.map((r) => (
          <StatRing key={r.label} {...r} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Weekly activity</CardTitle>
          </CardHeader>
          <CardContent>
            <ActivityChart />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Subject mastery</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {isLoading ? (
              <>
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-6 w-5/6" />
                <Skeleton className="h-6 w-2/3" />
              </>
            ) : topSubjects.length > 0 ? (
              topSubjects.map((subject) => {
                const mastery = Math.round(subject.masteryScore)
                return (
                  <div key={subject.id} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate text-foreground">
                        {subject.name}
                      </span>
                      <span className="text-muted-foreground">{mastery}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${mastery}%`,
                          backgroundColor: subject.color ?? "#3525cd",
                        }}
                      />
                    </div>
                  </div>
                )
              })
            ) : (
              <p className="text-sm text-muted-foreground">
                Add subjects to see your mastery here.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
