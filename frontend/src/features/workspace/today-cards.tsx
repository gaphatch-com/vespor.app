import {
  CircleCheck,
  IndianRupee,
  Leaf,
  ListTodo,
  NotebookPen,
  Timer,
} from "lucide-react"
import { marginSentence } from "@/lib/attendance/bunk-calculator"
import { Go, Panel } from "./components"
import {
  attendanceBySubject,
  overallAttendance,
  todayProgress,
  upcoming,
  weekFocus,
} from "./dashboard"
import { dayKey, type Entity, type Page } from "./model"
import type { Workspace } from "./use-workspace"

const share = (done: number, total: number) =>
  total ? Math.round((done / total) * 100) : 0

export function StatTiles({ w }: { w: Workspace }) {
  const { tasks, habits, sessions, subjects } = w.data
  const attendance = overallAttendance(subjects)
  const completed = tasks.filter((t) => t.completed).length
  const habitsDone = habits.filter((h) => h.logDates.includes(dayKey())).length
  const focus = weekFocus(sessions).find((d) => d.key === dayKey())!.minutes
  const tiles = [
    {
      label: "Attendance",
      value: attendance === null ? "—" : `${Math.round(attendance)}%`,
      fill: attendance ?? 0,
      icon: CircleCheck,
      tone: "mint",
    },
    {
      label: "Tasks done",
      value: `${completed} / ${tasks.length}`,
      fill: share(completed, tasks.length),
      icon: ListTodo,
      tone: "butter",
    },
    {
      label: "Minutes focused today",
      value: `${focus} m`,
      // Measured against an hour of focus.
      fill: Math.min(100, share(focus, 60)),
      icon: Timer,
      tone: "sky",
    },
    {
      label: "Habits today",
      value: `${habitsDone} / ${habits.length}`,
      fill: share(habitsDone, habits.length),
      icon: Leaf,
      tone: "coral",
    },
  ]
  return (
    <ul className="td-tiles">
      {tiles.map((tile) => (
        <li key={tile.label} className={`td-tone-${tile.tone}`}>
          <span className="td-tile-icon">
            <tile.icon size={18} aria-hidden="true" />
          </span>
          <strong>{tile.value}</strong>
          <span>{tile.label}</span>
          <span className="td-bar" aria-hidden="true">
            <i style={{ width: `${tile.fill}%` }} />
          </span>
        </li>
      ))}
    </ul>
  )
}

export function SubjectCards({
  w,
  navigate,
  add,
}: {
  w: Workspace
  navigate: (p: Page) => void
  add: (e: Entity) => void
}) {
  return (
    <section className="td-subjects">
      <header>
        <h2>Your subjects</h2>
        <Go onClick={() => navigate("Subjects")}>All subjects</Go>
      </header>
      {w.data.subjects.length ? (
        <div>
          {attendanceBySubject(w.data.subjects)
            .slice(0, 3)
            .map(({ subject, summary }) => (
              <button
                key={subject.id}
                className={summary.state === "critical" ? "is-critical" : ""}
                onClick={() => navigate("Subjects")}
              >
                <strong>{subject.name}</strong>
                <small>
                  {subject.code || "Subject"} · {subject.creditHours ?? "—"}{" "}
                  credits
                </small>
                <b>
                  {summary.percentage === null
                    ? "—"
                    : `${Math.round(summary.percentage)}%`}
                </b>
                <span className="td-bar" aria-hidden="true">
                  <i style={{ width: `${summary.percentage ?? 0}%` }} />
                </span>
                <span>{marginSentence(summary)}</span>
              </button>
            ))}
        </div>
      ) : (
        <button className="td-subjects-empty" onClick={() => add("subjects")}>
          No subjects yet. Add your first subject
        </button>
      )}
    </section>
  )
}

export function FocusWeek({ w }: { w: Workspace }) {
  const days = weekFocus(w.data.sessions)
  const most = Math.max(60, ...days.map((d) => d.minutes))
  return (
    <Panel
      title="Focus this week"
      aside={
        <span className="dw-muted">
          {days.reduce((n, d) => n + d.minutes, 0)} min
        </span>
      }
    >
      <ol className="td-week">
        {days.map((d) => (
          <li
            key={d.key}
            className={d.key === dayKey() ? "today" : ""}
            title={`${d.key}: ${d.minutes} minutes`}
          >
            <i
              style={{ height: `${Math.max(4, (d.minutes / most) * 100)}%` }}
            />
            <span aria-hidden="true">
              {d.date.toLocaleDateString("en-IN", { weekday: "narrow" })}
            </span>
            <span className="td-sr-only">
              {d.key}: {d.minutes} minutes
            </span>
          </li>
        ))}
      </ol>
    </Panel>
  )
}

export function ProgressCard({ w }: { w: Workspace }) {
  const { done, total, percent } = todayProgress(w.data, w.marks)
  return (
    <section className="td-progress">
      <h2>Today&apos;s progress</h2>
      <div
        className="td-ring"
        style={{
          background: `conic-gradient(rgb(var(--m-mint-deep)) ${percent ?? 0}%, rgb(var(--m-surface)) 0)`,
        }}
      >
        <strong>{percent === null ? "—" : `${percent}%`}</strong>
      </div>
      <p>
        <strong>
          {percent === null
            ? "Nothing planned"
            : percent === 100
              ? "All done"
              : `${done} of ${total} done`}
        </strong>
        Classes marked, habits and tasks due.
      </p>
    </section>
  )
}

export function QuickActions({
  navigate,
  add,
}: {
  navigate: (p: Page) => void
  add: (e: Entity) => void
}) {
  return (
    <section>
      <h2 className="td-heading">Quick actions</h2>
      <div className="td-quick">
        <button className="td-tone-mint" onClick={() => add("tasks")}>
          <ListTodo size={16} aria-hidden="true" />
          Add task
        </button>
        <button className="td-tone-butter" onClick={() => add("notes")}>
          <NotebookPen size={16} aria-hidden="true" />
          New note
        </button>
        <button className="td-tone-sky" onClick={() => navigate("Focus")}>
          <Timer size={16} aria-hidden="true" />
          Start focus
        </button>
        <button className="td-tone-coral" onClick={() => add("expenses")}>
          <IndianRupee size={16} aria-hidden="true" />
          Log expense
        </button>
      </div>
    </section>
  )
}

export function UpcomingList({
  w,
  navigate,
}: {
  w: Workspace
  navigate: (p: Page) => void
}) {
  const items = upcoming(w.data)
  return (
    <Panel
      title="Upcoming"
      aside={<Go onClick={() => navigate("Plan")}>View week</Go>}
    >
      {items.length ? (
        <ol className="td-timeline">
          {items.map((item) => (
            <li key={`${item.id}-${item.at.getTime()}`} className={item.kind}>
              <time dateTime={item.at.toISOString()}>
                {item.at.toLocaleDateString("en-IN", { weekday: "short" })}{" "}
                {item.at.toLocaleTimeString("en-IN", {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: false,
                })}
              </time>
              <span>
                {item.title}
                {item.kind === "task" && " due"}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="td-empty">Nothing in the next seven days.</p>
      )}
    </Panel>
  )
}
