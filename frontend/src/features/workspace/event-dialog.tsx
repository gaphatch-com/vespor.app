"use client"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { BookOpen, MapPin, Pencil, Repeat, Trash2, X } from "lucide-react"
import { DAYS, dayKey } from "./model"
import type { Workspace } from "./use-workspace"
import type { CalEvent } from "./calendar"

const KIND = { class: "Class", task: "Task", exam: "Assessment" }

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
  const ref = useRef<HTMLDialogElement>(null)
  const [editing, setEditing] = useState(false)
  const [failure, setFailure] = useState("")
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  // Beside the clicked card; phones keep the centred dialog.
  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog || window.innerWidth < 801) return
    if (!dialog.open) dialog.showModal()
    const gap = 8
    const { offsetWidth: width, offsetHeight: height } = dialog
    const right = anchor.right + gap
    const left =
      right + width <= window.innerWidth - gap
        ? right
        : anchor.left - width - gap
    const clamp = (v: number, size: number, max: number) =>
      Math.max(gap, Math.min(v, max - size - gap))
    Object.assign(dialog.style, {
      position: "fixed",
      margin: "0",
      left: `${clamp(left, width, window.innerWidth)}px`,
      top: `${clamp(anchor.top, height, window.innerHeight)}px`,
    })
  }, [anchor, editing, failure])

  // Event ids are "slot-<id>", "task-<id>" or "exam-<id>".
  const id = event.id.slice(event.id.indexOf("-") + 1)
  const slot =
    event.kind === "class" ? w.data.slots.find((s) => s.id === id) : undefined
  const task =
    event.kind === "task" ? w.data.tasks.find((t) => t.id === id) : undefined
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
  ]
    .filter(Boolean)
    .join(" · ")

  async function destroy() {
    const message = slot
      ? "Delete this class from every week? This cannot be undone."
      : "Delete this task? This cannot be undone."
    if (!window.confirm(message)) return
    if (await w.remove(slot ? "slots" : "tasks", id)) onClose()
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
    } else if (task) {
      const due = String(form.get("due"))
      const was = task.dueAt ? dayKey(new Date(task.dueAt)) : ""
      ok = await w.update("tasks", id, {
        title: form.get("title"),
        // Keep the original due time unless the day changed.
        ...(due !== was
          ? {
              dueAt: due ? new Date(`${due}T18:00:00`).toISOString() : null,
            }
          : {}),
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
          {(slot || task) && (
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
                <label>
                  Due date
                  <input
                    name="due"
                    type="date"
                    defaultValue={
                      task.dueAt ? dayKey(new Date(task.dueAt)) : ""
                    }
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
