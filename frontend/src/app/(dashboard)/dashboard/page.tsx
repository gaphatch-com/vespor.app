"use client"

import { PageHeader } from "@/components/layout/page-header"
import { VerdictHero } from "@/features/dashboard/components/verdict-hero"
import { TodayClasses } from "@/features/dashboard/components/today-classes"
import { TodayTasks } from "@/features/dashboard/components/today-tasks"
import { Briefing } from "@/features/dashboard/components/briefing"
import { SectionEyebrow } from "@/features/dashboard/components/section-eyebrow"
import { CatchUp } from "@/features/attendance/components/catch-up"
import { FinishSetupInvite } from "@/features/onboarding/components/finish-setup-invite"
import { useUser } from "@/hooks/use-user"

// The Today screen — dashboard, planner and digest merged into one scrollable
// timeline (spec §3). Order is fixed: verdict → today's classes (inline
// marking) → due tasks (inline complete) → catch-up → briefing. Every section
// owns its hooks and its four states, so one failed fetch never blanks the
// page. Rendering the verdict materializes today's session rows (the summary
// endpoint backfills lazily), which is what the class rows mark against.
//
// Three priority tiers, not a uniform card stack: the verdict is the sole
// focal point (largest type, its own "Verdict" eyebrow); classes + tasks are
// bound tight under one "Today" label because both take a tap right now;
// catch-up + briefing sit behind a hairline and a wider gap under "Also
// today" because they're context to read, not actions to take.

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

      {/* Today — the two things worth a tap before the day moves on. */}
      <div className="flex flex-col gap-3">
        <SectionEyebrow>Today</SectionEyebrow>
        <TodayClasses />
        <TodayTasks />
      </div>

      {/* Also today — context, not action. A hairline + extra top space mark
          the shift from "do" to "read"; unanswered past classes make every
          number above less true, so catch-up leads. Self-silencing when
          there's nothing to answer. The briefing's "Catch up" link lands on
          this anchor. */}
      <div className="flex flex-col gap-3 border-t border-border pt-6">
        <SectionEyebrow>Also today</SectionEyebrow>
        <div id="catch-up" className="scroll-mt-24">
          <CatchUp />
        </div>
        <Briefing />
      </div>
    </div>
  )
}
