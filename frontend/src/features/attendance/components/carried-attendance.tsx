"use client"

import { useEffect, useState } from "react"
import { History } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { useSetCarriedAttendance } from "@/features/attendance/hooks/use-attendance"
import { fieldClass as baseFieldClass } from "@/lib/field"
import { cn } from "@/lib/utils"

// Two small number inputs sit side by side here, so this is the one caller that
// overrides the shared full width.
const fieldClass = cn(baseFieldClass, "w-20")

/**
 * Attendance from before the student started using Vespor. Without this a
 * student who joins in week 9 either logs nine weeks of classes by hand or
 * reads a percentage that describes the wrong slice of the term — the counts
 * here are added to everything derived from real records.
 */
export function CarriedAttendance({
  subjectId,
  subjectName,
  attended,
  total,
}: {
  subjectId: string
  subjectName: string
  attended: number
  total: number
}) {
  const save = useSetCarriedAttendance()
  const [draftAttended, setDraftAttended] = useState(String(attended))
  const [draftTotal, setDraftTotal] = useState(String(total))

  // Re-sync when the student switches subject — this component stays mounted.
  useEffect(() => {
    setDraftAttended(String(attended))
    setDraftTotal(String(total))
  }, [subjectId, attended, total])

  const parsedAttended = Number(draftAttended)
  const parsedTotal = Number(draftTotal)
  const valid =
    Number.isInteger(parsedAttended) &&
    Number.isInteger(parsedTotal) &&
    parsedAttended >= 0 &&
    parsedTotal >= 0 &&
    parsedAttended <= parsedTotal
  const dirty = parsedAttended !== attended || parsedTotal !== total

  async function onSave() {
    try {
      await save.mutateAsync({
        subjectId,
        manualAttendedAdjust: parsedAttended,
        manualTotalAdjust: parsedTotal,
      })
      toast.success("Earlier classes saved")
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Couldn't save. Try again."
      )
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-border pt-4">
      <div className="flex items-center gap-2">
        <History className="h-4 w-4 text-muted-foreground" />
        <p className="text-xs font-medium text-muted-foreground">
          Classes before you joined Vespor
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Attended</span>
          <input
            type="number"
            min={0}
            className={fieldClass}
            value={draftAttended}
            onChange={(e) => setDraftAttended(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-muted-foreground">Held</span>
          <input
            type="number"
            min={0}
            className={fieldClass}
            value={draftTotal}
            onChange={(e) => setDraftTotal(e.target.value)}
          />
        </label>
        <Button
          size="sm"
          onClick={onSave}
          disabled={!valid || !dirty || save.isPending}
        >
          Save
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        {valid
          ? parsedTotal === 0
            ? `Nothing carried over for ${subjectName}.`
            : `${parsedAttended} of ${parsedTotal} earlier classes count toward ${subjectName}.`
          : "Attended can't be more than held."}
      </p>
    </div>
  )
}
