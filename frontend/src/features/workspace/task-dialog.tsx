"use client"
import { useRef, useState } from "react"
import { Modal } from "./components"
import { dayKey } from "./model"
import type { Named, Repeat } from "./task-lists"

export type NewTask = {
  title: string
  details: string | null
  dueAt: string | null
  list: string
  repeat?: Repeat
}

/** Title, date and time, description and list, as in Google Tasks. */
export function TaskDialog({
  lists,
  onSave,
  onClose,
}: {
  lists: Named[]
  onSave: (task: NewTask, key: string) => Promise<boolean>
  onClose: () => void
}) {
  const key = useRef(crypto.randomUUID())
  const [allDay, setAllDay] = useState(false)
  const [failure, setFailure] = useState("")

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const title = String(form.get("title")).trim()
    if (!title) return
    const date = String(form.get("date"))
    // An all-day task falls due at the end of that day.
    const time = allDay ? "23:59" : String(form.get("time") || "18:00")
    const saved = await onSave(
      {
        title,
        details: String(form.get("details")).trim() || null,
        dueAt: date ? new Date(`${date}T${time}:00`).toISOString() : null,
        list: String(form.get("list")),
        // A repeat needs a date to count from.
        repeat: (date && (form.get("repeat") as Repeat)) || undefined,
      },
      key.current
    )
    if (saved) onClose()
    else setFailure("Couldn't confirm the save. Check before retrying.")
  }

  return (
    <Modal title="New task" onClose={onClose}>
      <form className="dw-form" onSubmit={submit}>
        <label>
          Title
          <input name="title" required maxLength={120} autoFocus />
        </label>
        <label>
          Date
          <input name="date" type="date" defaultValue={dayKey()} />
        </label>
        {!allDay && (
          <label>
            Time
            <input name="time" type="time" defaultValue="18:00" />
          </label>
        )}
        <label className="cal-check">
          <input
            type="checkbox"
            checked={allDay}
            onChange={(e) => setAllDay(e.target.checked)}
          />
          All day
        </label>
        <label>
          Repeat
          <select name="repeat">
            <option value="">Does not repeat</option>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </label>
        <label>
          Description
          <textarea name="details" rows={3} maxLength={5000} />
        </label>
        <label>
          List
          <select name="list">
            {lists.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        {failure && <p role="alert">{failure}</p>}
        <button type="submit" className="cal-today">
          Save
        </button>
      </form>
    </Modal>
  )
}
