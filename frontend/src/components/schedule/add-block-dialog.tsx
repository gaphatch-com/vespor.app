"use client"

import { useState } from "react"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { DegradedNote } from "@/components/shared/async-states"
import { fieldClass } from "@/lib/field"
import { useSubjects } from "@/features/subjects/hooks/use-subjects"
import { useAddScheduleBlock } from "@/features/schedule/hooks/use-schedule"


export function AddBlockDialog({
  open,
  onOpenChange,
  date,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  date: string
}) {
  const {
    data: subjects,
    isError: subjectsError,
    degraded: subjectsDegraded,
    refetch: refetchSubjects,
  } = useSubjects()
  const subjectsFailed = subjectsError || subjectsDegraded
  const add = useAddScheduleBlock()

  const [label, setLabel] = useState("")
  const [subjectId, setSubjectId] = useState("")
  const [startTime, setStartTime] = useState("18:00")
  const [endTime, setEndTime] = useState("19:00")

  async function onSubmit() {
    if (!label.trim()) {
      toast.error("Give the block a title")
      return
    }
    if (startTime >= endTime) {
      toast.error("End time must be after start time")
      return
    }
    try {
      await add.mutateAsync({
        date,
        label: label.trim(),
        startTime,
        endTime,
        subjectId: subjectId || undefined,
      })
      setLabel("")
      setSubjectId("")
      onOpenChange(false)
      toast.success("Block added")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add block")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Add a block</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="block-title" className="label-mono">
              Title
            </label>
            <Input
              id="block-title"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Read chapter 4"
              autoFocus
            />
          </div>

          {subjects && subjects.length > 0 ? (
            <div className="flex flex-col gap-1.5">
              <label className="label-mono">Subject (optional)</label>
              <Select value={subjectId} onValueChange={setSubjectId}>
                <SelectTrigger>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : subjectsFailed ? (
            // Without this the whole field disappears, which reads as "this
            // block can't be tied to a subject" rather than "we couldn't ask".
            <DegradedNote onRetry={() => void refetchSubjects()}>
              Couldn&apos;t load your subjects.
            </DegradedNote>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="block-start" className="label-mono">
                Start
              </label>
              <input
                id="block-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className={fieldClass}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="block-end" className="label-mono">
                End
              </label>
              <input
                id="block-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className={fieldClass}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            onClick={() => onOpenChange(false)}
            disabled={add.isPending}
            className="pressable"
          >
            Cancel
          </Button>
          <Button onClick={onSubmit} loading={add.isPending} className="pressable">
            {add.isPending ? "Adding…" : "Add block"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
