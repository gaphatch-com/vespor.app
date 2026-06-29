"use client"

import { useState } from "react"
import { BookOpen, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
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
    if (!window.confirm(`Delete "${subject.name}"? This can't be undone.`))
      return
    try {
      await del.mutateAsync(subject.id)
      toast.success("Subject deleted")
    } catch {
      toast.error("Couldn't delete. Please try again.")
    }
  }

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-foreground">
            Subjects
          </h1>
          <p className="text-sm text-muted-foreground">
            Organize everything you study, by subject.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add subject
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-36 w-full rounded-xl" />
          ))}
        </div>
      ) : subjects && subjects.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => (
            <SubjectCard
              key={subject.id}
              subject={subject}
              onEdit={() => openEdit(subject)}
              onDelete={() => onDelete(subject)}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <BookOpen className="h-6 w-6 text-muted-foreground" />
          </span>
          <div>
            <p className="font-medium text-foreground">No subjects yet</p>
            <p className="text-sm text-muted-foreground">
              Add your first subject to start organizing.
            </p>
          </div>
          <Button onClick={openCreate}>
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
