"use client"
import { useRef, useState } from "react"
import {
  ArrowDownToLine,
  BookOpen,
  Check,
  ChevronRight,
  FileText,
  Trash2,
  Upload,
} from "lucide-react"
import { calculateBunk } from "@/lib/attendance/bunk-calculator"
import { DAYS, subjectName, weekday, type Entity } from "./model"
import type { Workspace } from "./use-workspace"
import {
  AddButton,
  Empty,
  Modal,
  PageTitle,
  Panel,
  TaskRow,
} from "./components"
export function PlanView({
  w,
  add,
}: {
  w: Workspace
  add: (e: Entity) => void
}) {
  const [day, setDay] = useState(weekday())
  const slots = w.data.slots
    .filter((s) => s.day === day)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
  return (
    <>
      <PageTitle
        eyebrow="A little structure, a lighter week"
        title="Weekly planner"
        description="Your classes, with room for everything in between."
        action={<AddButton onClick={() => add("slots")}>Add class</AddButton>}
      />
      <div className="dw-day-tabs">
        {DAYS.map((d) => (
          <button
            className={d === day ? "active" : ""}
            key={d}
            onClick={() => setDay(d)}
          >
            {d.slice(0, 1) + d.slice(1).toLowerCase()}
            <span>
              {w.data.slots.filter((s) => s.day === d).length} classes
            </span>
          </button>
        ))}
      </div>
      <Panel
        title={`${day[0] + day.slice(1).toLowerCase()} · Timetable`}
        aside={<span className="dw-muted">{slots.length} scheduled</span>}
      >
        {slots.length ? (
          slots.map((s) => (
            <div key={s.id} className="dw-plan-row">
              <time>
                {s.startTime}
                <small>{s.endTime}</small>
              </time>
              <div className="dw-class-icon">
                <BookOpen size={20} />
              </div>
              <div>
                <h3>{subjectName(w.data, s.subjectId)}</h3>
                <p>{s.room || "No room added"}</p>
              </div>
              <button
                className="dw-icon dw-push"
                aria-label={`Delete ${subjectName(w.data, s.subjectId)} class`}
                disabled={w.busy}
                onClick={() => void w.remove("slots", s.id)}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))
        ) : (
          <Empty>
            No classes on this day. Leave some space, or add a class.
          </Empty>
        )}
      </Panel>
      <div className="dw-note-strip">
        <span>YOUR PLAN, YOUR PACE</span>
        <p>
          Your timetable is a starting point. Use Tasks for deadlines and Focus
          for uninterrupted study time.
        </p>
      </div>
    </>
  )
}
export function SubjectsView({
  w,
  add,
  search,
}: {
  w: Workspace
  add: (e: Entity) => void
  search: string
}) {
  return (
    <>
      <PageTitle
        eyebrow="Keep the whole semester together"
        title="Subjects"
        description="Coursework, attendance and a clear view of where you stand."
        action={
          <AddButton onClick={() => add("subjects")}>Add subject</AddButton>
        }
      />
      <div className="dw-subject-grid">
        {w.data.subjects
          .filter((s) => s.name.toLowerCase().includes(search.toLowerCase()))
          .map((s, i) => {
            const total = s.total ?? 0,
              attended = s.attended ?? 0
            const summary = total ? calculateBunk(attended, total, 75) : null
            return (
              <section key={s.id} className="dw-subject-card">
                <header>
                  <span className={`dw-subject-symbol tone-${i % 4}`}>
                    <BookOpen size={22} />
                  </span>
                  <span className="dw-eyebrow">{s.code || "COURSE"}</span>
                </header>
                <h2>{s.name}</h2>
                <p>
                  {s.creditHours ?? "—"} credits ·{" "}
                  {
                    w.data.tasks.filter(
                      (t) => t.subjectId === s.id && !t.completed
                    ).length
                  }{" "}
                  open tasks
                </p>
                <div className="dw-attendance-label">
                  <span>Attendance</span>
                  <strong>
                    {summary
                      ? `${Math.round(summary.percentage)}%`
                      : "Not marked"}
                  </strong>
                </div>
                <div className="dw-progress">
                  <span
                    style={{
                      width: `${Math.min(100, summary?.percentage ?? 0)}%`,
                    }}
                  />
                </div>
                <footer>
                  {summary ? (
                    <span>
                      {summary.canBunk > 0
                        ? `${summary.canBunk} classes to spare`
                        : "Keep attending to protect your margin"}
                    </span>
                  ) : (
                    <span>Mark your first class to get started</span>
                  )}
                </footer>
              </section>
            )
          })}
      </div>
      {!w.data.subjects.length && (
        <Empty>Your semester starts with a subject. Add one above.</Empty>
      )}
      <p className="dw-footnote">
        Attendance preview uses a 75% reference threshold. Academic rules and
        semester setup still need final beta acceptance.
      </p>
    </>
  )
}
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
  return (
    <>
      <PageTitle
        eyebrow="Out of your head, onto the list"
        title="Tasks"
        description="Small steps for assignments, deadlines and everything else."
        action={<AddButton onClick={() => add("tasks")}>Add task</AddButton>}
      />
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
          filter === "Done" ? "A little progress adds up" : "Your worklist"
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
  return (
    <>
      <PageTitle
        eyebrow="See the progress you've earned"
        title="Marks & grades"
        description="Record published final grades. Unpublished results stay ungraded."
      />
      <div className="dw-grade-summary">
        <div>
          <span className="dw-eyebrow">CUMULATIVE GRADE POINT</span>
          <strong>{gpa?.toFixed(2) ?? "—"}</strong>
        </div>
        <p>
          Across {credits} graded credits.
          <br />
          Your ungraded subjects are not treated as zero.
        </p>
      </div>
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
