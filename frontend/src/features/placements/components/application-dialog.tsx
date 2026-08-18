"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Panel } from "@/components/control/panel"
import { useConfirm } from "@/components/shared/confirm-dialog"
import {
  useCreateApplication,
  useUpdateApplication,
  useDeleteApplication,
  APPLICATION_STAGES,
  type ApplicationStage,
  type InternshipApplication,
} from "@/features/placements/hooks/use-internship-applications"
import { fieldClass } from "@/lib/field"

const STAGE_LABELS: Record<ApplicationStage, string> = {
  WISHLIST: "Wishlist",
  APPLIED: "Applied",
  OA: "OA",
  INTERVIEW: "Interview",
  OFFER: "Offer",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
}


function toDateInput(iso: string | null) {
  if (!iso) return ""
  return new Date(iso).toISOString().slice(0, 10)
}

export function ApplicationDialog({
  open,
  onOpenChange,
  application,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  application?: InternshipApplication | null
}) {
  const isEdit = Boolean(application)
  const create = useCreateApplication()
  const update = useUpdateApplication()
  const del = useDeleteApplication()
  const confirm = useConfirm()

  const [company, setCompany] = useState("")
  const [role, setRole] = useState("")
  const [stage, setStage] = useState<ApplicationStage>("WISHLIST")
  const [appliedDate, setAppliedDate] = useState("")
  const [deadline, setDeadline] = useState("")
  const [location, setLocation] = useState("")
  const [jobUrl, setJobUrl] = useState("")
  const [notes, setNotes] = useState("")

  useEffect(() => {
    if (open) {
      setCompany(application?.company ?? "")
      setRole(application?.role ?? "")
      setStage(application?.stage ?? "WISHLIST")
      setAppliedDate(toDateInput(application?.appliedDate ?? null))
      setDeadline(toDateInput(application?.deadline ?? null))
      setLocation(application?.location ?? "")
      setJobUrl(application?.jobUrl ?? "")
      setNotes(application?.notes ?? "")
    }
  }, [open, application])

  const pending = create.isPending || update.isPending || del.isPending

  async function onSubmit() {
    if (!company.trim() || !role.trim()) {
      toast.error("Company and role are required")
      return
    }
    const input = {
      company: company.trim(),
      role: role.trim(),
      stage,
      appliedDate: appliedDate || undefined,
      deadline: deadline || undefined,
      location: location.trim() || undefined,
      jobUrl: jobUrl.trim() || undefined,
      notes: notes.trim() || undefined,
    }
    try {
      if (isEdit && application) {
        await update.mutateAsync({ id: application.id, ...input })
        toast.success("Application updated")
      } else {
        await create.mutateAsync(input)
        toast.success("Application added")
      }
      onOpenChange(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong")
    }
  }

  async function onDelete() {
    if (!application) return
    const ok = await confirm({
      title: "Delete this application?",
      description: `${application.company} — ${application.role} will be removed.`,
      confirmLabel: "Delete",
      destructive: true,
    })
    if (!ok) return
    try {
      await del.mutateAsync(application.id)
      toast.success("Application deleted")
      onOpenChange(false)
    } catch {
      toast.error("Couldn't delete")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined} className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit application" : "Add application"}</DialogTitle>
        </DialogHeader>

        <Panel bodyClassName="p-4">
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="app-company" className="label-mono">
                  Company
                </label>
                <Input
                  id="app-company"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Acme Corp"
                  autoFocus
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="app-role" className="label-mono">
                  Role
                </label>
                <Input
                  id="app-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. SWE Intern"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="label-mono">Stage</label>
              <div className="flex flex-wrap gap-2">
                {APPLICATION_STAGES.map((s) => (
                  <Button
                    key={s}
                    type="button"
                    size="sm"
                    variant={stage === s ? "default" : "secondary"}
                    onClick={() => setStage(s)}
                    className="pressable text-xs"
                  >
                    {STAGE_LABELS[s]}
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="app-applied" className="label-mono">
                  Applied date
                </label>
                <input
                  id="app-applied"
                  type="date"
                  value={appliedDate}
                  onChange={(e) => setAppliedDate(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="app-deadline" className="label-mono">
                  Deadline
                </label>
                <input
                  id="app-deadline"
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className={fieldClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="app-location" className="label-mono">
                  Location
                </label>
                <Input
                  id="app-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Remote, Bengaluru"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="app-url" className="label-mono">
                  Job posting URL
                </label>
                <Input
                  id="app-url"
                  value={jobUrl}
                  onChange={(e) => setJobUrl(e.target.value)}
                  placeholder="https://..."
                  type="url"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="app-notes" className="label-mono">
                Notes
              </label>
              <textarea
                id="app-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Referral contact, interview prep notes, recruiter info…"
                rows={3}
                className={fieldClass}
              />
            </div>
          </div>
        </Panel>

        <div className="flex items-center justify-between gap-2">
          {isEdit ? (
            <Button
              variant="ghost"
              onClick={onDelete}
              disabled={pending}
              className="pressable text-destructive"
            >
              Delete
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={pending}
              className="pressable"
            >
              Cancel
            </Button>
            <Button onClick={onSubmit} disabled={pending} className="pressable">
              {pending ? "Saving…" : isEdit ? "Save" : "Add application"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
