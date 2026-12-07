"use client"
import { useRef, useState } from "react"
import { X } from "lucide-react"
import { DAYS } from "./model"
import type { Workspace } from "./use-workspace"
import { usePopover } from "./use-popover"

export type Draft = {
  date: string
  start: string
  end: string
  anchor: DOMRect
}

type Kind = "slots" | "tasks" | "exam" | "holidays"

const KINDS: [Kind, string][] = [
  ["slots", "Class"],
  ["tasks", "Task"],
  ["exam", "Exam"],
  ["holidays", "Holiday"],
]
// The database has no CIE type: each choice maps to a stored type and category.
const EXAMS = {
  CIE: { label: "CIE", type: "TEST", category: "INTERNAL" },
  SEM: { label: "Semester exam", type: "FINAL_EXAM", category: "EXTERNAL" },
  CUSTOM: { label: "Custom", type: "TEST", category: "INTERNAL" },
  OTHER: { label: "Other", type: "TEST", category: "INTERNAL" },
} as const

export function AddPopover({
  draft,
  w,
  onClose,
}: {
  draft: Draft
  w: Workspace
  onClose: () => void
}) {
  const [kind, setKind] = useState<Kind>(
    w.data.subjects.length ? "slots" : "tasks"
  )
  const [failure, setFailure] = useState("")
  const [exam, setExam] = useState<keyof typeof EXAMS>("CIE")
  const ref = usePopover(draft.anchor, kind, exam, failure)
  // One idempotency key per kind, so a retry can't create a second row.
  const keys = useRef({
    slots: crypto.randomUUID(),
    tasks: crypto.randomUUID(),
    exam: crypto.randomUUID(),
    holidays: crypto.randomUUID(),
  })
  const date = new Date(`${draft.date}T00:00:00`)
  const day = DAYS[(date.getDay() + 6) % 7]
  const needsSubject =
    (kind === "slots" || kind === "exam") && !w.data.subjects.length

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const failed = "Couldn't confirm the save. Check the workspace message."
    if (kind === "exam") {
      const { type, category } = EXAMS[exam]
      const custom = String(form.get("custom") ?? "").trim()
      const name = String(form.get("title"))
      const ok = await w.addExam(
        {
          subjectId: String(form.get("subject")),
          // A custom type has no column of its own, so it leads the title.
          title: custom ? `${custom}: ${name}` : name,
          type,
          category,
          maxMarks: Number(form.get("max")),
          when: new Date(
            `${form.get("due")}T${form.get("time")}:00`
          ).toISOString(),
        },
        keys.current.exam
      )
      if (ok) onClose()
      else setFailure(failed)
      return
    }
    if (kind === "holidays") {
      const holiday = { title: form.get("title"), date: form.get("due") }
      if (await w.create(kind, holiday, keys.current.holidays)) onClose()
      else setFailure(failed)
      return
    }
    const values: Record<string, unknown> =
      kind === "slots"
        ? {
            subjectId: form.get("subject"),
            day: form.get("day"),
            startTime: form.get("start"),
            endTime: form.get("end"),
            room: form.get("room") || null,
          }
        : {
            title: form.get("title"),
            subjectId: form.get("subject") || null,
            priority: "MEDIUM",
            dueAt: new Date(
              `${form.get("due")}T${form.get("time")}:00`
            ).toISOString(),
          }
    if (
      kind === "slots" &&
      String(values.endTime) <= String(values.startTime)
    ) {
      setFailure("End time must be after start time.")
      return
    }
    if (await w.create(kind, values, keys.current[kind])) onClose()
    else setFailure(failed)
  }

  return (
    <dialog
      ref={ref}
      className="dw-dialog cal-pop"
      aria-label="Add to calendar"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="cal-pop-body">
        <div className="cal-pop-top">
          <div className="cal-pop-kinds" role="tablist" aria-label="Add a">
            {KINDS.map(([k, label]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={kind === k}
                onClick={() => {
                  setKind(k)
                  setFailure("")
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="dw-icon"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={19} aria-hidden="true" />
          </button>
        </div>
        <form key={kind} onSubmit={save} className="dw-form">
          {kind !== "slots" && (
            <label>
              Name
              <input
                name="title"
                required
                maxLength={120}
                autoFocus
                placeholder={
                  {
                    tasks: "What needs doing?",
                    exam: "e.g. Unit test 2",
                    holidays: "e.g. Diwali",
                  }[kind]
                }
              />
            </label>
          )}
          {kind !== "holidays" && (
            <label>
              Subject
              <select name="subject" required={kind !== "tasks"}>
                {kind === "tasks" && (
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
          {kind === "slots" ? (
            <>
              <label>
                Repeats weekly on
                <select name="day" defaultValue={day}>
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
                    defaultValue={draft.start}
                    required
                  />
                </label>
                <label>
                  End
                  <input
                    name="end"
                    type="time"
                    defaultValue={draft.end}
                    required
                  />
                </label>
              </div>
              <label>
                Room
                <input
                  name="room"
                  maxLength={100}
                  placeholder="Lecture Hall 2"
                />
              </label>
            </>
          ) : kind === "holidays" ? (
            <label>
              Date
              <input
                name="due"
                type="date"
                defaultValue={draft.date}
                required
              />
            </label>
          ) : kind === "exam" ? (
            <>
              <div className="dw-form-grid">
                <label>
                  Date
                  <input
                    name="due"
                    type="date"
                    defaultValue={draft.date}
                    required
                  />
                </label>
                <label>
                  Time
                  <input
                    name="time"
                    type="time"
                    defaultValue={draft.start}
                    required
                  />
                </label>
              </div>
              {exam === "CUSTOM" && (
                <label>
                  Your exam type
                  <input
                    name="custom"
                    required
                    maxLength={60}
                    placeholder="e.g. Lab viva"
                  />
                </label>
              )}
              <div className="dw-form-grid">
                <label>
                  Type
                  <select
                    value={exam}
                    onChange={(e) =>
                      setExam(e.target.value as keyof typeof EXAMS)
                    }
                  >
                    {Object.entries(EXAMS).map(([value, { label }]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Max marks
                  <input
                    name="max"
                    type="number"
                    min="1"
                    max="100000"
                    defaultValue="100"
                    required
                  />
                </label>
              </div>
            </>
          ) : (
            <div className="dw-form-grid">
              <label>
                Deadline date
                <input
                  name="due"
                  type="date"
                  defaultValue={draft.date}
                  required
                />
              </label>
              <label>
                Deadline time
                <input
                  name="time"
                  type="time"
                  defaultValue={draft.start}
                  required
                />
              </label>
            </div>
          )}
          {needsSubject && <p>Add a subject first.</p>}
          {failure && (
            <p role="alert" className="dw-form-error">
              {failure}
            </p>
          )}
          <button
            type="submit"
            className="cal-pop-main"
            disabled={w.busy || needsSubject}
          >
            Save
          </button>
        </form>
      </div>
    </dialog>
  )
}
