"use client"

import { Check, Clock, Sparkles, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  useUpdateScheduleBlock,
  useDeleteScheduleBlock,
  type ScheduleBlock,
} from "@/features/schedule/hooks/use-schedule"

export function ClassSlotRow({
  startTime,
  endTime,
  title,
  room,
}: {
  startTime: string
  endTime: string
  title: string
  room: string | null
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-sm">
      <Clock className="h-4 w-4 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground">
          Class · {startTime}–{endTime}
          {room ? ` · ${room}` : ""}
        </p>
      </div>
    </div>
  )
}

export function ScheduleBlockRow({ block, date }: { block: ScheduleBlock; date: string }) {
  const update = useUpdateScheduleBlock(date)
  const del = useDeleteScheduleBlock(date)

  async function toggleComplete() {
    try {
      await update.mutateAsync({ id: block.id, completed: !block.completed })
    } catch {
      toast.error("Couldn't update")
    }
  }

  async function remove() {
    try {
      await del.mutateAsync(block.id)
    } catch {
      toast.error("Couldn't delete")
    }
  }

  return (
    <div
      className={`group flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors ${
        block.completed
          ? "border-border bg-muted/20 opacity-60"
          : "border-primary/20 bg-primary/3"
      }`}
    >
      <button
        type="button"
        onClick={toggleComplete}
        aria-label={block.completed ? "Mark not done" : "Mark done"}
        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
          block.completed
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border text-transparent hover:border-primary/50"
        }`}
      >
        <Check className="h-3.5 w-3.5" />
      </button>

      <div className="min-w-0 flex-1">
        <p
          className={`font-medium ${
            block.completed ? "text-muted-foreground line-through" : "text-foreground"
          }`}
        >
          {block.label}
        </p>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          {block.source === "GENERATED" ? (
            <Sparkles className="h-3 w-3 shrink-0" />
          ) : null}
          {block.startTime}–{block.endTime}
          {block.subject ? ` · ${block.subject.name}` : ""}
        </p>
      </div>

      <Button
        size="sm"
        variant="ghost"
        onClick={remove}
        aria-label="Remove block"
        className="pressable h-7 w-7 shrink-0 p-0 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  )
}
