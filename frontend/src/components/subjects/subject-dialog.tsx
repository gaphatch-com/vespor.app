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
} from "@/hooks/use-subjects"

// The 6-shade subject palette — a grayscale ramp for the black-and-white theme.
// These are stored per-subject (theme-independent), so the range is kept in the
// mid greys that stay legible on BOTH the light and dark backgrounds.
const COLORS = [
  "#6E6E6E",
  "#838383",
  "#989898",
  "#ADADAD",
  "#C2C2C2",
  "#D7D7D7",
]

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
  const [color, setColor] = useState(COLORS[0])

  useEffect(() => {
    if (open) {
      setName(subject?.name ?? "")
      setCode(subject?.code ?? "")
      setCreditHours(subject?.creditHours ? String(subject.creditHours) : "")
      setColor(subject?.color ?? COLORS[0])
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
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Choose color ${c}`}
                  className="h-7 w-7 rounded-full transition-shadow duration-150"
                  style={{
                    backgroundColor: c,
                    boxShadow:
                      color === c
                        ? `0 0 0 2px hsl(var(--card)), 0 0 0 4px ${c}`
                        : "none",
                  }}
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
