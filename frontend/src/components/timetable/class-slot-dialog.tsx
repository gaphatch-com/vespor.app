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
import { DegradedNote } from "@/components/shared/async-states"
import { useSubjects } from "@/hooks/use-subjects"
import {
  useCreateClassSlot,
  useUpdateClassSlot,
  type ClassSlot,
  type DayOfWeek,
} from "@/hooks/use-class-slots"

const DAYS: { value: DayOfWeek; label: string }[] = [
  { value: "MON", label: "Monday" },
  { value: "TUE", label: "Tuesday" },
  { value: "WED", label: "Wednesday" },
  { value: "THU", label: "Thursday" },
  { value: "FRI", label: "Friday" },
  { value: "SAT", label: "Saturday" },
  { value: "SUN", label: "Sunday" },
]

const fieldClass =
  "w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"

export function ClassSlotDialog({
  open,
  onOpenChange,
  slot,
  defaultDay,
  defaultStart,
  defaultEnd,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  slot?: ClassSlot | null
  defaultDay?: DayOfWeek
  /** Prefill for create mode — the tapped cell's times, not always 09:00. */
  defaultStart?: string
  defaultEnd?: string
}) {
  const isEdit = Boolean(slot)
  const {
    data: subjects,
    isError: subjectsError,
    degraded: subjectsDegraded,
    refetch: refetchSubjects,
  } = useSubjects()
  const subjectsFailed = subjectsError || subjectsDegraded
  const create = useCreateClassSlot()
  const update = useUpdateClassSlot()

  const [subjectId, setSubjectId] = useState("")
  const [day, setDay] = useState<DayOfWeek>("MON")
  const [startTime, setStartTime] = useState("09:00")
  const [endTime, setEndTime] = useState("10:00")
  const [room, setRoom] = useState("")

  useEffect(() => {
    if (open) {
      setSubjectId(slot?.subject.id ?? "")
      setDay(slot?.day ?? defaultDay ?? "MON")
      setStartTime(slot?.startTime ?? defaultStart ?? "09:00")
      setEndTime(slot?.endTime ?? defaultEnd ?? "10:00")
      setRoom(slot?.room ?? "")
    }
  }, [open, slot, defaultDay, defaultStart, defaultEnd])

  const pending = create.isPending || update.isPending

  async function onSubmit() {
    if (!subjectId) {
      toast.error("Pick a subject")
      return
    }
    if (!startTime || !endTime) {
      toast.error("Set a start and end time")
      return
    }
    if (endTime <= startTime) {
      toast.error("End time must be after the start time")
      return
    }

    const input = {
      subjectId,
      day,
      startTime,
      endTime,
      room: room.trim() || null,
    }

    try {
      if (isEdit && slot) {
        await update.mutateAsync({ id: slot.id, ...input })
        toast.success("Class updated")
      } else {
        await create.mutateAsync(input)
        toast.success("Class added")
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
          <DialogTitle>{isEdit ? "Edit class" : "Add a class"}</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Subject
            </label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className={fieldClass}
            >
              <option value="" disabled>
                Select a subject
              </option>
              {(subjects ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {subjectsFailed ? (
              <DegradedNote onRetry={() => void refetchSubjects()}>
                Couldn&apos;t load your subjects.
              </DegradedNote>
            ) : null}
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Day
            </label>
            <select
              value={day}
              onChange={(e) => setDay(e.target.value as DayOfWeek)}
              className={fieldClass}
            >
              {DAYS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Starts
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className={`readout ${fieldClass}`}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Ends
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className={`readout ${fieldClass}`}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Room (optional)
            </label>
            <Input
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="e.g. Block C, Room 204"
            />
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
            {pending ? "Saving…" : isEdit ? "Save" : "Add class"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
