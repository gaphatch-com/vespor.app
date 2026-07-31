"use client"

import { PageHeader } from "@/components/layout/page-header"
import { VerdictHero } from "@/components/dashboard/verdict-hero"
import { TodayClasses } from "@/components/dashboard/today-classes"
import { TodayTasks } from "@/components/dashboard/today-tasks"
import { Briefing } from "@/components/dashboard/briefing"
import { CatchUp } from "@/components/attendance/catch-up"
import { FinishSetupInvite } from "@/components/onboarding/finish-setup-invite"
import { useUser } from "@/hooks/use-user"

// The Today screen — dashboard, planner and digest merged into one scrollable
// timeline (spec §3). Order is fixed: verdict → today's classes (inline
// marking) → due tasks (inline complete) → catch-up → briefing. Every section
// owns its hooks and its four states, so one failed fetch never blanks the
// page. Rendering the verdict materializes today's session rows (the summary
// endpoint backfills lazily), which is what the class rows mark against.

function daypart(): string {
  const h = new Date().getHours()
  if (h < 12) return "morning"
  if (h < 17) return "afternoon"
  return "evening"
}

export default function DashboardPage() {
  const { data: user } = useUser()
  const first = user?.name?.split(" ")[0]

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      {/* Abandoned onboarding → full-screen invite back in (Plan 06's
          component; renders null once the account is provisioned). */}
      <FinishSetupInvite />
      <PageHeader
        eyebrow={new Date().toLocaleDateString("en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
        })}
        title={`Good ${daypart()}`}
        accent={first}
        subtitle="Everything that needs you today, in one pass."
      />

      <VerdictHero />
      <TodayClasses />
      <TodayTasks />

      {/* Unanswered past classes — they make every number above less true.
          Self-silencing when there is nothing to answer. The briefing's
          "Catch up" link lands on this anchor. */}
      <div id="catch-up" className="scroll-mt-24">
        <CatchUp />
      </div>

      <Briefing />
    </div>
  )
}
