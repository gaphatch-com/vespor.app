"use client"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { ArrowUpRight, Check, Plus, X } from "lucide-react"
import {
  DAYS,
  dayKey,
  dueLabel,
  subjectName,
  type Entity,
  type Page,
  type Task,
} from "./model"
import type { Workspace } from "./use-workspace"
export function Panel({
  title,
  aside,
  children,
  className = "",
}: {
  title: string
  aside?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`dw-panel ${className}`}>
      <header className="dw-panel-head">
        <h2>{title}</h2>
        {aside}
      </header>
      {children}
    </section>
  )
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="dw-empty">{children}</div>
}
export function Go({
  children,
  onClick,
}: {
  children: ReactNode
  onClick: () => void
}) {
  return (
    <button className="dw-link" onClick={onClick}>
      {children}
      <ArrowUpRight size={14} />
    </button>
  )
}
export function TaskRow({ task, w }: { task: Task; w: Workspace }) {
  const overdue =
    !!task.dueAt &&
    new Date(task.dueAt).getTime() < Date.now() &&
    !task.completed
  return (
    <div className={`dw-task-row ${task.completed ? "is-done" : ""}`}>
      <button
        className="dw-checkbox"
        aria-label={`${task.completed ? "Reopen" : "Complete"} ${task.title}`}
        aria-pressed={task.completed}
        disabled={w.busy}
        onClick={() =>
          void w.update("tasks", task.id, { completed: !task.completed })
        }
      >
        {task.completed && <Check size={13} />}
      </button>
      <div className="dw-task-copy">
        <strong>{task.title}</strong>
        <span>
          <i className="dw-dot" />
          {subjectName(w.data, task.subjectId)}
        </span>
      </div>
      <span className={`dw-pill ${overdue ? "danger" : ""}`}>
        {overdue ? "Overdue" : dueLabel(task.dueAt)}
      </span>
    </div>
  )
}
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="dw-dialog"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
    >
      <header>
        <h2>{title}</h2>
        <button className="dw-icon" aria-label="Close dialog" onClick={onClose}>
          <X size={19} />
        </button>
      </header>
      {children}
    </dialog>
  )
}
export function AddDialog({
  kind,
  w,
  onClose,
}: {
  kind: Entity
  w: Workspace
  onClose: () => void
}) {
  const key = useRef(crypto.randomUUID())
  const [failure, setFailure] = useState("")
  const names = {
    tasks: "task",
    subjects: "subject",
    slots: "class",
    notes: "note",
    habits: "habit",
    expenses: "expense",
    holidays: "holiday",
  }
  const [subject, setSubject] = useState(w.data.subjects[0]?.id ?? "")
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const values: Record<string, unknown> = {}
    if (kind === "subjects")
      Object.assign(values, {
        name: form.get("title"),
        code: form.get("code") || null,
        creditHours: Number(form.get("credits")),
      })
    if (kind === "tasks")
      Object.assign(values, {
        title: form.get("title"),
        subjectId: form.get("subject") || null,
        priority: form.get("priority"),
        dueAt: form.get("due")
          ? new Date(`${form.get("due")}T18:00:00`).toISOString()
          : null,
      })
    if (kind === "slots")
      Object.assign(values, {
        subjectId: subject,
        day: form.get("day"),
        startTime: form.get("start"),
        endTime: form.get("end"),
        room: form.get("room") || null,
      })
    if (kind === "notes" || kind === "habits")
      Object.assign(values, {
        title: form.get("title"),
        ...(kind === "notes" ? { subjectId: form.get("subject") || null } : {}),
      })
    if (kind === "expenses")
      Object.assign(values, {
        note: form.get("title"),
        amount: Number(form.get("amount")),
        category: form.get("category"),
        date: form.get("date"),
      })
    if (
      kind === "slots" &&
      String(values.endTime) <= String(values.startTime)
    ) {
      setFailure("End time must be after start time.")
      return
    }
    const success = await w.create(kind, values, key.current)
    if (success) onClose()
    else
      setFailure(
        "Couldn't confirm the save. Check the workspace message before retrying."
      )
  }
  return (
    <Modal title={`Add ${names[kind]}`} onClose={onClose}>
      <form onSubmit={submit} className="dw-form">
        {kind !== "slots" && (
          <label>
            {kind === "expenses" ? "What was it for?" : "Name"}
            <input
              name="title"
              required
              maxLength={kind === "subjects" ? 200 : 120}
              autoFocus
              placeholder={
                {
                  tasks: "What needs doing?",
                  subjects: "e.g. Data Structures",
                  notes: "Give your note a title",
                  habits: "e.g. Read for 20 minutes",
                  expenses: "e.g. Lunch at college",
                  slots: "",
                  holidays: "e.g. Diwali",
                }[kind]
              }
            />
          </label>
        )}
        {(kind === "tasks" || kind === "notes" || kind === "slots") && (
          <label>
            Subject
            <select
              name="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required={kind === "slots"}
            >
              {kind !== "slots" && (
                <option value="">Personal / no subject</option>
              )}
              {w.data.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {kind === "subjects" && (
          <div className="dw-form-grid">
            <label>
              Course code
              <input name="code" placeholder="CS201" maxLength={50} />
            </label>
            <label>
              Credits
              <input
                name="credits"
                type="number"
                min="0"
                max="30"
                defaultValue="4"
                required
              />
            </label>
          </div>
        )}
        {kind === "tasks" && (
          <div className="dw-form-grid">
            <label>
              Due date
              <input name="due" type="date" />
            </label>
            <label>
              Priority
              <select name="priority" defaultValue="MEDIUM">
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </select>
            </label>
          </div>
        )}
        {kind === "slots" && (
          <>
            <label>
              Day
              <select name="day">
                {DAYS.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </label>
            <div className="dw-form-grid">
              <label>
                Start
                <input name="start" type="time" defaultValue="09:00" required />
              </label>
              <label>
                End
                <input name="end" type="time" defaultValue="10:00" required />
              </label>
            </div>
            <label>
              Room
              <input name="room" placeholder="Lecture Hall 2" maxLength={100} />
            </label>
            {!subject && <p>Add a subject before creating a class.</p>}
          </>
        )}
        {kind === "expenses" && (
          <>
            <div className="dw-form-grid">
              <label>
                Amount (₹)
                <input
                  name="amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="10000000"
                  required
                />
              </label>
              <label>
                Date
                <input
                  name="date"
                  type="date"
                  defaultValue={dayKey()}
                  required
                />
              </label>
            </div>
            <label>
              Category
              <select name="category">
                <option value="FOOD">Food</option>
                <option value="TRANSPORT">Transport</option>
                <option value="BOOKS_SUPPLIES">Stationery</option>
                <option value="OTHER">Other</option>
              </select>
            </label>
          </>
        )}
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
            disabled={w.busy || (kind === "slots" && !subject)}
          >
            <Plus size={16} />
            {w.busy ? "Saving…" : `Add ${names[kind]}`}
          </button>
        </footer>
      </form>
    </Modal>
  )
}
export function PageTitle({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <header className="dw-page-title">
      <div>
        <p className="dw-eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="dw-subtitle">{description}</p>
      </div>
      {action}
    </header>
  )
}
export function AddButton({
  onClick,
  children = "Add new",
}: {
  onClick: () => void
  children?: ReactNode
}) {
  return (
    <button className="dw-button" onClick={onClick}>
      <Plus size={17} />
      {children}
    </button>
  )
}
export type Navigation = (page: Page) => void
