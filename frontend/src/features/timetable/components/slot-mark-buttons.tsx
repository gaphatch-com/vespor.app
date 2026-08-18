"use client"

import { useState } from "react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import {
  useMarkAttendance,
  type AttendanceStatus,
} from "@/features/attendance/hooks/use-attendance"
import type { ClassSlot } from "@/features/timetable/hooks/use-class-slots"

type MarkChoice = AttendanceStatus | "CANCELLED"

const CHOICES: { key: MarkChoice; label: string; className: string }[] = [
  {
    key: "PRESENT",
    label: "Present",
    className: "border-safe/30 bg-safe/10 text-safe hover:bg-safe/20",
  },
  {
    key: "ABSENT",
    label: "Absent",
    className:
      "border-critical/30 bg-critical/10 text-critical hover:bg-critical/20",
  },
  {
    key: "CANCELLED",
    label: "Cancelled",
    className:
      "border-border bg-transparent text-muted-foreground hover:bg-muted/60",
  },
]

/**
 * Inline mark buttons for one of today's classes. Server semantics unchanged
 * (POST /api/attendance): `slotId` names this exact class, `status: null` +
 * `sessionStatus: "CANCELLED"` voids it, and marking again corrects the
 * earlier answer. Local `marked` state shows this visit's answer; the Today
 * screen and /attendance remain the full-state surfaces.
 */
export function SlotMarkButtons({ slot }: { slot: ClassSlot }) {
  const mark = useMarkAttendance()
  const [marked, setMarked] = useState<MarkChoice | null>(null)

  async function run(choice: MarkChoice) {
    try {
      await mark.mutateAsync(
        choice === "CANCELLED"
          ? {
              subjectId: slot.subject.id,
              slotId: slot.id,
              status: null,
              sessionStatus: "CANCELLED",
            }
          : { subjectId: slot.subject.id, slotId: slot.id, status: choice }
      )
      setMarked(choice)
      toast.success(
        choice === "CANCELLED"
          ? "Class cancelled"
          : `Marked ${choice.toLowerCase()}`
      )
    } catch {
      toast.error("Couldn't save. Try again.")
    }
  }

  return (
    <div
      role="group"
      aria-label={`Mark today's ${slot.subject.name} class`}
      className="flex flex-wrap gap-1"
    >
      {CHOICES.map((c) => (
        <button
          key={c.key}
          type="button"
          disabled={mark.isPending}
          onClick={() => run(c.key)}
          aria-pressed={marked === c.key}
          className={cn(
            "rounded-md border px-2 py-1 text-[11px] font-medium transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
            c.className,
            marked === c.key && "ring-1 ring-current"
          )}
        >
          {c.label}
        </button>
      ))}
    </div>
  )
}
