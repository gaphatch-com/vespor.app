"use client"

import { useRouter } from "next/navigation"
import { GraduationCap, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/shared/empty-state"
import { useConfirm } from "@/components/shared/confirm-dialog"
import { AddAssessmentForm } from "@/components/marks/add-assessment-form"
import { FinalGradePicker } from "@/components/marks/final-grade-picker"
import { ImportMarks } from "@/components/marks/import-marks"
import { MarkInput } from "@/components/marks/mark-input"
import { MarksColumns } from "@/components/marks/marks-columns"
import {
  useDeleteAssessment,
  useGradeScales,
  useMarks,
  useSaveResult,
  useUpdateAssessment,
  type AssessmentType,
  type SubjectMarksRow,
} from "@/hooks/use-marks"
import { scaleById } from "@/lib/grade-scales"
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

function SubjectCard({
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
                className="shrink-0 text-muted-foreground transition hover:text-destructive focus:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100 sm:opacity-0"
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
            className="rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {excluded ? "Excluded from CGPA" : "Counts toward CGPA"}
          </button>
        ) : null}
      </div>
    </Panel>
  )
}

export default function MarksPage() {
  const router = useRouter()
  const { data, isLoading } = useMarks()
  const { data: scales } = useGradeScales()

  const scale = scales && scales.length > 0 ? scales[0] : undefined
  // A result carries the scale it was graded on, so a student who switches
  // scales mid-degree does not silently rewrite their past terms.
  const activeScaleId =
    data?.subjects.find((s) => s.result?.scaleId)?.result?.scaleId ??
    scale?.id ??
    null

  if (isLoading) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-6">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  if (!data || data.subjects.length === 0) {
    return (
      <div className="mx-auto flex max-w-5xl flex-col gap-5">
        <PageHeader
          title="Marks"
          subtitle="Assessments, final grades and your CGPA."
        />
        <EmptyState
          icon={GraduationCap}
          title="No subjects yet"
          description="Add a subject first, then record its marks here."
          action={{
            label: "Add a subject",
            onClick: () => router.push("/subjects"),
          }}
        />
      </div>
    )
  }

  const scaleName = scales
    ? (scaleById(scales, activeScaleId)?.name ?? "No scale")
    : "…"

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        title="Marks"
        subtitle={`${scaleName} scale · ${data.gradedCredits} credits graded`}
        action={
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

      <div className="grid gap-4 xl:grid-cols-2">
        {data.subjects.map((row) => (
          <SubjectCard key={row.subject.id} row={row} scaleId={activeScaleId} />
        ))}
      </div>
    </div>
  )
}
