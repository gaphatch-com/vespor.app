"use client"

import { useState } from "react"
import { BookOpen, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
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
    <div className="cr-boot mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground">
            Subjects
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {subjects
              ? `${list.length} course${list.length === 1 ? "" : "s"} you're tracking.`
              : "Every course you're tracking."}
          </p>
        </div>
        <Button onClick={openCreate} size="sm">
          <Plus className="h-4 w-4" />
          Add subject
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-xl" />
          ))}
        </div>
      ) : list.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((subject) => (
            <SubjectCard
              key={subject.id}
              subject={subject}
              onEdit={() => openEdit(subject)}
              onDelete={() => onDelete(subject)}
            />
          ))}
        </div>
      ) : (
        <div className="panel flex flex-col items-center gap-3 rounded-xl px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/[0.08] text-primary">
            <BookOpen className="h-6 w-6" />
          </span>
          <h3 className="font-display text-lg font-semibold text-foreground">
            Add your first subject
          </h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            Start organizing your notes, tasks, files, and attendance by
            course.
          </p>
          <Button onClick={openCreate} className="mt-2">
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
