"use client"

import { useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { PageHeader } from "@/components/layout/page-header"
import { AiChatSection } from "@/features/life/components/ai-chat-section"
import { ExpensesSection } from "@/features/life/components/expenses-section"
import { HabitsSection } from "@/features/life/components/habits-section"
import { MarksSection } from "@/features/life/components/marks-section"
import { ScheduleSection } from "@/features/life/components/schedule-section"
import { TasksSection } from "@/features/life/components/tasks-section"
import { TimetableSection } from "@/features/life/components/timetable-section"
import { useReducedMotion } from "@/lib/motion/motion"

/**
 * Life hub (contracts §8): an overview-and-router for the operational week.
 * The page owns NO data hooks — each section owns its own, which is what lets
 * one failed hook blank only its own card instead of the whole page.
 */
export default function LifePage() {
  const params = useSearchParams()
  const view = params.get("view")
  const reduceMotion = useReducedMotion()

  // `?view=habits` is scroll-to, not a route switch: all five sections stay
  // mounted and the param only changes what is in view.
  useEffect(() => {
    if (view !== "habits") return
    // The Habits section may still be a skeleton on the first tick, so retry on
    // the next frame rather than silently missing the anchor.
    let raf = 0
    function scroll() {
      const el = document.getElementById("habits")
      if (!el) {
        raf = requestAnimationFrame(scroll)
        return
      }
      el.scrollIntoView({
        block: "start",
        behavior: reduceMotion ? "auto" : "smooth",
      })
    }
    raf = requestAnimationFrame(scroll)
    return () => cancelAnimationFrame(raf)
  }, [view, reduceMotion])

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Life"
        title="Your week, "
        accent="in order"
        subtitle="Tasks, habits, classes, and marks — plus Ask Vespor — at a glance."
      />
      <div className="flex flex-col gap-4">
        {/* Tasks is the one card here with an inline mutation — a checkbox that
            actually completes something. Everything else on this hub is a
            status readout or a link out. That's the focal point: full width,
            first, everything else forms a balanced grid below it. */}
        <TasksSection />
        <div className="grid gap-4 md:grid-cols-2">
          {/* `?view=habits` expands this section to the full editable habit
              list (contracts §8: "scrolls to / expands"), which is where habit
              edit and delete live now that the /tasks tab is gone. */}
          <HabitsSection expanded={view === "habits"} />
          <AiChatSection />
          <TimetableSection />
          <MarksSection />
          <ScheduleSection />
          <ExpensesSection />
        </div>
      </div>
    </div>
  )
}
