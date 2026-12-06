import { AttendanceActions } from "./attendance-actions"
import { attendanceBySubject } from "./dashboard"
import { nextClass, subjectName, type Entity, type Page } from "./model"
import type { Workspace } from "./use-workspace"
import { marginSentence } from "@/lib/attendance/bunk-calculator"

export function NextClassCard({
  w,
  navigate,
  add,
  onPlan = false,
}: {
  w: Workspace
  navigate: (p: Page) => void
  add: (e: Entity) => void
  onPlan?: boolean
}) {
  const next = nextClass(w.data.slots)
  if (!next)
    return (
      <section className="td-next" aria-label="Next class">
        <p>Next class</p>
        <h2>No timetable yet</h2>
        <div className="td-hero-actions">
          <button onClick={() => add("slots")}>Add a class</button>
        </div>
      </section>
    )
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
  const attendance = attendanceBySubject(
    w.data.subjects.filter((s) => s.id === slot.subjectId)
  )[0]
  return (
    <section className="td-next" aria-label="Next class">
      <p>
        Next class · {when}, {slot.startTime}–{slot.endTime}
      </p>
      <h2>{subjectName(w.data, slot.subjectId)}</h2>
      <p>
        {slot.room || "Room not added"}
        {attendance && ` · ${marginSentence(attendance.summary)}`}
      </p>
      <div className="td-hero-actions">
        {daysAhead === 0 ? (
          <AttendanceActions slot={slot} w={w} />
        ) : (
          <>
            {!onPlan && (
              <button className="primary" onClick={() => navigate("Plan")}>
                View week
              </button>
            )}
            <button
              className={onPlan ? "primary" : ""}
              onClick={() => navigate("Subjects")}
            >
              All subjects
            </button>
          </>
        )}
      </div>
    </section>
  )
}
