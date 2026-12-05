import { AttendanceActions } from "./attendance-actions"
import { nextClass, subjectName } from "./model"
import type { Workspace } from "./use-workspace"

export function NextClassCard({ w }: { w: Workspace }) {
  const next = nextClass(w.data.slots)
  if (!next) return null
  const { slot, date, daysAhead } = next
  const when =
    daysAhead === 0
      ? "Today"
      : daysAhead === 1
        ? "Tomorrow"
        : date.toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "short",
          })
  return (
    <section className="td-next" aria-label="Next class">
      <div>
        <p>
          Next class · {when}, {slot.startTime}–{slot.endTime}
        </p>
        <h2>{subjectName(w.data, slot.subjectId)}</h2>
        <p>{slot.room || "Room not added"}</p>
      </div>
      {daysAhead === 0 && <AttendanceActions slot={slot} w={w} />}
    </section>
  )
}
