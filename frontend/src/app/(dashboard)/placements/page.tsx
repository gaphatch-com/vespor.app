"use client"

import { useState } from "react"
import { Briefcase, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/layout/page-header"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { ApplicationBoard } from "@/features/placements/components/application-board"
import { ApplicationDialog } from "@/features/placements/components/application-dialog"
import { PipelineSummary } from "@/features/placements/components/pipeline-summary"
import {
  useInternshipApplications,
  useUpdateApplication,
  type ApplicationStage,
  type InternshipApplication,
} from "@/features/placements/hooks/use-internship-applications"

export default function PlacementsPage() {
  const {
    data: applications,
    isPending,
    isError,
    degraded,
    refetch,
  } = useInternshipApplications()
  const update = useUpdateApplication()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<InternshipApplication | null>(null)

  function openCreate() {
    setEditing(null)
    setDialogOpen(true)
  }

  function openEdit(app: InternshipApplication) {
    setEditing(app)
    setDialogOpen(true)
  }

  async function onMove(app: InternshipApplication, stage: ApplicationStage) {
    try {
      await update.mutateAsync({ id: app.id, stage })
    } catch {
      toast.error("Couldn't move. Try again.")
    }
  }

  const all = applications ?? []
  const active = all.filter(
    (a) => a.stage !== "REJECTED" && a.stage !== "WITHDRAWN"
  )

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <PageHeader
        eyebrow="Career · Placements"
        title="Every application,"
        accent="one board"
        subtitle={
          applications
            ? `${active.length} active application${active.length === 1 ? "" : "s"}.`
            : "Track internship and job applications through every stage."
        }
        actions={
          <Button onClick={openCreate} size="sm">
            <Plus className="h-4 w-4" />
            Add application
          </Button>
        }
      />

      {isPending ? (
        <PageSkeleton rows={3} />
      ) : isError || degraded ? (
        // The whole-page "Track your first application" invitation used to
        // cover the failure case too — shown to a student with fifteen in
        // flight, it reads as though the board lost them.
        <ErrorCard onRetry={() => void refetch()} />
      ) : all.length > 0 ? (
        <>
          <PipelineSummary active={active} />
          <ApplicationBoard
            applications={all}
            onEdit={openEdit}
            onMove={onMove}
          />
        </>
      ) : (
        <EmptyState
          icon={Briefcase}
          title="Track your first application"
          description="Add companies and roles you're applying to, and drag cards across stages as you hear back."
          action={{ label: "Add application", onClick: openCreate }}
        />
      )}

      <ApplicationDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        application={editing}
      />
    </div>
  )
}
