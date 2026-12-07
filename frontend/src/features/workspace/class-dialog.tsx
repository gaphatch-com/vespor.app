"use client"
import { useRef, useState } from "react"
import { Modal } from "./components"
import { DAYS, type Slot } from "./model"
import type { Workspace } from "./use-workspace"

export type ClassDraft = Partial<Slot> & {
  day: string
  startTime: string
  endTime: string
}

/** Add a class, or edit the one passed in. */
export function ClassDialog({
  draft,
  w,
  onClose,
}: {
  draft: ClassDraft
  w: Workspace
  onClose: () => void
}) {
  const key = useRef(crypto.randomUUID())
  const [failure, setFailure] = useState("")

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const values = {
      subjectId: String(form.get("subject")),
      day: String(form.get("day")),
      startTime: String(form.get("start")),
      endTime: String(form.get("end")),
      room: String(form.get("room")).trim() || null,
    }
    if (values.endTime <= values.startTime)
      return setFailure("End time must be after start time.")
    const saved = draft.id
      ? await w.update("slots", draft.id, values)
      : await w.create("slots", values, key.current)
    if (saved) onClose()
    else setFailure("Couldn't save the class. Try again.")
  }

  return (
    <Modal title={draft.id ? "Edit class" : "Add class"} onClose={onClose}>
      <form onSubmit={save} className="dw-form">
        <label>
          Subject
          <select name="subject" defaultValue={draft.subjectId} required>
            {w.data.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Day
          <select name="day" defaultValue={draft.day}>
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
              defaultValue={draft.startTime}
              required
            />
          </label>
          <label>
            End
            <input
              name="end"
              type="time"
              defaultValue={draft.endTime}
              required
            />
          </label>
        </div>
        <label>
          Room
          <input name="room" defaultValue={draft.room ?? ""} maxLength={100} />
        </label>
        {failure && (
          <p role="alert" className="dw-form-error">
            {failure}
          </p>
        )}
        <footer>
          <button
            type="button"
            className="dw-button secondary"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="dw-button"
            disabled={w.busy || !w.data.subjects.length}
          >
            Save
          </button>
        </footer>
      </form>
    </Modal>
  )
}
