"use client"
import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { ClassDialog, type ClassDraft } from "./class-dialog"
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
  const [draft, setDraft] = useState<ClassDraft | null>(null)
  const [selecting, setSelecting] = useState(false)
  const [picked, setPicked] = useState<string[]>([])
  const slots = w.data.slots
  // Deleted classes drop out of the selection.
  const chosen = picked.filter((id) => slots.some((s) => s.id === id))

  function toggle(ids: string[]) {
    setSelecting(true)
    setPicked(
      ids.every((id) => chosen.includes(id))
        ? chosen.filter((id) => !ids.includes(id))
        : [...new Set([...chosen, ...ids])]
    )
  }
  function stopSelecting() {
    setSelecting(false)
    setPicked([])
  }
  async function removeChosen() {
    if (!window.confirm(`Delete ${chosen.length} classes?`)) return
    for (const id of chosen) await w.remove("slots", id)
    stopSelecting()
  }
  async function moveChosen(day: string) {
    for (const id of chosen) await w.update("slots", id, { day })
    stopSelecting()
  }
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
    <div className="tt-wrap">
      <div className="tt-tools">
        {selecting ? (
          <>
            <span aria-live="polite">{chosen.length} selected</span>
            <button
              type="button"
              onClick={() => toggle(slots.map((s) => s.id))}
            >
              {chosen.length === slots.length ? "Clear all" : "Select all"}
            </button>
            <select
              aria-label="Move selected to day"
              value=""
              disabled={!chosen.length || w.busy}
              onChange={(e) => void moveChosen(e.target.value)}
            >
              <option value="" disabled>
                Move to…
              </option>
              {DAYS.map((d) => (
                <option key={d} value={d}>
                  {FULL[d]}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!chosen.length || w.busy}
              onClick={() => void removeChosen()}
            >
              Delete
            </button>
            <button type="button" onClick={stopSelecting}>
              Done
            </button>
          </>
        ) : (
          <button type="button" onClick={() => setSelecting(true)}>
            Select
          </button>
        )}
      </div>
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
                  <button
                    type="button"
                    className="tt-day"
                    title={`Select all ${FULL[day]} classes`}
                    onClick={() => {
                      const ids = slots
                        .filter((s) => s.day === day)
                        .map((s) => s.id)
                      if (ids.length) toggle(ids)
                    }}
                  >
                    {FULL[day]}
                  </button>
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
                              className={`tt-class ${tone(s)} ${chosen.includes(s.id) ? "picked" : ""}`}
                              aria-selected={chosen.includes(s.id)}
                              onClick={(e) => {
                                if (
                                  selecting ||
                                  e.metaKey ||
                                  e.ctrlKey ||
                                  e.shiftKey
                                )
                                  toggle([s.id])
                                else setDraft(s)
                              }}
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
                                if (
                                  e.target === e.currentTarget &&
                                  (e.key === "Enter" || e.key === " ")
                                ) {
                                  e.preventDefault()
                                  if (selecting) toggle([s.id])
                                  else setDraft(s)
                                }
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
                                onClick={(e) => {
                                  e.stopPropagation()
                                  void w.remove("slots", s.id)
                                }}
                              >
                                <Trash2 size={13} aria-hidden="true" />
                              </button>
                            </div>
                          )
                        })}
                      {!slots.some(
                        (s) =>
                          s.day === day &&
                          s.startTime === p.start &&
                          s.endTime === p.end
                      ) && (
                        <button
                          type="button"
                          className="tt-add"
                          aria-label={`Add class on ${FULL[day]} at ${clock12(p.start)}`}
                          onClick={() =>
                            setDraft({
                              day,
                              startTime: p.start,
                              endTime: p.end,
                            })
                          }
                        >
                          <Plus size={18} aria-hidden="true" />
                        </button>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {draft && (
        <ClassDialog draft={draft} w={w} onClose={() => setDraft(null)} />
      )}
    </div>
  )
}
