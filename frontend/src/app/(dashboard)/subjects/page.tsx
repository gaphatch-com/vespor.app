"use client"

import { useState } from "react"
import { BookOpen, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/layout/page-header"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { useConfirm } from "@/components/shared/confirm-dialog"
import { SubjectCard } from "@/features/subjects/components/subject-card"
import { SubjectDialog } from "@/features/subjects/components/subject-dialog"
import {
  useSubjects,
  useDeleteSubject,
  type Subject,
} from "@/features/subjects/hooks/use-subjects"

export default function SubjectsPage() {
  const {
    data: subjects,
    isPending,
    isError,
    degraded,
    refetch,
  } = useSubjects()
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
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        eyebrow="Semester"
        title="Your"
        accent="subjects"
        subtitle={
          subjects !== undefined
            ? `${list.length} course${list.length === 1 ? "" : "s"} you're tracking.`
            : "Every course you're tracking."
        }
        actions={
          <Button onClick={openCreate} size="sm">
            <Plus className="h-4 w-4" />
            Add subject
          </Button>
        }
      />

      {/* Four states, in order. The error branch is the one that matters:
          without it a failed /api/subjects fell through to the empty state and
          told a student with twelve subjects to add their first. */}
      {isPending ? (
        <PageSkeleton />
      ) : isError || degraded ? (
        <ErrorCard
          onRetry={() => void refetch()}
          title="Couldn't load your subjects"
        />
      ) : list.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="Add your first subject"
          description="Start organizing your notes, tasks, files, and attendance by course."
          action={{ label: "Add subject", onClick: openCreate }}
        />
      ) : (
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
      )}

      <SubjectDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        subject={editing}
      />
    </div>
  )
}
