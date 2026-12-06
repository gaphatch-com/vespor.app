"use client"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import {
  BookOpen,
  CalendarDays,
  FileText,
  Info,
  MoreHorizontal,
  Pencil,
  Plus,
} from "lucide-react"
import { calculateBunk } from "@/lib/attendance/bunk-calculator"
import { SubjectTabs } from "./subject-tabs"
import { AddButton, Empty, Modal, Panel, TaskRow } from "./components"
import { DAYS, type Entity, type Page } from "./model"
import type { Workspace } from "./use-workspace"
import "./subjects-view.css"
import "./pages.css"

/** Two initials per subject for the switcher; clashes get a number. */
function dotLabels(names: string[]) {
  const base = names.map((name) =>
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase()
  )
  const seen = new Map<string, number>()
  return base.map((label) => {
    if (base.filter((b) => b === label).length < 2) return label
    const n = (seen.get(label) ?? 0) + 1
    seen.set(label, n)
    return `${label}${n}`
  })
}

export function SubjectsView({
  w,
  add,
  search,
  onNavigate,
  corner,
}: {
  w: Workspace
  add: (e: Entity) => void
  search: string
  onNavigate?: (p: Page) => void
  corner?: React.ReactNode
}) {
  const [selected, setSelected] = useState("")
  const [tab, setTab] = useState("Overview")
  const [editing, setEditing] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!menuOpen) return
    const close = (e: Event) => {
      if (
        e instanceof KeyboardEvent
          ? e.key === "Escape"
          : !menuRef.current?.contains(e.target as Node)
      )
        setMenuOpen(false)
    }
    document.addEventListener("mousedown", close)
    document.addEventListener("keydown", close)
    return () => {
      document.removeEventListener("mousedown", close)
      document.removeEventListener("keydown", close)
    }
  }, [menuOpen])
  const details = useRef<HTMLDivElement>(null)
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
  const labels = dotLabels(subjects.map((s) => s.name))
  return (
    <>
      <div className="sv sx">
        {corner && (
          <div className="sx-notch">
            <div className="sx-notch-pill">{corner}</div>
            <span className="sx-notch-ear" aria-hidden="true" />
          </div>
        )}
        <nav className="sx-pill" aria-label="Subject list">
          {subjects.map((s, i) => (
            <button
              key={s.id}
              className={`sx-dot sv-t${i % 4} ${subject?.id === s.id ? "selected" : ""}`}
              aria-pressed={subject?.id === s.id}
              aria-label={s.name}
              title={s.name}
              onClick={() => {
                setSelected(s.id)
                setTab("Overview")
              }}
            >
              {labels[i]}
            </button>
          ))}
          {!subjects.length && (
            <Empty>Add your first subject to start your semester.</Empty>
          )}
          <button
            className="sx-dot sx-add"
            aria-label="Add subject"
            title="Add subject"
            onClick={() => add("subjects")}
          >
            <Plus size={16} aria-hidden="true" />
          </button>
        </nav>
        {subject && (
          <div className="sx-side">
            <div className="sx-list">
              <div className="sx-tile">
                <small>Credits</small>
                <b>{subject.creditHours ?? "—"}</b>
              </div>
              <div className="sx-tile">
                <small>Classes a week</small>
                <b>{slots.length}</b>
              </div>
              <div className="sx-tile">
                <small>Open tasks</small>
                <b>{pending.length}</b>
              </div>
              <div className="sx-tile">
                <small>Requirement</small>
                <b>{requirement === null ? "—" : `${requirement}%`}</b>
              </div>
            </div>
            <section className="sx-tasks" aria-label="Subject tasks">
              <header>
                <h3>Tasks</h3>
              </header>
              {tasks.length ? (
                <div className="sx-tasks-list">
                  {tasks.map((t) => (
                    <TaskRow key={t.id} task={t} w={w} />
                  ))}
                </div>
              ) : (
                <p className="sx-tasks-empty">No tasks yet.</p>
              )}
              <button
                type="button"
                className="sx-tasks-add"
                aria-label="Add task"
                onClick={() => add("tasks")}
              >
                <Plus size={15} aria-hidden="true" />
                Add
              </button>
            </section>
          </div>
        )}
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
                  <div className="sx-menu" ref={menuRef}>
                    <button
                      type="button"
                      className="sx-menu-btn"
                      aria-label="Subject options"
                      aria-haspopup="menu"
                      aria-expanded={menuOpen}
                      onClick={() => setMenuOpen((o) => !o)}
                    >
                      <MoreHorizontal size={18} aria-hidden="true" />
                    </button>
                    {menuOpen && (
                      <div className="sx-menu-pop" role="menu">
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false)
                            setEditing(true)
                          }}
                        >
                          <Pencil size={15} aria-hidden="true" />
                          Edit subject
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMenuOpen(false)
                            setShowDetails(true)
                          }}
                        >
                          <Info size={15} aria-hidden="true" />
                          Details
                        </button>
                      </div>
                    )}
                  </div>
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
        <nav className="sx-dock" aria-label="Study sections">
          <SubjectTabs
            page="Subjects"
            w={w}
            navigate={(p) => onNavigate?.(p)}
            stacked
          />
        </nav>
      </div>
      {showDetails && subject && (
        <Modal title="Course details" onClose={() => setShowDetails(false)}>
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
                  ? new Date(subject.createdAt).toLocaleDateString("en-IN")
                  : "Not available"}
              </dd>
            </div>
          </dl>
        </Modal>
      )}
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
