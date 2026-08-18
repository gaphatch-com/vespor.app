"use client"

import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { CalendarCheck, Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Panel } from "@/components/control/panel"
import { PageHeader } from "@/components/layout/page-header"
import { EmptyState, ErrorCard } from "@/components/shared/async-states"
import { useConfirm } from "@/components/shared/confirm-dialog"
import { ClassSlotDialog } from "@/features/timetable/components/class-slot-dialog"
import { ClassSlotBlock } from "@/features/timetable/components/class-slot-block"
import { SlotMarkButtons } from "@/features/timetable/components/slot-mark-buttons"
import {
  useClassSlots,
  useDeleteClassSlot,
  type ClassSlot,
  type DayOfWeek,
} from "@/features/timetable/hooks/use-class-slots"

const DAY_COLUMNS: { value: DayOfWeek; label: string }[] = [
  { value: "MON", label: "Mon" },
  { value: "TUE", label: "Tue" },
  { value: "WED", label: "Wed" },
  { value: "THU", label: "Thu" },
  { value: "FRI", label: "Fri" },
  { value: "SAT", label: "Sat" },
]

// new Date().getDay(): 0 = Sunday.
const JS_DAY_TO_DOW: DayOfWeek[] = [
  "SUN",
  "MON",
  "TUE",
  "WED",
  "THU",
  "FRI",
  "SAT",
]

function addHour(time: string): string {
  const [h, m] = time.split(":").map(Number)
  return `${String(Math.min(h + 1, 23)).padStart(2, "0")}:${String(m).padStart(
    2,
    "0"
  )}`
}

export default function TimetablePage() {
  const { data: slots, isPending, isError, degraded, refetch } = useClassSlots()
  const del = useDeleteClassSlot()
  const confirm = useConfirm()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<ClassSlot | null>(null)
  const [defaults, setDefaults] = useState<{
    day: DayOfWeek
    start: string
    end: string
  } | null>(null)

  // Resolved after mount so a server clock in another timezone can never
  // disagree with the browser about which column is today (no hydration
  // mismatch); the highlight appears one paint later, which is fine.
  const [todayDow, setTodayDow] = useState<DayOfWeek | null>(null)
  useEffect(() => {
    setTodayDow(JS_DAY_TO_DOW[new Date().getDay()])
  }, [])

  function openCreate() {
    setEditing(null)
    setDefaults(null)
    setDialogOpen(true)
  }

  function openCreateAt(day: DayOfWeek, start: string) {
    setEditing(null)
    setDefaults({ day, start, end: addHour(start) })
    setDialogOpen(true)
  }

  function openEdit(slot: ClassSlot) {
    setEditing(slot)
    setDefaults(null)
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
        eyebrow="Life"
        title="Timetable"
        subtitle="Your weekly class schedule."
        actions={
          <Button onClick={openCreate} size="sm">
            <Plus className="h-4 w-4" />
            Add class
          </Button>
        }
      />

      {isPending ? (
        <div
          className={cn(
            "grid grid-cols-1 gap-3",
            dayColumns.length === 7 ? "sm:grid-cols-7" : "sm:grid-cols-6"
          )}
        >
          {dayColumns.map((d) => (
            <Skeleton key={d.value} className="h-40 w-full rounded-lg" />
          ))}
        </div>
      ) : isError || degraded ? (
        <ErrorCard onRetry={() => void refetch()} />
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
              const isToday = d.value === todayDow
              const nextStart =
                daySlots.length > 0
                  ? daySlots[daySlots.length - 1].endTime
                  : "09:00"
              return (
                <div key={d.value} className="flex flex-col gap-2">
                  <div className="flex flex-col items-center gap-0.5">
                    <span
                      className={cn(
                        "text-center text-xs font-medium",
                        isToday
                          ? "font-semibold text-primary"
                          : "text-muted-foreground"
                      )}
                    >
                      {d.label}
                      {isToday ? " · Today" : ""}
                    </span>
                    {/* The week's actual shape — which days carry the load —
                        stated once here instead of left to be counted by eye. */}
                    {daySlots.length > 0 ? (
                      <span className="readout text-[10px] text-muted-foreground">
                        {daySlots.length}{" "}
                        {daySlots.length === 1 ? "class" : "classes"}
                      </span>
                    ) : null}
                  </div>
                  <div
                    className={cn(
                      "flex flex-col gap-2 rounded-lg border border-dashed border-border p-2 sm:min-h-40",
                      isToday &&
                        "border-solid border-primary/50 bg-primary/4"
                    )}
                  >
                    {daySlots.length === 0 ? (
                      <p className="px-1 py-3 text-center text-xs text-muted-foreground">
                        No classes
                      </p>
                    ) : (
                      daySlots.map((slot) => (
                        <div key={slot.id} className="flex flex-col gap-1.5">
                          <ClassSlotBlock
                            slot={slot}
                            onEdit={() => openEdit(slot)}
                            onDelete={() => onDelete(slot)}
                          />
                          {isToday ? <SlotMarkButtons slot={slot} /> : null}
                        </div>
                      ))
                    )}
                    <button
                      type="button"
                      onClick={() => openCreateAt(d.value, nextStart)}
                      className="mt-auto rounded-md border border-dashed border-border px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      + Add {d.label}
                    </button>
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
        defaultDay={defaults?.day}
        defaultStart={defaults?.start}
        defaultEnd={defaults?.end}
      />
    </div>
  )
}
