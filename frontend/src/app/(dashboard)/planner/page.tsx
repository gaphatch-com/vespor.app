"use client"

import { StatusLamp } from "@/components/control/status-lamp"
import { TodayPlan } from "@/components/planner/today-plan"
import { WeaknessRadar } from "@/components/planner/weakness-radar"

export default function PlannerPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      {/* Boot header */}
      <div className="cr-boot flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-mono text-primary">PRACTICE // PLANNER</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">
            Planner
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
            Today&rsquo;s priorities and where your mastery needs work —
            derived from your tasks, reviews, and attendance.
          </p>
        </div>
        <StatusLamp tone="live" label="LIVE" />
      </div>

      <TodayPlan />
      <WeaknessRadar />
    </div>
  )
}
