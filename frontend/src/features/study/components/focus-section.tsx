"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { HubSection } from "@/features/study/components/hub-section"
import { StudyHeatmap } from "@/features/study/components/study-heatmap"
import { ErrorCard, PageSkeleton } from "@/components/shared/async-states"
import { getTodayMinutes, useStudySessions } from "@/features/study/hooks/use-study-sessions"

export function FocusSection() {
  const { data, isPending, isError, degraded, refetch } = useStudySessions()
  const todayMinutes = getTodayMinutes(data)

  return (
    <div className="flex flex-col gap-4">
      <HubSection title="Focus" href="/focus" linkLabel="Open timer">
        {isPending ? (
          <PageSkeleton rows={2} />
        ) : isError || degraded ? (
          <ErrorCard onRetry={() => void refetch()} />
        ) : (
          // No empty state on purpose: zero minutes today is real content — the
          // count plus the start CTA — not an absence.
          <div className="flex h-full flex-col items-start justify-between gap-4">
            <div>
              <p className="readout font-display text-4xl font-semibold tracking-tight text-foreground">
                {todayMinutes}
                <span className="text-base font-medium text-muted-foreground">
                  {" "}
                  min
                </span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                logged today. Deep work compounds.
              </p>
            </div>
            <Button asChild size="sm">
              <Link href="/focus?autostart=1">Start focus session</Link>
            </Button>
          </div>
        )}
      </HubSection>
      <StudyHeatmap />
    </div>
  )
}
