"use client"

import { useRouter } from "next/navigation"
import { GraduationCap } from "lucide-react"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { SubjectMarksCard } from "@/features/marks/components/subject-marks-card"
import { useGradeScales, useMarks } from "@/features/marks/hooks/use-marks"

export function SubjectMarksTab({ subjectId }: { subjectId: string }) {
  const router = useRouter()
  const { data, isPending, isError, degraded, refetch } = useMarks()
  const { data: scales } = useGradeScales()

  if (isPending) return <PageSkeleton rows={2} />
  if (isError || degraded) {
    return <ErrorCard onRetry={() => void refetch()} />
  }

  const row = data?.subjects.find((r) => r.subject.id === subjectId)
  if (!row) {
    // /api/marks returns a row per subject, so this is a defensive branch —
    // reachable only if the subject was created after the marks fetch.
    return (
      <EmptyState
        icon={GraduationCap}
        title="No marks yet"
        description="Refresh, or record marks from the Marks page."
        action={{
          label: "Open Marks",
          onClick: () => router.push(`/marks?subject=${subjectId}`),
        }}
      />
    )
  }

  // Graded subjects use their snapshotted scale; ungraded fall back to the
  // profile default (then first available). Never paint every card with one
  // shared scale — that remaps UK letters onto a US 4.0 (BUG-033).
  const activeScaleId =
    row.result?.scaleId ??
    data?.gradeScaleId ??
    (scales && scales.length > 0 ? scales[0].id : null)

  return <SubjectMarksCard row={row} scaleId={activeScaleId} />
}
