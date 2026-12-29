"use client"
import { useState } from "react"
import { BookOpen, MapPin, Pencil, Repeat, Trash2, X } from "lucide-react"
import { DAYS, dayKey } from "./model"
import type { Workspace } from "./use-workspace"
import { timeOf, type CalEvent } from "./calendar"
import { usePopover } from "./use-popover"

const KIND = {
  class: "Class",
  task: "Task",
  exam: "Assessment",
  holiday: "Holiday",
  google: "Google Calendar",
}

function clock(t: string) {
  const [h, m] = t.split(":").map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`
}

export function EventDialog({
  event,
  anchor,
  w,
  onClose,
}: {
  anchor: DOMRect
  event: CalEvent
  w: Workspace
  onClose: () => void
}) {
  const [editing, setEditing] = useState(false)
  const [failure, setFailure] = useState("")
  const ref = usePopover(anchor, editing, failure)

  // Event ids are "slot-<id>", "task-<id>" or "exam-<id>".
  const id = event.id.slice(event.id.indexOf("-") + 1)
  const slot =
    event.kind === "class" ? w.data.slots.find((s) => s.id === id) : undefined
  const task =
    event.kind === "task" ? w.data.tasks.find((t) => t.id === id) : undefined
  const holiday =
    event.kind === "holiday"
      ? w.data.holidays.find((h) => h.id === id)
      : undefined
  const entity = slot ? "slots" : task ? "tasks" : "holidays"
  const subject = w.data.subjects.find((s) => s.id === event.subjectId)?.name
  const date = new Date(`${event.date}T00:00:00`)
  const weekday = date.toLocaleDateString("en-IN", { weekday: "long" })
  const when = [
    date.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
    }),
    event.start &&
      `${clock(event.start)}${event.end ? ` – ${clock(event.end)}` : ""}`,
    event.due && `Due ${clock(event.due)}`,
  ]
    .filter(Boolean)
    .join(" · ")

  async function destroy() {
    const message = slot
      ? "Delete this class from every week? This cannot be undone."
      : `Delete this ${task ? "task" : "holiday"}? This cannot be undone.`
    if (!window.confirm(message)) return
    if (await w.remove(entity, id)) onClose()
    else setFailure("Couldn't delete. Check the workspace message.")
  }

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    let ok = false
    if (slot) {
      const startTime = String(form.get("start"))
      const endTime = String(form.get("end"))
      if (endTime <= startTime) {
        setFailure("End time must be after start time.")
        return
      }
      ok = await w.update("slots", id, {
        day: form.get("day"),
        startTime,
        endTime,
        room: form.get("room") || null,
      })
    } else if (holiday) {
      ok = await w.update("holidays", id, {
        title: form.get("title"),
        date: form.get("date"),
      })
    } else if (task) {
      const due = String(form.get("due"))
      const time = String(form.get("time") || "18:00")
      ok = await w.update("tasks", id, {
        title: form.get("title"),
        dueAt: due ? new Date(`${due}T${time}:00`).toISOString() : null,
      })
    }
    if (ok) onClose()
    else setFailure("Couldn't confirm the save. Check the workspace message.")
  }

  return (
    <dialog
      ref={ref}
      className="dw-dialog cal-pop"
      aria-labelledby="cal-pop-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="cal-pop-body">
        <div className="cal-pop-actions">
          {(slot || task || holiday) && (
            <>
              <button
                type="button"
                className="dw-icon"
                aria-label="Edit"
                aria-pressed={editing}
                onClick={() => setEditing((v) => !v)}
              >
                <Pencil size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="dw-icon"
                aria-label="Delete"
                disabled={w.busy}
                onClick={() => void destroy()}
              >
                <Trash2 size={18} aria-hidden="true" />
              </button>
            </>
          )}
          <button
            type="button"
            className="dw-icon"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>
        <div className="cal-pop-head">
          <i className={`cal-pop-swatch is-${event.kind}`} />
          <div>
            <h2 id="cal-pop-title">{event.title}</h2>
            <p>{when}</p>
            <p>{KIND[event.kind]}</p>
          </div>
        </div>
        {!editing && (
          <ul className="cal-pop-meta">
            {slot && (
              <li>
                <Repeat size={18} aria-hidden="true" />
                Weekly on {weekday}
              </li>
            )}
            {event.room && (
              <li>
                <MapPin size={18} aria-hidden="true" />
                {event.room}
              </li>
            )}
            {subject && (
              <li>
                <BookOpen size={18} aria-hidden="true" />
                {subject}
              </li>
            )}
          </ul>
        )}
        {editing && (
          <form onSubmit={save} className="dw-form">
            {slot && (
              <>
                <label>
                  Day
                  <select name="day" defaultValue={slot.day}>
                    {DAYS.map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                </label>
                <div className="dw-form-grid">
                  <label>
                    Start
                    <input
                      name="start"
                      type="time"
                      defaultValue={slot.startTime}
                      required
                    />
                  </label>
                  <label>
                    End
                    <input
                      name="end"
                      type="time"
                      defaultValue={slot.endTime}
                      required
                    />
                  </label>
                </div>
                <label>
                  Room
                  <input
                    name="room"
                    defaultValue={slot.room ?? ""}
                    maxLength={100}
                  />
                </label>
              </>
            )}
            {task && (
              <>
                <label>
                  Name
                  <input
                    name="title"
                    defaultValue={task.title}
                    required
                    maxLength={120}
                  />
                </label>
                <div className="dw-form-grid">
                  <label>
                    Deadline date
                    <input
                      name="due"
                      type="date"
                      defaultValue={
                        task.dueAt ? dayKey(new Date(task.dueAt)) : ""
                      }
                    />
                  </label>
                  <label>
                    Deadline time
                    <input
                      name="time"
                      type="time"
                      defaultValue={task.dueAt ? timeOf(task.dueAt) : "18:00"}
                    />
                  </label>
                </div>
              </>
            )}
            {holiday && (
              <>
                <label>
                  Name
                  <input
                    name="title"
                    defaultValue={holiday.title}
                    required
                    maxLength={120}
                  />
                </label>
                <label>
                  Date
                  <input
                    name="date"
                    type="date"
                    defaultValue={holiday.date.slice(0, 10)}
                    required
                  />
                </label>
              </>
            )}
            <button type="submit" className="cal-pop-main" disabled={w.busy}>
              Save
            </button>
          </form>
        )}
        {task && !editing && (
          <button
            type="button"
            className="cal-pop-main"
            disabled={w.busy}
            onClick={() =>
              void w.update("tasks", id, { completed: !task.completed })
            }
          >
            {task.completed ? "Reopen task" : "Mark complete"}
          </button>
        )}
        {failure && (
          <p role="alert" className="dw-form-error">
            {failure}
          </p>
        )}
      </div>
    </dialog>
  )
}
