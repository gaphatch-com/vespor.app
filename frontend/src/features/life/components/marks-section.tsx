"use client"

import { useRouter } from "next/navigation"
import { GraduationCap } from "lucide-react"
import { HubSection } from "@/features/study/components/hub-section"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { useMarks } from "@/features/marks/hooks/use-marks"

export function MarksSection() {
  const router = useRouter()
  const { data, isPending, isError, degraded, refetch } = useMarks()

  // CGPA arrives computed from published SubjectResult rows only — never
  // derived from Assessment rows here, because moderation and curves mean the
  // published grade routinely differs from the arithmetic (DEC-032).
  const cgpa = data?.cgpa ?? null
  const gradedCredits = data?.gradedCredits ?? 0
  const subjects = data?.subjects ?? []
  const graded = subjects.filter((s) => s.result !== null).length

  return (
    <HubSection title="Marks" href="/marks" linkLabel="All marks">
      {isPending ? (
        <PageSkeleton rows={2} />
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
      ) : cgpa === null ? (
        <EmptyState
          icon={GraduationCap}
          title="No results published yet"
          description="Your CGPA appears once a subject's grade is entered."
          action={{
            label: "Open marks",
            onClick: () => router.push("/marks"),
          }}
        />
      ) : (
        <div className="flex h-full flex-col items-start justify-between gap-4">
          <div>
            <p className="readout font-display text-4xl font-semibold tracking-tight text-foreground">
              {cgpa.toFixed(2)}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              CGPA across {gradedCredits} graded{" "}
              {gradedCredits === 1 ? "credit" : "credits"}.
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            {graded} of {subjects.length}{" "}
            {subjects.length === 1 ? "subject" : "subjects"} graded this term.
          </p>
        </div>
      )}
    </HubSection>
  )
}
