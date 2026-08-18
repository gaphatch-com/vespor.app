"use client"

import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/shared/async-states"
import { useConfirm } from "@/components/shared/confirm-dialog"
import { fmtMonth } from "@/features/resume/components/resume-pdf"
import {
  useResumeEducation,
  useAddEducation,
  useDeleteEducation,
  type ResumeEducation,
} from "@/features/resume/hooks/use-resume"

export function EducationSection() {
  const {
    data: rows,
    isPending,
    isError,
    degraded,
    refetch,
  } = useResumeEducation()
  const add = useAddEducation()
  const del = useDeleteEducation()
  const confirm = useConfirm()

  const [institution, setInstitution] = useState("")
  const [degree, setDegree] = useState("")
  const [fieldOfStudy, setFieldOfStudy] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [gpa, setGpa] = useState("")

  async function submit() {
    if (!institution.trim() || !degree.trim()) {
      toast.error("Add an institution and degree")
      return
    }
    try {
      await add.mutateAsync({
        institution: institution.trim(),
        degree: degree.trim(),
        fieldOfStudy: fieldOfStudy.trim() || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        gpa: gpa.trim() || undefined,
      })
      setInstitution("")
      setDegree("")
      setFieldOfStudy("")
      setStartDate("")
      setEndDate("")
      setGpa("")
    } catch {
      toast.error("Couldn't add education")
    }
  }

  async function remove(row: ResumeEducation) {
    const ok = await confirm({
      title: "Remove this entry?",
      description: `"${row.institution}" will be removed.`,
      confirmLabel: "Remove",
      destructive: true,
    })
    if (!ok) return
    try {
      await del.mutateAsync(row.id)
    } catch {
      toast.error("Couldn't remove")
    }
  }

  return (
    <Panel title="Education" bodyClassName="p-4">
      <div className="flex flex-col gap-4">
        {isPending ? (
          <Skeleton className="h-14 w-full rounded-md" />
        ) : isError || degraded ? (
          <ErrorCard onRetry={() => void refetch()} />
        ) : !rows?.length ? (
          <p className="text-sm text-muted-foreground">
            No education added yet.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {rows.map((r) => (
              <li
                key={r.id}
                className="group flex items-start justify-between gap-3 rounded-lg px-3 py-2 hover:bg-muted/60"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">
                    {r.institution}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {[r.degree, r.fieldOfStudy].filter(Boolean).join(", ")}
                    {r.gpa ? ` · GPA ${r.gpa}` : ""}
                    {r.startDate || r.endDate
                      ? ` · ${fmtMonth(r.startDate)} – ${fmtMonth(r.endDate) || "Present"}`
                      : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => remove(r)}
                  aria-label="Remove"
                  className="shrink-0 rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-col gap-2 border-t border-border pt-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              value={institution}
              onChange={(e) => setInstitution(e.target.value)}
              placeholder="Institution"
            />
            <Input
              value={degree}
              onChange={(e) => setDegree(e.target.value)}
              placeholder="Degree, e.g. B.Tech"
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              value={fieldOfStudy}
              onChange={(e) => setFieldOfStudy(e.target.value)}
              placeholder="Field of study"
            />
            <Input
              value={gpa}
              onChange={(e) => setGpa(e.target.value)}
              placeholder="GPA (optional)"
            />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          <Button
            type="button"
            size="sm"
            className="self-start"
            disabled={add.isPending}
            onClick={submit}
          >
            <Plus className="h-4 w-4" />
            Add education
          </Button>
        </div>
      </div>
    </Panel>
  )
}
