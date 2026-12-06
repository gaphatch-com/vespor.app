import Link from "next/link"
import { ArrowUpRight, BookOpen, Check, Plus } from "lucide-react"
import { AttendanceActions } from "./attendance-actions"
import { Empty, Go, Panel, TaskRow } from "./components"
import { FocusCard, HabitList } from "./daily-views"
import { subjectName, weekday, type Entity, type Page } from "./model"
import { NextClassCard } from "./next-class-card"
import {
  FocusWeek,
  ProgressCard,
  QuickActions,
  StatTiles,
  SubjectCards,
  UpcomingList,
} from "./today-cards"
import type { Workspace } from "./use-workspace"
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
  return (
    <>
      <h1 className="td-sr-only">Today</h1>
      <div className="td-grid">
        <div className="td-column">
          <NextClassCard w={w} navigate={navigate} add={add} />
          <StatTiles w={w} />
          {slots.length > 0 && (
            <Panel
              title="Today's classes"
              aside={<Go onClick={() => navigate("Plan")}>View week</Go>}
            >
              <div className="dw-timeline">
                {slots.map((s, i) => (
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
                ))}
              </div>
            </Panel>
          )}
          <SubjectCards w={w} navigate={navigate} add={add} />
          <div className="td-pair">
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
            <FocusWeek w={w} />
          </div>
        </div>
        <aside className="td-column">
          <ProgressCard w={w} />
          <QuickActions navigate={navigate} add={add} />
          <UpcomingList w={w} navigate={navigate} />
          <FocusCard w={w} compact />
          <Panel title="Daily habits">
            <HabitList w={w} />
            <button className="dw-add-task" onClick={() => add("habits")}>
              <Plus size={15} />
              Add a habit
            </button>
          </Panel>
          <Link href="mailto:hello@vespor.app" className="td-feedback">
            Help shape Vespor <ArrowUpRight size={13} />
          </Link>
        </aside>
      </div>
    </>
  )
}
