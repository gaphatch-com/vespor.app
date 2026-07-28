"use client"

import { TodayPlan } from "@/components/planner/today-plan"
import { WeaknessRadar } from "@/components/planner/weakness-radar"

export default function PlannerPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
          Planner
        </h1>
        <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
          Today&rsquo;s priorities and where your mastery needs work — derived
          from your classes, exams, tasks, reviews and attendance.
        </p>
      </div>

      <TodayPlan />
      <WeaknessRadar />
    </div>
  )
}
