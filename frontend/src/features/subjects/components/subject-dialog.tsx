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
import {
  useCreateSubject,
  useUpdateSubject,
  type Subject,
} from "@/features/subjects/hooks/use-subjects"
import {
  SUBJECT_BG,
  SUBJECT_COLOR_KEYS,
  subjectColorKey,
  type SubjectColorKey,
} from "@/lib/subject-colors"
import { cn } from "@/lib/utils"

// This dialog is the only place in the app that WRITES Subject.color, so it
// is where the hex-to-token migration has to happen. New writes store a token
// key; the six legacy hex stay in the database and map display-side forever
// via subjectColorKey (contracts §5.3, DEC-039).

/** "Choose color #3E8E68" is useless read aloud. Name the colors. */
const SUBJECT_COLOR_LABEL: Record<SubjectColorKey, string> = {
  "subject-1": "ember",
  "subject-2": "amber",
  "subject-3": "green",
  "subject-4": "violet",
  "subject-5": "rose",
  "subject-6": "blue",
}

/* Static ring map — Tailwind cannot see a computed `ring-subject-${n}`. Local
   to this file: lib/subject-colors.ts is Plan 01's and read-only. */
const SUBJECT_RING: Record<SubjectColorKey, string> = {
  "subject-1": "ring-subject-1",
  "subject-2": "ring-subject-2",
  "subject-3": "ring-subject-3",
  "subject-4": "ring-subject-4",
  "subject-5": "ring-subject-5",
  "subject-6": "ring-subject-6",
}

export function SubjectDialog({
  open,
  onOpenChange,
  subject,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  subject?: Subject | null
}) {
  const isEdit = Boolean(subject)
  const create = useCreateSubject()
  const update = useUpdateSubject()

  const [name, setName] = useState("")
  const [code, setCode] = useState("")
  const [creditHours, setCreditHours] = useState("")
  const [color, setColor] = useState<SubjectColorKey>(SUBJECT_COLOR_KEYS[0])

  useEffect(() => {
    if (open) {
      setName(subject?.name ?? "")
      setCode(subject?.code ?? "")
      setCreditHours(subject?.creditHours ? String(subject.creditHours) : "")
      // Load-bearing: a subject saved with #3E8E68 must open with the green
      // swatch already selected. Seeding the raw value would leave nothing
      // selected and silently reset the student's color on save.
      setColor(subjectColorKey(subject?.color))
    }
  }, [open, subject])

  const pending = create.isPending || update.isPending

  async function onSubmit() {
    if (!name.trim()) {
      toast.error("Subject name is required")
      return
    }
    const input = {
      name: name.trim(),
      code: code.trim() || null,
      color,
      creditHours: creditHours ? Number(creditHours) : null,
    }
    try {
      if (isEdit && subject) {
        await update.mutateAsync({ id: subject.id, ...input })
        toast.success("Subject updated")
      } else {
        await create.mutateAsync(input)
        toast.success("Subject added")
      }
      onOpenChange(false)
    } catch {
      toast.error("Something went wrong. Please try again.")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle className="font-display text-xl font-semibold tracking-tight">
            {isEdit ? "Edit subject" : "Add subject"}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Name
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Data Structures"
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Code
              </label>
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="CS201"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Credit hours
              </label>
              <Input
                type="number"
                min="0"
                value={creditHours}
                onChange={(e) => setCreditHours(e.target.value)}
                placeholder="4"
                className="readout"
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Color
            </label>
            <div className="flex flex-wrap gap-2.5">
              {SUBJECT_COLOR_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setColor(key)}
                  aria-label={`Choose ${SUBJECT_COLOR_LABEL[key]}`}
                  aria-pressed={color === key}
                  className={cn(
                    // Selection is a ring, focus is an outline — deliberately
                    // different properties, so a focused swatch never hides
                    // which swatch is chosen.
                    "h-7 w-7 rounded-full ring-offset-2 ring-offset-card transition-shadow duration-150 focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                    SUBJECT_BG[key],
                    color === key && `ring-2 ${SUBJECT_RING[key]}`
                  )}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={pending}
          >
            Cancel
          </Button>
          <Button onClick={onSubmit} disabled={pending}>
            {pending ? "Saving…" : isEdit ? "Save" : "Add subject"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
