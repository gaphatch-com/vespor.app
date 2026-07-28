"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { CalendarCheck, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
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
  { value: "MON", label: "Mon" },
  { value: "TUE", label: "Tue" },
  { value: "WED", label: "Wed" },
  { value: "THU", label: "Thu" },
  { value: "FRI", label: "Fri" },
  { value: "SAT", label: "Sat" },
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

  // Sunday is saveable (dialog + onboarding both offer it) but the grid was
  // MON–SAT — a Sunday class silently never rendered. Show the column only
  // when it has classes, so a normal 6-day week keeps its shape.
  const dayColumns = allSlots.some((s) => s.day === "SUN")
    ? [...DAY_COLUMNS, { value: "SUN" as DayOfWeek, label: "Sun" }]
    : DAY_COLUMNS

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <PageHeader
        title="Timetable"
        subtitle="Your weekly class schedule."
        action={
          <Button onClick={openCreate} size="sm">
            <Plus className="h-4 w-4" />
            Add class
          </Button>
        }
      />

      {isLoading ? (
        <div
          className={cn(
            "grid grid-cols-1 gap-3",
            dayColumns.length === 7 ? "sm:grid-cols-7" : "sm:grid-cols-6"
          )}
        >
          {dayColumns.map((d) => (
            <Skeleton key={d.value} className="h-40 w-full rounded-xl" />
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
        <Panel bodyClassName="p-3">
          <div
            className={cn(
              "grid grid-cols-1 gap-3",
              dayColumns.length === 7 ? "sm:grid-cols-7" : "sm:grid-cols-6"
            )}
          >
            {dayColumns.map((d) => {
              const daySlots = allSlots
                .filter((s) => s.day === d.value)
                .sort((a, b) => a.startTime.localeCompare(b.startTime))
              return (
                <div key={d.value} className="flex flex-col gap-2">
                  <span className="text-center text-xs font-medium text-muted-foreground">
                    {d.label}
                  </span>
                  <div className="flex flex-col gap-2 rounded-lg border border-dashed border-border p-2 sm:min-h-[10rem]">
                    {daySlots.length === 0 ? (
                      <p className="px-1 py-3 text-center text-xs text-muted-foreground">
                        No classes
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
