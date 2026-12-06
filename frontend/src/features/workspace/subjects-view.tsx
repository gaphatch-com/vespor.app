"use client"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { BookOpen, CalendarDays, FileText, Pencil } from "lucide-react"
import { calculateBunk } from "@/lib/attendance/bunk-calculator"
import { attendanceBySubject, overallAttendance } from "./dashboard"
import {
  AddButton,
  Empty,
  Modal,
  PageTitle,
  Panel,
  TaskRow,
} from "./components"
import { DAYS, type Entity, type Page } from "./model"
import type { Workspace } from "./use-workspace"
import "./subjects-view.css"
import "./pages.css"

export function SubjectsView({
  w,
  add,
  search,
  onNavigate,
}: {
  w: Workspace
  add: (e: Entity) => void
  search: string
  onNavigate?: (p: Page) => void
}) {
  const [selected, setSelected] = useState("")
  const [tab, setTab] = useState("Overview")
  const [editing, setEditing] = useState(false)
  const details = useRef<HTMLDivElement>(null)
  const overall = overallAttendance(w.data.subjects)
  const subjects = w.data.subjects
  // A result picked in the header search opens that subject.
  const found = search
    ? subjects.find((s) =>
        `${s.name} ${s.code ?? ""}`.toLowerCase().includes(search.toLowerCase())
      )
    : undefined
  const subject =
    subjects.find((s) => s.id === selected) ?? found ?? subjects[0]
  useEffect(() => {
    if (search) setSelected("")
  }, [search])
  const credits = w.data.subjects.reduce(
    (sum, s) => sum + (s.creditHours ?? 0),
    0
  )
  const tasks = w.data.tasks.filter((t) => t.subjectId === subject?.id)
  const notes = w.data.notes.filter((n) => n.subjectId === subject?.id)
  const slots = w.data.slots
    .filter((s) => s.subjectId === subject?.id)
    .sort(
      (a, b) =>
        DAYS.indexOf(a.day) - DAYS.indexOf(b.day) ||
        a.startTime.localeCompare(b.startTime)
    )
  const grade = w.data.grades.find((g) => g.subject.id === subject?.id)?.result
  const assessments =
    w.data.grades.find((g) => g.subject.id === subject?.id)?.assessments ?? []
  const attended = subject?.attended ?? 0,
    total = subject?.total ?? 0
  const requirement =
    subject?.threshold !== undefined
      ? subject.threshold
      : (subject?.minAttendancePct ?? 75)
  const percentage = total ? Math.round((attended / total) * 1000) / 10 : null
  const bunk =
    total && requirement !== null
      ? calculateBunk(attended, total, requirement)
      : null
  const pending = tasks.filter((t) => !t.completed)
  const openCoursework = w.data.tasks.filter(
    (t) => t.subjectId && !t.completed
  ).length
  return (
    <>
      <PageTitle
        eyebrow="Your semester"
        title="Subjects"
        description="Every course, with the details that matter."
        action={
          <AddButton onClick={() => add("subjects")}>Add subject</AddButton>
        }
      />
      <div className="sv">
        <aside className="sv-rail" aria-label="Subjects">
          <div className="sv-list" role="group" aria-label="Subject list">
            {subjects.map((s, i) => {
              const [{ summary }] = attendanceBySubject([s])
              const pct = summary.percentage
              return (
                <button
                  key={s.id}
                  onClick={() => {
                    setSelected(s.id)
                    setTab("Overview")
                    details.current?.scrollIntoView({
                      block: window.innerWidth <= 1100 ? "start" : "nearest",
                    })
                  }}
                  className={`sv-row sv-t${i % 4} ${subject?.id === s.id ? "selected" : ""} ${summary.state === "critical" ? "is-critical" : ""}`}
                  aria-pressed={subject?.id === s.id}
                >
                  <span className="sv-badge" aria-hidden="true">
                    {s.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="sv-row-text">
                    <strong>{s.name}</strong>
                    <small>
                      {s.code || "No code"} · {s.creditHours ?? "—"} cr
                    </small>
                  </span>
                  <b>{pct === null ? "—" : `${Math.round(pct)}%`}</b>
                  <span className="td-bar" aria-hidden="true">
                    <i style={{ width: `${pct ?? 0}%` }} />
                  </span>
                </button>
              )
            })}
          </div>
          {!subjects.length && (
            <Empty>Add your first subject to start your semester.</Empty>
          )}
          <section className="sv-summary">
            <small>Overall attendance</small>
            <strong>
              {overall === null ? "—" : `${Math.round(overall)}%`}
            </strong>
            <span className="td-bar" aria-hidden="true">
              <i style={{ width: `${Math.min(100, overall ?? 0)}%` }} />
            </span>
            <span className="sv-fan" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <ul>
              <li>
                <b>{subjects.length}</b> subjects
              </li>
              <li>
                <b>{credits}</b> credits
              </li>
              <li>
                <b>{openCoursework}</b> open tasks
              </li>
            </ul>
          </section>
        </aside>
        <div ref={details} className="sv-main">
          {subject ? (
            <div className="dw-course-details">
              <section
                className={`dw-course-hero sv-t${
                  Math.max(
                    0,
                    subjects.findIndex((s) => s.id === subject.id)
                  ) % 4
                }`}
              >
                <div className="dw-course-heading">
                  <span className="dw-course-icon">
                    <BookOpen size={26} />
                  </span>
                  <div>
                    <p>{subject.code || "COURSE"}</p>
                    <h2>{subject.name}</h2>
                    <div className="dw-course-meta">
                      <span>{subject.creditHours ?? "Not set"} credits</span>
                      <span>{slots.length} classes / week</span>
                      <span>{pending.length} open tasks</span>
                    </div>
                  </div>
                  <button
                    className="dw-button secondary small"
                    onClick={() => setEditing(true)}
                  >
                    <Pencil size={14} />
                    Edit
                  </button>
                </div>
                <div className="dw-course-stats">
                  <div className="sv-stat sv-stat-ring">
                    <span
                      className={`sv-ring ${bunk?.mustAttend ? "is-critical" : ""}`}
                      style={
                        {
                          "--p": Math.min(100, percentage ?? 0),
                        } as CSSProperties
                      }
                      role="img"
                      aria-label={
                        percentage === null
                          ? "No attendance recorded"
                          : `${percentage}% attendance`
                      }
                    >
                      <b>
                        {percentage === null
                          ? "—"
                          : `${Math.round(percentage)}%`}
                      </b>
                    </span>
                    <div>
                      <small>Attendance</small>
                      <span>
                        {total
                          ? `${attended} of ${total} classes`
                          : "No attendance recorded"}
                      </span>
                      <span>
                        {!total
                          ? "Mark classes from Today"
                          : bunk?.mustAttend
                            ? `Attend next ${bunk.mustAttend} to reach ${requirement}%`
                            : bunk
                              ? `${bunk.canBunk} classes to spare`
                              : "No minimum set"}
                      </span>
                    </div>
                  </div>
                  <div className="sv-stat">
                    <small>Published grade</small>
                    <strong>{grade?.gradeLetter || "—"}</strong>
                    <span>
                      {grade?.gradeValue != null
                        ? `${grade.gradeValue} grade points`
                        : "Not recorded yet"}
                    </span>
                  </div>
                  <div className="sv-stat">
                    <small>Course notes</small>
                    <strong>{notes.length}</strong>
                    <span>
                      {tasks.filter((t) => t.completed).length} tasks completed
                    </span>
                  </div>
                </div>
              </section>
              <div
                className="dw-course-tabs"
                role="tablist"
                aria-label="Subject details"
              >
                {["Overview", "Tasks", "Notes", "Grades"].map((t) => (
                  <button
                    key={t}
                    role="tab"
                    id={`course-tab-${t}`}
                    aria-controls="course-tab-panel"
                    aria-selected={tab === t}
                    onClick={() => setTab(t)}
                  >
                    {t}
                    {t === "Tasks" && <span>{tasks.length}</span>}
                    {t === "Notes" && <span>{notes.length}</span>}
                  </button>
                ))}
              </div>
              <div
                id="course-tab-panel"
                role="tabpanel"
                aria-labelledby={`course-tab-${tab}`}
              >
                {tab === "Overview" && (
                  <div className="dw-course-overview">
                    <Panel title="Attendance & margin">
                      <div className="dw-course-attendance">
                        <div className="dw-attendance-label">
                          <span>
                            {requirement === null
                              ? "No minimum set"
                              : `${requirement}% requirement${subject.threshold === undefined && subject.minAttendancePct == null ? " · reference" : ""}`}
                          </span>
                          <strong>
                            {percentage === null
                              ? "Not recorded"
                              : `${percentage}%`}
                          </strong>
                        </div>
                        <div className="dw-progress">
                          <span
                            style={{
                              width: `${Math.min(100, percentage ?? 0)}%`,
                            }}
                          />
                        </div>
                        <div className="dw-course-counts">
                          <span>
                            <strong>{attended}</strong> attended
                          </span>
                          <span>
                            <strong>{Math.max(0, total - attended)}</strong>{" "}
                            absent
                          </span>
                          <span>
                            <strong>{total}</strong> counted
                          </span>
                        </div>
                        <p>
                          {!total
                            ? "Mark attendance from Today to see your margin."
                            : bunk?.mustAttend
                              ? `Attend ${bunk.mustAttend} consecutive classes to reach the requirement.`
                              : bunk
                                ? `${bunk.canBunk} more classes can be missed while staying at the requirement.`
                                : "Attendance is tracked without a minimum requirement."}
                        </p>
                      </div>
                    </Panel>
                    <Panel
                      title="Weekly timetable"
                      aside={<CalendarDays size={17} />}
                    >
                      {slots.length ? (
                        slots.map((slot) => (
                          <div className="dw-course-schedule" key={slot.id}>
                            <strong>
                              {slot.day.slice(0, 1) +
                                slot.day.slice(1).toLowerCase()}
                            </strong>
                            <span>
                              {slot.startTime} – {slot.endTime}
                              <small>{slot.room || "Room not set"}</small>
                            </span>
                          </div>
                        ))
                      ) : (
                        <Empty>No timetable entries for this subject.</Empty>
                      )}
                    </Panel>
                    <Panel title="Course information">
                      <dl className="dw-course-info">
                        <div>
                          <dt>Course code</dt>
                          <dd>{subject.code || "Not set"}</dd>
                        </div>
                        <div>
                          <dt>Credits</dt>
                          <dd>{subject.creditHours ?? "Not set"}</dd>
                        </div>
                        <div>
                          <dt>Internal maximum</dt>
                          <dd>{subject.internalMaxMarks ?? "Not set"}</dd>
                        </div>
                        <div>
                          <dt>External maximum</dt>
                          <dd>{subject.externalMaxMarks ?? "Not set"}</dd>
                        </div>
                        <div>
                          <dt>Added</dt>
                          <dd>
                            {subject.createdAt
                              ? new Date(subject.createdAt).toLocaleDateString(
                                  "en-IN"
                                )
                              : "Not available"}
                          </dd>
                        </div>
                      </dl>
                    </Panel>
                  </div>
                )}
                {tab === "Tasks" && (
                  <Panel
                    title="Coursework"
                    aside={
                      <AddButton onClick={() => add("tasks")}>
                        Add task
                      </AddButton>
                    }
                  >
                    {tasks.length ? (
                      tasks.map((t) => <TaskRow key={t.id} task={t} w={w} />)
                    ) : (
                      <Empty>No tasks for this subject yet.</Empty>
                    )}
                  </Panel>
                )}
                {tab === "Notes" && (
                  <Panel
                    title="Subject notes"
                    aside={
                      onNavigate && (
                        <button
                          className="dw-link"
                          onClick={() => onNavigate("Notes")}
                        >
                          Open notebook
                        </button>
                      )
                    }
                  >
                    {notes.length ? (
                      notes.map((n) => (
                        <div className="dw-course-note" key={n.id}>
                          <FileText size={19} />
                          <div>
                            <strong>{n.title}</strong>
                            <small>
                              {n.updatedAt
                                ? `Updated ${new Date(n.updatedAt).toLocaleDateString("en-IN")}`
                                : "No update date"}
                            </small>
                          </div>
                        </div>
                      ))
                    ) : (
                      <Empty>No notes linked to this subject.</Empty>
                    )}
                  </Panel>
                )}
                {tab === "Grades" && (
                  <Panel
                    title="Published result"
                    aside={
                      onNavigate && (
                        <button
                          className="dw-link"
                          onClick={() => onNavigate("Marks")}
                        >
                          Manage marks
                        </button>
                      )
                    }
                  >
                    <dl className="dw-course-info">
                      <div>
                        <dt>Grade</dt>
                        <dd>{grade?.gradeLetter || "Not recorded"}</dd>
                      </div>
                      <div>
                        <dt>Grade points</dt>
                        <dd>{grade?.gradeValue ?? "Not recorded"}</dd>
                      </div>
                      <div>
                        <dt>Graded credits</dt>
                        <dd>{grade?.creditsSnapshot ?? "Not recorded"}</dd>
                      </div>
                      <div>
                        <dt>Counts toward GPA</dt>
                        <dd>
                          {grade
                            ? grade.countsTowardGpa
                              ? "Yes"
                              : "No"
                            : "Not recorded"}
                        </dd>
                      </div>
                    </dl>
                    <div className="dw-course-assessments">
                      <h3>Assessments</h3>
                      {assessments.length ? (
                        assessments.map((a) => (
                          <div key={a.id}>
                            <span>
                              <strong>{a.title}</strong>
                              <small>
                                {a.category.replaceAll("_", " ").toLowerCase()}{" "}
                                · {a.type.replaceAll("_", " ").toLowerCase()}
                              </small>
                            </span>
                            <b>
                              {a.marksObtained ?? "—"} / {a.maxMarks}
                            </b>
                          </div>
                        ))
                      ) : (
                        <p>No assessment marks recorded for this subject.</p>
                      )}
                    </div>
                    <p className="dw-course-disclaimer">
                      Only published results are shown. Manage marks to record
                      or update a grade.
                    </p>
                  </Panel>
                )}
              </div>
            </div>
          ) : (
            <div className="dw-course-details">
              <Empty>Select a subject or add one to see its details.</Empty>
            </div>
          )}
        </div>
      </div>
      {editing && subject && (
        <Modal title="Edit subject" onClose={() => setEditing(false)}>
          <form
            className="dw-form"
            onSubmit={async (e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              if (
                await w.update("subjects", subject.id, {
                  name: String(f.get("name")).trim(),
                  code: String(f.get("code")).trim() || null,
                  creditHours:
                    f.get("credits") === "" ? null : Number(f.get("credits")),
                })
              )
                setEditing(false)
            }}
          >
            <label>
              Subject name
              <input
                name="name"
                defaultValue={subject.name}
                required
                maxLength={200}
              />
            </label>
            <div className="dw-form-grid">
              <label>
                Course code
                <input
                  name="code"
                  defaultValue={subject.code ?? ""}
                  maxLength={50}
                />
              </label>
              <label>
                Credits
                <input
                  name="credits"
                  type="number"
                  min="0"
                  max="30"
                  step="1"
                  defaultValue={subject.creditHours ?? ""}
                />
              </label>
            </div>
            {w.error && (
              <p role="alert" className="dw-form-error">
                {w.error}
              </p>
            )}
            <footer>
              <button
                type="button"
                className="dw-button secondary"
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
              <button className="dw-button" disabled={w.busy}>
                {w.busy ? "Saving…" : "Save changes"}
              </button>
            </footer>
          </form>
        </Modal>
      )}
    </>
  )
}
