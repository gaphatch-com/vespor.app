"use client"

import { useState } from "react"
import { CalendarCheck, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { EmptyState } from "@/components/shared/empty-state"
import { useConfirm } from "@/components/shared/confirm-dialog"
import { ClassSlotDialog } from "@/components/timetable/class-slot-dialog"
import { ClassSlotBlock } from "@/components/timetable/class-slot-block"
import {
  useClassSlots,
  useDeleteClassSlot,
  type ClassSlot,
  type DayOfWeek,
} from "@/hooks/use-class-slots"

const DAY_COLUMNS: { value: DayOfWeek; label: string }[] = [
  { value: "MON", label: "MON" },
  { value: "TUE", label: "TUE" },
  { value: "WED", label: "WED" },
  { value: "THU", label: "THU" },
  { value: "FRI", label: "FRI" },
  { value: "SAT", label: "SAT" },
]

export default function TimetablePage() {
  const { data: slots, isLoading } = useClassSlots()
  const del = useDeleteClassSlot()
  const confirm = useConfirm()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<ClassSlot | null>(null)

  function openCreate() {
    setEditing(null)
    setDialogOpen(true)
  }

  function openEdit(slot: ClassSlot) {
    setEditing(slot)
    setDialogOpen(true)
  }

  async function onDelete(slot: ClassSlot) {
    const ok = await confirm({
      title: "Delete this class?",
      description: `${slot.subject.name} will be removed from your timetable.`,
      confirmLabel: "Delete",
      destructive: true,
    })
    if (!ok) return
    try {
      await del.mutateAsync(slot.id)
      toast.success("Class removed")
    } catch {
      toast.error("Couldn't delete. Try again.")
    }
  }

  const allSlots = slots ?? []

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5">
      {/* Boot header */}
      <div className="cr-boot flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-mono text-primary">WEEKLY PLAN // SCHEDULE</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">
            Timetable
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <StatusLamp tone="live" label="LIVE" />
          <Button onClick={openCreate} size="sm" className="pressable">
            <Plus className="h-4 w-4" />
            Add class
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
          {DAY_COLUMNS.map((d) => (
            <Skeleton key={d.value} className="h-40 w-full rounded-md" />
          ))}
        </div>
      ) : allSlots.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No classes yet"
          description="Add your weekly class schedule to see it laid out here."
          action={{ label: "Add class", onClick: openCreate }}
        />
      ) : (
        <Panel title="SCHEDULE // MON–SAT" bodyClassName="p-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
            {DAY_COLUMNS.map((d, i) => {
              const daySlots = allSlots
                .filter((s) => s.day === d.value)
                .sort((a, b) => a.startTime.localeCompare(b.startTime))
              return (
                <div
                  key={d.value}
                  className="cr-boot flex flex-col gap-2"
                  style={{ animationDelay: `${0.04 * i}s` }}
                >
                  <span className="label-mono text-center">{d.label}</span>
                  <div className="flex flex-col gap-2 rounded-md border border-dashed border-border p-2 sm:min-h-[10rem]">
                    {daySlots.length === 0 ? (
                      <p className="label-mono px-1 py-3 text-center">
                        NO CLASSES
                      </p>
                    ) : (
                      daySlots.map((slot) => (
                        <ClassSlotBlock
                          key={slot.id}
                          slot={slot}
                          onEdit={() => openEdit(slot)}
                          onDelete={() => onDelete(slot)}
                        />
                      ))
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </Panel>
      )}

      <ClassSlotDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        slot={editing}
      />
    </div>
  )
}
