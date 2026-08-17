"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { GraduationCap } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { openNewSubject } from "@/components/shared/global-actions-host"
import { ImportMarks } from "@/features/marks/components/import-marks"
import { SubjectMarksCard } from "@/features/marks/components/subject-marks-card"
import { TermProgress } from "@/features/marks/components/term-progress"
import { useGradeScales, useMarks } from "@/features/marks/hooks/use-marks"
import { scaleById } from "@/features/marks/grade-scales"

export default function MarksPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { data, isPending, isError, degraded, refetch } = useMarks()
  const { data: scales } = useGradeScales()

  const scale = scales && scales.length > 0 ? scales[0] : undefined
  // A result carries the scale it was graded on, so a student who switches
  // scales mid-degree does not silently rewrite their past terms.
  const activeScaleId =
    data?.subjects.find((s) => s.result?.scaleId)?.result?.scaleId ??
    scale?.id ??
    null

  if (isPending) {
    return <PageSkeleton className="mx-auto max-w-5xl" />
  }

  if (isError || degraded) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-5">
        <PageHeader
          eyebrow="Life"
          title="Marks"
          subtitle="Assessments, final grades and your CGPA."
        />
        <ErrorCard onRetry={() => void refetch()} />
      </div>
    )
  }

  if (!data || data.subjects.length === 0) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-5">
        <PageHeader
          eyebrow="Life"
          title="Marks"
          subtitle="Assessments, final grades and your CGPA."
        />
        <EmptyState
          icon={GraduationCap}
          title="No subjects yet"
          description="Add a subject first, then record its marks here."
          action={{ label: "Add a subject", onClick: () => openNewSubject() }}
        />
      </div>
    )
  }

  // ?subject= lands cross-links scoped (subject hub, Life hub, risk rows).
  // An id that isn't ours simply falls through to the full grid.
  const subjectParam = searchParams.get("subject")
  const scopedRow = subjectParam
    ? data.subjects.find((r) => r.subject.id === subjectParam)
    : undefined
  const rows = scopedRow ? [scopedRow] : data.subjects

  const scaleName = scales
    ? (scaleById(scales, activeScaleId)?.name ?? "No scale")
    : "…"

  // The subtitle already says how many credits are graded — this adds the
  // missing "out of how many", as shape rather than another sentence.
  const totalCredits = data.subjects.reduce(
    (sum, r) => sum + (r.subject.creditHours ?? 0),
    0
  )

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Life"
        title="Marks"
        subtitle={`${scaleName} scale · ${data.gradedCredits} credits graded`}
        actions={
          <div className="flex items-center gap-3">
            <ImportMarks />
            <div className="text-right">
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                CGPA
              </p>
              <p className="font-display text-2xl font-semibold tabular-nums text-foreground">
                {data.cgpa?.toFixed(2) ?? "—"}
              </p>
            </div>
          </div>
        }
      />

      <TermProgress
        gradedCredits={data.gradedCredits}
        totalCredits={totalCredits}
      />

      {scopedRow ? (
        <div className="panel flex items-center justify-between gap-3 rounded-lg px-4 py-2.5">
          <p className="text-sm text-muted-foreground">
            Showing{" "}
            <span className="font-medium text-foreground">
              {scopedRow.subject.name}
            </span>{" "}
            only
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.replace("/marks", { scroll: false })}
          >
            Show all subjects
          </Button>
        </div>
      ) : null}

      <div className={scopedRow ? "grid gap-4" : "grid gap-4 xl:grid-cols-2"}>
        {rows.map((row) => (
          <SubjectMarksCard
            key={row.subject.id}
            row={row}
            scaleId={activeScaleId}
          />
        ))}
      </div>
    </div>
  )
}
