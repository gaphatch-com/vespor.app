"use client"
import { useRef, useState } from "react"
import {
  AlertCircle,
  ArrowDownToLine,
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  GraduationCap,
  Trash2,
  Upload,
} from "lucide-react"
import { DAYS, subjectName, weekday, type Entity, type Page } from "./model"
import { taskCounts } from "./dashboard"
import { NextClassCard } from "./next-class-card"
import { Tiles } from "./tiles"
import "./pages.css"
import type { Workspace } from "./use-workspace"
const TONES = ["td-tone-mint", "td-tone-butter", "td-tone-sky"]
import {
  AddButton,
  Empty,
  Modal,
  PageTitle,
  Panel,
  TaskRow,
} from "./components"
const PLAN_VIEWS = ["Day", "Week", "7 days", "Schedule"] as const
type PlanViewMode = (typeof PLAN_VIEWS)[number]
export function PlanView({
  w,
  add,
  navigate,
}: {
  w: Workspace
  add: (e: Entity) => void
  navigate: (p: Page) => void
}) {
  // The class being dragged and the day it is hovering over.
  const [view, setView] = useState<PlanViewMode>("Week")
  const [focusDay, setFocusDay] = useState(weekday())
  const [dragging, setDragging] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  function moveTo(id: string, day: string) {
    const slot = w.data.slots.find((s) => s.id === id)
    if (slot && slot.day !== day && !w.busy) void w.update("slots", id, { day })
  }
  const today = DAYS.indexOf(weekday())
  const fromToday = [...DAYS.slice(today), ...DAYS.slice(0, today)]
  const shown = view === "Day" ? [focusDay] : view === "Week" ? DAYS : fromToday
  return (
    <>
      <PageTitle
        eyebrow="A little structure, a lighter week"
        title="Weekly planner"
        description="Your classes, with room for everything in between."
        action={<AddButton onClick={() => add("slots")}>Add class</AddButton>}
      />
      <div className="pg-stack">
        <NextClassCard w={w} navigate={navigate} add={add} onPlan />
        <div className="pg-views">
          <div role="tablist" aria-label="Timetable view">
            {PLAN_VIEWS.map((v) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
              >
                {v}
              </button>
            ))}
          </div>
          {view === "Day" && (
            <div className="pg-day-nav">
              <button
                aria-label="Previous day"
                disabled={DAYS.indexOf(focusDay) === 0}
                onClick={() => setFocusDay(DAYS[DAYS.indexOf(focusDay) - 1])}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                aria-label="Next day"
                disabled={DAYS.indexOf(focusDay) === DAYS.length - 1}
                onClick={() => setFocusDay(DAYS[DAYS.indexOf(focusDay) + 1])}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
        <div
          className={`pg-week ${view === "Day" ? "pg-view-day" : ""} ${view === "Schedule" ? "pg-view-schedule" : ""}`}
        >
          {shown.map((day) => {
            const slots = w.data.slots
              .filter((s) => s.day === day)
              .sort((a, b) => a.startTime.localeCompare(b.startTime))
            const label = day[0] + day.slice(1).toLowerCase()
            return (
              <section
                key={day}
                className={`pg-day ${day === weekday() ? "today" : ""} ${over === day ? "drop" : ""}`}
                onDragOver={(e) => {
                  if (!dragging) return
                  e.preventDefault()
                  setOver(day)
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node))
                    setOver(null)
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  if (dragging) moveTo(dragging, day)
                  setDragging(null)
                  setOver(null)
                }}
              >
                <h2>
                  {label}
                  {day === weekday() && <small>Today</small>}
                </h2>
                {slots.map((s, i) => (
                  <div
                    key={s.id}
                    className={`pg-class ${TONES[i % 3]} ${dragging === s.id ? "dragging" : ""}`}
                    draggable={!w.busy}
                    tabIndex={0}
                    aria-label={`${subjectName(w.data, s.subjectId)}, ${label} ${s.startTime}. Drag to another day, or press Alt with the left or right arrow.`}
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = "move"
                      e.dataTransfer.setData("text/plain", s.id)
                      setDragging(s.id)
                    }}
                    onDragEnd={() => {
                      setDragging(null)
                      setOver(null)
                    }}
                    onKeyDown={(e) => {
                      if (!e.altKey) return
                      const step =
                        e.key === "ArrowRight"
                          ? 1
                          : e.key === "ArrowLeft"
                            ? -1
                            : 0
                      const next = DAYS[DAYS.indexOf(day) + step]
                      if (!step || !next) return
                      e.preventDefault()
                      moveTo(s.id, next)
                    }}
                  >
                    <time>
                      {s.startTime}–{s.endTime}
                    </time>
                    <strong>{subjectName(w.data, s.subjectId)}</strong>
                    <span>{s.room || "No room added"}</span>
                    <button
                      className="dw-icon"
                      aria-label={`Delete ${subjectName(w.data, s.subjectId)} class on ${label} at ${s.startTime}`}
                      disabled={w.busy}
                      onClick={() => void w.remove("slots", s.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
                {!slots.length && <p>Free day</p>}
              </section>
            )
          })}
        </div>
      </div>
    </>
  )
}
export { SubjectsView } from "./subjects-view"
export function TasksView({
  w,
  add,
  search,
}: {
  w: Workspace
  add: (e: Entity) => void
  search: string
}) {
  const [filter, setFilter] = useState("Open")
  const tasks = w.data.tasks.filter(
    (t) =>
      t.title.toLowerCase().includes(search.toLowerCase()) &&
      (filter === "All" || t.completed === (filter === "Done"))
  )
  const counts = taskCounts(w.data.tasks)
  const open = new Map<string, number>()
  for (const t of w.data.tasks.filter((t) => !t.completed)) {
    const name = subjectName(w.data, t.subjectId)
    open.set(name, (open.get(name) ?? 0) + 1)
  }
  const bySubject = [...open].sort((a, b) => b[1] - a[1])
  return (
    <>
      <PageTitle
        eyebrow="Out of your head, onto the list"
        title="Tasks"
        description="Small steps for assignments, deadlines and everything else."
        action={<AddButton onClick={() => add("tasks")}>Add task</AddButton>}
      />
      <div className="pg-stack">
        <Tiles
          items={[
            {
              label: "Overdue",
              value: `${counts.overdue}`,
              icon: AlertCircle,
              tone: "coral",
            },
            {
              label: "Due later today",
              value: `${counts.dueToday}`,
              icon: Clock3,
              tone: "butter",
            },
            {
              label: "Next 7 days",
              value: `${counts.nextWeek}`,
              icon: CalendarDays,
              tone: "sky",
            },
            {
              label: "Done",
              value: `${counts.done} / ${counts.total}`,
              icon: Check,
              tone: "mint",
              fill: counts.total ? (counts.done / counts.total) * 100 : 0,
            },
          ]}
        />
        <div className="pg-grid">
          <div>
            <div className="dw-filter-row">
              {["Open", "Done", "All"].map((f) => (
                <button
                  className={filter === f ? "active" : ""}
                  key={f}
                  onClick={() => setFilter(f)}
                >
                  {f}
                  <span>
                    {
                      w.data.tasks.filter(
                        (t) => f === "All" || t.completed === (f === "Done")
                      ).length
                    }
                  </span>
                </button>
              ))}
            </div>
            <Panel
              title={
                filter === "Done"
                  ? "A little progress adds up"
                  : "Your worklist"
              }
            >
              {tasks.length ? (
                tasks.map((t) => (
                  <div className="dw-task-with-delete" key={t.id}>
                    <TaskRow w={w} task={t} />
                    <button
                      className="dw-icon"
                      aria-label={`Delete ${t.title}`}
                      disabled={w.busy}
                      onClick={() => void w.remove("tasks", t.id)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))
              ) : (
                <Empty>
                  {search
                    ? "No tasks match your search."
                    : "A clear list. Add something when you're ready."}
                </Empty>
              )}
            </Panel>
          </div>
          <Panel title="Open by subject">
            {bySubject.length ? (
              bySubject.map(([name, count]) => (
                <div className="pg-row" key={name}>
                  <span>{name}</span>
                  <span className="dw-pill">{count}</span>
                </div>
              ))
            ) : (
              <p className="td-empty">Nothing open.</p>
            )}
          </Panel>
        </div>
      </div>
    </>
  )
}
export function FilesView({ w }: { w: Workspace }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <PageTitle
        eyebrow="Everything has a place"
        title="Files"
        description="Keep class materials close, and private."
        action={
          <AddButton onClick={() => input.current?.click()}>
            Upload file
          </AddButton>
        }
      />
      <input
        ref={input}
        type="file"
        className="dw-sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) void w.upload(f)
          e.target.value = ""
        }}
      />
      <button
        className="dw-upload-area"
        disabled={w.busy}
        onClick={() => input.current?.click()}
      >
        <Upload size={28} />
        <strong>{w.busy ? "Uploading…" : "Choose a file to keep here"}</strong>
        <span>
          {w.preview
            ? "Preview files stay in this tab. No cloud upload is performed."
            : "Private files are uploaded to your account."}
        </span>
      </button>
      <Panel
        title="Materials"
        aside={<span className="dw-muted">{w.data.files.length} files</span>}
      >
        {w.data.files.length ? (
          w.data.files.map((f) => (
            <div className="dw-file-row" key={f.id}>
              <FileText size={23} />
              <div>
                <strong>{f.name}</strong>
                <small>{(f.size / 1024).toFixed(1)} KB</small>
              </div>
              <button
                className="dw-icon dw-push"
                aria-label={`Download ${f.name}`}
                onClick={() => void w.download(f.id, f.name)}
              >
                <ArrowDownToLine size={18} />
              </button>
            </div>
          ))
        ) : (
          <Empty>
            No files yet. Start with a lecture handout or your course outline.
          </Empty>
        )}
      </Panel>
    </>
  )
}
export function MarksView({ w }: { w: Workspace }) {
  const [selected, setSelected] = useState("")
  const grades = w.data.subjects.map((subject) => ({
    subject,
    result:
      w.data.grades.find((g) => g.subject.id === subject.id)?.result ?? null,
  }))
  const final = grades.filter(
    (g) => g.result?.countsTowardGpa && g.result.gradeValue !== null
  )
  const credits = final.reduce(
    (n, g) => n + (g.result?.creditsSnapshot ?? 0),
    0
  )
  const gpa = credits
    ? final.reduce(
        (n, g) =>
          n + (g.result?.gradeValue ?? 0) * (g.result?.creditsSnapshot ?? 0),
        0
      ) / credits
    : null
  const graded = grades.filter((g) => g.result)
  const ungraded = grades.find((g) => !g.result)
  const allCredits = grades.reduce(
    (n, g) => n + (g.subject.creditHours ?? 0),
    0
  )
  return (
    <>
      <PageTitle
        eyebrow="See the progress you've earned"
        title="Marks & grades"
        description="Record published final grades. Unpublished results stay ungraded."
      />
      <div className="pg-grid">
        <div className="pg-stack">
          <section className="td-next" aria-label="Cumulative grade point">
            <p>Cumulative grade point</p>
            <h2>{gpa?.toFixed(2) ?? "—"}</h2>
            <p>
              Across {credits} graded credits. Ungraded subjects are not treated
              as zero.
            </p>
            {ungraded && (
              <div className="td-hero-actions">
                <button
                  className="primary"
                  onClick={() => setSelected(ungraded.subject.id)}
                >
                  Add grade for {ungraded.subject.name}
                </button>
              </div>
            )}
          </section>
          <Panel title="Subject results">
            {grades.length ? (
              grades.map((g) => (
                <div className="dw-grade-row" key={g.subject.id}>
                  <div className="dw-class-icon">
                    <BookOpen size={19} />
                  </div>
                  <div>
                    <strong>{g.subject.name}</strong>
                    <small>{g.subject.creditHours ?? 0} credits</small>
                  </div>
                  <span className="dw-grade-letter">
                    {g.result?.gradeLetter ?? "—"}
                  </span>
                  <button
                    className="dw-link"
                    onClick={() => setSelected(g.subject.id)}
                  >
                    {g.result ? "Edit grade" : "Add grade"}
                    <ChevronRight size={14} />
                  </button>
                </div>
              ))
            ) : (
              <Empty>Add subjects before recording your grades.</Empty>
            )}
          </Panel>
        </div>
        <div className="pg-stack pg-side-tiles">
          <Tiles
            items={[
              {
                label: "Subjects graded",
                value: `${graded.length} / ${grades.length}`,
                icon: GraduationCap,
                tone: "mint",
                fill: grades.length ? (graded.length / grades.length) * 100 : 0,
              },
              {
                label: "Credits graded",
                value: `${credits} / ${allCredits}`,
                icon: BookOpen,
                tone: "butter",
                fill: allCredits ? (credits / allCredits) * 100 : 0,
              },
            ]}
          />
        </div>
      </div>
      {selected && (
        <Modal title="Record a published grade" onClose={() => setSelected("")}>
          <form
            className="dw-form"
            onSubmit={async (e) => {
              e.preventDefault()
              const f = new FormData(e.currentTarget)
              if (
                await w.grade(
                  selected,
                  String(f.get("letter")),
                  Number(f.get("points"))
                )
              )
                setSelected("")
            }}
          >
            <p>
              {subjectName(w.data, selected)} · use your institution&apos;s
              published grade scale.
            </p>
            <div className="dw-form-grid">
              <label>
                Grade letter
                <input
                  name="letter"
                  required
                  maxLength={20}
                  placeholder="A"
                  defaultValue={
                    grades.find((g) => g.subject.id === selected)?.result
                      ?.gradeLetter ?? ""
                  }
                />
              </label>
              <label>
                Grade points
                <input
                  name="points"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  required
                  defaultValue={
                    grades.find((g) => g.subject.id === selected)?.result
                      ?.gradeValue ?? ""
                  }
                />
              </label>
            </div>
            <button className="dw-button" disabled={w.busy}>
              <Check size={17} />
              {w.busy ? "Saving…" : "Save grade"}
            </button>
          </form>
        </Modal>
      )}
    </>
  )
}
