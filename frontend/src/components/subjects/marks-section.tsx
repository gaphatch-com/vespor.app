"use client"

import Link from "next/link"
import { Skeleton } from "@/components/ui/skeleton"
import { MarksColumns } from "@/components/marks/marks-columns"
import { useMarks } from "@/hooks/use-marks"

// A read-only summary on the subject page. Editing lives on /marks, which has
// the room for it — duplicating the whole editor here would mean two places to
// keep in step for no gain.

export function MarksSection({ subjectId }: { subjectId: string }) {
  const { data, isLoading } = useMarks()

  if (isLoading) return <Skeleton className="h-20 w-full rounded-md" />

  const row = data?.subjects.find((s) => s.subject.id === subjectId)
  if (!row) return null

  const graded = row.assessments.filter((a) => a.marksObtained !== null).length

  return (
    <div className="flex flex-col gap-3">
      {row.splitEnabled ? (
        <MarksColumns
          internal={row.internal}
          external={row.external}
          totalMarks={row.totalMarks}
          totalMax={row.totalMax}
          totalPercent={row.totalPercent}
        />
      ) : null}

      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
        <span className="text-muted-foreground">
          {row.assessments.length} assessment
          {row.assessments.length === 1 ? "" : "s"} · {graded} graded
        </span>
        {row.result?.gradeLetter ? (
          <span className="font-medium text-foreground">
            Final grade {row.result.gradeLetter}
            {row.result.countsTowardGpa ? "" : " (excluded from CGPA)"}
          </span>
        ) : (
          <span className="text-muted-foreground">Not graded yet</span>
        )}
      </div>

      <Link href="/marks" className="text-xs text-primary underline">
        Record marks →
      </Link>
    </div>
  )
}
