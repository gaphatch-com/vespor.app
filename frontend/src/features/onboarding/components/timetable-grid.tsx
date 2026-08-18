"use client"

import { Fragment, useState } from "react"
import { Input } from "@/components/ui/input"
import {
  SUBJECT_BG,
  SUBJECT_COLOR_KEYS,
  SUBJECT_TEXT,
} from "@/lib/subject-colors"
import { cn } from "@/lib/utils"
import type {
  DayOfWeek,
  DraftSlot,
  DraftSubject,
} from "@/features/onboarding/components/onboarding-draft"

const GRID_DAYS: { value: DayOfWeek; label: string }[] = [
  { value: "MON", label: "Mon" },
  { value: "TUE", label: "Tue" },
  { value: "WED", label: "Wed" },
  { value: "THU", label: "Thu" },
  { value: "FRI", label: "Fri" },
  { value: "SAT", label: "Sat" },
  { value: "SUN", label: "Sun" },
]

// One-hour blocks, 08:00 → 19:00. 77 cells — always under the API's
// MAX_SLOTS = 80, so a fully painted grid can never be rejected.
const START_HOUR = 8
const END_HOUR = 19
const HOURS = Array.from(
  { length: END_HOUR - START_HOUR },
  (_, i) => START_HOUR + i
)

function hhmm(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`
}

function subjectInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  return name.trim().slice(0, 2).toUpperCase()
}

interface TimetableGridProps {
  subjects: DraftSubject[]
  slots: DraftSlot[]
  onChange: (slots: DraftSlot[]) => void
}

/**
 * The paint grid: pick a subject, tap the hours it meets. One tap per class
 * instead of four dropdowns — a 25-class week lands in ~25 interactions.
 * Tapping a filled cell removes it, whatever subject is selected.
 */
export function TimetableGrid({
  subjects,
  slots,
  onChange,
}: TimetableGridProps) {
  const [selected, setSelected] = useState(0)
  const [room, setRoom] = useState("")
  const active = Math.min(selected, Math.max(0, subjects.length - 1))

  if (subjects.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Add at least one subject first — the grid places classes for a subject.
      </p>
    )
  }

  function colorKeyFor(index: number) {
    return SUBJECT_COLOR_KEYS[index % SUBJECT_COLOR_KEYS.length]
  }

  function toggleCell(day: DayOfWeek, hour: number) {
    const startTime = hhmm(hour)
    const existing = slots.findIndex(
      (s) => s.day === day && s.startTime === startTime
    )
    if (existing >= 0) {
      onChange(slots.filter((_, i) => i !== existing))
      return
    }
    onChange([
      ...slots,
      {
        subjectIndex: active,
        day,
        startTime,
        endTime: hhmm(hour + 1),
        room: room.trim(),
      },
    ])
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Subject palette — pick, then paint. */}
      <div className="flex flex-wrap gap-2">
        {subjects.map((s, i) => {
          const key = colorKeyFor(i)
          const count = slots.filter((x) => x.subjectIndex === i).length
          const isActive = active === i
          return (
            <button
              key={`${s.name}-${i}`}
              type="button"
              aria-pressed={isActive}
              onClick={() => setSelected(i)}
              className={cn(
                "flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors",
                isActive
                  ? "border-primary bg-primary/5 font-semibold text-primary"
                  : "border-border text-muted-foreground hover:bg-muted"
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "inline-block h-2 w-2 rounded-full",
                  SUBJECT_BG[key]
                )}
              />
              <span className="max-w-32 truncate">{s.name}</span>
              {count > 0 ? (
                <span className="text-muted-foreground">· {count}</span>
              ) : null}
            </button>
          )
        })}
      </div>

      <Input
        value={room}
        onChange={(e) => setRoom(e.target.value)}
        placeholder="Room (optional) — applied to classes you paint next"
        aria-label="Room for the classes you paint next"
        className="h-8 text-xs"
      />

      {/* The grid itself */}
      <div className="overflow-x-auto">
        <div
          className="grid min-w-[420px] gap-0.5"
          style={{
            gridTemplateColumns: "2.75rem repeat(7, minmax(2.5rem, 1fr))",
          }}
        >
          <span aria-hidden />
          {GRID_DAYS.map((d) => (
            <span
              key={d.value}
              className="pb-1 text-center text-[10px] font-medium uppercase tracking-wide text-muted-foreground"
            >
              {d.label}
            </span>
          ))}
          {HOURS.map((hour) => (
            <Fragment key={hour}>
              <span className="pr-1 pt-2.5 text-right text-[10px] tabular-nums text-muted-foreground">
                {hhmm(hour)}
              </span>
              {GRID_DAYS.map((d) => {
                const slot = slots.find(
                  (s) => s.day === d.value && s.startTime === hhmm(hour)
                )
                const key = slot ? colorKeyFor(slot.subjectIndex) : null
                const cellSubject = slot
                  ? (subjects[slot.subjectIndex]?.name ?? "")
                  : (subjects[active]?.name ?? "")
                return (
                  <button
                    key={`${d.value}-${hour}`}
                    type="button"
                    aria-pressed={Boolean(slot)}
                    aria-label={
                      slot
                        ? `Remove ${cellSubject}, ${d.label} ${hhmm(hour)}`
                        : `Add ${cellSubject}, ${d.label} ${hhmm(hour)}`
                    }
                    title={slot?.room ? `Room ${slot.room}` : undefined}
                    onClick={() => toggleCell(d.value, hour)}
                    style={
                      key
                        ? {
                            background: `hsl(var(--${key}) / 0.16)`,
                            borderColor: `hsl(var(--${key}) / 0.5)`,
                          }
                        : undefined
                    }
                    className={cn(
                      "flex h-10 items-center justify-center rounded-md border text-[10px] font-semibold transition-colors motion-safe:transition-transform motion-safe:active:scale-95",
                      key
                        ? SUBJECT_TEXT[key]
                        : "border-border/60 text-transparent hover:border-primary/50 hover:bg-muted hover:text-muted-foreground"
                    )}
                  >
                    {slot
                      ? subjectInitials(subjects[slot.subjectIndex]?.name ?? "")
                      : "+"}
                  </button>
                )
              })}
            </Fragment>
          ))}
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        {slots.length === 0
          ? "Pick a subject, then tap the hours it meets. Skip this if you'd rather add classes later."
          : `${slots.length} ${slots.length === 1 ? "class" : "classes"} placed — tap a filled cell to remove it. Exact times can be fine-tuned later in Timetable.`}
      </p>
    </div>
  )
}
