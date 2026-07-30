"use client"

import { useState } from "react"
import { Briefcase, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { PageHeader } from "@/components/layout/page-header"
import { ApplicationBoard } from "@/components/placements/application-board"
import { ApplicationDialog } from "@/components/placements/application-dialog"
import {
  useInternshipApplications,
  useUpdateApplication,
  type ApplicationStage,
  type InternshipApplication,
} from "@/hooks/use-internship-applications"
import { toast } from "sonner"

export default function PlacementsPage() {
  const { data: applications, isLoading } = useInternshipApplications()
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
  const active = all.filter((a) => a.stage !== "REJECTED" && a.stage !== "WITHDRAWN")

  return (
    <div className="cr-boot mx-auto flex max-w-6xl flex-col gap-6">
      <PageHeader
        title="Placements"
        subtitle={
          applications
            ? `${active.length} active application${active.length === 1 ? "" : "s"}.`
            : "Track internship and job applications through every stage."
        }
        action={
          <Button onClick={openCreate} size="sm">
            <Plus className="h-4 w-4" />
            Add application
          </Button>
        }
      />

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40 w-full rounded-md" />
          ))}
        </div>
      ) : all.length > 0 ? (
        <ApplicationBoard applications={all} onEdit={openEdit} onMove={onMove} />
      ) : (
        <div className="panel flex flex-col items-center gap-3 rounded-xl px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/[0.08] text-primary">
            <Briefcase className="h-6 w-6" />
          </span>
          <h3 className="font-display text-lg font-semibold text-foreground">
            Track your first application
          </h3>
          <p className="max-w-sm text-sm text-muted-foreground">
            Add companies and roles you&apos;re applying to, and drag cards across
            stages as you hear back.
          </p>
          <Button onClick={openCreate} className="mt-2">
            <Plus className="h-4 w-4" />
            Add application
          </Button>
        </div>
      )}

      <ApplicationDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        application={editing}
      />
    </div>
  )
}
