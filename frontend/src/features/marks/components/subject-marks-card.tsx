"use client"

import { Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { useConfirm } from "@/components/shared/confirm-dialog"
import { AddAssessmentForm } from "@/features/marks/components/add-assessment-form"
import { FinalGradePicker } from "@/features/marks/components/final-grade-picker"
import { MarkInput } from "@/features/marks/components/mark-input"
import { MarksColumns } from "@/features/marks/components/marks-columns"
import {
  useDeleteAssessment,
  useGradeScales,
  useSaveResult,
  useUpdateAssessment,
  type AssessmentType,
  type SubjectMarksRow,
} from "@/features/marks/hooks/use-marks"
import { scaleById } from "@/features/marks/grade-scales"
import { cn } from "@/lib/utils"

const TYPE_LABEL: Record<AssessmentType, string> = {
  ASSIGNMENT: "Assign",
  QUIZ: "Quiz",
  TEST: "Test",
  MIDTERM: "Mid",
  FINAL_EXAM: "Final",
  LAB: "Lab",
  PROJECT: "Project",
  PRESENTATION: "Talk",
}

/**
 * One subject's full marks tree: split columns, assessment rows with
 * blur-save MarkInput, the add form, and the final-grade picker. Mounted by
 * /marks (grid of all subjects) AND the subject hub's Marks tab — one
 * implementation, two homes.
 */
export function SubjectMarksCard({
  row,
  scaleId,
}: {
  row: SubjectMarksRow
  scaleId: string | null
}) {
  const { data: scales } = useGradeScales()
  const update = useUpdateAssessment()
  const remove = useDeleteAssessment()
  const confirm = useConfirm()
  const saveResult = useSaveResult()

  const scale = scales ? scaleById(scales, scaleId) : undefined
  const excluded = row.result?.countsTowardGpa === false

  return (
    <Panel
      title={row.subject.name}
      headerRight={
        <span className="text-xs text-muted-foreground">
          {[
            row.subject.code,
            row.subject.creditHours != null
              ? `${row.subject.creditHours} credits`
              : null,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      }
      bodyClassName="flex flex-col gap-3"
      className={cn(excluded && "opacity-70")}
    >
      {row.splitEnabled ? (
        <MarksColumns
          internal={row.internal}
          external={row.external}
          totalMarks={row.totalMarks}
          totalMax={row.totalMax}
          totalPercent={row.totalPercent}
        />
      ) : null}

      {row.assessments.length > 0 ? (
        <ul className="flex flex-col">
          {row.assessments.map((a) => (
            <li
              key={a.id}
              className="group flex items-center gap-2.5 border-b border-border py-2 last:border-b-0"
            >
              {/* A one-pixel spine, not a colour badge: internal and external
                  need to be distinguishable at a glance without adding a
                  second colour language to the page. */}
              <span
                aria-hidden
                className={cn(
                  "h-8 w-px shrink-0",
                  a.category === "EXTERNAL" ? "bg-foreground" : "bg-border"
                )}
              />
              <span className="w-14 shrink-0 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {TYPE_LABEL[a.type]}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm text-foreground">
                {a.title}
                {row.splitEnabled ? (
                  <span className="ml-1.5 text-[10px] uppercase text-muted-foreground">
                    {a.category === "EXTERNAL" ? "ext" : "int"}
                  </span>
                ) : null}
              </span>
              <MarkInput
                label={`Marks for ${a.title}`}
                initial={a.marksObtained}
                max={a.maxMarks}
                onSave={async (value) => {
                  await update.mutateAsync({ id: a.id, marksObtained: value })
                }}
              />
              <button
                onClick={async () => {
                  // A mark is real academic data — never one accidental hover-
                  // click away from gone. Same confirm idiom as timetable.
                  if (
                    !(await confirm({
                      title: "Delete assessment?",
                      description: `"${a.title}" and its mark will be removed. This can't be undone.`,
                      destructive: true,
                    }))
                  )
                    return
                  try {
                    await remove.mutateAsync(a.id)
                  } catch {
                    toast.error("Could not delete that")
                  }
                }}
                aria-label={`Delete ${a.title}`}
                className="shrink-0 text-muted-foreground transition hover:text-destructive focus:opacity-100 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 sm:opacity-0"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <AddAssessmentForm
        subjectId={row.subject.id}
        splitEnabled={row.splitEnabled}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        {scale ? (
          <FinalGradePicker
            scale={scale}
            gradeLetter={row.result?.gradeLetter ?? null}
            basisPercent={row.basisPercent}
            onSave={async (letter, value) => {
              await saveResult.mutateAsync({
                subjectId: row.subject.id,
                gradeLetter: letter,
                gradeValue: value,
                scaleId: scale.id,
              })
            }}
          />
        ) : (
          <Skeleton className="h-8 w-48" />
        )}

        {/* Pass/fail, audited and transferred subjects have a grade but must
            not move the average. */}
        {row.result ? (
          <button
            onClick={async () => {
              try {
                await saveResult.mutateAsync({
                  subjectId: row.subject.id,
                  gradeLetter: row.result?.gradeLetter ?? null,
                  gradeValue: row.result?.gradeValue ?? null,
                  countsTowardGpa: excluded,
                })
              } catch {
                toast.error("Could not change that")
              }
            }}
            className="rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            {excluded ? "Excluded from CGPA" : "Counts toward CGPA"}
          </button>
        ) : null}
      </div>
    </Panel>
  )
}
