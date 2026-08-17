"use client"

import { useMemo, useState } from "react"
import { ChevronLeft, ChevronRight, Plus, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/layout/page-header"
import {
  EmptyState,
  ErrorCard,
  PageSkeleton,
} from "@/components/shared/async-states"
import { AddBlockDialog } from "@/features/schedule/components/add-block-dialog"
import { ClassSlotRow, ScheduleBlockRow } from "@/features/schedule/components/timeline-row"
import { useClassSlots, type DayOfWeek } from "@/features/timetable/hooks/use-class-slots"
import {
  useSchedule,
  useGenerateSchedule,
  type ScheduleBlock,
} from "@/features/schedule/hooks/use-schedule"

const DAY_KEYS: DayOfWeek[] = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]

// Local calendar date, NOT `toISOString().slice(0, 10)`. For an IST student
// (UTC+5:30) between midnight and 05:30, the UTC date is still yesterday, so
// the ISO form opened this page on the wrong day and labelled it "Today".
function toDateStr(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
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

  const {
    data: classSlots,
    isPending: slotsPending,
    isError: slotsError,
    degraded: slotsDegraded,
    refetch: refetchSlots,
  } = useClassSlots()
  const {
    data: blocks,
    isPending: blocksPending,
    isError: blocksError,
    degraded: blocksDegraded,
    refetch: refetchBlocks,
  } = useSchedule(date)
  const generate = useGenerateSchedule()

  const isPending = slotsPending || blocksPending
  const hasError = slotsError || blocksError || slotsDegraded || blocksDegraded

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

  const generatedCount = (blocks ?? []).filter(
    (b) => b.source === "GENERATED"
  ).length
  const hasClassesToday = (classSlots ?? []).some((s) => s.day === dayKey)

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <PageHeader
        eyebrow="Life · Schedule"
        title="Your day,"
        accent="planned"
        subtitle="Fills the gaps between your classes with your most urgent work — overdue tasks and weak subjects first."
        actions={
          <Button onClick={onGenerate} loading={generate.isPending} size="sm">
            {generate.isPending ? null : <Sparkles className="h-4 w-4" />}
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
        <span className="min-w-36 px-2 text-center text-sm font-medium text-foreground">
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

      {isPending ? (
        <PageSkeleton rows={4} />
      ) : hasError ? (
        // A failed fetch used to render "Nothing scheduled for this day" —
        // an outage indistinguishable from a genuinely free afternoon.
        <ErrorCard
          onRetry={() => {
            void refetchSlots()
            void refetchBlocks()
          }}
        />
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
        // Two different empties that used to read the same: a day with no
        // classes at all, and a day whose gaps nothing has filled yet.
        <EmptyState
          icon={Sparkles}
          title={
            hasClassesToday
              ? "Nothing scheduled around your classes"
              : "No classes on this day"
          }
          description={
            hasClassesToday
              ? "Generate a plan to fill the gaps between this day's classes with overdue work and weak subjects."
              : "Generate a plan anyway to block out study time, or add your own block."
          }
          action={{ label: "Generate", onClick: onGenerate }}
        />
      )}

      <AddBlockDialog open={addOpen} onOpenChange={setAddOpen} date={date} />
    </div>
  )
}
