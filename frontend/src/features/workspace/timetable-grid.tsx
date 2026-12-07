"use client"
import { Fragment, useState } from "react"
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

/** The week as a class schedule: days across, periods down. */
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

  return (
    <div className="tt-scroll">
      <table className="tt">
        <thead>
          <tr>
            <th scope="col">
              <span className="tt-hidden">Time</span>
            </th>
            {DAYS.map((d) => (
              <th
                key={d}
                scope="col"
                className={d === weekday() ? "today" : ""}
              >
                {FULL[d]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {periods.map((p, row) => {
            const previous = periods[row - 1]
            const gap = previous ? minutes(p.start) - minutes(previous.end) : 0
            return (
              <Fragment key={`${p.start}-${p.end}`}>
                {gap > 0 && (
                  <tr className="tt-break">
                    <th scope="row">
                      {previous.end}–{p.start}
                    </th>
                    <td colSpan={DAYS.length}>
                      {gap >= 45 ? "Lunch break" : "Break"}
                    </td>
                  </tr>
                )}
                <tr>
                  <th scope="row">
                    {p.start}–{p.end}
                  </th>
                  {DAYS.map((day) => {
                    const cell = `${day}-${p.start}-${p.end}`
                    return (
                      <td
                        key={day}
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
                                aria-label={`${name}, ${FULL[day]} ${p.start}. Drag to move, or press Alt with the left or right arrow.`}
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
                                    e.key === "ArrowRight"
                                      ? 1
                                      : e.key === "ArrowLeft"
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
                                  aria-label={`Delete ${name} class on ${FULL[day]} at ${p.start}`}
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
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
