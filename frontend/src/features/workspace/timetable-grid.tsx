"use client"
import { useState } from "react"
import { Trash2 } from "lucide-react"
import { minutes } from "./calendar"
import { DAYS, subjectName, weekday, type Slot } from "./model"
import type { Workspace } from "./use-workspace"
import "./timetable-grid.css"

const TONES = ["mint", "butter", "sky", "coral"]
const FULL: Record<string, string> = {
  MON: "Monday",
  TUE: "Tuesday",
  WED: "Wednesday",
  THU: "Thursday",
  FRI: "Friday",
  SAT: "Saturday",
  SUN: "Sunday",
}

type Period = { start: string; end: string }

/** "14:00" as "2:00 pm". */
function clock12(time: string) {
  const m = minutes(time)
  const hour = Math.floor(m / 60)
  const rest = String(m % 60).padStart(2, "0")
  return `${hour % 12 || 12}:${rest} ${hour < 12 ? "am" : "pm"}`
}

/** The week as a class schedule: periods across, days down. */
export function TimetableGrid({ w }: { w: Workspace }) {
  const [dragging, setDragging] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const slots = w.data.slots
  const periods: Period[] = [
    ...new Map(
      slots.map((s) => [
        `${s.startTime}-${s.endTime}`,
        { start: s.startTime, end: s.endTime },
      ])
    ).values(),
  ].sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end))
  const tone = (s: Slot) => {
    const i = w.data.subjects.findIndex((x) => x.id === s.subjectId)
    return TONES[Math.max(i, 0) % TONES.length]
  }

  function move(id: string, day: string, to: Period) {
    const slot = slots.find((s) => s.id === id)
    if (!slot || w.busy) return
    if (slot.day === day && slot.startTime === to.start) return
    void w.update("slots", id, {
      day,
      startTime: to.start,
      endTime: to.end,
    })
  }

  if (!periods.length)
    return <p className="tt-empty">No classes yet. Add your first class.</p>

  // A gap between two periods becomes a break column.
  const columns = periods.flatMap((p, i) => {
    const previous = periods[i - 1]
    return previous && minutes(p.start) > minutes(previous.end)
      ? [{ start: previous.end, end: p.start, free: true }, { ...p }]
      : [{ ...p }]
  }) as (Period & { free?: boolean })[]

  return (
    <div className="tt-scroll">
      <table className="tt">
        <thead>
          <tr>
            <th scope="col">
              <span className="tt-hidden">Day</span>
            </th>
            {columns.map((p) => (
              <th
                key={`${p.start}-${p.end}`}
                scope="col"
                className={p.free ? "tt-break" : ""}
              >
                {clock12(p.start)} – {clock12(p.end)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DAYS.map((day, row) => (
            <tr key={day}>
              <th scope="row" className={day === weekday() ? "today" : ""}>
                {FULL[day]}
              </th>
              {columns.map((p) => {
                const cell = `${day}-${p.start}-${p.end}`
                if (p.free)
                  return row ? null : (
                    <td key={cell} rowSpan={DAYS.length} className="tt-break">
                      {minutes(p.end) - minutes(p.start) >= 45
                        ? "Lunch break"
                        : "Break"}
                    </td>
                  )
                return (
                  <td
                    key={cell}
                    className={over === cell ? "drop" : ""}
                    onDragOver={(e) => {
                      if (!dragging) return
                      e.preventDefault()
                      setOver(cell)
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      if (dragging) move(dragging, day, p)
                      setDragging(null)
                      setOver(null)
                    }}
                  >
                    {slots
                      .filter(
                        (s) =>
                          s.day === day &&
                          s.startTime === p.start &&
                          s.endTime === p.end
                      )
                      .map((s) => {
                        const name = subjectName(w.data, s.subjectId)
                        return (
                          <div
                            key={s.id}
                            className={`tt-class ${tone(s)}`}
                            draggable={!w.busy}
                            tabIndex={0}
                            aria-label={`${name}, ${FULL[day]} ${clock12(p.start)}. Drag to move, or press Alt with the up or down arrow.`}
                            onDragStart={(e) => {
                              e.dataTransfer.effectAllowed = "move"
                              e.dataTransfer.setData("text/plain", s.id)
                              setDragging(s.id)
                            }}
                            onDragEnd={() => {
                              setDragging(null)
                              setOver(null)
                            }}
                            onKeyDown={(e) => {
                              const step =
                                e.key === "ArrowDown"
                                  ? 1
                                  : e.key === "ArrowUp"
                                    ? -1
                                    : 0
                              const next = DAYS[DAYS.indexOf(day) + step]
                              if (!e.altKey || !step || !next) return
                              e.preventDefault()
                              move(s.id, next, p)
                            }}
                          >
                            <strong>{name}</strong>
                            {s.room && <span>{s.room}</span>}
                            <button
                              type="button"
                              aria-label={`Delete ${name} class on ${FULL[day]} at ${clock12(p.start)}`}
                              disabled={w.busy}
                              onClick={() => void w.remove("slots", s.id)}
                            >
                              <Trash2 size={13} aria-hidden="true" />
                            </button>
                          </div>
                        )
                      })}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
