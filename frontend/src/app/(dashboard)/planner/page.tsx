"use client"

import { PageHeader } from "@/components/layout/page-header"
import { TodayPlan } from "@/components/planner/today-plan"
import { WeaknessRadar } from "@/components/planner/weakness-radar"

export default function PlannerPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <PageHeader
        eyebrow="Practice"
        title="Planner"
        subtitle="Today's priorities and where your mastery needs work — derived from your tasks, reviews, and attendance."
      />

      <TodayPlan />
      <WeaknessRadar />
    </div>
  )
}
