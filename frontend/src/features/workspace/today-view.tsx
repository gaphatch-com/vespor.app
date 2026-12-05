import Link from "next/link"
import { ArrowUpRight, BookOpen, Check, ChevronRight, Plus } from "lucide-react"
import { AttendanceActions } from "./attendance-actions"
import { Empty, Go, Panel, TaskRow } from "./components"
import { FocusCard, HabitList } from "./daily-views"
import { dayKey, subjectName, weekday, type Entity, type Page } from "./model"
import { NextClassCard } from "./next-class-card"
import { StudyCalendar } from "./study-calendar"
import { StudyHeatmap } from "./study-heatmap"
import type { Workspace } from "./use-workspace"
import { WidgetStrip } from "./widget-strip"
import "./today-view.css"

export function TodayView({
  w,
  navigate,
  add,
}: {
  w: Workspace
  navigate: (p: Page) => void
  add: (e: Entity) => void
}) {
  const slots = w.data.slots
    .filter((s) => s.day === weekday())
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
  const tasks = w.data.tasks.filter((t) => !t.completed)
  const weeks = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + i)
    return d
  })
  return (
    <>
      <h1 className="td-sr-only">Today</h1>
      <WidgetStrip data={w.data} />
      <div className="td-grid">
        <div className="td-column">
          <NextClassCard w={w} />
          <Panel
            title="Your agenda"
            aside={<Go onClick={() => navigate("Plan")}>View week</Go>}
          >
            <div className="dw-week-strip">
              {weeks.map((d) => (
                <button
                  key={dayKey(d)}
                  className={dayKey(d) === dayKey() ? "today" : ""}
                  onClick={() => navigate("Plan")}
                >
                  <span>
                    {d.toLocaleDateString("en-IN", { weekday: "short" })}
                  </span>
                  <strong>{d.getDate()}</strong>
                  <i />
                </button>
              ))}
            </div>
            <div className="dw-timeline">
              {slots.length ? (
                slots.map((s, i) => (
                  <div key={s.id} className="dw-timeline-item">
                    <time>
                      {s.startTime}
                      <small>{s.endTime}</small>
                    </time>
                    <div className={`dw-class-block tone-${i % 4}`}>
                      <header>
                        <span>CLASS · {s.room || "Room not added"}</span>
                        <BookOpen size={16} />
                      </header>
                      <h3>{subjectName(w.data, s.subjectId)}</h3>
                      <footer>
                        {w.marks[s.id] ? (
                          <span className="dw-marked">
                            <Check size={13} />
                            {w.marks[s.id].toLowerCase()}
                          </span>
                        ) : (
                          <span>
                            {s.endTime < new Date().toTimeString().slice(0, 5)
                              ? "How did it go?"
                              : "Your attendance, your call"}
                          </span>
                        )}
                        <AttendanceActions slot={s} w={w} />
                      </footer>
                    </div>
                  </div>
                ))
              ) : (
                <Empty>No classes today. A little breathing room.</Empty>
              )}
            </div>
          </Panel>
          <Panel
            title="Up next"
            aside={<Go onClick={() => navigate("Tasks")}>All tasks</Go>}
          >
            {tasks.length ? (
              tasks
                .slice(0, 4)
                .map((t) => <TaskRow key={t.id} task={t} w={w} />)
            ) : (
              <Empty>You&apos;re all caught up. Enjoy a little space.</Empty>
            )}
            <button className="dw-add-task" onClick={() => add("tasks")}>
              <Plus size={16} />
              Add a task
            </button>
          </Panel>
          <div className="td-pair">
            <Panel
              title="Study activity"
              aside={<span className="dw-muted">Last 28 days</span>}
            >
              <StudyHeatmap sessions={w.data.sessions} />
            </Panel>
            <Panel
              title="Your subjects"
              aside={<Go onClick={() => navigate("Subjects")}>All subjects</Go>}
            >
              {w.data.subjects.length ? (
                <div className="dw-subject-shortcuts">
                  {w.data.subjects.map((subject) => (
                    <button
                      key={subject.id}
                      onClick={() => navigate("Subjects")}
                    >
                      <span className="dw-subject-shortcut-icon">
                        <BookOpen size={18} />
                      </span>
                      <span>
                        <strong>{subject.name}</strong>
                        <small>
                          {subject.code || "Subject"} ·{" "}
                          {subject.creditHours ?? "—"} credits
                        </small>
                      </span>
                      <ChevronRight size={16} />
                    </button>
                  ))}
                </div>
              ) : (
                <Empty>
                  No subjects yet.{" "}
                  <button className="dw-link" onClick={() => add("subjects")}>
                    Add your first subject
                  </button>
                </Empty>
              )}
            </Panel>
          </div>
        </div>
        <aside className="td-column">
          <FocusCard w={w} compact />
          <Panel title="Daily habits">
            <HabitList w={w} />
            <button className="dw-add-task" onClick={() => add("habits")}>
              <Plus size={15} />
              Add a habit
            </button>
          </Panel>
          <StudyCalendar w={w} />
          <Link href="mailto:hello@vespor.app" className="td-feedback">
            Help shape Vespor <ArrowUpRight size={13} />
          </Link>
        </aside>
      </div>
    </>
  )
}
