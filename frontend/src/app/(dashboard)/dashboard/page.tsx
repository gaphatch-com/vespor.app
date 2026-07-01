"use client"

import { BookOpen, CalendarCheck, CheckSquare, Flame } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ActivityChart } from "@/components/dashboard/activity-chart"
import { useSubjects } from "@/hooks/use-subjects"
import { useTasks } from "@/hooks/use-tasks"
import { useUser } from "@/hooks/use-user"

export default function DashboardPage() {
  const { data: user } = useUser()
  const { data: subjects, isLoading } = useSubjects()
  const { data: tasks } = useTasks()

  const openTasks = (tasks ?? []).filter((t) => !t.completed).length

  const stats = [
    {
      label: "Study streak",
      value: user
        ? `${user.streak} ${user.streak === 1 ? "day" : "days"}`
        : "—",
      icon: Flame,
    },
    {
      label: "Subjects",
      value: subjects ? String(subjects.length) : "—",
      icon: BookOpen,
    },
    {
      label: "Tasks due",
      value: tasks ? String(openTasks) : "—",
      icon: CheckSquare,
    },
    { label: "Avg. attendance", value: "—", icon: CalendarCheck },
  ]

  const topSubjects = (subjects ?? []).slice(0, 5)

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
          Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          Your study overview{user?.name ? `, ${user.name}` : ""}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {label}
              </CardTitle>
              <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <span className="font-display text-2xl font-extrabold text-foreground">
                {value}
              </span>
            </CardContent>
          </Card>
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
