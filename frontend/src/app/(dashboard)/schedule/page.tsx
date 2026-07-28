"use client"

import { useMemo, useState } from "react"
import { ChevronLeft, ChevronRight, Plus, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { PageHeader } from "@/components/layout/page-header"
import { EmptyState } from "@/components/shared/empty-state"
import { AddBlockDialog } from "@/components/schedule/add-block-dialog"
import { ClassSlotRow, ScheduleBlockRow } from "@/components/schedule/timeline-row"
import { useClassSlots, type DayOfWeek } from "@/hooks/use-class-slots"
import {
  useSchedule,
  useGenerateSchedule,
  type ScheduleBlock,
} from "@/hooks/use-schedule"

const DAY_KEYS: DayOfWeek[] = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]

function toDateStr(d: Date) {
  return d.toISOString().slice(0, 10)
}

function addDays(d: Date, n: number) {
  const out = new Date(d)
  out.setDate(out.getDate() + n)
  return out
}

function labelForDate(d: Date) {
  const today = new Date()
  const isToday = toDateStr(d) === toDateStr(today)
  const isTomorrow = toDateStr(d) === toDateStr(addDays(today, 1))
  const isYesterday = toDateStr(d) === toDateStr(addDays(today, -1))
  if (isToday) return "Today"
  if (isTomorrow) return "Tomorrow"
  if (isYesterday) return "Yesterday"
  return d.toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  })
}

type TimelineEntry =
  | { kind: "class"; sortKey: string; startTime: string; endTime: string; title: string; room: string | null; key: string }
  | { kind: "block"; sortKey: string; key: string; block: ScheduleBlock }

export default function SchedulePage() {
  const [cursor, setCursor] = useState(() => new Date())
  const [addOpen, setAddOpen] = useState(false)
  const date = toDateStr(cursor)
  const dayKey = DAY_KEYS[cursor.getDay()]

  const { data: classSlots, isLoading: slotsLoading } = useClassSlots()
  const { data: blocks, isLoading: blocksLoading } = useSchedule(date)
  const generate = useGenerateSchedule()

  const isLoading = slotsLoading || blocksLoading

  const timeline: TimelineEntry[] = useMemo(() => {
    const entries: TimelineEntry[] = []
    for (const s of classSlots ?? []) {
      if (s.day !== dayKey) continue
      entries.push({
        kind: "class",
        sortKey: s.startTime,
        key: `class-${s.id}`,
        startTime: s.startTime,
        endTime: s.endTime,
        title: s.subject.name,
        room: s.room,
      })
    }
    for (const b of blocks ?? []) {
      entries.push({ kind: "block", sortKey: b.startTime, key: `block-${b.id}`, block: b })
    }
    return entries.sort((a, b) => a.sortKey.localeCompare(b.sortKey))
  }, [classSlots, blocks, dayKey])

  async function onGenerate() {
    try {
      await generate.mutateAsync({ date, clearExisting: true })
      toast.success("Schedule generated")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't generate schedule")
    }
  }

  const generatedCount = (blocks ?? []).filter((b) => b.source === "GENERATED").length

  return (
    <div className="cr-boot mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        title="Smart schedule"
        subtitle="Fills the gaps between your classes with your most urgent work — overdue tasks and weak subjects first."
        action={
          <Button onClick={onGenerate} disabled={generate.isPending} size="sm">
            <Sparkles className="h-4 w-4" />
            {generate.isPending ? "Generating…" : "Generate"}
          </Button>
        }
      />

      <div className="panel flex w-fit items-center gap-1 rounded-xl p-1">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => setCursor((c) => addDays(c, -1))}
          aria-label="Previous day"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="min-w-[9rem] px-2 text-center text-sm font-medium text-foreground">
          {labelForDate(cursor)}
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => setCursor((c) => addDays(c, 1))}
          aria-label="Next day"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {generatedCount > 0
            ? `${generatedCount} generated block${generatedCount === 1 ? "" : "s"} for this day.`
            : "No generated blocks yet — hit Generate to build a plan around your classes."}
        </p>
        <Button variant="outline" size="sm" onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4" />
          Add block
        </Button>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full rounded-lg" />
          ))}
        </div>
      ) : timeline.length > 0 ? (
        <div className="flex flex-col gap-2">
          {timeline.map((entry) =>
            entry.kind === "class" ? (
              <ClassSlotRow
                key={entry.key}
                startTime={entry.startTime}
                endTime={entry.endTime}
                title={entry.title}
                room={entry.room}
              />
            ) : (
              <ScheduleBlockRow key={entry.key} block={entry.block} date={date} />
            )
          )}
        </div>
      ) : (
        <EmptyState
          icon={Sparkles}
          title="Nothing scheduled for this day"
          description="Generate a plan to fill your free time with overdue work and weak subjects, or add your own block."
          action={{ label: "Generate", onClick: onGenerate }}
        />
      )}

      <AddBlockDialog open={addOpen} onOpenChange={setAddOpen} date={date} />
    </div>
  )
}
