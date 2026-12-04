import { useState } from "react"
import { DAYS, type Day, type SlotDraft } from "../draft"
import { Chip, Field, type StepProps } from "./fields"

export function TimetableStep({ draft, set, errors }: StepProps) {
  const [day, setDay] = useState<Day>("MON")
  const edit = (id: string, next: Partial<SlotDraft>) =>
    set({
      slots: draft.slots.map((s) => (s.id === id ? { ...s, ...next } : s)),
    })
  const invalidDays = new Set(
    draft.slots.filter((s) => errors[s.id]).map((s) => s.day)
  )
  return (
    <>
      <h1>Your timetable</h1>
      <div className="ob-chips" role="group" aria-label="Day">
        {DAYS.map((d) => (
          <Chip key={d} on={day === d} onClick={() => setDay(d)}>
            {d[0] + d.slice(1).toLowerCase()}
            {invalidDays.has(d) ? " !" : ""}
          </Chip>
        ))}
      </div>
      {draft.slots
        .filter((s) => s.day === day)
        .map((slot) => (
          <fieldset className="ob-card" key={slot.id}>
            <legend className="ob-sr">Class</legend>
            <label className="ob-field">
              <span>Subject</span>
              <select
                value={slot.subjectId}
                onChange={(e) => edit(slot.id, { subjectId: e.target.value })}
              >
                {draft.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="ob-row">
              <Field
                label="Starts"
                type="time"
                value={slot.startTime}
                onChange={(e) => edit(slot.id, { startTime: e.target.value })}
              />
              <Field
                label="Ends"
                type="time"
                value={slot.endTime}
                error={errors[slot.id]}
                onChange={(e) => edit(slot.id, { endTime: e.target.value })}
              />
            </div>
            <Field
              label="Room"
              maxLength={100}
              value={slot.room}
              onChange={(e) => edit(slot.id, { room: e.target.value })}
            />
            <button
              type="button"
              className="ob-link"
              onClick={() =>
                set({ slots: draft.slots.filter((s) => s.id !== slot.id) })
              }
            >
              Remove
            </button>
          </fieldset>
        ))}
      {draft.slots.length < 80 && (
        <button
          type="button"
          className="ob-add"
          onClick={() =>
            set({
              slots: [
                ...draft.slots,
                {
                  id: crypto.randomUUID(),
                  subjectId: draft.subjects[0]?.id ?? "",
                  day,
                  startTime: "09:00",
                  endTime: "10:00",
                  room: "",
                },
              ],
            })
          }
        >
          + Add class
        </button>
      )}
      {errors.slots && <em role="alert">{errors.slots}</em>}
    </>
  )
}
