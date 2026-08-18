"use client"

import { Pencil, Trash2 } from "lucide-react"
import { subjectColorKey } from "@/lib/subject-colors"
import type { ClassSlot } from "@/features/timetable/hooks/use-class-slots"

/**
 * A single scheduled class — tinted by its subject's token pair, with a
 * visible name label (never color-alone) plus a mono time readout and room.
 * `subjectColorKey` maps whatever the DB holds (legacy hex, token key, null)
 * to a token, so no raw hex ever reaches an inline style (contracts §5.3).
 */
export function ClassSlotBlock({
  slot,
  onEdit,
  onDelete,
}: {
  slot: ClassSlot
  onEdit: () => void
  onDelete: () => void
}) {
  const key = subjectColorKey(slot.subject.color)

  return (
    <div
      className="pressable group relative rounded-md border-l-[3px] bg-card px-2.5 py-2"
      style={{
        backgroundColor: `hsl(var(--${key}) / 0.1)`,
        borderLeftColor: `hsl(var(--${key}))`,
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">
            {slot.subject.name}
          </p>
          <p className="readout text-xs text-muted-foreground">
            {slot.startTime}–{slot.endTime}
            {slot.room ? ` · ${slot.room}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <button
            type="button"
            onClick={onEdit}
            aria-label="Edit class"
            className="rounded p-1 text-muted-foreground hover:bg-background/60 hover:text-foreground"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label="Delete class"
            className="rounded p-1 text-muted-foreground hover:bg-background/60 hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  )
}
