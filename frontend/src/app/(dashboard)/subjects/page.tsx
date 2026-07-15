"use client"

import { useState } from "react"
import { BookOpen, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusLamp } from "@/components/control/status-lamp"
import { useConfirm } from "@/components/shared/confirm-dialog"
import { SubjectCard } from "@/components/subjects/subject-card"
import { SubjectDialog } from "@/components/subjects/subject-dialog"
import {
  useSubjects,
  useDeleteSubject,
  type Subject,
} from "@/hooks/use-subjects"

export default function SubjectsPage() {
  const { data: subjects, isLoading } = useSubjects()
  const del = useDeleteSubject()
  const confirm = useConfirm()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Subject | null>(null)

  function openCreate() {
    setEditing(null)
    setDialogOpen(true)
  }

  function openEdit(subject: Subject) {
    setEditing(subject)
    setDialogOpen(true)
  }

  async function onDelete(subject: Subject) {
    if (
      !(await confirm({
        title: `Delete "${subject.name}"?`,
        description: "This can't be undone.",
        destructive: true,
      }))
    )
      return
    try {
      await del.mutateAsync(subject.id)
      toast.success("Subject deleted")
    } catch {
      toast.error("Couldn't delete. Please try again.")
    }
  }

  const list = subjects ?? []

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      {/* Boot header */}
      <div className="cr-boot flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-mono text-primary">VESPOR // LIBRARY</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">
            Subjects
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Every course you&apos;re tracking, one instrument each.
          </p>
        </div>
        <div className="flex items-center gap-4">
          <StatusLamp
            tone={list.length > 0 ? "live" : "idle"}
            label={subjects ? `${list.length} REGISTERED` : "LOADING"}
            pulse={list.length > 0}
          />
          <Button onClick={openCreate} className="pressable">
            <Plus className="h-4 w-4" />
            Add subject
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-md" />
          ))}
        </div>
      ) : list.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((subject, i) => (
            <div
              key={subject.id}
              className="cr-boot"
              style={{ animationDelay: `${Math.min(i, 8) * 0.04}s` }}
            >
              <SubjectCard
                subject={subject}
                onEdit={() => openEdit(subject)}
                onDelete={() => onDelete(subject)}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="panel tick-corners cr-boot grid-field flex flex-col items-center gap-3 rounded-md px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <BookOpen className="h-6 w-6" />
          </span>
          <p className="label-mono">NO SUBJECTS REGISTERED</p>
          <h3 className="font-display text-lg font-bold text-foreground">
            Add your first subject
          </h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            Start organizing your notes, tasks, files, and attendance by
            course.
          </p>
          <Button onClick={openCreate} className="pressable mt-2">
            <Plus className="h-4 w-4" />
            Add subject
          </Button>
        </div>
      )}

      <SubjectDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        subject={editing}
      />
    </div>
  )
}
